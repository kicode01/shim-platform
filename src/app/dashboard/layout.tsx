import DashboardShell from "@/components/DashboardShell";
import DashboardTransition from "@/components/DashboardTransition";
import Sidebar from "@/components/Sidebar";
import { requireDashboardPageAccess } from "@/lib/auth-guard";
import {
  getFirstAllowedDashboardHref,
  getPageKeyForDashboardPath,
} from "@/lib/permissions";
import { headers } from "next/headers";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const headerStore = await headers();
  const pathname = headerStore.get("x-shim-pathname") || "";
  const routeGate = pathname ? getPageKeyForDashboardPath(pathname) : null;
  const user = await requireDashboardPageAccess(routeGate ?? undefined);
  const hasAnyPage = Boolean(
    getFirstAllowedDashboardHref(user.role, user.allowedPages)
  );

  return (
    <DashboardShell
      sidebar={<Sidebar userRole={user.role} allowedPages={user.allowedPages} />}
    >
      {hasAnyPage ? (
        <DashboardTransition>{children}</DashboardTransition>
      ) : (
        <div className="flex-1 flex flex-col items-center justify-center p-6 text-center bg-parchment-50">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-700 flex items-center justify-center mb-4 shadow-sm">
            <ShieldAlert size={22} aria-hidden="true" />
          </div>
          <h1 className="text-lg font-bold text-ink-900 mb-1">
            No Dashboard Modules Enabled
          </h1>
          <p className="text-sm text-ink-600 max-w-md mb-5">
            Your organizer account currently has no workspace pages enabled. Contact an administrator to restore module permissions.
          </p>
          <Link
            href="/logout"
            className="px-4 py-2 rounded-xl bg-copper-600 text-white text-xs font-semibold hover:bg-copper-700 transition-[background-color,transform] duration-150 active:scale-[0.97] shadow-sm"
          >
            Sign Out
          </Link>
        </div>
      )}
    </DashboardShell>
  );
}
