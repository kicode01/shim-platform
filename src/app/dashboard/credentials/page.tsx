import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import {
  computeCredentialStatusCounts,
  getEffectiveCertificateStatus,
} from "@/lib/security";
import { requireDashboardPageAccess } from "@/lib/auth-guard";
import CredentialsClient from "./CredentialsClient";

export const metadata: Metadata = {
  title: "Credentials",
  description: "Manage issued credentials.",
};

export default async function CredentialsPage() {
  const user = await requireDashboardPageAccess("credentials");

  const userRole = user.role;
  const userId = user.id;

  const scopeWhere = userRole === "admin" ? {} : { issuerId: userId };

  // Load all active certificates and trashed count in parallel so the All tab
  // and status badges reflect complete totals on initial render.
  const now = new Date();
  const [certificates, trashCount] = await Promise.all([
    prisma.certificate.findMany({
      where: { ...scopeWhere, deletedAt: null },
      orderBy: { issueDate: "desc" },
      include: {
        template: { select: { id: true, name: true } },
        issuer: { select: { name: true, email: true } }
      }
    }),
    prisma.certificate.count({
      where: { ...scopeWhere, deletedAt: { not: null } },
    }),
  ]);

  const serializedCertificates = certificates.map(c => ({
    ...c,
    status: getEffectiveCertificateStatus(c, now),
    issueDate: c.issueDate.toISOString(),
    validityDate: c.validityDate ? c.validityDate.toISOString() : null,
    deletedAt: c.deletedAt ? c.deletedAt.toISOString() : null,
  }));

  const initialCounts = computeCredentialStatusCounts(serializedCertificates, trashCount, now);

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-4 sm:mb-6 shrink-0">
        <div>
          <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight mb-1">Credentials</h1>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3">Manage all issued credentials</p>
        </div>
        <Link
          href="/dashboard/generate"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-copper-600 hover:bg-copper-700 text-white text-sm font-semibold transition-colors shadow-sm h-9 shrink-0"
        >
          <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
          <span>Issue Credential</span>
        </Link>
      </div>
      
      <CredentialsClient
        initialCertificates={serializedCertificates}
        initialCounts={initialCounts}
        initialTrashCount={trashCount}
        isAdmin={userRole === "admin"}
      />
    </div>
  );
}
