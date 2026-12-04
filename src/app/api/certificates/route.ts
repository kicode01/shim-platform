import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireApiStaffAccess } from "@/lib/auth-guard";
import { linkCertificatesByEmail } from "@/lib/claim";
import { resolveEventIdForCertificate } from "@/lib/event-scope";
import { isValidEmail, validateFutureOrTodayValidityDate } from "@/lib/validation";
import {
  computeCertificateFingerprint,
  getEffectiveCertificateStatus,
  parseValidityDateInput,
  type CredentialStatusCounts,
} from "@/lib/security";

function buildCertificateWhere({
  scopeWhere,
  search,
  status,
  now,
}: {
  scopeWhere: Prisma.CertificateWhereInput;
  search: string;
  status: string;
  now: Date;
}): Prisma.CertificateWhereInput {
  const whereClause: Prisma.CertificateWhereInput = { ...scopeWhere };
  const andConditions: Prisma.CertificateWhereInput[] = [];

  if (search) {
    andConditions.push({
      OR: [
        { recipientName: { contains: search, mode: "insensitive" } },
        { recipientEmail: { contains: search, mode: "insensitive" } },
        { role: { contains: search, mode: "insensitive" } },
        { id: { contains: search, mode: "insensitive" } },
      ],
    });
  }

  const isTrash = status === "trash";
  if (isTrash) {
    whereClause.deletedAt = { not: null };
  } else {
    whereClause.deletedAt = null;
    if (status === "valid") {
      whereClause.status = "valid";
      andConditions.push({
        OR: [{ validityDate: null }, { validityDate: { gte: now } }],
      });
    } else if (status === "expired") {
      whereClause.status = "valid";
      whereClause.validityDate = { lt: now };
    } else if (status && status !== "all") {
      whereClause.status = status;
    }
  }

  if (andConditions.length > 0) {
    whereClause.AND = andConditions;
  }

  return whereClause;
}

