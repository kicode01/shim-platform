import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireApiStaffAccess } from "@/lib/auth-guard";
import { getEffectiveCertificateStatus } from "@/lib/security";

export async function GET() {
  const { user, error } = await requireApiStaffAccess("overview");
  if (error) return error;

  try {
    const userRole = user.role;
    const userId = user.id;
    const now = new Date();
    const issuerFilter = userRole === "admin" ? { deletedAt: null } : { issuerId: userId, deletedAt: null };
    const templateFilter = userRole === "admin" ? {} : { userId };
    const auditFilter = userRole === "admin" ? { action: "VERIFIED", certificate: { deletedAt: null } } : { action: "VERIFIED", certificate: { issuerId: userId, deletedAt: null } };

    const [
      totalCertificates, 
      validCertificates, 
      revokedCertificates, 
      totalTemplates, 
      recentCertificates, 
      allCertificates,
      totalVerifications,
      totalClaimed
    ] = await Promise.all([
      prisma.certificate.count({ where: { ...issuerFilter } }),
      prisma.certificate.count({
        where: {
          ...issuerFilter,
          status: "valid",
          OR: [{ validityDate: null }, { validityDate: { gte: now } }]
        }
      }),
      prisma.certificate.count({ where: { ...issuerFilter, status: "revoked" } }),
      prisma.template.count({ where: templateFilter }),
      prisma.certificate.findMany({
        where: issuerFilter,
        take: 6,
        orderBy: { issueDate: "desc" },
        include: {
          template: { select: { name: true } }
        }
      }),
      prisma.certificate.findMany({
        where: issuerFilter,
        select: { issueDate: true, status: true, validityDate: true }
      }),
      prisma.auditLog.count({ where: auditFilter }),
      prisma.certificate.count({ where: { ...issuerFilter, isClaimed: true } })
    ]);

    // Aggregate monthly data for the last 6 months
    const monthlyData: Record<string, { name: string, issued: number, revoked: number }> = {};
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    
    // Initialize last 6 months
    const today = new Date();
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
        const eff = getEffectiveCertificateStatus(cert, now);
        if (eff === "valid" || eff === "expired") monthlyData[key].issued++;
        else if (eff === "revoked") monthlyData[key].revoked++;
      }
    });

    const chartData = Object.values(monthlyData);

    const recentCertificatesWithStatus = recentCertificates.map(c => ({
      ...c,
      status: getEffectiveCertificateStatus(c, now),
    }));

    return NextResponse.json({
      totalCertificates,
      validCertificates,
      revokedCertificates,
      totalTemplates,
      totalVerifications,
      totalClaimed,
      recentCertificates: recentCertificatesWithStatus,
      chartData,
      validationRate: totalCertificates > 0 ? Math.round((validCertificates / totalCertificates) * 100) : 100
    });
  } catch (error) {
    console.error("Error fetching stats:", error);
    return NextResponse.json({ message: "Error fetching stats" }, { status: 500 });
  }
}
