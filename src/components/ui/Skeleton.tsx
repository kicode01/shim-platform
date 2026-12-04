import React from "react";

export function Skeleton({
  className = "",
  dark = false,
}: {
  className?: string;
  dark?: boolean;
}) {
  return (
    <div
      aria-hidden="true"
      className={`rounded-lg ${dark ? "shim-shimmer-dark" : "shim-shimmer"} ${className}`}
    />
  );
}

/** Shared warm-parchment table page skeleton (Credentials, Audit, Users, Support). */
export function TablePageSkeleton({
  pillCount = 4,
  rows = 7,
  withBanner = false,
}: {
  pillCount?: number;
  rows?: number;
  withBanner?: boolean;
}) {
  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden bg-parchment-50">
      <div className="flex items-center justify-between gap-4 mb-5 shrink-0">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-[3px] h-7 rounded-full bg-copper-600/40" />
            <Skeleton className="h-8 w-44 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-72 ml-3" />
        </div>
        <Skeleton className="h-9 w-36 rounded-xl hidden sm:block" />
      </div>

      <div className="flex-1 bg-white border border-espresso-900/10 rounded-2xl shim-surface overflow-hidden flex flex-col min-h-0">
        {withBanner && (
          <div className="px-5 py-3 border-b border-espresso-900/10 bg-parchment-50 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-7 w-7 rounded-lg" />
              <Skeleton className="h-4 w-48" />
            </div>
            <Skeleton className="h-7 w-24 rounded-xl" />
          </div>
        )}

        <div className="p-4 sm:p-5 border-b border-espresso-900/10 flex flex-wrap items-center justify-between gap-3 bg-parchment-50/60">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: pillCount }).map((_, idx) => (
              <Skeleton key={idx} className="h-8 w-20 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-9 w-full sm:w-64 rounded-xl" />
        </div>

        <div className="px-5 py-3 border-b border-espresso-900/10 bg-parchment-50 hidden lg:grid grid-cols-12 gap-4">
          <Skeleton className="h-3 col-span-3" />
          <Skeleton className="h-3 col-span-2" />
          <Skeleton className="h-3 col-span-3" />
          <Skeleton className="h-3 col-span-2" />
          <Skeleton className="h-3 col-span-2" />
        </div>

        <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-hidden">
          {Array.from({ length: rows }).map((_, i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-4 py-3 border-b border-espresso-900/5 last:border-b-0"
            >
              <div className="space-y-1.5 flex-1 max-w-xs">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full hidden sm:block" />
              <Skeleton className="h-4 w-28 hidden md:block" />
              <Skeleton className="h-8 w-20 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Overview dashboard warm shimmer skeleton. */
export function DashboardOverviewSkeleton() {
  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden bg-parchment-50">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-5 shrink-0">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-[3px] h-7 rounded-full bg-copper-600/40" />
            <Skeleton className="h-8 w-36 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-64 ml-3" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-32 rounded-xl" />
          <Skeleton className="h-9 w-28 rounded-xl" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>

      {/* KPI ribbon */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-5 shrink-0">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="bg-white border border-espresso-900/10 rounded-2xl p-4 space-y-3 shim-surface"
          >
            <Skeleton className="h-3.5 w-20" />
            <Skeleton className="h-7 w-16" />
            <Skeleton className="h-3 w-14" />
          </div>
        ))}
      </div>

      {/* Chart + Events split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 flex-1 min-h-0">
        <div className="lg:col-span-8 bg-white border border-espresso-900/10 rounded-2xl p-5 flex flex-col gap-4 shim-surface">
          <div className="flex items-center justify-between">
            <div className="space-y-1.5">
              <Skeleton className="h-5 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
            <Skeleton className="h-7 w-24 rounded-lg" />
          </div>
          <Skeleton className="flex-1 w-full rounded-xl min-h-[220px]" />
        </div>
        <div className="lg:col-span-4 bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-4 shim-surface">
          <div className="flex items-center justify-between">
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-16" />
          </div>
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5 pb-3 border-b border-espresso-900/5 last:border-b-0">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-28" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Events two-column skeleton. */
export function EventsPageSkeleton() {
  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden bg-parchment-50">
      <div className="space-y-2 mb-5 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-[3px] h-7 rounded-full bg-copper-600/40" />
          <Skeleton className="h-8 w-28 rounded-xl" />
        </div>
        <Skeleton className="h-4 w-64 ml-3" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-0">
        <div className="xl:col-span-2 bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-4 shim-surface">
          <div className="flex items-center justify-between pb-3 border-b border-espresso-900/10">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-9 w-56 rounded-xl" />
          </div>
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="flex items-center justify-between py-2.5 border-b border-espresso-900/5">
              <div className="space-y-1.5">
                <Skeleton className="h-4 w-44" />
                <Skeleton className="h-3 w-32" />
              </div>
              <Skeleton className="h-7 w-24 rounded-lg" />
            </div>
          ))}
        </div>
        <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-4 shim-surface hidden xl:flex flex-col">
          <Skeleton className="h-5 w-36" />
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-10 w-full rounded-xl" />
            </div>
          ))}
          <Skeleton className="h-10 w-full rounded-xl mt-auto" />
        </div>
      </div>
    </div>
  );
}

