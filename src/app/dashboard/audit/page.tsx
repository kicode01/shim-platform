import { prisma } from "@/lib/prisma";
import AuditClient from "./AuditClient";
import type { Metadata } from "next";
import { requireDashboardPageAccess } from "@/lib/auth-guard";

export const metadata: Metadata = {
  title: "Audit",
  description: "Cryptographic audit trail.",
};

export default async function AuditPage() {
  const user = await requireDashboardPageAccess("audit");
  const userRole = user.role;
  const userId = user.id;

  // Get certificates for this organizer (as issuer or event organizer), or all if admin
  const whereCertClause = userRole === "admin"
    ? {}
    : {
        OR: [
          { issuerId: userId },
          { event: { organizerId: userId } }
        ]
      };

  const certificates = await prisma.certificate.findMany({
    where: whereCertClause,
    select: {
      id: true,
      recipientName: true,
      recipientEmail: true,
      eventId: true,
      event: { select: { id: true, name: true } },
      issuer: { select: { name: true, email: true } },
    }
  });

  const certIds = certificates.map(c => c.id);

  // Load all matching audit logs so historical claims, scans, and revocations remain accessible
  const auditLogs = await prisma.auditLog.findMany({
    where: userRole === "admin" ? {} : { certificateId: { in: certIds } },
    orderBy: { createdAt: "desc" },
  });

  const certMap = new Map(certificates.map(c => [c.id, c]));

  const serializedLogs = auditLogs.map(log => {
    const cert = certMap.get(log.certificateId);
    const event = cert ? cert.event : null;
    
    return {
      id: log.id,
      action: log.action,
      details: log.details,
      ipAddress: log.ipAddress,
      createdAt: log.createdAt.toISOString(),
      certificate: cert ? {
        id: cert.id,
        recipientName: cert.recipientName,
        recipientEmail: cert.recipientEmail,
        issuerName: cert.issuer?.name || cert.issuer?.email || null,
        event: {
          name: event?.name || "Unknown Event"
        }
      } : null
    };
  });

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 mb-4 sm:mb-6 shrink-0">
        <div>
          <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight mb-1">Audit</h1>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3">Activity and verification logs</p>
        </div>
      </div>
      
      <AuditClient initialLogs={serializedLogs} />
    </div>
  );
}
