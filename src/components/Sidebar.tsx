"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Stamp,
  FileSpreadsheet,
  Calendar,
  BookOpen,
  History,
  Users,
  LifeBuoy,
  Shield,
  MoreHorizontal,
  X,
} from "lucide-react";
import { canAccessDashboardPage, DashboardGateKey } from "@/lib/permissions";

interface NavItemConfig {
  gate: DashboardGateKey;
  href: string;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
  mobilePrimary?: boolean;
}

const ALL_NAV_ITEMS: NavItemConfig[] = [
  { gate: "overview", href: "/dashboard", label: "Overview", shortLabel: "Home", icon: LayoutDashboard, mobilePrimary: true },
  { gate: "credentials", href: "/dashboard/credentials", label: "Credentials", shortLabel: "Creds", icon: BookOpen, mobilePrimary: true },
  { gate: "events", href: "/dashboard/events", label: "Events", shortLabel: "Events", icon: Calendar, mobilePrimary: true },
  { gate: "templates", href: "/dashboard/templates", label: "Templates", shortLabel: "Designs", icon: Stamp },
  { gate: "issue", href: "/dashboard/generate", label: "Issue", shortLabel: "Issue", icon: FileSpreadsheet, mobilePrimary: true },
  { gate: "admin-only", href: "/dashboard/users", label: "Users", shortLabel: "Users", icon: Users },
  { gate: "audit", href: "/dashboard/audit", label: "Audit", shortLabel: "Audit", icon: History },
  { gate: "support", href: "/dashboard/support", label: "Support", shortLabel: "Support", icon: LifeBuoy },
];

