"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { MoreHorizontal, X } from "lucide-react";
import { canAccessDashboardPage, DashboardGateKey } from "@/lib/permissions";
import { BottomSheet } from "@/components/ui/Modal";
import { SPRING_SNAPPY } from "@/lib/motion";
import {
  AnimatedLayoutIcon,
  AnimatedBookIcon,
  AnimatedCalendarIcon,
  AnimatedAwardIcon,
  AnimatedFileTextIcon,
  AnimatedUsersIcon,
  AnimatedActivityIcon,
  AnimatedHelpIcon,
} from "@/components/ui/AnimatedIcons";

type SidebarIconComponent = React.ComponentType<{
  size?: number;
  className?: string;
  knockoutColor?: string;
}>;

interface NavItemConfig {
  gate: DashboardGateKey;
  href: string;
  label: string;
  shortLabel: string;
  icon: SidebarIconComponent;
  mobilePrimary?: boolean;
}

const ALL_NAV_ITEMS: NavItemConfig[] = [
  { gate: "overview", href: "/dashboard", label: "Overview", shortLabel: "Home", icon: AnimatedLayoutIcon, mobilePrimary: true },
  { gate: "credentials", href: "/dashboard/credentials", label: "Credentials", shortLabel: "Creds", icon: AnimatedBookIcon, mobilePrimary: true },
  { gate: "events", href: "/dashboard/events", label: "Events", shortLabel: "Events", icon: AnimatedCalendarIcon, mobilePrimary: true },
  { gate: "templates", href: "/dashboard/templates", label: "Templates", shortLabel: "Designs", icon: AnimatedAwardIcon },
  { gate: "issue", href: "/dashboard/generate", label: "Issue", shortLabel: "Issue", icon: AnimatedFileTextIcon, mobilePrimary: true },
  { gate: "admin-only", href: "/dashboard/users", label: "Users", shortLabel: "Users", icon: AnimatedUsersIcon },
  { gate: "audit", href: "/dashboard/audit", label: "Audit", shortLabel: "Audit", icon: AnimatedActivityIcon },
  { gate: "support", href: "/dashboard/support", label: "Support", shortLabel: "Support", icon: AnimatedHelpIcon },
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

  useEffect(() => {
    setMoreOpen(false);
  }, [pathname]);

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
        className={`mob-tabbar relative flex-shrink-0 border-white/10 bg-espresso-900 text-parchment-100 flex flex-col self-stretch z-40 transition-[width,opacity] duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] overflow-hidden ${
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

        <div className="relative z-10 p-3 py-4 lg:p-4 lg:py-5 flex-1 lg:flex-initial lg:sticky lg:top-0 min-w-[72px] lg:min-w-[216px]">
          {/* Desktop Navigation (spring active indicator) */}
          <nav className="hidden lg:flex space-y-1 flex-col">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = isItemActive(item);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`relative z-0 flex items-center gap-3 px-3 py-2.5 rounded-xl font-medium text-sm transition-colors duration-150 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400 active:scale-[0.98] ${
                    isActive
                      ? "text-white font-semibold"
                      : "text-parchment-200/75 hover:text-white hover:bg-white/[0.06]"
                  }`}
                  title={item.label}
                >
                  {isActive && (
                    <motion.span
                      layoutId="shim-sidebar-active"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-xl bg-gradient-to-r from-copper-600 to-copper-500 shadow-sm [box-shadow:0_2px_8px_rgba(181,82,40,0.28),inset_0_1px_0_rgba(255,255,255,0.16)]"
                    />
                  )}
                  <Icon
                    size={19}
                    knockoutColor={isActive ? "#B55228" : "#1C1613"}
                    className={`shrink-0 transition-colors duration-150 ${
                      isActive
                        ? "text-white"
                        : "text-parchment-300/65 group-hover:text-parchment-50"
                    }`}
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
                  className={`relative z-0 flex items-center justify-center rounded-xl transition-colors duration-150 ${
                    isActive
                      ? "text-copper-400 font-semibold"
                      : "text-parchment-200/70 hover:text-white"
                  }`}
                  title={item.label}
                >
                  {isActive && (
                    <motion.span
                      layoutId="shim-mobile-tab-active"
                      transition={SPRING_SNAPPY}
                      aria-hidden="true"
                      className="absolute inset-0 -z-10 rounded-xl bg-copper-600/20"
                    />
                  )}
                  <Icon
                    size={19}
                    knockoutColor="#1C1613"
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

      {/* Mobile Overflow Bottom Sheet Drawer (Smooth Spring Slide-Up/Down) */}
      {needsMoreDrawer && (
        <BottomSheet
          open={moreOpen}
          onClose={() => setMoreOpen(false)}
          ariaLabel="More navigation sections"
          panelClassName="lg:hidden w-full rounded-t-[24px] bg-espresso-900 text-parchment-50 border-t border-white/12 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shim-overlay-dark"
        >
          <div className="w-10 h-1 rounded-full bg-white/20 mx-auto mb-3" aria-hidden="true" />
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
                  className={`flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-colors active:scale-[0.98] ${
                    isActive
                      ? "bg-copper-600 text-white font-semibold"
                      : "bg-white/[0.05] text-parchment-100 hover:bg-white/10"
                  }`}
                >
                  <Icon size={19} knockoutColor={isActive ? "#B55228" : "#241D1A"} className="shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </BottomSheet>
      )}
    </>
  );
}
