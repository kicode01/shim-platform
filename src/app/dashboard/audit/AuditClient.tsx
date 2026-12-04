"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, X, ExternalLink } from "lucide-react";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { formatAuditActor } from "@/lib/security";

type AuditLogType = {
  id: string;
  action: string;
  details: string | null;
  ipAddress: string | null;
  createdAt: string;
  certificate: {
    id: string;
    recipientName: string;
    recipientEmail: string | null;
    issuerName?: string | null;
    event: {
      name: string;
    };
  } | null;
};

const PAGE_SIZE = 50;

export default function AuditClient({ initialLogs }: { initialLogs: AuditLogType[] }) {
  const [filter, setFilter] = useState("All");
  const [searchTerm, setSearchTerm] = useState("");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filters = ["All", "Issuance", "Verification", "Claims", "Revocations", "Archived"];

  const handleFilterChange = (next: string) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  const getActionText = (action: string) => {
    switch (action) {
      case "ISSUED":
        return "Issued";
      case "VERIFIED":
        return "Verification Scan";
      case "CLAIMED":
        return "Claimed";
      case "REVOKED":
        return "Revoked";
      case "RESTORED":
        return "Restored";
      case "ARCHIVED":
        return "Trashed";
      default:
        return action;
    }
  };

  const getActionBadgeClass = (action: string) => {
    switch (action) {
      case "ISSUED":
        return "bg-copper-50 text-copper-700 border-copper-200/80";
      case "VERIFIED":
      case "CLAIMED":
      case "RESTORED":
        return "bg-emerald-50 text-emerald-800 border-emerald-200/80";
      case "REVOKED":
        return "bg-red-50 text-red-700 border-red-200/80";
      case "ARCHIVED":
        return "bg-amber-50 text-amber-800 border-amber-200/80";
      default:
        return "bg-parchment-100 text-ink-700 border-espresso-900/10";
    }
  };

  const getActionDotClass = (action: string) => {
    switch (action) {
      case "ISSUED":
        return "bg-copper-600";
      case "VERIFIED":
      case "CLAIMED":
      case "RESTORED":
        return "bg-emerald-500";
      case "REVOKED":
        return "bg-red-500";
      case "ARCHIVED":
        return "bg-amber-500";
      default:
        return "bg-ink-400";
    }
  };

  const getActorText = (log: AuditLogType) =>
    formatAuditActor({
      action: log.action,
      ipAddress: log.ipAddress,
      issuerName: log.certificate?.issuerName,
      details: log.details,
    });

  const filteredLogs = initialLogs.filter((log) => {
    if (filter === "Issuance" && log.action !== "ISSUED") return false;
    if (filter === "Verification" && log.action !== "VERIFIED") return false;
    if (filter === "Claims" && log.action !== "CLAIMED") return false;
    if (filter === "Revocations" && log.action !== "REVOKED" && log.action !== "RESTORED") return false;
    if (filter === "Archived" && log.action !== "ARCHIVED") return false;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const recipient = log.certificate?.recipientName?.toLowerCase() || "";
      const eventName = log.certificate?.event?.name?.toLowerCase() || "";
      const certId = log.certificate?.id?.toLowerCase() || "";
      const actorText = getActorText(log).toLowerCase();
      const targetMatch =
        recipient.includes(term) ||
        eventName.includes(term) ||
        certId.includes(term) ||
        actorText.includes(term);
      const actionMatch =
        log.action.toLowerCase().includes(term) ||
        getActionText(log.action).toLowerCase().includes(term);
      if (!targetMatch && !actionMatch) return false;
    }

    return true;
  });

  const visibleLogs = filteredLogs.slice(0, visibleCount);
  const hasMore = filteredLogs.length > visibleCount;

  const formatLocalDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatUtcTooltip = (dateString: string) => {
    const date = new Date(dateString);
    return `${date.toLocaleString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "UTC",
    })} UTC`;
  };

  return (
    <div className="flex-1 bg-white border border-espresso-900/10 rounded-2xl overflow-hidden shim-surface flex flex-col h-full min-h-0">
      {/* Table Header & Controls */}
      <div className="p-4 sm:p-5 border-b border-espresso-900/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
        <SegmentedControl
          value={filter}
          onChange={handleFilterChange}
          layoutId="audit-filter-tabs"
          variant="copper"
          size="sm"
          className="mob-filter-row max-w-full overflow-x-auto scrollbar-hide"
          options={filters.map((f) => ({ value: f, label: f }))}
        />

        {/* Search with clear button */}
        <div className="relative w-full sm:w-64 lg:w-72">
          <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
          <input
            type="text"
            aria-label="Search audit logs"
            placeholder="Search actor, recipient, ID…"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            className="w-full pl-9 pr-8 py-2 bg-parchment-50 border border-espresso-900/15 text-ink-900 rounded-xl focus-visible:outline-none focus-visible:bg-white focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 transition-colors placeholder:text-ink-400 text-sm"
          />
          {searchTerm && (
            <button
              type="button"
              data-compact
              onClick={() => setSearchTerm("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-ink-400 hover:text-ink-900 transition-colors"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 flex flex-col min-h-0">
        {filteredLogs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full p-12 text-center overflow-y-auto overflow-x-hidden">
            <div className="w-14 h-14 bg-parchment-50 border border-espresso-900/10 rounded-2xl flex items-center justify-center mb-4">
              <Search size={22} className="text-copper-600" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-ink-900 mb-1.5">No logs found</h3>
            <p className="text-ink-600 text-sm max-w-sm">
              {searchTerm || filter !== "All"
                ? "Try adjusting your search or filter selection."
                : "No activity has been recorded yet."}
            </p>
            {(searchTerm || filter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setFilter("All");
                }}
                className="mt-4 px-3.5 py-1.5 rounded-lg bg-copper-50 hover:bg-copper-100 text-copper-700 text-xs font-semibold transition-colors"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop single semantic table */}
            <div className="hidden lg:flex flex-1 flex-col min-h-0 overflow-y-auto overflow-x-hidden bg-white">
              <table className="table-modern w-full table-fixed">
                <thead className="sticky top-0 z-10">
                  <tr>
                    <th className="w-[18%] px-5 py-3">Time</th>
                    <th className="w-[24%] px-5 py-3">Actor</th>
                    <th className="w-[24%] px-5 py-3">Action</th>
                    <th className="w-[34%] px-5 py-3">Target</th>
                  </tr>
                </thead>
                  <tbody className="bg-white">
                    {visibleLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-parchment-50 transition-colors bg-white">
                        <td className="w-[18%] px-5 py-3 align-middle overflow-hidden">
                          <div
                            suppressHydrationWarning
                            className="text-xs font-medium text-ink-600 truncate tabular-nums"
                            title={formatUtcTooltip(log.createdAt)}
                          >
                            {formatLocalDate(log.createdAt)}
                          </div>
                        </td>
                        <td className="w-[24%] px-5 py-3 align-middle overflow-hidden">
                          <div className="font-semibold text-sm text-ink-900 truncate" title={getActorText(log)}>
                            {getActorText(log)}
                          </div>
                        </td>
                        <td className="w-[24%] px-5 py-3 align-middle overflow-hidden">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] leading-none font-bold tracking-wider uppercase whitespace-nowrap ${getActionBadgeClass(log.action)}`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getActionDotClass(log.action)}`} />
                            <span>{getActionText(log.action)}</span>
                          </span>
                        </td>
                        <td className="w-[34%] px-5 py-3 align-middle overflow-hidden">
                          {log.certificate ? (
                            <div className="flex items-center justify-between gap-3 min-w-0">
                              <div className="flex flex-col min-w-0">
                                <span
                                  className="text-ink-900 font-semibold text-sm truncate"
                                  title={log.certificate.recipientName}
                                >
                                  {log.certificate.recipientName}
                                </span>
                                <span
                                  className="text-ink-600 text-xs truncate"
                                  title={log.certificate.event?.name || "Event"}
                                >
                                  {log.certificate.event?.name || "Event"}
                                </span>
                              </div>
                              <Link
                                href={`/validate?id=${encodeURIComponent(log.certificate.id)}`}
                                target="_blank"
                                aria-label={`Inspect credential for ${log.certificate.recipientName}`}
                                title="Open public verification"
                                className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg text-[11px] font-semibold text-ink-700 hover:text-copper-700 bg-white hover:bg-copper-50 border border-espresso-900/15 hover:border-copper-200 shadow-sm transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] shrink-0"
                              >
                                <span>Inspect</span>
                                <ExternalLink size={11} aria-hidden="true" />
                              </Link>
                            </div>
                          ) : (
                            <span className="text-ink-400 italic text-xs">Deleted or unknown target</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
              </table>
            </div>

            {/* Mobile cards */}
            <div className="lg:hidden flex-1 overflow-y-auto overflow-x-hidden bg-white divide-y divide-espresso-900/5">
              {visibleLogs.map((log) => (
                <div key={log.id} className="px-4 py-3.5">
                  <div className="mob-stack-head flex items-center justify-between gap-2">
                    <div
                      suppressHydrationWarning
                      className="text-xs font-medium text-ink-600 tabular-nums"
                      title={formatUtcTooltip(log.createdAt)}
                    >
                      {formatLocalDate(log.createdAt)}
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border text-[10px] leading-none font-bold tracking-wider uppercase shrink-0 ${getActionBadgeClass(log.action)}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${getActionDotClass(log.action)}`} />
                      <span>{getActionText(log.action)}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 text-sm font-semibold text-ink-900">{getActorText(log)}</div>
                  {log.certificate ? (
                    <Link
                      href={`/validate?id=${encodeURIComponent(log.certificate.id)}`}
                      target="_blank"
                      className="mt-1 inline-flex items-center gap-1.5 text-xs text-copper-700 font-medium truncate max-w-full"
                    >
                      <span className="truncate">
                        {log.certificate.recipientName} · {log.certificate.event?.name || "Event"}
                      </span>
                      <ExternalLink size={12} aria-hidden="true" className="shrink-0" />
                    </Link>
                  ) : (
                    <div className="mt-0.5 text-xs text-ink-400 italic">Deleted or unknown target</div>
                  )}
                </div>
              ))}
            </div>

            {/* Footer count + Load more pagination */}
            <div className="px-5 py-3 border-t border-espresso-900/10 bg-parchment-50 flex items-center justify-between gap-3 shrink-0 text-xs text-ink-600">
              <span className="tabular-nums">
                Showing <strong className="text-ink-900">{visibleLogs.length}</strong> of{" "}
                <strong className="text-ink-900">{filteredLogs.length}</strong> audit entries
              </span>
              {hasMore && (
                <button
                  type="button"
                  data-compact
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-parchment-100 border border-espresso-900/15 text-ink-900 font-semibold transition-colors"
                >
                  Load more ({filteredLogs.length - visibleCount} remaining)
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