export default function Sidebar({
  userRole = "organizer",
  allowedPages,
}: {
  userRole?: string;
  allowedPages?: string[];
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!moreOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [moreOpen]);

  const navItems = ALL_NAV_ITEMS.filter((item) =>
    canAccessDashboardPage(userRole, allowedPages, item.gate)
  );

  const isTemplateStudio = /^\/dashboard\/templates\/[^/]+$/.test(pathname);
  const isEventStudio = /^\/dashboard\/events\/[^/]+$/.test(pathname);
  const isStudioMode = isTemplateStudio || isEventStudio;

  const isItemActive = (item: NavItemConfig) =>
    pathname === item.href ||
    (item.href !== "/dashboard" &&
      pathname.startsWith(item.href) &&
      item.href !== "/validate");

  // On mobile (<lg), cap bottom tab bar to 5 slots (4 primary + More drawer) when >5 items exist
  const needsMoreDrawer = navItems.length > 5;
  const mobilePrimaryItems = needsMoreDrawer
    ? [
        ...navItems.filter((item) => item.mobilePrimary),
        ...navItems.filter((item) => !item.mobilePrimary),
      ].slice(0, 4)
    : navItems;
  const mobilePrimaryHrefs = new Set(mobilePrimaryItems.map((i) => i.href));
  const mobileOverflowItems = needsMoreDrawer
    ? navItems.filter((item) => !mobilePrimaryHrefs.has(item.href))
    : [];
  const isOverflowActive = mobileOverflowItems.some(isItemActive);

  return (
    <>
      <aside
        aria-label="Workspace navigation"
        className={`mob-tabbar relative flex-shrink-0 border-white/10 bg-espresso-900 text-parchment-100 flex flex-col self-stretch z-40 transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-hidden ${
          isStudioMode
            ? "mob-tabbar-off w-0 border-r-0 opacity-0"
            : "w-[72px] lg:w-[216px] border-r opacity-100"
        }`}
      >
        {/* Subtle bottom-left copper ambient filament on desktop sidebar */}
        <div
          aria-hidden="true"
          className="hidden lg:block pointer-events-none absolute inset-x-0 bottom-0 h-44 opacity-80"
          style={{
            background:
              "radial-gradient(220px circle at 20% 100%, rgba(201, 106, 59, 0.22), transparent 72%)",
          }}
        />

        <div className="relative z-10 p-3 py-4 lg:p-4 lg:py-6 flex-1 lg:flex-initial lg:sticky lg:top-0 min-w-[72px] lg:min-w-[216px]">
          {/* Desktop Role Context Pill */}
          <div className="hidden lg:flex items-center px-2 pb-4 mb-3 border-b border-white/10">
            {userRole === "admin" ? (
              <span className="w-full inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-parchment-50 bg-white/[0.06] border border-white/10 px-3 py-2 rounded-xl">
                <Shield size={13} className="shrink-0 text-copper-400" aria-hidden="true" />
                Admin Console
              </span>
            ) : (
              <span className="w-full inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-parchment-200 bg-white/[0.06] border border-white/10 px-3 py-2 rounded-xl">
                <Shield size={13} className="shrink-0 text-copper-400" aria-hidden="true" />
                Organizer Studio
              </span>
            )}
          </div>

          {/* Desktop Navigation (all items) */}
          <nav className="hidden lg:flex space-y-1 flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isItemActive(item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors duration-200 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400 ${
                    isActive
                      ? "bg-gradient-to-r from-copper-600 to-copper-500 text-white font-semibold shadow-sm"
                      : "text-parchment-200/75 hover:text-white hover:bg-white/[0.06]"
                  }`}
                  title={item.label}
                >
                  <Icon
                    size={17}
                    aria-hidden="true"
                    className={`shrink-0 transition-colors duration-200 ${
                      isActive
                        ? "text-white"
                        : "text-parchment-300/60 group-hover:text-parchment-50"
                    }`}
                    strokeWidth={isActive ? 2.25 : 1.9}
                  />
                  <span className="whitespace-nowrap overflow-hidden text-ellipsis">
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </nav>

          {/* Mobile Bottom Tab Bar (max 5 slots: 4 primary + More drawer) */}
          <nav className="flex lg:hidden flex-row items-center w-full">
            {mobilePrimaryItems.map((item) => {
              const Icon = item.icon;
              const isActive = isItemActive(item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative flex items-center justify-center rounded-xl transition-colors duration-150 ${
                    isActive
                      ? "bg-copper-600/20 text-copper-400 font-semibold"
                      : "text-parchment-200/70 hover:text-white"
                  }`}
                  title={item.label}
                >
                  <Icon
                    size={18}
                    aria-hidden="true"
                    strokeWidth={isActive ? 2.3 : 1.9}
                  />
                  <span className="text-[10px] font-semibold tracking-tight mt-0.5 truncate leading-none">
                    {item.shortLabel}
                  </span>
                </Link>
              );
            })}

            {needsMoreDrawer && (
              <button
                type="button"
                data-compact
                onClick={() => setMoreOpen((prev) => !prev)}
                aria-haspopup="dialog"
                aria-expanded={moreOpen}
                aria-label="More workspace sections"
                className={`relative flex items-center justify-center rounded-xl transition-colors duration-150 ${
                  moreOpen || isOverflowActive
                    ? "bg-copper-600/20 text-copper-400 font-semibold"
                    : "text-parchment-200/70 hover:text-white"
                }`}
              >
                <MoreHorizontal size={18} aria-hidden="true" strokeWidth={2.2} />
                <span className="text-[10px] font-semibold tracking-tight mt-0.5 truncate leading-none">
                  More
                </span>
              </button>
            )}
          </nav>
        </div>
      </aside>

      {/* Mobile Overflow Bottom Sheet Drawer */}
      {mounted &&
        moreOpen &&
        needsMoreDrawer &&
        createPortal(
          <div
            className="lg:hidden fixed inset-0 z-[105] bg-espresso-950/60 backdrop-blur-sm flex items-end overscroll-contain"
            onClick={(e) => {
              if (e.target === e.currentTarget) setMoreOpen(false);
            }}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="More navigation sections"
              className="w-full rounded-t-2xl bg-espresso-900 text-parchment-50 border-t border-white/10 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shadow-2xl animate-in fade-in"
            >
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-white/10">
                <span className="text-xs font-bold uppercase tracking-wider text-parchment-200/80">
                  {userRole === "admin" ? "Admin Console" : "Organizer Studio"}
                </span>
                <button
                  type="button"
                  data-compact
                  onClick={() => setMoreOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-1.5 rounded-lg text-parchment-200/70 hover:text-white hover:bg-white/10 transition-colors"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {mobileOverflowItems.map((item) => {
                  const Icon = item.icon;
                  const isActive = isItemActive(item);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMoreOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-copper-600 text-white font-semibold"
                          : "bg-white/[0.05] text-parchment-100 hover:bg-white/10"
                      }`}
                    >
                      <Icon size={18} aria-hidden="true" className="shrink-0" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
