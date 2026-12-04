import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiStaffAccess } from "@/lib/auth-guard";
import { resolveEventIdForCertificate } from "@/lib/event-scope";
import { isValidEmail, validateFutureOrTodayValidityDate } from "@/lib/validation";
import { computeCertificateFingerprint, parseValidityDateInput } from "@/lib/security";

export async function POST(req: Request) {
  const { user, error } = await requireApiStaffAccess("issue");
  if (error) return error;

  try {
    const body = await req.json();
    const { templateId, recipients, defaultRole, defaultEventId, defaultValidityDate } = body;
    const allowDuplicate = body?.allowDuplicate === true;
    
    if (!templateId || !Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json({ message: "Template ID and a valid list of recipients are required." }, { status: 400 });
    }

    const parsedDefaultValidity = parseValidityDateInput(defaultValidityDate);
    if (parsedDefaultValidity.error) {
      return NextResponse.json({ message: parsedDefaultValidity.error }, { status: 400 });
    }
    const defaultFutureError = validateFutureOrTodayValidityDate(parsedDefaultValidity.date);
    if (defaultFutureError) {
      return NextResponse.json({ message: defaultFutureError }, { status: 400 });
    }

    for (const recipient of recipients) {
      if (!recipient?.name || !String(recipient.name).trim()) continue;
      if (recipient?.email && String(recipient.email).trim() && !isValidEmail(String(recipient.email))) {
        return NextResponse.json(
          { message: `Invalid email address for "${recipient.name}".` },
          { status: 400 }
        );
      }
      const rowValidity = recipient.validityDate ?? recipient.validity_date;
      if (rowValidity !== undefined) {
        const parsedRow = parseValidityDateInput(rowValidity);
        if (parsedRow.error) {
          return NextResponse.json({ message: `Invalid validity date for "${recipient.name}": ${parsedRow.error}` }, { status: 400 });
        }
        const rowFutureError = validateFutureOrTodayValidityDate(parsedRow.date);
        if (rowFutureError) {
          return NextResponse.json({ message: `Invalid validity date for "${recipient.name}": ${rowFutureError}` }, { status: 400 });
        }
      }
    }

    const issuerId = user.id;

    const template = await prisma.template.findUnique({
      where: { id: templateId },
      select: { id: true, name: true },
    });
    if (!template) {
      return NextResponse.json({ message: "The selected template was not found." }, { status: 404 });
    }

    const recipientEmails = Array.from(
      new Set(
        recipients
          .map((r: any) => (typeof r?.email === "string" ? r.email.trim().toLowerCase() : ""))
          .filter(Boolean)
      )
    );
    const userRoleByEmail = new Map<string, string>();
    if (recipientEmails.length > 0) {
      const matchedUsers = await prisma.user.findMany({
        where: {
          OR: recipientEmails.map((em) => ({ email: { equals: em, mode: "insensitive" as const } })),
        },
        select: { email: true, certificateRole: true },
      });
      for (const u of matchedUsers) {
        if (u.email && u.certificateRole) {
          userRoleByEmail.set(u.email.trim().toLowerCase(), u.certificateRole);
        }
      }
    }

    const certificates = [];
    const seenBatchKeys = new Set<string>();
    for (const recipient of recipients) {
      if (!recipient.name || !recipient.name.trim()) continue;

      const rawEvent = recipient.event ? recipient.event.trim() : null;
      const resolvedEventId = await resolveEventIdForCertificate({
        eventInput: rawEvent || defaultEventId,
        issuerId,
        isAdmin: user.role === "admin",
      });

      const rawRowValidity = recipient.validityDate ?? recipient.validity_date;
      const parsedRowValidity = rawRowValidity !== undefined && rawRowValidity !== ""
        ? parseValidityDateInput(rawRowValidity)
        : parsedDefaultValidity;

      const trimmedName = recipient.name.trim();
      const trimmedEmail = recipient.email ? recipient.email.trim() : null;

      if (!allowDuplicate) {
        const batchKey = `${templateId}:${resolvedEventId}:${trimmedName.toLowerCase()}:${(trimmedEmail || "").toLowerCase()}`;
        if (seenBatchKeys.has(batchKey)) {
          return NextResponse.json(
            { message: `Duplicate entry in batch for "${trimmedName}" under the same event.` },
            { status: 409 }
          );
        }
        seenBatchKeys.add(batchKey);

        const existingDup = await prisma.certificate.findFirst({
          where: {
            deletedAt: null,
            status: "valid",
            templateId,
            eventId: resolvedEventId,
            recipientName: { equals: trimmedName, mode: "insensitive" },
            ...(trimmedEmail
              ? { recipientEmail: { equals: trimmedEmail, mode: "insensitive" } }
              : { recipientEmail: null }),
          },
          select: { id: true },
        });
        if (existingDup) {
          return NextResponse.json(
            { message: `A valid certificate already exists for "${trimmedName}" under this event and template.` },
            { status: 409 }
          );
        }
      }

      const candidateDefaultRole =
        defaultRole && defaultRole.trim() && defaultRole.trim() !== template.name
          ? defaultRole.trim()
          : "Participant";
      const resolvedRowRole =
        (recipient.role && recipient.role.trim()) ||
        (trimmedEmail ? userRoleByEmail.get(trimmedEmail.toLowerCase()) : undefined) ||
        candidateDefaultRole;

      const cert = await prisma.certificate.create({
        data: {
          recipientName: trimmedName,
          recipientEmail: trimmedEmail,
          role: resolvedRowRole,
          eventId: resolvedEventId,
          templateId,
          issuerId,
          validityDate: parsedRowValidity.date,
          status: "valid"
        },
        include: {
          event: true
        }
      });
      certificates.push(cert);
    }

    const certsWithFingerprint = certificates.map((c) => ({
      ...c,
      fingerprint: computeCertificateFingerprint({
        id: c.id,
        recipientName: c.recipientName,
        role: c.role,
        eventName: c.event.name,
        issueDate: c.issueDate,
        issuerId: c.issuerId,
      }),
    }));

    if (certsWithFingerprint.length > 0) {
      await prisma.auditLog.createMany({
        data: certsWithFingerprint.map((c) => ({
          action: "ISSUED",
          certificateId: c.id,
          ipAddress: req.headers.get("x-forwarded-for") || "System",
          details: JSON.stringify({ method: "bulk_generation", fingerprint: c.fingerprint })
        }))
      });
    }

    // For each recipient that already has a Shim account, drop the certificate
    // straight into their wallet so it is waiting when they sign in.
    const { linkCertificatesByEmail } = await import("@/lib/claim");
    const accountByEmail = new Map<string, boolean>();
    await Promise.all(
      certificates
        .filter(c => c.recipientEmail)
        .map(async (c) => {
          const res = await linkCertificatesByEmail(c.recipientEmail, {
            method: "bulk_issue_link",
            extraCertificateIds: [c.id],
          });
          accountByEmail.set(c.recipientEmail!, res.accountExists);
        })
    );

    // Dispatch emails concurrently in the background
    const { sendCertificateEmail } = await import("@/lib/email");
    const emailPromises = certificates
      .filter(c => c.recipientEmail)
      .map(c => sendCertificateEmail({
        to: c.recipientEmail!,
        recipientName: c.recipientName,
        role: c.role,
        eventName: c.event.name,
        certificateId: c.id,
        accountExists: accountByEmail.get(c.recipientEmail!) ?? false,
      }).catch(err => console.error("Email failed:", err)));

    if (emailPromises.length > 0) {
      await Promise.allSettled(emailPromises);
    }

    return NextResponse.json({ 
      certificates: certsWithFingerprint.map(c => ({
        ...c,
        accountExists: c.recipientEmail ? (accountByEmail.get(c.recipientEmail) ?? false) : false,
      })),
      count: certificates.length,
      message: `Successfully issued ${certificates.length} credentials.`
    }, { status: 201 });
  } catch (error: any) {
    console.error("Bulk certificate generation error:", error);
    return NextResponse.json({ message: error?.message || "Error issuing batch certificates" }, { status: 500 });
  }
}
