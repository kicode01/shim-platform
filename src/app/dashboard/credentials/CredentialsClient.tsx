"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  computeCredentialStatusCounts,
  type CredentialStatusCounts,
  type EffectiveCertificateStatus,
} from "@/lib/security";
import { 
  Search, 
  ExternalLink, 
  Copy, 
  Check, 
  CheckCircle2,
  Ban,
  Trash2,
  RotateCcw,
  X,
  Loader2,
  BookOpen,
  Send,
  Calendar,
  Plus,
  ChevronLeft,
  ChevronRight
} from "lucide-react";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface CertificateItem {
  id: string;
  recipientName: string;
  recipientEmail?: string | null;
  role?: string | null;
  issueDate: string;
  validityDate?: string | null;
  deletedAt?: string | null;
  status: string;
  template?: { id: string; name: string };
  issuer?: { name?: string | null; email?: string | null };
}

const HoverMarquee = ({ text, className }: { text: string; className?: string }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const [scrollAmount, setScrollAmount] = useState(0);

  useEffect(() => {
    const checkOverflow = () => {
      if (containerRef.current && textRef.current) {
        const overflow = textRef.current.scrollWidth - containerRef.current.clientWidth;
        setScrollAmount(overflow > 0 ? overflow : 0);
      }
    };
    
    checkOverflow();
    window.addEventListener('resize', checkOverflow);
    return () => window.removeEventListener('resize', checkOverflow);
  }, [text]);

  return (
    <div 
      ref={containerRef}
      className={`relative overflow-hidden whitespace-nowrap group/marquee w-full ${className || ''}`}
      style={{ '--scroll-amount': `-${scrollAmount}px` } as React.CSSProperties}
    >
      <span 
        ref={textRef}
        className={`inline-block ${scrollAmount > 0 ? 'group-hover/marquee:[transform:translateX(var(--scroll-amount))] transition-transform duration-[3s] ease-linear' : 'truncate block'}`}
      >
        {text}
      </span>
      {scrollAmount > 0 && (
        <div className="absolute top-0 right-0 bottom-0 w-8 bg-gradient-to-l from-white to-transparent group-hover/marquee:opacity-0 transition-opacity z-10 pointer-events-none" />
      )}
    </div>
  );
};

