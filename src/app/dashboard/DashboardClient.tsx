"use client";
import { useState, useRef } from "react";
import { getEffectiveCertificateStatus } from "@/lib/security";
import { canAccessDashboardPage } from "@/lib/permissions";

import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { 
  Award, 
  ShieldCheck, 
  ShieldAlert, 
  FileSpreadsheet, 
  Plus, 
  Stamp,
  Calendar,
  ArrowRight,
  Activity,
  Files,
  BadgeCheck,
  XOctagon,
  TrendingUp,
  TrendingDown,
  ChevronDown,
  Users
} from "lucide-react";

interface EventItem {
  id: string;
  name: string;
  date: string | null;
  attendeeCount: number;
  credentialCount: number;
  organizerName?: string | null;
}

interface AdminMetrics {
  pendingSupportCount: number;
  activeOrganizerCount: number;
  totalMemberCount: number;
}

interface StatsData {
  totalCertificates: number;
  validCertificates: number;
  revokedCertificates: number;
  expiredCertificates?: number;
  totalTemplates: number;
  validationRate: number;
  totalVerifications: number;
  totalClaimed: number;
  chartData?: any[];
}

/* Mobile-only swipe carousel pages. The ids match the panel anchors below and
   are used purely to drive the segmented control; desktop renders all three at
   once and never reads this list. */
const MOBILE_TABS = [
  { id: "data", label: "Data" },
  { id: "issuance", label: "Issuance" },
  { id: "events", label: "Events" },
] as const;

type MobileTab = (typeof MOBILE_TABS)[number]["id"];

