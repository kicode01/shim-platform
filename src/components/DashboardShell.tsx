"use client";

import { usePathname } from "next/navigation";

/**
 * Coordinates the dashboard sidebar + main panel flex shell.
 * Overview (`/dashboard`) expands naturally so `<main data-app-scroll>` scrolls
 * cleanly on shorter or stacked desktop viewports, while workspace routes keep
 * their fixed viewport-height inner scrollers.
 */
export default function DashboardShell({
  sidebar,
  children,
}: {
  sidebar: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const allowPageScroll = pathname === "/dashboard";

  return (
    <div
      className={`flex flex-row bg-parchment-50 w-full ${
        allowPageScroll ? "min-h-full shrink-0" : "h-full overflow-hidden"
      }`}
    >
      {sidebar}
      <div
        className={`mob-tabbar-space flex-1 flex flex-col min-w-0 ${
          allowPageScroll ? "min-h-full" : "overflow-hidden"
        }`}
      >
        {children}
      </div>
    </div>
  );
}