export default function CredentialsClient({
  initialCertificates,
  initialCounts,
  initialTrashCount = 0,
  isAdmin = false,
}: {
  initialCertificates: CertificateItem[];
  initialCounts?: CredentialStatusCounts;
  initialTrashCount?: number;
  isAdmin?: boolean;
}) {
  const appToast = useToast();
  const [certificates, setCertificates] = useState<CertificateItem[]>(initialCertificates);
  const [statusCounts, setStatusCounts] = useState<CredentialStatusCounts>(
    () => initialCounts ?? computeCredentialStatusCounts(initialCertificates, initialTrashCount)
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [pendingDialog, setPendingDialog] = useState<{ kind: "revoke" | "purge"; cert: CertificateItem } | null>(null);
  const [editingValidityId, setEditingValidityId] = useState<string | null>(null);
  const [validityDraft, setValidityDraft] = useState("");
  const [isTabLoading, setIsTabLoading] = useState(false);

  const PAGE_SIZE = 25;
  const totalPages = Math.max(1, Math.ceil(certificates.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCertificates = certificates.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const fetchCertificates = async (search: string, status: string) => {
    setIsTabLoading(true);
    try {
      const res = await fetch(
        `/api/certificates?search=${encodeURIComponent(search)}&status=${status}&withCounts=1`
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data)) {
          setCertificates(data);
          if (status === "trash" && !search.trim()) {
            setStatusCounts((prev) => ({ ...prev, trash: data.length }));
          }
        } else {
          setCertificates(Array.isArray(data.certificates) ? data.certificates : []);
          if (data.counts) {
            setStatusCounts(data.counts);
          }
        }
      }
    } catch (e) {
      console.error("Error refreshing ledger:", e);
    } finally {
      setIsTabLoading(false); // Remove artificial delay
    }
  };

  const isFirstMount = useRef(true);

  useEffect(() => {
    setCurrentPage(1);
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    const timer = setTimeout(() => {
      fetchCertificates(searchTerm, statusFilter);
    }, 250);
    return () => clearTimeout(timer);
  }, [searchTerm, statusFilter]);

  const showToast = (message: string, type: 'error' | 'success' = 'error') => {
    if (type === "success") appToast.success(message);
    else appToast.error(message);
  };

  const getIsExpired = (cert: CertificateItem) =>
    cert.status === "expired" ||
    (cert.status === "valid" && Boolean(cert.validityDate && new Date(cert.validityDate).getTime() < Date.now()));

  const getEffectiveStatusKey = (cert: CertificateItem): EffectiveCertificateStatus => {
    if (cert.status === "revoked") return "revoked";
    return getIsExpired(cert) ? "expired" : "valid";
  };

  const shiftActiveStatusCount = (
    from: EffectiveCertificateStatus | null,
    to: EffectiveCertificateStatus
  ) => {
    if (!from || from === to) return;
    setStatusCounts((prev) => ({
      ...prev,
      [from]: Math.max(0, prev[from] - 1),
      [to]: prev[to] + 1,
    }));
  };

  const toDateInputValue = (val?: string | null) => {
    if (!val) return "";
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10);
  };

  const formatUtcDate = (val: string) =>
    new Date(val).toLocaleDateString("en-US", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "UTC",
    });

  const startEditValidity = (cert: CertificateItem) => {
    setEditingValidityId(cert.id);
    setValidityDraft(toDateInputValue(cert.validityDate));
  };

  const handleSaveValidity = async (id: string, nextValue: string | null) => {
    setUpdatingId(id);
    const prevCert = certificates.find(c => c.id === id);
    const prevStatus = prevCert ? getEffectiveStatusKey(prevCert) : null;
    try {
      const res = await fetch(`/api/certificates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ validityDate: nextValue || null }),
      });

      const updated = await res.json().catch(() => null);
      if (res.ok && updated) {
        const resolvedStatus: EffectiveCertificateStatus =
          updated.status === "expired" || updated.status === "revoked" || updated.status === "valid"
            ? updated.status
            : getEffectiveStatusKey({
                ...(prevCert ?? { id, recipientName: "", issueDate: "", status: "valid" }),
                validityDate: updated.validityDate ?? null,
                status: updated.status || prevCert?.status || "valid",
              });
        setCertificates(prev =>
          prev.map(c =>
            c.id === id
              ? {
                  ...c,
                  validityDate: updated.validityDate ?? null,
                  status: resolvedStatus,
                }
              : c
          )
        );
        shiftActiveStatusCount(prevStatus, resolvedStatus);
        setEditingValidityId(null);
        setValidityDraft("");
        showToast(
          updated.validityDate
            ? updated.status === "expired"
              ? "Validity updated — credential auto-expired."
              : "Validity date updated."
            : "Validity set to Lifetime.",
          "success"
        );
      } else {
        showToast(updated?.message || "Failed to update validity date.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error updating validity date.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const renderStatusBadge = (cert: CertificateItem) => {
    if (cert.deletedAt) {
      return (
        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] leading-none font-bold tracking-wider uppercase text-amber-700 bg-amber-50 border border-amber-200/70 shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0" />
          <span className="-translate-y-[1px]">TRASHED</span>
        </div>
      );
    }
    if (getIsExpired(cert)) {
      return (
        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] leading-none font-bold tracking-wider uppercase text-orange-700 bg-orange-50 border border-orange-200/70 shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
          <span className="-translate-y-[1px]">EXPIRED</span>
        </div>
      );
    }
    if (cert.status === "valid") {
      return (
        <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] leading-none font-bold tracking-wider uppercase text-zinc-600 bg-zinc-100 border border-zinc-200/50 shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)] shrink-0" />
          <span className="-translate-y-[1px]">VALID</span>
        </div>
      );
    }
    return (
      <div className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] leading-none font-bold tracking-wider uppercase text-zinc-400 bg-zinc-50 border border-zinc-200/50 shrink-0">
        <div className="w-1.5 h-1.5 rounded-full bg-red-500 shrink-0" />
        <span className="-translate-y-[1px]">REVOKED</span>
      </div>
    );
  };

  const renderValidityControl = (cert: CertificateItem, mobile: boolean = false) => {
    const expired = getIsExpired(cert);
    const formattedDate = cert.validityDate ? formatUtcDate(cert.validityDate) : null;

    if (cert.deletedAt) {
      return (
        <span suppressHydrationWarning className="text-[12px] text-zinc-400 font-medium">
          {formattedDate || "Lifetime"}
        </span>
      );
    }

    if (editingValidityId === cert.id) {
      return (
        <div className={`flex flex-col ${mobile ? "items-start mt-2" : "items-center"} gap-1.5`}>
          <input
            type="date"
            aria-label="Validity date"
            value={validityDraft}
            onChange={(e) => setValidityDraft(e.target.value)}
            disabled={updatingId === cert.id}
            className="w-full max-w-[138px] px-2 py-1 text-xs font-medium text-zinc-700 bg-white border border-zinc-300 rounded-md focus:outline-none focus:ring-1 focus:ring-zinc-700"
          />
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => handleSaveValidity(cert.id, validityDraft || null)}
              disabled={updatingId === cert.id}
              className="w-6 h-6 bg-zinc-800 hover:bg-zinc-900 text-white rounded flex items-center justify-center transition-colors disabled:opacity-50"
              title="Save validity date"
            >
              {updatingId === cert.id ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} strokeWidth={2.5} />}
            </button>
            {cert.validityDate && (
              <button
                type="button"
                onClick={() => handleSaveValidity(cert.id, null)}
                disabled={updatingId === cert.id}
                className="h-6 px-1.5 bg-zinc-100 hover:bg-zinc-200 text-zinc-700 rounded text-[10px] font-semibold transition-colors disabled:opacity-50"
                title="Clear expiration (Lifetime)"
              >
                Lifetime
              </button>
            )}
            <button
              type="button"
              onClick={() => setEditingValidityId(null)}
              disabled={updatingId === cert.id}
              className="w-6 h-6 bg-white hover:bg-zinc-100 text-zinc-500 rounded border border-zinc-200 flex items-center justify-center transition-colors"
              title="Cancel"
            >
              <X size={12} strokeWidth={2.5} />
            </button>
          </div>
        </div>
      );
    }

    const label = formattedDate
      ? mobile
        ? `${expired ? "Expired" : "Valid til"} ${formattedDate}`
        : formattedDate
      : mobile
        ? "Validity: Lifetime"
        : "Lifetime";

    return (
      <button
        type="button"
        onClick={() => startEditValidity(cert)}
        className={`inline-flex items-center justify-center gap-1.5 rounded-md transition-colors ${
          mobile ? "px-1.5 py-0.5 text-[12px] -ml-1.5 hover:bg-zinc-100" : "px-2 py-1 text-[13px] hover:bg-zinc-100"
        } ${
          formattedDate
            ? expired
              ? "text-orange-600 font-semibold hover:bg-orange-50"
              : "text-zinc-600 font-medium"
            : "text-zinc-400 font-medium hover:text-zinc-600"
        }`}
        title="Click to edit validity date"
      >
        <span suppressHydrationWarning>{label}</span>
        <Calendar size={12} className="opacity-60 shrink-0" />
      </button>
    );
  };

  const handleToggleStatus = async (id: string, currentStatus: string) => {
    setUpdatingId(id);
    const prevCert = certificates.find(c => c.id === id);
    const prevStatus = prevCert ? getEffectiveStatusKey(prevCert) : null;
    try {
      const newStatus = currentStatus === "revoked" ? "valid" : "revoked";
      const res = await fetch(`/api/certificates/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus })
      });

      if (res.ok) {
        const updated = await res.json().catch(() => null);
        const resolvedStatus: EffectiveCertificateStatus =
          updated?.status === "expired" || updated?.status === "revoked" || updated?.status === "valid"
            ? updated.status
            : newStatus;
        setCertificates(prev => prev.map(c => c.id === id ? { ...c, status: resolvedStatus } : c));
        shiftActiveStatusCount(prevStatus, resolvedStatus);
        if (currentStatus === "revoked" && resolvedStatus === "expired") {
          showToast("Credential unrevoked, but past validity date (Expired).", "success");
        }
      } else {
        showToast("Failed to update status", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error updating status", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleDeleteCertificate = async (id: string) => {
    setUpdatingId(id);
    const prevCert = certificates.find(c => c.id === id);
    const prevStatus = prevCert ? getEffectiveStatusKey(prevCert) : null;
    try {
      const res = await fetch(`/api/certificates/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        setCertificates(prev => prev.filter(c => c.id !== id));
        setStatusCounts(prev => ({
          ...prev,
          all: Math.max(0, prev.all - 1),
          ...(prevStatus ? { [prevStatus]: Math.max(0, prev[prevStatus] - 1) } : {}),
          trash: prev.trash + 1,
        }));
        appToast.success(
          `Moved ${prevCert?.recipientName || "credential"} to trash.`,
          {
            actionLabel: "Undo",
            onAction: async () => {
              await handleRestoreCertificate(id);
              await fetchCertificates(searchTerm, statusFilter);
            },
          }
        );
      } else {
        const data = await res.json();
        showToast(data.message || "Failed to delete credential.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error deleting credential record.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRestoreCertificate = async (id: string) => {
    setUpdatingId(id);
    const prevCert = certificates.find(c => c.id === id);
    const restoredStatus: EffectiveCertificateStatus = prevCert
      ? getEffectiveStatusKey(prevCert)
      : "valid";
    try {
      const res = await fetch(`/api/certificates/${id}/restore`, {
        method: "POST"
      });

      if (res.ok) {
        setCertificates(prev => prev.filter(c => c.id !== id));
        setStatusCounts(prev => ({
          ...prev,
          all: prev.all + 1,
          [restoredStatus]: prev[restoredStatus] + 1,
          trash: Math.max(0, prev.trash - 1),
        }));
        showToast("Credential restored to active list.", "success");
      } else {
        const data = await res.json().catch(() => null);
        showToast(data?.error || "Failed to restore credential.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error restoring credential.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handlePurgeCertificate = async (id: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch(`/api/certificates/${id}?permanent=1`, {
        method: "DELETE"
      });

      if (res.ok) {
        setCertificates(prev => prev.filter(c => c.id !== id));
        setStatusCounts(prev => ({
          ...prev,
          trash: Math.max(0, prev.trash - 1),
        }));
        showToast("Credential permanently purged from database.", "success");
      } else {
        const data = await res.json().catch(() => null);
        showToast(data?.message || "Failed to purge credential.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error purging credential.", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleResendEmail = async (id: string) => {
    setResendingId(id);
    try {
      const res = await fetch(`/api/certificates/${id}/resend`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        showToast(data.message || "Email resent.", "success");
      } else {
        showToast(data.error || data.message || "Failed to resend email.", "error");
      }
    } catch (e) {
      console.error(e);
      showToast("Error resending email.", "error");
    } finally {
      setResendingId(null);
    }
  };

  const handleCopyRef = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <>
      <div className="flex-1 bg-white border border-espresso-900/10 rounded-2xl overflow-hidden shadow-sm flex flex-col h-full min-h-0">
        
        {/* Table Header & Controls */}
        <div className="p-4 sm:p-5 border-b border-espresso-900/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            {/* Filter */}
            <div className="mob-filter-row flex flex-wrap bg-parchment-100 rounded-xl p-1 w-full sm:w-auto">
              {(["all", "valid", "expired", "revoked", "trash"] as const).map((filter) => {
                const isActive = statusFilter === filter;
                const count = statusCounts[filter];
                return (
                  <button 
                    key={filter}
                    type="button"
                    data-compact
                    className={`relative px-3 sm:px-3.5 py-1.5 text-xs sm:text-sm font-medium capitalize rounded-lg transition-colors duration-150 z-10 flex items-center justify-center gap-1.5 ${
                      isActive 
                        ? "bg-copper-600 text-white shadow-sm font-semibold" 
                        : "text-ink-600 hover:text-ink-900 hover:bg-white/60"
                    }`}
                    onClick={() => setStatusFilter(filter)}
                  >
                    <span>{filter}</span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                        isActive ? "bg-white/20 text-white" : "bg-parchment-200/80 text-ink-700"
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-64 lg:w-72">
            <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
            <input 
              type="text" 
              aria-label="Search recipient"
              placeholder="Search recipient…" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-parchment-50 border border-espresso-900/15 text-ink-900 rounded-xl focus-visible:outline-none focus-visible:bg-white focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 transition-colors placeholder:text-ink-400 text-sm"
            />
            {searchTerm && (
              <button 
                type="button"
                data-compact
                aria-label="Clear search"
                onClick={() => setSearchTerm("")} 
                className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 p-1 rounded"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        {/* Content: desktop table + mobile card list */}
        <div className="flex-1 flex flex-col min-h-0">
          {isTabLoading ? (
            <div className="flex flex-col items-center justify-center h-full p-12 text-center">
              <Loader2 className="h-8 w-8 text-copper-600 animate-spin mb-3" aria-hidden="true" />
              <p className="text-sm text-ink-600 font-medium">Loading credentials…</p>
            </div>
          ) : certificates.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-12 text-center overflow-y-auto overflow-x-hidden">
              <div className="w-14 h-14 bg-parchment-50 border border-espresso-900/10 rounded-2xl flex items-center justify-center mb-5">
                <BookOpen size={22} className="text-copper-600" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-bold text-ink-900 mb-1.5">
                {statusFilter === "trash" ? "Trash is empty" : "No credentials found"}
              </h3>
              <p className="text-ink-600 text-sm max-w-sm mb-6">
                {statusFilter === "trash"
                  ? searchTerm
                    ? "No trashed credentials match your search."
                    : "Soft-deleted credentials appear here so you can restore them anytime."
                  : searchTerm || statusFilter !== "all" 
                    ? "Try adjusting your search or filter settings." 
                    : "You haven't issued any credentials yet. Issue your first certificate to get started."}
              </p>
              {statusFilter !== "trash" && !searchTerm && (
                <Link
                  href="/dashboard/generate"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold transition-colors shadow-sm"
                >
                  <Plus size={14} aria-hidden="true" />
                  <span>Issue First Credential</span>
                </Link>
              )}
            </div>
          ) : (
            <>
              {/* ----- Desktop / tablet: single semantic table with sticky thead ----- */}
              <div className="hidden lg:flex flex-1 flex-col min-h-0 overflow-y-auto overflow-x-hidden bg-white">
                <table className="table-modern w-full table-fixed">
                  <thead className="sticky top-0 z-10">
                    <tr>
                      <th className="w-[24%] px-4 py-3 text-left">Recipient</th>
                      <th className="w-[22%] px-4 py-3 text-left">Role / Template</th>
                      <th className="w-[11%] px-3 py-3 text-center">Issued</th>
                      <th className="w-[14%] px-3 py-3 text-center">Validity Date</th>
                      <th className="w-[11%] px-3 py-3 text-center">Status</th>
                      <th className="w-[18%] px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-900/5">
                  {paginatedCertificates.map((cert) => (
                    <tr key={cert.id} className="hover:bg-parchment-50 transition-colors bg-white group">
                      <td className="w-[24%] px-4 py-3 overflow-hidden align-middle">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-semibold text-sm text-ink-900 mb-0.5 truncate" title={cert.recipientName}>{cert.recipientName}</div>
                            <div className="text-xs text-ink-600 truncate" title={cert.recipientEmail || "No email"}>{cert.recipientEmail || "No email"}</div>
                          </div>
                          {!cert.deletedAt && (
                            <div className="flex items-center gap-0.5 shrink-0">
                              <button
                                type="button"
                                data-compact
                                aria-label={`Copy credential ID for ${cert.recipientName}`}
                                onClick={() => handleCopyRef(cert.id)}
                                className="w-7 h-7 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-parchment-100 transition-colors flex items-center justify-center"
                                title="Copy credential ID"
                              >
                                {copiedId === cert.id ? <Check size={14} strokeWidth={2.5} className="text-emerald-600" aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                              </button>
                              <Link
                                href={`/validate?id=${cert.id}`}
                                target="_blank"
                                aria-label={`Open public verification for ${cert.recipientName}`}
                                className="w-7 h-7 rounded-lg text-ink-400 hover:text-copper-600 hover:bg-copper-50 transition-colors flex items-center justify-center"
                                title="Open public view"
                              >
                                <ExternalLink size={14} aria-hidden="true" />
                              </Link>
                              {cert.recipientEmail && (
                                <button
                                  type="button"
                                  data-compact
                                  aria-label={`Resend certificate email to ${cert.recipientName}`}
                                  onClick={() => handleResendEmail(cert.id)}
                                  disabled={resendingId === cert.id}
                                  className="w-7 h-7 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-parchment-100 transition-colors flex items-center justify-center disabled:opacity-50"
                                  title="Resend certificate email"
                                >
                                  {resendingId === cert.id ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Send size={14} aria-hidden="true" />}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="w-[22%] px-4 py-3 align-middle text-left">
                        <HoverMarquee 
                          text={cert.role && cert.role.trim() !== cert.template?.name?.trim() ? cert.role : "Participant"} 
                          className="font-semibold text-[13px] text-ink-900 mb-0.5 max-w-full" 
                        />
                        <HoverMarquee 
                          text={cert.template?.name || "Standard Template"} 
                          className="text-xs text-ink-600 max-w-full" 
                        />
                        {isAdmin && cert.issuer && (
                          <div className="text-[11px] text-ink-400 truncate mt-0.5">
                            Issuer: {cert.issuer.name || cert.issuer.email}
                          </div>
                        )}
                      </td>
                      <td className="w-[11%] px-3 py-3 align-middle text-center">
                        <div suppressHydrationWarning className="text-xs font-medium text-ink-600 whitespace-nowrap tabular-nums">
                          {formatUtcDate(cert.issueDate)}
                        </div>
                        {cert.deletedAt && (
                          <div suppressHydrationWarning className="text-[11px] text-ink-400 mt-0.5 tabular-nums">
                            Trashed {new Date(cert.deletedAt).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", timeZone: "UTC" })}
                          </div>
                        )}
                      </td>
                      <td className="w-[14%] px-3 py-3 align-middle text-center">
                        <div className="flex items-center justify-center">
                          {renderValidityControl(cert)}
                        </div>
                      </td>
                      <td className="w-[11%] px-3 py-3 align-middle">
                        <div className="flex items-center justify-center h-full">
                          {renderStatusBadge(cert)}
                        </div>
                      </td>
                      <td className="w-[18%] px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-full">
                          <div className="inline-flex items-center gap-1">
                            {cert.deletedAt ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => handleRestoreCertificate(cert.id)}
                                  disabled={updatingId === cert.id}
                                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors disabled:opacity-50"
                                  title="Restore from Trash"
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <RotateCcw size={14} aria-hidden="true" />}
                                  <span>Restore</span>
                                </button>
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => setPendingDialog({ kind: "purge", cert })}
                                  disabled={updatingId === cert.id}
                                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 transition-colors disabled:opacity-50"
                                  title="Permanently Delete"
                                >
                                  <Trash2 size={13} aria-hidden="true" />
                                  <span>Purge</span>
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => {
                                    if (cert.status !== "revoked") {
                                      setPendingDialog({ kind: "revoke", cert });
                                    } else {
                                      handleToggleStatus(cert.id, cert.status);
                                    }
                                  }}
                                  disabled={updatingId === cert.id}
                                  aria-label={cert.status === "revoked" ? `Restore validity for ${cert.recipientName}` : `Revoke credential for ${cert.recipientName}`}
                                  className={`w-8 h-8 rounded-lg transition-colors flex items-center justify-center disabled:opacity-50 ${
                                    cert.status === "revoked"
                                      ? "text-emerald-700 bg-emerald-50 hover:bg-emerald-100"
                                      : "text-ink-400 hover:text-amber-700 hover:bg-amber-50"
                                  }`}
                                  title={cert.status === "revoked" ? "Restore Credential Validity" : "Revoke Credential"}
                                >
                                  {updatingId === cert.id ? (
                                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                                  ) : cert.status === "revoked" ? (
                                    <CheckCircle2 size={15} aria-hidden="true" />
                                  ) : (
                                    <Ban size={15} aria-hidden="true" />
                                  )}
                                </button>
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => handleDeleteCertificate(cert.id)}
                                  disabled={updatingId === cert.id}
                                  aria-label={`Move ${cert.recipientName}'s credential to trash`}
                                  className="w-8 h-8 rounded-lg text-ink-400 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center disabled:opacity-50"
                                  title="Move to Trash (with Undo)"
                                >
                                  {updatingId === cert.id ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Trash2 size={15} aria-hidden="true" />}
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                    </tr>
                  ))}
                  </tbody>
                </table>
              </div>

              {/* ----- Mobile: stacked cards (hidden on desktop/tablet) ----- */}
              <div className="lg:hidden flex-1 overflow-y-auto overflow-x-hidden bg-white">
                {isTabLoading ? (
                  <div className="flex flex-col items-center justify-center h-full py-20">
                    <Loader2 className="h-8 w-8 text-zinc-400 animate-spin mb-4" />
                    <p className="text-zinc-500 font-medium">Loading credentials...</p>
                  </div>
                ) : (
                  paginatedCertificates.map((cert) => (
                    <div key={cert.id} className="border-b border-espresso-900/10 px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-ink-900 truncate" title={cert.recipientName}>{cert.recipientName}</div>
                          <div className="text-[13px] text-ink-600 truncate" title={cert.recipientEmail || "No email"}>{cert.recipientEmail || "No email"}</div>
                        </div>
                        <div className="shrink-0">{renderStatusBadge(cert)}</div>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] min-w-0">
                        <span className="font-medium text-ink-800 truncate">
                          {cert.role && cert.role.trim() !== cert.template?.name?.trim() ? cert.role : "Participant"}
                        </span>
                        <span className="text-ink-400">·</span>
                        <span className="text-ink-600 truncate">{cert.template?.name || "Standard Template"}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-500">
                        <span suppressHydrationWarning>Issued {formatUtcDate(cert.issueDate)}</span>
                        {cert.deletedAt ? (
                          <span suppressHydrationWarning className="text-ink-500">
                            · Trashed {new Date(cert.deletedAt).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", timeZone: "UTC" })}
                          </span>
                        ) : (
                          <>
                            <span className="text-ink-400">·</span>
                            {renderValidityControl(cert, true)}
                          </>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        {cert.deletedAt ? (
                          <>
                            <div className="flex-1 min-w-[8px]" />
                            <button
                              type="button"
                              onClick={() => handleRestoreCertificate(cert.id)}
                              disabled={updatingId === cert.id}
                              className="mob-card-action inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-xl text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors shrink-0 disabled:opacity-50"
                              title="Restore from Trash"
                            >
                              {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                              <span>Restore</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setPendingDialog({ kind: "purge", cert })}
                              disabled={updatingId === cert.id}
                              className="mob-card-action inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-xl text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 transition-colors shrink-0"
                            >
                              <Trash2 size={15} />
                              <span>Purge</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button type="button" onClick={() => handleCopyRef(cert.id)} aria-label="Copy credential ID" className="mob-card-action w-11 h-11 rounded-xl text-ink-600 hover:text-ink-900 hover:bg-parchment-100 transition-colors flex items-center justify-center shrink-0" title="Copy cryptographic ref">
                              {copiedId === cert.id ? <Check size={16} strokeWidth={2.5} /> : <Copy size={16} />}
                            </button>
                            <Link href={`/validate?id=${cert.id}`} target="_blank" aria-label="Open public verification" className="mob-card-action w-11 h-11 rounded-xl text-ink-600 hover:text-ink-900 hover:bg-parchment-100 transition-colors flex items-center justify-center shrink-0" title="Open public view">
                              <ExternalLink size={16} />
                            </Link>
                            {cert.recipientEmail && (
                              <button
                                type="button"
                                onClick={() => handleResendEmail(cert.id)}
                                disabled={resendingId === cert.id}
                                aria-label="Resend credential email"
                                className="mob-card-action w-11 h-11 rounded-xl text-ink-600 hover:text-ink-900 hover:bg-parchment-100 transition-colors flex items-center justify-center shrink-0 disabled:opacity-50"
                                title="Resend certificate email"
                              >
                                {resendingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                              </button>
                            )}
                            <div className="flex-1 min-w-[8px]" />
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  if (cert.status !== "revoked") {
                                    setPendingDialog({ kind: "revoke", cert });
                                  } else {
                                    handleToggleStatus(cert.id, cert.status);
                                  }
                                }}
                                disabled={updatingId === cert.id}
                                className="mob-card-action h-11 px-3 rounded-xl bg-parchment-100 text-ink-800 hover:bg-parchment-200 text-xs font-semibold flex items-center justify-center shrink-0"
                                title={cert.status !== "revoked" ? "Revoke Credential" : "Restore Credential"}
                              >
                                {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : cert.status !== "revoked" ? "Revoke" : "Restore"}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCertificate(cert.id)}
                                disabled={updatingId === cert.id}
                                aria-label="Move to trash"
                                className="mob-card-action w-11 h-11 rounded-xl text-ink-600 hover:text-red-700 hover:bg-red-50 transition-colors flex items-center justify-center shrink-0"
                                title="Move to Trash"
                              >
                                {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
              {/* Pagination Bar */}
              {certificates.length > PAGE_SIZE && (
                <div className="px-4 sm:px-5 py-3 border-t border-espresso-900/10 bg-parchment-50 flex items-center justify-between gap-3 shrink-0 text-xs text-ink-600">
                  <span className="tabular-nums">
                    Showing{" "}
                    <strong className="text-ink-900">
                      {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, certificates.length)}
                    </strong>{" "}
                    of <strong className="text-ink-900">{certificates.length}</strong>
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      data-compact
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      disabled={safePage <= 1}
                      aria-label="Previous page"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-parchment-100 border border-espresso-900/15 text-ink-900 font-semibold disabled:opacity-40 transition-colors"
                    >
                      <ChevronLeft size={14} aria-hidden="true" />
                      <span>Prev</span>
                    </button>
                    <span className="px-2 font-semibold text-ink-900 tabular-nums">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      data-compact
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      disabled={safePage >= totalPages}
                      aria-label="Next page"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white hover:bg-parchment-100 border border-espresso-900/15 text-ink-900 font-semibold disabled:opacity-40 transition-colors"
                    >
                      <span>Next</span>
                      <ChevronRight size={14} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(pendingDialog)}
        title={
          pendingDialog?.kind === "purge"
            ? `Permanently delete ${pendingDialog.cert.recipientName}'s credential?`
            : `Revoke ${pendingDialog?.cert.recipientName || "this"} credential?`
        }
        description={
          pendingDialog?.kind === "purge"
            ? "This permanently deletes the credential and its verification record from the database. This action cannot be undone."
            : "Public QR scans and verification links for this credential will immediately show as Revoked until restored."
        }
        confirmLabel={pendingDialog?.kind === "purge" ? "Permanently Delete" : "Revoke Credential"}
        variant="danger"
        loading={Boolean(pendingDialog && updatingId === pendingDialog.cert.id)}
        onCancel={() => setPendingDialog(null)}
        onConfirm={async () => {
          if (!pendingDialog) return;
          const target = pendingDialog;
          if (target.kind === "purge") {
            await handlePurgeCertificate(target.cert.id);
          } else {
            await handleToggleStatus(target.cert.id, target.cert.status);
          }
          setPendingDialog(null);
        }}
      />
    </>
  );
}