export async function GET(req: Request) {
  const { user, error } = await requireApiStaffAccess("credentials");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || "";
  const status = searchParams.get("status") || "";
  const withCounts = searchParams.get("withCounts") === "1";

  try {
    const scopeWhere: Prisma.CertificateWhereInput =
      user.role === "admin" ? {} : { issuerId: user.id };
    const now = new Date();
    const isTrash = status === "trash";
    const whereClause = buildCertificateWhere({ scopeWhere, search, status, now });

    const certificatesPromise = prisma.certificate.findMany({
      where: whereClause,
      include: {
        event: {
          select: { id: true, name: true },
        },
        template: {
          select: { id: true, name: true },
        },
        issuer: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: isTrash ? { deletedAt: "desc" } : { issueDate: "desc" },
    });

    if (!withCounts) {
      const certificates = await certificatesPromise;
      const enriched = certificates.map((c) => ({
        ...c,
        status: getEffectiveCertificateStatus(c, now),
      }));
      return NextResponse.json(enriched);
    }

    const [certificates, all, valid, expired, revoked, trash] = await Promise.all([
      certificatesPromise,
      prisma.certificate.count({
        where: buildCertificateWhere({ scopeWhere, search, status: "all", now }),
      }),
      prisma.certificate.count({
        where: buildCertificateWhere({ scopeWhere, search, status: "valid", now }),
      }),
      prisma.certificate.count({
        where: buildCertificateWhere({ scopeWhere, search, status: "expired", now }),
      }),
      prisma.certificate.count({
        where: buildCertificateWhere({ scopeWhere, search, status: "revoked", now }),
      }),
      prisma.certificate.count({
        where: buildCertificateWhere({ scopeWhere, search, status: "trash", now }),
      }),
    ]);

    const enriched = certificates.map((c) => ({
      ...c,
      status: getEffectiveCertificateStatus(c, now),
    }));

    const counts: CredentialStatusCounts = {
      all,
      valid,
      expired,
      revoked,
      trash,
    };

    return NextResponse.json({ certificates: enriched, counts });
  } catch (error) {
    console.error("Error fetching certificates:", error);
    return NextResponse.json({ message: "Error fetching certificates" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const { user, error } = await requireApiStaffAccess("issue");
  if (error) return error;

  try {
    const body = await req.json();
    const { recipientName, recipientEmail, role, eventId, templateId, validityDate } = body;

    if (!recipientName?.trim() || !templateId?.trim()) {
      return NextResponse.json({ message: "Recipient Name and Template are required" }, { status: 400 });
    }

    if (recipientEmail && String(recipientEmail).trim() && !isValidEmail(String(recipientEmail))) {
      return NextResponse.json({ message: "Please enter a valid recipient email address." }, { status: 400 });
    }

    const parsedValidity = parseValidityDateInput(validityDate);
    if (parsedValidity.error) {
      return NextResponse.json({ message: parsedValidity.error }, { status: 400 });
    }

    const futureValidityError = validateFutureOrTodayValidityDate(parsedValidity.date);
    if (futureValidityError) {
      return NextResponse.json({ message: futureValidityError }, { status: 400 });
    }

    const issuerId = user.id;

    // Verify template exists
    const template = await prisma.template.findUnique({
      where: { id: templateId.trim() },
      select: { id: true, name: true }
    });

    if (!template) {
      return NextResponse.json({ message: "The selected template was not found." }, { status: 404 });
    }

    const resolvedEventId = await resolveEventIdForCertificate({
      eventInput: eventId,
      issuerId,
      isAdmin: user.role === "admin",
    });

    const trimmedName = recipientName.trim();
    const trimmedEmail = recipientEmail?.trim() || null;

    if (body?.allowDuplicate !== true) {
      const duplicate = await prisma.certificate.findFirst({
        where: {
          deletedAt: null,
          status: "valid",
          templateId: template.id,
          eventId: resolvedEventId,
          recipientName: { equals: trimmedName, mode: "insensitive" },
          ...(trimmedEmail
            ? { recipientEmail: { equals: trimmedEmail, mode: "insensitive" } }
            : { recipientEmail: null }),
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          {
            message: `A valid certificate already exists for "${trimmedName}" under this event and template.`,
          },
          { status: 409 }
        );
      }
    }

    let resolvedRole = role?.trim() || "";
    if (!resolvedRole && trimmedEmail) {
      const matchedUser = await prisma.user.findFirst({
        where: { email: { equals: trimmedEmail, mode: "insensitive" } },
        select: { certificateRole: true }
      });
      if (matchedUser?.certificateRole) {
        resolvedRole = matchedUser.certificateRole;
      }
    }
    if (!resolvedRole || resolvedRole === template.name) {
      resolvedRole = "Participant";
    }

    const certificate = await prisma.certificate.create({
      data: {
        recipientName: trimmedName,
        recipientEmail: trimmedEmail,
        role: resolvedRole,
        eventId: resolvedEventId,
        templateId: template.id,
        issuerId,
        validityDate: parsedValidity.date,
        status: "valid"
      },
      include: {
        event: true,
        template: true,
        issuer: true
      }
    });

    const fingerprint = computeCertificateFingerprint({
      id: certificate.id,
      recipientName: certificate.recipientName,
      role: certificate.role,
      eventName: certificate.event.name,
      issueDate: certificate.issueDate,
      issuerId: certificate.issuerId,
    });

    await prisma.auditLog.create({
      data: {
        action: "ISSUED",
        certificateId: certificate.id,
        ipAddress: req.headers.get("x-forwarded-for") || "System",
        details: JSON.stringify({ method: "single_generation", fingerprint })
      }
    });

    let accountExists = false;
    if (certificate.recipientEmail) {
      // If the recipient already has a Shim account, drop the certificate
      // straight into their wallet so it is waiting when they sign in.
      const linked = await linkCertificatesByEmail(certificate.recipientEmail, {
        method: "manual_issue_link",
        extraCertificateIds: [certificate.id],
      });
      accountExists = linked.accountExists;

      const { sendCertificateEmail } = await import("@/lib/email");
      await sendCertificateEmail({
        to: certificate.recipientEmail,
        recipientName: certificate.recipientName,
        role: certificate.role,
        eventName: certificate.event.name,
        certificateId: certificate.id,
        accountExists,
      }).catch(err => console.error("Failed to send email silently:", err));
    }

    return NextResponse.json({ ...certificate, fingerprint, accountExists }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating certificate:", error);
    return NextResponse.json({ message: error?.message || "Error issuing certificate" }, { status: 500 });
  }
}