export default function DashboardClient({
  initialEvents,
  initialStats,
  allCertificates = [],
  allVerifications = [],
  isAdmin = false,
  userRole,
  allowedPages,
  adminMetrics,
}: {
  initialEvents: EventItem[];
  initialStats: StatsData;
  allCertificates?: { issueDate: string | Date; status: string; validityDate?: string | Date | null; isClaimed: boolean }[];
  allVerifications?: { createdAt?: string | Date; timestamp?: string | Date }[];
  isAdmin?: boolean;
  userRole?: string;
  allowedPages?: string[];
  adminMetrics?: AdminMetrics;
}) {
  const [timeframe, setTimeframe] = useState("30d");
  const effectiveRole = userRole ?? (isAdmin ? "admin" : "organizer");
  const canTemplates = canAccessDashboardPage(effectiveRole, allowedPages, "templates");
  const canIssue = canAccessDashboardPage(effectiveRole, allowedPages, "issue");
  const canEvents = canAccessDashboardPage(effectiveRole, allowedPages, "events");

  /* Mobile swipe carousel. The panels live in one horizontal snap scroller
     (`.mob-panels`); these refs/state keep the segmented control in sync with
     whatever page is currently snapped into view. On desktop the scroller is
     `display: contents` (no box, no scroll), so `clientWidth` is 0 and both
     handlers bail out immediately — nothing to sync, nothing to break. */
  const [mobileTab, setMobileTab] = useState<MobileTab>("data");
  const panelsRef = useRef<HTMLDivElement>(null);

  const goToTab = (index: number) => {
    setMobileTab(MOBILE_TABS[index].id);
    const el = panelsRef.current;
    // Each slide is exactly one viewport wide, so the offset is index * width.
    if (el) el.scrollTo({ left: index * el.clientWidth, behavior: "smooth" });
  };

  const handlePanelsScroll = () => {
    const el = panelsRef.current;
    if (!el) return;
    const width = el.clientWidth;
    if (!width) return; // desktop: not a scroller
    const index = Math.max(0, Math.min(MOBILE_TABS.length - 1, Math.round(el.scrollLeft / width)));
    const id = MOBILE_TABS[index].id;
    setMobileTab((prev) => (prev === id ? prev : id));
  };

  // Helper to get date boundaries for a timeframe
  const getTimeframeDates = (tf: string) => {
    const now = new Date();
    const startDate = new Date();
    const prevStartDate = new Date();
    
    if (tf === "7d") {
      startDate.setDate(now.getDate() - 7);
      prevStartDate.setDate(now.getDate() - 14);
    } else if (tf === "30d") {
      startDate.setDate(now.getDate() - 30);
      prevStartDate.setDate(now.getDate() - 60);
    } else if (tf === "12m") {
      startDate.setFullYear(now.getFullYear() - 1);
      prevStartDate.setFullYear(now.getFullYear() - 2);
    } else {
      return { start: new Date(0), prevStart: new Date(0) }; // All time
    }
    return { start: startDate, prevStart: prevStartDate };
  };

  // Helper to calculate percentage change
  const calcTrend = (current: number, previous: number) => {
    if (previous === 0) return current > 0 ? "+100%" : "0%";
    const pct = ((current - previous) / previous) * 100;
    return `${pct > 0 ? '+' : ''}${pct.toFixed(1)}%`;
  };

  const { start, prevStart } = getTimeframeDates(timeframe);

  // Aggregate current period
  const currentCerts = allCertificates.filter(c => new Date(c.issueDate) >= start);
  const currentVerifs = allVerifications.filter((v) => {
    const raw = v.createdAt ?? v.timestamp;
    return raw ? new Date(raw) >= start : false;
  });

  const currentValid = currentCerts.filter(c => getEffectiveCertificateStatus(c) === "valid").length;
  const currentRevoked = currentCerts.filter(c => getEffectiveCertificateStatus(c) === "revoked").length;
  const currentExpired = currentCerts.filter(c => getEffectiveCertificateStatus(c) === "expired").length;
  const currentClaimed = currentCerts.filter(c => c.isClaimed).length;
  const currentValidationRate = currentCerts.length > 0 ? Math.round((currentValid / currentCerts.length) * 100) : 0;

  // Aggregate previous period for trends
  const prevCerts = allCertificates.filter(c => {
    const d = new Date(c.issueDate);
    return d >= prevStart && d < start;
  });
  const prevVerifs = allVerifications.filter((v) => {
    const raw = v.createdAt ?? v.timestamp;
    if (!raw) return false;
    const d = new Date(raw);
    return d >= prevStart && d < start;
  });

  const prevValid = prevCerts.filter(c => getEffectiveCertificateStatus(c) === "valid").length;
  const prevRevoked = prevCerts.filter(c => getEffectiveCertificateStatus(c) === "revoked").length;
  const prevClaimed = prevCerts.filter(c => c.isClaimed).length;
  const prevValidationRate = prevCerts.length > 0 ? Math.round((prevValid / prevCerts.length) * 100) : 0;

  // Build timeframe-reactive issuance chart buckets
  const filteredChartData = (() => {
    if (timeframe === "all") {
      return initialStats.chartData || [];
    }
    const now = new Date();
    if (timeframe === "7d") {
      const buckets: { name: string; issued: number }[] = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const count = currentCerts.filter((c) => {
          const cd = new Date(c.issueDate);
          return `${cd.getFullYear()}-${cd.getMonth()}-${cd.getDate()}` === key;
        }).length;
        buckets.push({ name: label, issued: count });
      }
      return buckets;
    }
    if (timeframe === "30d") {
      const buckets: { name: string; issued: number }[] = [];
      for (let i = 5; i >= 0; i--) {
        const endD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i * 5 + 1);
        const startD = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (i + 1) * 5 + 1);
        const label = startD.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const count = currentCerts.filter((c) => {
          const cd = new Date(c.issueDate);
          return cd >= startD && cd < endD;
        }).length;
        buckets.push({ name: label, issued: count });
      }
      return buckets;
    }
    // 12m: last 12 monthly buckets
    const buckets: { name: string; issued: number }[] = [];
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      const count = currentCerts.filter((c) => {
        const cd = new Date(c.issueDate);
        return cd.getFullYear() === d.getFullYear() && cd.getMonth() === d.getMonth();
      }).length;
      buckets.push({ name: label, issued: count });
    }
    return buckets;
  })();

  const hasChartVolume = filteredChartData.some((pt) => pt.issued > 0);

  // Build final stats object
  const currentStats = timeframe === "all" ? {
    ...initialStats,
    expiredCertificates: initialStats.expiredCertificates ?? currentExpired,
  } : {
    ...initialStats,
    totalCertificates: currentCerts.length,
    validCertificates: currentValid,
    revokedCertificates: currentRevoked,
    expiredCertificates: currentExpired,
    totalClaimed: currentClaimed,
    totalVerifications: currentVerifs.length,
    validationRate: currentValidationRate,
  };

  const trends = {
    total: calcTrend(currentCerts.length, prevCerts.length),
    valid: calcTrend(currentValid, prevValid),
    revoked: (currentRevoked - prevRevoked).toString(), // Absolute delta for revoked
    claimed: calcTrend(currentClaimed, prevClaimed),
    verifs: calcTrend(currentVerifs.length, prevVerifs.length),
    rate: calcTrend(currentValidationRate, prevValidationRate),
  };

  const getTrendLabel = () => {
    switch (timeframe) {
      case "7d": return "vs last week";
      case "30d": return "vs last month";
      case "12m": return "vs last year";
      default: return "all time";
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-full">
      {/* No `overflow-y-auto` on the wrapper above: the root
          <main data-app-scroll> in layout.tsx owns scrolling app-wide. Nesting
          a scroller here produced a second, unstyled native scrollbar stacked
          beside the themed one. */}
      
      {/* Dashboard Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 mb-4 sm:mb-6 shrink-0">
        <div>
          <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight mb-1">Overview</h1>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3">
            {isAdmin ? "Platform-wide governance, credentials, and organizer activity" : "Credentials, events, and templates"}
          </p>
        </div>
        
        <div className="mob-dash-actions flex items-center gap-3">
          <div className="relative">
            <Select
              ariaLabel="Filter overview timeframe"
              value={timeframe}
              onChange={setTimeframe}
              options={[
                { value: "30d", label: "Last 30 days" },
                { value: "7d", label: "Last 7 days" },
                { value: "12m", label: "Last 12 months" },
                { value: "all", label: "All time" }
              ]}
              className="w-[144px]"
              dropdownClassName="min-w-[144px]"
            />
          </div>
          
          {(canTemplates || canIssue) && (
            <div className="w-px h-6 bg-espresso-900/10 mx-1"></div>
          )}

          {canTemplates && (
            <Link
              href="/dashboard/templates"
              aria-label="Templates"
              title="Templates"
              className="flex items-center gap-2 bg-white text-ink-700 hover:text-ink-900 px-4 py-2 rounded-xl font-medium text-sm transition-[background-color,color,transform] duration-150 active:scale-[0.97] shadow-sm border border-espresso-900/15 hover:bg-parchment-100 h-9"
            >
              <Stamp size={15} strokeWidth={2.2} aria-hidden="true" className="text-copper-600" />
              <span className="hidden sm:inline">Templates</span>
            </Link>
          )}
          {canIssue && (
            <Link href="/dashboard/generate" className="flex items-center gap-2 bg-copper-600 text-white hover:bg-copper-700 px-4 py-2 rounded-xl font-semibold text-sm transition-[background-color,transform] duration-150 shadow-sm active:scale-[0.97] h-9">
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Issue</span>
            </Link>
          )}
        </div>
      </div>

      {isAdmin && adminMetrics && (
        <div className="mb-5 rounded-2xl border border-espresso-900/10 bg-white px-4 py-3 shrink-0 flex flex-wrap items-center justify-between gap-3 shim-surface">
          <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-ink-600">
            <span className="inline-flex items-center gap-1.5 font-bold text-copper-700 uppercase tracking-wider text-[11px] bg-copper-50 border border-copper-100 px-2.5 py-1 rounded-lg">
              Admin Controls
            </span>
            <span>
              <strong className="text-ink-900 tabular-nums">{adminMetrics.activeOrganizerCount}</strong> active organizers
            </span>
            <span className="text-parchment-300" aria-hidden="true">·</span>
            <span>
              <strong className="text-ink-900 tabular-nums">{adminMetrics.totalMemberCount}</strong> attendees
            </span>
            <span className="text-parchment-300" aria-hidden="true">·</span>
            <span>
              <strong className={adminMetrics.pendingSupportCount > 0 ? "text-amber-700 tabular-nums" : "text-ink-900 tabular-nums"}>
                {adminMetrics.pendingSupportCount}
              </strong>{" "}
              pending support tickets
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/dashboard/users"
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-parchment-100 border border-espresso-900/15 text-xs font-semibold text-ink-900 transition-[background-color,transform] duration-150 active:scale-[0.97] shadow-sm"
            >
              Manage Users &amp; Pages
            </Link>
            <Link
              href="/dashboard/support"
              className="px-3 py-1.5 rounded-xl bg-espresso-900 hover:bg-espresso-800 text-xs font-semibold text-parchment-50 transition-[background-color,transform] duration-150 active:scale-[0.97] shadow-sm"
            >
              Support Queue
            </Link>
          </div>
        </div>
      )}

      {!isAdmin && initialStats.totalCertificates === 0 && initialEvents.length === 0 && (
        <div className="mb-5 rounded-2xl border border-copper-500/25 bg-white p-5 shrink-0 shim-surface">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold text-ink-900">Quick Start: Issue your first credential</h2>
              <p className="text-xs text-ink-600 mt-0.5">Follow these three steps to launch your event credentialing workflow.</p>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <Link
              href="/dashboard/events"
              className="p-3.5 rounded-xl border border-espresso-900/10 bg-parchment-50 hover:border-copper-500/40 hover:bg-copper-50/40 transition-colors flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-copper-600 text-white text-xs font-bold flex items-center justify-center shrink-0">1</span>
              <div>
                <div className="text-sm font-semibold text-ink-900">Create an Event</div>
                <div className="text-xs text-ink-600 mt-0.5">Set event date, default role, and check-in QR kiosk.</div>
              </div>
            </Link>
            <Link
              href="/dashboard/templates/new"
              className="p-3.5 rounded-xl border border-espresso-900/10 bg-parchment-50 hover:border-copper-500/40 hover:bg-copper-50/40 transition-colors flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-copper-600 text-white text-xs font-bold flex items-center justify-center shrink-0">2</span>
              <div>
                <div className="text-sm font-semibold text-ink-900">Design a Template</div>
                <div className="text-xs text-ink-600 mt-0.5">Customize your layout, fonts, and verification QR seal.</div>
              </div>
            </Link>
            <Link
              href="/dashboard/generate"
              className="p-3.5 rounded-xl border border-espresso-900/10 bg-parchment-50 hover:border-copper-500/40 hover:bg-copper-50/40 transition-colors flex items-start gap-3"
            >
              <span className="w-6 h-6 rounded-full bg-copper-600 text-white text-xs font-bold flex items-center justify-center shrink-0">3</span>
              <div>
                <div className="text-sm font-semibold text-ink-900">Issue Credentials</div>
                <div className="text-xs text-ink-600 mt-0.5">Mint single certificates or batch upload CSV / JSON.</div>
              </div>
            </Link>
          </div>
        </div>
      )}

      {/* Mobile-only segmented control for the swipeable panels below. It reads
          as tabs and also acts as the page indicator: tapping scrolls the
          carousel, and swiping the carousel updates the active tab (see
          `handlePanelsScroll`). `lg:hidden` + the mobile-only CSS layer keep
          desktop exactly as it was. */}
      <div className="mob-panel-tabs lg:hidden" role="tablist" aria-label="Overview sections">
        {MOBILE_TABS.map((tab, i) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={mobileTab === tab.id}
            data-active={mobileTab === tab.id}
            onClick={() => goToTab(i)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* `.mob-panels` is `display: contents` on desktop, so this wrapper
          contributes NO box and the desktop layout is unchanged. On mobile it
          becomes the horizontal snap carousel, and the inner grid also goes
          `display: contents` so its two cards join the stat ribbon as sibling
          slides — three pages, no reparenting of the originals. */}
      <div className="mob-panels" ref={panelsRef} onScroll={handlePanelsScroll}>
      {/* Key Metrics Ribbon */}
      <div id="mob-panel-stats" className="mob-panel mob-stat-row bg-espresso-900/10 border border-espresso-900/10 rounded-2xl shim-surface mb-6 shrink-0 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-[1px] overflow-hidden">
        {[
          {
            label: "Total Issued",
            value: currentStats.totalCertificates,
            Icon: Files,
            iconColor: "text-copper-600",
            trend: trends.total,
            trendLabel: getTrendLabel(),
            isPositive: !trends.total.startsWith("-"),
            arrowUp: !trends.total.startsWith("-"),
          },
          {
            label: "Valid & Active",
            value: currentStats.validCertificates,
            Icon: ShieldCheck,
            iconColor: "text-emerald-600",
            trend: trends.valid,
            trendLabel: getTrendLabel(),
            isPositive: !trends.valid.startsWith("-"),
            arrowUp: !trends.valid.startsWith("-"),
            subtext: (currentStats.expiredCertificates ?? 0) > 0
              ? `${(currentStats.expiredCertificates ?? 0).toLocaleString()} expired`
              : undefined,
          },
          {
            label: "Verifications",
            value: currentStats.totalVerifications,
            Icon: BadgeCheck,
            iconColor: "text-copper-500",
            trend: trends.verifs,
            trendLabel: getTrendLabel(),
            isPositive: !trends.verifs.startsWith("-"),
            arrowUp: !trends.verifs.startsWith("-"),
          },
          {
            label: "Revoked",
            value: currentStats.revokedCertificates,
            Icon: XOctagon,
            iconColor: "text-red-600",
            trend: trends.revoked.startsWith("-") ? trends.revoked : `+${trends.revoked}`,
            trendLabel: getTrendLabel(),
            isPositive: trends.revoked.startsWith("-") || trends.revoked === "0",
            arrowUp: !trends.revoked.startsWith("-") && trends.revoked !== "0",
          },
          {
            label: "Total Claimed",
            value: currentStats.totalClaimed,
            Icon: Award,
            iconColor: "text-copper-600",
            trend: trends.claimed,
            trendLabel: getTrendLabel(),
            isPositive: !trends.claimed.startsWith("-"),
            arrowUp: !trends.claimed.startsWith("-"),
          },
          {
            label: "Validation Rate",
            value: `${currentStats.validationRate}%`,
            Icon: Activity,
            iconColor: "text-emerald-600",
            trend: trends.rate,
            trendLabel: getTrendLabel(),
            isPositive: !trends.rate.startsWith("-"),
            arrowUp: !trends.rate.startsWith("-"),
          },
        ].map((stat, idx) => {
          const Icon = stat.Icon;
          return (
          <div key={idx} className="relative p-5 bg-white flex flex-col justify-start hover:bg-parchment-50 transition-colors overflow-hidden group">
            <div className={`absolute -right-2 -bottom-3 opacity-[0.11] group-hover:opacity-[0.16] transition-opacity ${stat.iconColor} pointer-events-none`} aria-hidden="true">
              <Icon size={68} strokeWidth={1.75} />
            </div>

            <div className="flex items-center mb-1.5 relative z-10">
              <div className="text-xs font-semibold text-ink-600">{stat.label}</div>
            </div>
            <div className="text-3xl font-bold text-ink-900 tracking-tight tabular-nums relative z-10">
              {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
            </div>
            {stat.subtext && (
              <div className="text-[11px] font-medium text-amber-700 mt-1 relative z-10 tabular-nums">
                {stat.subtext}
              </div>
            )}
            {stat.trend !== "0%" && stat.trend !== "+0%" && stat.trend !== "0.0%" && stat.trend !== "+0.0%" && stat.trend !== "0" && stat.trend !== "+0" && (
              <div className="flex items-center gap-1 text-xs mt-1.5 relative z-10 tabular-nums">
                <span className={`inline-flex items-center gap-0.5 font-semibold ${stat.isPositive ? 'text-emerald-700' : 'text-copper-700'}`}>
                  {stat.arrowUp ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
                  {stat.trend}
                </span>
              </div>
            )}
          </div>
        )})}
      </div>

      {/* Main Grid: Recent Events & Charts */}
      <div className="mob-panels-grid grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-[420px] shrink-0">
        
        {/* Left Col: Analytics Chart */}
        <div id="mob-panel-issuance" className="mob-panel xl:col-span-2 bg-white border border-espresso-900/10 rounded-2xl shim-surface flex flex-col h-full min-h-[340px] overflow-hidden">
          <div className="px-6 py-5 border-b border-espresso-900/10 flex justify-between items-center bg-white shrink-0">
            <div>
              <h3 className="text-lg font-bold text-ink-900">
                Issuance
              </h3>
              <p className="text-xs font-medium text-ink-600 mt-0.5">Generation volume</p>
            </div>
            
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-copper-700 bg-copper-50 border border-copper-100 px-3 py-1 rounded-lg shrink-0">
              {timeframe === "7d" ? "Last 7 days" : timeframe === "30d" ? "Last 30 days" : timeframe === "12m" ? "Last 12 months" : "All time"}
            </span>
          </div>
          
          <div className="p-6 flex-1 w-full flex flex-col min-h-[250px]">
            {filteredChartData.length > 0 && hasChartVolume ? (
              <div className="flex-1 w-full min-h-0 relative">
                <ResponsiveContainer width="100%" height="100%" className="absolute inset-0">
                  <AreaChart data={filteredChartData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                    <defs>
                      <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#B55228" stopOpacity={0.22}/>
                        <stop offset="95%" stopColor="#B55228" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EAE2DA" />
                    <XAxis dataKey="name" axisLine={{stroke: '#EAE2DA', strokeWidth: 1}} tickLine={false} tick={{ fontSize: 12, fill: "#8F837B", fontWeight: 500 }} dy={10} />
                    <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: "#8F837B", fontWeight: 500 }} />
                    <Tooltip 
                      contentStyle={{ 
                        fontSize: "13px", 
                        borderRadius: "10px", 
                        border: "1px solid rgba(28, 22, 19, 0.12)",
                        fontWeight: "500",
                        boxShadow: "0 10px 20px -4px rgba(26, 21, 18, 0.08)",
                        color: "#1A1512"
                      }} 
                    />
                    <Area type="monotone" dataKey="issued" stroke="#B55228" strokeWidth={2.25} fillOpacity={1} fill="url(#chartGradient)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-ink-400 min-h-[150px] gap-2">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mb-1 text-parchment-300" aria-hidden="true">
                  <polyline points="2 20 8 10 14 14 22 4" />
                </svg>
                <span className="text-sm font-medium text-ink-600">No credentials issued in this period</span>
                {canIssue && (
                  <Link
                    href="/dashboard/generate"
                    className="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Issue first credential
                  </Link>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: Recent Events */}
        <div id="mob-panel-events" className="mob-panel xl:col-span-1 bg-white border border-espresso-900/10 rounded-2xl overflow-hidden shim-surface flex flex-col h-full min-h-[320px]">
          <div className="px-6 py-5 border-b border-espresso-900/10 flex justify-between items-center bg-white shrink-0">
            <h2 className="text-lg font-bold text-ink-900">Events</h2>
            {canEvents && (
              <Link href="/dashboard/events" className="mob-link text-sm font-semibold text-copper-600 hover:text-copper-700 flex items-center gap-1 transition-colors">
                View all <ArrowRight size={15} aria-hidden="true" />
              </Link>
            )}
          </div>

          <div className="mob-events-list flex-1 min-h-0 overflow-y-auto bg-parchment-50/60">
            {initialEvents.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full p-8 text-center">
                <div className="w-12 h-12 bg-white border border-espresso-900/10 rounded-xl flex items-center justify-center mb-4 shadow-sm">
                  <Calendar size={20} className="text-copper-600" aria-hidden="true" />
                </div>
                <h3 className="text-base font-bold text-ink-900 mb-1">No events found</h3>
                <p className="text-xs text-ink-600 font-medium mb-4">
                  Create your first event to start issuing credentials.
                </p>
                {canEvents && (
                  <Link
                    href="/dashboard/events"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold transition-colors"
                  >
                    <Plus size={14} aria-hidden="true" />
                    Create event
                  </Link>
                )}
              </div>
            ) : (
              <div className="divide-y divide-espresso-900/5">
                {initialEvents.map((event) => {
                  const content = (
                    <>
                      <div className="flex justify-between items-start mb-1">
                        <h4 className="font-semibold text-ink-900 text-sm group-hover:text-copper-700 transition-colors leading-tight line-clamp-1">{event.name}</h4>
                        <div suppressHydrationWarning className="text-[11px] font-medium text-ink-400 whitespace-nowrap ml-2 mt-0.5 tabular-nums">
                          {event.date ? new Date(event.date).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }) : "TBA"}
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-3 text-[11px] font-medium text-ink-600 mt-1 tabular-nums">
                        <div className="flex items-center gap-1">
                          <Users size={12} className="text-copper-500" aria-hidden="true" />
                          <span className="text-ink-900 font-bold">{event.attendeeCount}</span> attendees
                        </div>
                        <div className="w-[3px] h-[3px] rounded-full bg-parchment-300" aria-hidden="true" />
                        <div className="flex items-center gap-1">
                          <Stamp size={12} className="text-copper-500" aria-hidden="true" />
                          <span className="text-ink-900 font-bold">{event.credentialCount}</span> credentials
                        </div>
                      </div>
                    </>
                  );

                  return canEvents ? (
                    <Link
                      key={event.id}
                      href={`/dashboard/events/${event.id}`}
                      className="flex flex-col p-4 bg-white hover:bg-parchment-50 transition-colors group"
                    >
                      {content}
                    </Link>
                  ) : (
                    <div
                      key={event.id}
                      className="flex flex-col p-4 bg-white"
                    >
                      {content}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
