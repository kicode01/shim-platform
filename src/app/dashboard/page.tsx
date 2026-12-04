import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { getEffectiveCertificateStatus } from "@/lib/security";
import { requireDashboardPageAccess } from "@/lib/auth-guard";

import DashboardClient from "./DashboardClient";

export const metadata: Metadata = {
  title: "Overview",
  description: "Organizer dashboard for managing events, templates, and digital certificates.",
};

export default async function DashboardPage() {
  const user = await requireDashboardPageAccess("overview");

  // Load server-side initial stats and events
  const userRole = user.role;
  const userId = user.id;
  const isAdmin = userRole === "admin";
  const issuerFilter = userRole === "admin" ? { deletedAt: null } : { issuerId: userId, deletedAt: null };
  const templateFilter = userRole === "admin" ? {} : { userId };
  const organizerFilter = userRole === "admin" ? {} : { organizerId: userId };
  const auditFilter = userRole === "admin" ? { action: "VERIFIED", certificate: { deletedAt: null } } : { action: "VERIFIED", certificate: { issuerId: userId, deletedAt: null } };
  
  let totalTemplates = 0;
  let pendingSupportCount = 0, activeOrganizerCount = 0, totalMemberCount = 0;
  let recentEvents: any[] = [];
  let allCertificates: any[] = [];
  let allVerifications: any[] = [];

  try {
    const results = await Promise.allSettled([
      prisma.template.count({ where: templateFilter }),
      prisma.event.findMany({
        where: organizerFilter,
        take: 5,
        orderBy: { createdAt: "desc" },
        include: {
          organizer: { select: { name: true, email: true } },
          _count: {
            select: { attendances: true, certificates: { where: { deletedAt: null } } }
          }
        }
      }),
      prisma.certificate.findMany({
        where: issuerFilter,
        select: { issueDate: true, status: true, validityDate: true, isClaimed: true }
      }),
      prisma.auditLog.findMany({
        where: auditFilter,
        select: { createdAt: true }
      }),
      isAdmin ? prisma.supportTicket.count({ where: { status: "Pending" } }) : Promise.resolve(0),
      isAdmin ? prisma.user.count({ where: { role: "organizer", isActive: true } }) : Promise.resolve(0),
      isAdmin ? prisma.user.count({ where: { role: "member" } }) : Promise.resolve(0),
    ]);

    if (results[0].status === "fulfilled") totalTemplates = results[0].value;
    if (results[1].status === "fulfilled") recentEvents = results[1].value;
    if (results[2].status === "fulfilled") allCertificates = results[2].value;
    if (results[3].status === "fulfilled") allVerifications = results[3].value;
    if (results[4].status === "fulfilled") pendingSupportCount = results[4].value;
    if (results[5].status === "fulfilled") activeOrganizerCount = results[5].value;
    if (results[6].status === "fulfilled") totalMemberCount = results[6].value;
  } catch (error) {
    console.warn("Failed to load dashboard overview metrics:", error);
  }

  const today = new Date();
  let totalCertificates = allCertificates.length;
  let validCertificates = 0;
  let revokedCertificates = 0;
  let expiredCertificates = 0;
  let totalClaimed = 0;
  const totalVerifications = allVerifications.length;

  for (const cert of allCertificates) {
    if (cert.isClaimed) totalClaimed += 1;
    const eff = getEffectiveCertificateStatus(cert, today);
    if (eff === "valid") validCertificates += 1;
    else if (eff === "revoked") revokedCertificates += 1;
    else if (eff === "expired") expiredCertificates += 1;
  }

  // Aggregate monthly data for the last 6 months
  const monthlyData: Record<string, { name: string, issued: number, revoked: number }> = {};
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  // Initialize last 6 months
  for (let i = 5; i >= 0; i--) {
    const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
    const key = `${months[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`;
    monthlyData[key] = { name: key, issued: 0, revoked: 0 };
  }

  // Populate data
  allCertificates.forEach(cert => {
    const d = new Date(cert.issueDate);
    const key = `${months[d.getMonth()]} ${d.getFullYear().toString().substring(2)}`;
    if (monthlyData[key]) {
      const eff = getEffectiveCertificateStatus(cert, today);
      if (eff === "valid" || eff === "expired") monthlyData[key].issued++;
      else if (eff === "revoked") monthlyData[key].revoked++;
    }
  });

  const chartData = totalCertificates > 0 ? Object.values(monthlyData) : [];

  const initialStats = {
    totalCertificates,
    validCertificates,
    revokedCertificates,
    expiredCertificates,
    totalTemplates,
    totalVerifications,
    totalClaimed,
    chartData,
    validationRate: totalCertificates > 0 ? Math.round((validCertificates / totalCertificates) * 100) : 0
  };

  const serializedEvents = recentEvents.map(e => ({
    id: e.id,
    name: e.name,
    date: e.date ? e.date.toISOString() : null,
    attendeeCount: e._count.attendances,
    credentialCount: e._count.certificates,
    organizerName: e.organizer?.name || e.organizer?.email || null,
  }));

  return (
    <DashboardClient 
      initialEvents={serializedEvents} 
      initialStats={initialStats} 
      allCertificates={allCertificates}
      allVerifications={allVerifications}
      isAdmin={isAdmin}
      userRole={userRole}
      allowedPages={user.allowedPages}
      adminMetrics={{
        pendingSupportCount,
        activeOrganizerCount,
        totalMemberCount,
      }}
    />
  );
}