/** Templates 3-column card grid skeleton. */
export function TemplatesPageSkeleton() {
  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden bg-parchment-50">
      <div className="flex items-center justify-between gap-4 mb-6 shrink-0">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-[3px] h-7 rounded-full bg-copper-600/40" />
            <Skeleton className="h-8 w-36 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-56 ml-3" />
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton className="h-9 w-52 rounded-xl hidden sm:block" />
          <Skeleton className="h-9 w-24 rounded-xl" />
        </div>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-white border border-espresso-900/10 rounded-2xl overflow-hidden shim-surface">
            <div className="p-5 bg-parchment-50 border-b border-espresso-900/10">
              <Skeleton className="w-full aspect-[1.414/1] rounded-lg" />
            </div>
            <div className="p-4 space-y-2">
              <Skeleton className="h-5 w-44" />
              <Skeleton className="h-3.5 w-56" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/** Issue Studio two-column skeleton. */
export function IssuePageSkeleton() {
  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden bg-parchment-50">
      <div className="flex items-center justify-between gap-4 mb-5 shrink-0">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="w-[3px] h-7 rounded-full bg-copper-600/40" />
            <Skeleton className="h-8 w-24 rounded-xl" />
          </div>
          <Skeleton className="h-4 w-56 ml-3" />
        </div>
        <Skeleton className="h-10 w-44 rounded-xl" />
      </div>
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 flex-1 min-h-0">
        <div className="space-y-5">
          <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-3 shim-surface">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <div className="flex gap-3">
              <Skeleton className="h-9 flex-1 rounded-xl" />
              <Skeleton className="h-9 flex-1 rounded-xl" />
            </div>
          </div>
          <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-4 shim-surface">
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
            <Skeleton className="h-10 w-full rounded-xl" />
          </div>
        </div>
        <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 flex flex-col gap-4 shim-surface">
          <div className="flex items-center justify-between pb-3 border-b border-espresso-900/10">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-6 w-24 rounded-full" />
          </div>
          <Skeleton className="w-full aspect-[1.414/1] rounded-xl my-auto" />
        </div>
      </div>
    </div>
  );
}

/** Attendee Wallet warm shimmer skeleton. */
export function WalletPageSkeleton() {
  return (
    <div className="flex-1 w-full bg-parchment-50">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-6 sm:py-8 space-y-6">
        <div className="bg-white border border-espresso-900/10 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shim-surface">
          <div className="flex items-center gap-4">
            <Skeleton className="w-16 h-16 rounded-2xl shrink-0" />
            <div className="space-y-2">
              <Skeleton className="h-6 w-44" />
              <Skeleton className="h-3.5 w-36" />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Skeleton className="h-10 w-36 rounded-xl" />
            <Skeleton className="h-10 w-24 rounded-xl" />
            <Skeleton className="h-10 w-20 rounded-xl" />
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="bg-white border border-espresso-900/10 rounded-2xl p-5 space-y-3 shim-surface">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-8 w-8 rounded-xl" />
              </div>
              <Skeleton className="h-8 w-12" />
            </div>
          ))}
        </div>

        <div className="bg-white border border-espresso-900/10 rounded-2xl overflow-hidden shim-surface">
          <div className="p-6 border-b border-espresso-900/10 bg-parchment-50/70 space-y-4">
            <Skeleton className="h-6 w-36" />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Skeleton className="h-9 w-64 rounded-xl" />
              <Skeleton className="h-9 w-56 rounded-xl" />
            </div>
          </div>
          <div className="p-5 space-y-4">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between gap-4 py-2">
                <div className="flex items-center gap-3.5">
                  <Skeleton className="w-11 h-11 rounded-xl shrink-0" />
                  <div className="space-y-2">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                </div>
                <div className="hidden sm:flex items-center gap-2">
                  <Skeleton className="h-9 w-20 rounded-xl" />
                  <Skeleton className="h-9 w-24 rounded-xl" />
                  <Skeleton className="h-9 w-20 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
