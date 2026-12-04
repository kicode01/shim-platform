"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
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
  Calendar
} from "lucide-react";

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
  const [certificates, setCertificates] = useState<CertificateItem[]>(initialCertificates);
  const [statusCounts, setStatusCounts] = useState<CredentialStatusCounts>(
    () => initialCounts ?? computeCredentialStatusCounts(initialCertificates, initialTrashCount)
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmPurgeId, setConfirmPurgeId] = useState<string | null>(null);
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null);
  const [editingValidityId, setEditingValidityId] = useState<string | null>(null);
  const [validityDraft, setValidityDraft] = useState("");
  const [toast, setToast] = useState<{message: string, type: 'error' | 'success'} | null>(null);
  const [isTabLoading, setIsTabLoading] = useState(false);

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

  // Run with debounce when search or status filter changes (skip initial redundant fetch)
  useEffect(() => {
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
    setToast({ message, type });
    setTimeout(() => setToast(null), 3000);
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
    setConfirmDeleteId(null);
    setConfirmRevokeId(null);
    setConfirmPurgeId(null);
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
        setConfirmRevokeId(null);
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
        setConfirmDeleteId(null);
        showToast("Moved to trash. You can restore it anytime.", "success");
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
        setConfirmPurgeId(null);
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
      <div className="flex-1 bg-white border border-zinc-200 rounded-xl overflow-hidden shadow-sm flex flex-col h-full min-h-0">
        
        {/* Table Header & Controls */}
        <div className="p-4 sm:p-6 border-b border-zinc-200 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white">
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full sm:w-auto">
            {/* Filter */}
            <div className="mob-filter-row flex flex-wrap bg-zinc-100 rounded-2xl p-1 w-full sm:w-auto">
              {(["all", "valid", "expired", "revoked", "trash"] as const).map((filter) => {
                const isActive = statusFilter === filter;
                const count = statusCounts[filter];
                return (
                  <button 
                    key={filter}
                    className={`relative px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-medium capitalize rounded-xl transition-colors duration-200 z-10 flex items-center justify-center gap-1.5 ${
                      isActive 
                        ? "bg-white text-zinc-800 shadow-sm" 
                        : "text-zinc-500 hover:text-zinc-800 hover:bg-zinc-200/50"
                    }`}
                    onClick={() => setStatusFilter(filter)}
                  >
                    <span>{filter}</span>
                    <span
                      className={`text-[11px] font-semibold tabular-nums px-1.5 py-0.5 rounded-full leading-none ${
                        isActive ? "bg-zinc-100 text-zinc-700" : "bg-zinc-200/80 text-zinc-600"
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
          <div className="relative w-full sm:w-auto sm:w-64 lg:w-72">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input 
              type="text" 
              placeholder="Search recipient..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-white border border-zinc-200 text-zinc-700 rounded-xl focus:outline-none focus:border-zinc-400 focus:ring-1 focus:ring-zinc-400 transition-all placeholder:text-zinc-400 text-sm h-auto"
            />
            {searchTerm && (
              <button 
                onClick={() => setSearchTerm("")} 
                className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600 p-1"
              >
                <X size={14} />
              </button>
            )}
          </div>
        </div>

        {/* Content: desktop table + mobile card list */}
        <div className="flex-1 flex flex-col min-h-0">
          {certificates.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full p-12 text-center overflow-y-auto overflow-x-hidden">
              <div className="w-16 h-16 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-center mb-6">
                <BookOpen size={24} className="text-zinc-400" />
              </div>
              <h3 className="text-xl font-bold text-zinc-700 mb-2">
                {statusFilter === "trash" ? "Trash is empty" : "No credentials found"}
              </h3>
              <p className="text-zinc-500 font-medium max-w-sm mb-8">
                {statusFilter === "trash"
                  ? searchTerm
                    ? "No trashed credentials match your search."
                    : "Soft-deleted credentials appear here so you can restore them anytime."
                  : searchTerm || statusFilter !== "all" 
                    ? "Try adjusting your search or filter settings." 
                    : "You haven't issued any credentials yet. Issue your first certificate to get started."}
              </p>
            </div>
          ) : (
            <>
              {/* ----- Desktop / tablet: the full table (hidden on phones) ----- */}
              <div className="hidden lg:flex flex-1 flex-col min-h-0">
                <div className="overflow-y-auto overflow-x-hidden invisible-scrollbar bg-zinc-50 border-b border-zinc-200 shrink-0">
                  <table className="table-modern w-full table-fixed">
                    <thead>
                      <tr>
                        <th className="w-[22%] px-4 py-3 !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider">Recipient</th>
                        <th className="w-[24%] px-4 py-3 !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">Role / Template</th>
                        <th className="w-[11%] px-3 py-3 !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">Issued</th>
                        <th className="w-[15%] px-3 py-3 !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">Validity Date</th>
                        <th className="w-[12%] px-3 py-3 !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider text-center">Status</th>
                        <th className="w-[16%] px-4 py-3 text-right !border-b-0 text-xs font-medium text-zinc-500 uppercase tracking-wider">Actions</th>
                      </tr>
                    </thead>
                  </table>
                </div>
                <div className="overflow-y-auto overflow-x-hidden flex-1 min-h-0 bg-white">
                  <table className="table-modern w-full table-fixed">
                    <tbody className="divide-y divide-zinc-100">
                  {isTabLoading ? (
                    <tr>
                      <td colSpan={6} className="h-[400px] text-center align-middle">
                        <div className="flex flex-col items-center justify-center h-full">
                          <Loader2 className="h-8 w-8 text-zinc-400 animate-spin mb-4" />
                          <p className="text-zinc-500 font-medium">Loading credentials...</p>
                        </div>
                      </td>
                    </tr>
                  ) : certificates.map((cert) => (
                    <tr key={cert.id} className="border-b border-zinc-100 hover:bg-zinc-50 transition-colors bg-white group">
                      <td className="w-[22%] px-4 py-3 overflow-hidden align-middle">
                        <div className="flex items-center justify-between">
                          <div className="min-w-0 pr-3">
                            <div className="font-semibold text-sm text-zinc-800 mb-0.5 truncate" title={cert.recipientName}>{cert.recipientName}</div>
                            <div className="text-[13px] text-zinc-500 truncate" title={cert.recipientEmail || "No email"}>{cert.recipientEmail || "No email"}</div>
                          </div>
                          {!cert.deletedAt && (
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                              <button onClick={() => handleCopyRef(cert.id)} className="w-7 h-7 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/50 transition-colors flex items-center justify-center" title="Copy cryptographic ref">
                                {copiedId === cert.id ? <Check size={14} strokeWidth={2.5} /> : <Copy size={14} />}
                              </button>
                              <Link href={`/validate?id=${cert.id}`} target="_blank" className="w-7 h-7 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/50 transition-colors flex items-center justify-center" title="Open public view">
                                <ExternalLink size={14} />
                              </Link>
                              {cert.recipientEmail && (
                                <button
                                  onClick={() => handleResendEmail(cert.id)}
                                  disabled={resendingId === cert.id}
                                  className="w-7 h-7 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-200/50 transition-colors flex items-center justify-center disabled:opacity-50"
                                  title="Resend certificate email"
                                >
                                  {resendingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                                </button>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="w-[24%] px-4 py-3 align-middle text-center">
                        <HoverMarquee 
                          text={cert.role && cert.role.trim() !== cert.template?.name?.trim() ? cert.role : "Participant"} 
                          className="font-medium text-[13px] text-zinc-700 mb-0.5 mx-auto max-w-full" 
                        />
                        <HoverMarquee 
                          text={cert.template?.name || "Standard Template"} 
                          className="text-[13px] text-zinc-500 mx-auto max-w-full" 
                        />
                        {isAdmin && cert.issuer && (
                          <div className="text-[11px] text-zinc-400 truncate mt-0.5">
                            Issuer: {cert.issuer.name || cert.issuer.email}
                          </div>
                        )}
                      </td>
                      <td className="w-[11%] px-3 py-3 align-middle text-center">
                        <div suppressHydrationWarning className="text-[13px] font-medium text-zinc-600 whitespace-nowrap">
                          {formatUtcDate(cert.issueDate)}
                        </div>
                        {cert.deletedAt && (
                          <div suppressHydrationWarning className="text-[11px] text-zinc-400 mt-0.5">
                            Trashed {new Date(cert.deletedAt).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", timeZone: "UTC" })}
                          </div>
                        )}
                      </td>
                      <td className="w-[15%] px-3 py-3 align-middle text-center">
                        <div className="flex items-center justify-center">
                          {renderValidityControl(cert)}
                        </div>
                      </td>
                      <td className="w-[12%] px-3 py-3 align-middle">
                        <div className="flex items-center justify-center h-full">
                          {renderStatusBadge(cert)}
                        </div>
                      </td>
                      <td className="w-[16%] px-4 py-3 text-right">
                        <div className="flex items-center justify-end h-full">
                          <div className="inline-flex items-center gap-1">
                            {cert.deletedAt ? (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  onClick={() => handleRestoreCertificate(cert.id)}
                                  disabled={updatingId === cert.id}
                                  className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors disabled:opacity-50"
                                  title="Restore from Trash"
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
                                  <span>Restore</span>
                                </button>
                                {isAdmin && (
                                  confirmPurgeId === cert.id ? (
                                    <div className="flex items-center gap-1 bg-red-50 p-1 rounded-md border border-red-200">
                                      <span className="text-[10px] font-bold uppercase text-red-700 px-1">Purge?</span>
                                      <button
                                        onClick={() => handlePurgeCertificate(cert.id)}
                                        disabled={updatingId === cert.id}
                                        className="w-6 h-6 bg-red-600 text-white rounded flex items-center justify-center hover:bg-red-700"
                                        title="Confirm Permanent Delete"
                                      >
                                        <Check size={12} />
                                      </button>
                                      <button
                                        onClick={() => setConfirmPurgeId(null)}
                                        className="w-6 h-6 bg-white text-zinc-600 rounded border border-zinc-200 flex items-center justify-center"
                                        title="Cancel"
                                      >
                                        <X size={12} />
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      onClick={() => setConfirmPurgeId(cert.id)}
                                      disabled={updatingId === cert.id}
                                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-md text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 transition-colors disabled:opacity-50"
                                      title="Permanently Purge (Admin)"
                                    >
                                      <Trash2 size={13} />
                                      <span>Purge</span>
                                    </button>
                                  )
                                )}
                              </div>
                            ) : confirmDeleteId === cert.id ? (
                              <div className="flex items-center gap-1 bg-red-50 p-1 rounded-md border border-red-100">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-red-600 px-2 shrink-0">
                                  Trash?
                                </span>
                                <button
                                  onClick={() => handleDeleteCertificate(cert.id)}
                                  className="w-7 h-7 bg-red-600 rounded text-white hover:bg-red-700 transition-colors flex items-center justify-center shrink-0 shadow-sm"
                                  title="Confirm Move to Trash"
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} strokeWidth={2.5} />}
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="w-7 h-7 bg-white rounded text-zinc-600 hover:text-zinc-900 border border-zinc-200 hover:bg-zinc-50 transition-colors flex items-center justify-center shrink-0 shadow-sm"
                                  title="Cancel"
                                >
                                  <X size={14} strokeWidth={2.5} />
                                </button>
                              </div>
                            ) : confirmRevokeId === cert.id ? (
                              <div className="flex items-center gap-1 bg-amber-50 p-1 rounded-md border border-amber-200">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-700 px-2 shrink-0">
                                  Revoke?
                                </span>
                                <button
                                  onClick={() => handleToggleStatus(cert.id, cert.status)}
                                  className="w-7 h-7 bg-amber-600 rounded text-white hover:bg-amber-700 transition-colors flex items-center justify-center shrink-0 shadow-sm"
                                  title="Confirm Revoke"
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} strokeWidth={2.5} />}
                                </button>
                                <button
                                  onClick={() => setConfirmRevokeId(null)}
                                  className="w-7 h-7 bg-white rounded text-zinc-600 hover:text-zinc-900 border border-zinc-200 hover:bg-zinc-50 transition-colors flex items-center justify-center shrink-0 shadow-sm"
                                  title="Cancel"
                                >
                                  <X size={14} strokeWidth={2.5} />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">

                                <button
                                  onClick={() => {
                                    if (cert.status !== "revoked") {
                                      setConfirmRevokeId(cert.id);
                                      setConfirmDeleteId(null);
                                    } else {
                                      handleToggleStatus(cert.id, cert.status);
                                    }
                                  }}
                                  disabled={updatingId === cert.id}
                                  className="w-8 h-8 rounded-md text-zinc-400 hover:text-zinc-800 hover:bg-zinc-100 transition-colors flex items-center justify-center shrink-0"
                                  title={cert.status !== "revoked" ? "Revoke Credential" : "Restore Credential"}
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : cert.status !== "revoked" ? <Ban size={14} /> : <CheckCircle2 size={14} />}
                                </button>

                                <button
                                  onClick={() => {
                                    setConfirmDeleteId(cert.id);
                                    setConfirmRevokeId(null);
                                  }}
                                  disabled={updatingId === cert.id}
                                  className="w-8 h-8 rounded-md text-zinc-400 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center shrink-0"
                                  title="Move to Trash"
                                >
                                  {updatingId === cert.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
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
              </div>

              {/* ----- Mobile: stacked cards (hidden on desktop/tablet) ----- */}
              <div className="lg:hidden flex-1 overflow-y-auto overflow-x-hidden bg-white">
                {isTabLoading ? (
                  <div className="flex flex-col items-center justify-center h-full py-20">
                    <Loader2 className="h-8 w-8 text-zinc-400 animate-spin mb-4" />
                    <p className="text-zinc-500 font-medium">Loading credentials...</p>
                  </div>
                ) : (
                  certificates.map((cert) => (
                    <div key={cert.id} className="border-b border-zinc-100 px-4 py-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-zinc-800 truncate" title={cert.recipientName}>{cert.recipientName}</div>
                          <div className="text-[13px] text-zinc-500 truncate" title={cert.recipientEmail || "No email"}>{cert.recipientEmail || "No email"}</div>
                        </div>
                        <div className="shrink-0">{renderStatusBadge(cert)}</div>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[13px] min-w-0">
                        <span className="font-medium text-zinc-700 truncate">
                          {cert.role && cert.role.trim() !== cert.template?.name?.trim() ? cert.role : "Participant"}
                        </span>
                        <span className="text-zinc-300">·</span>
                        <span className="text-zinc-500 truncate">{cert.template?.name || "Standard Template"}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-zinc-400">
                        <span suppressHydrationWarning>Issued {formatUtcDate(cert.issueDate)}</span>
                        {cert.deletedAt ? (
                          <span suppressHydrationWarning className="text-zinc-400">
                            · Trashed {new Date(cert.deletedAt).toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", timeZone: "UTC" })}
                          </span>
                        ) : (
                          <>
                            <span className="text-zinc-300">·</span>
                            {renderValidityControl(cert, true)}
                          </>
                        )}
                      </div>

                      <div className="mt-3 flex items-center gap-2 flex-wrap">
                        {cert.deletedAt ? (
                          <>
                            <div className="flex-1 min-w-[8px]" />
                            <button
                              onClick={() => handleRestoreCertificate(cert.id)}
                              disabled={updatingId === cert.id}
                              className="mob-card-action inline-flex items-center justify-center gap-1.5 h-11 px-4 rounded-md text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200/80 transition-colors shrink-0 disabled:opacity-50"
                              title="Restore from Trash"
                            >
                              {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <RotateCcw size={16} />}
                              <span>Restore</span>
                            </button>
                            {isAdmin && (
                              confirmPurgeId === cert.id ? (
                                <div className="flex items-center gap-1 bg-red-50 p-1 rounded-md border border-red-200 shrink-0">
                                  <button
                                    onClick={() => handlePurgeCertificate(cert.id)}
                                    disabled={updatingId === cert.id}
                                    className="h-9 px-2.5 bg-red-600 text-white rounded text-xs font-semibold"
                                  >
                                    Purge
                                  </button>
                                  <button
                                    onClick={() => setConfirmPurgeId(null)}
                                    className="h-9 px-2.5 bg-white text-zinc-600 rounded border border-zinc-200 text-xs font-semibold"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  onClick={() => setConfirmPurgeId(cert.id)}
                                  disabled={updatingId === cert.id}
                                  className="mob-card-action inline-flex items-center justify-center gap-1.5 h-11 px-3 rounded-md text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/80 transition-colors shrink-0"
                                >
                                  <Trash2 size={15} />
                                  <span>Purge</span>
                                </button>
                              )
                            )}
                          </>
                        ) : (
                          <>
                            <button onClick={() => handleCopyRef(cert.id)} className="mob-card-action w-11 h-11 rounded-md text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors flex items-center justify-center shrink-0" title="Copy cryptographic ref">
                              {copiedId === cert.id ? <Check size={16} strokeWidth={2.5} /> : <Copy size={16} />}
                            </button>
                            <Link href={`/validate?id=${cert.id}`} target="_blank" className="mob-card-action w-11 h-11 rounded-md text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors flex items-center justify-center shrink-0" title="Open public view">
                              <ExternalLink size={16} />
                            </Link>
                            {cert.recipientEmail && (
                              <button
                                onClick={() => handleResendEmail(cert.id)}
                                disabled={resendingId === cert.id}
                                className="mob-card-action w-11 h-11 rounded-md text-zinc-500 hover:text-zinc-800 hover:bg-zinc-100 transition-colors flex items-center justify-center shrink-0 disabled:opacity-50"
                                title="Resend certificate email"
                              >
                                {resendingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                              </button>
                            )}
                            <div className="flex-1 min-w-[8px]" />
                            {confirmDeleteId === cert.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleDeleteCertificate(cert.id)}
                                  className="mob-card-action h-11 px-3 rounded-md bg-red-600 text-white text-xs font-semibold flex items-center justify-center shrink-0"
                                >
                                  {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : "Trash"}
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="mob-card-action h-11 px-3 rounded-md border border-zinc-200 text-zinc-600 text-xs font-medium flex items-center justify-center shrink-0"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : confirmRevokeId === cert.id ? (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => handleToggleStatus(cert.id, cert.status)}
                                  className="mob-card-action h-11 px-3 rounded-md bg-amber-600 hover:bg-amber-700 text-white text-xs font-semibold flex items-center justify-center shrink-0"
                                >
                                  {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : "Revoke"}
                                </button>
                                <button
                                  onClick={() => setConfirmRevokeId(null)}
                                  className="mob-card-action h-11 px-3 rounded-md border border-zinc-200 text-zinc-600 text-xs font-medium flex items-center justify-center shrink-0"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <button
                                  onClick={() => {
                                    if (cert.status !== "revoked") {
                                      setConfirmRevokeId(cert.id);
                                      setConfirmDeleteId(null);
                                    } else {
                                      handleToggleStatus(cert.id, cert.status);
                                    }
                                  }}
                                  disabled={updatingId === cert.id}
                                  className="mob-card-action h-11 px-3 rounded-md bg-zinc-100 text-zinc-700 hover:bg-zinc-200 text-xs font-medium flex items-center justify-center shrink-0"
                                  title={cert.status !== "revoked" ? "Revoke Credential" : "Restore Credential"}
                                >
                                  {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : cert.status !== "revoked" ? "Revoke" : "Restore"}
                                </button>
                                <button
                                  onClick={() => {
                                    setConfirmDeleteId(cert.id);
                                    setConfirmRevokeId(null);
                                  }}
                                  disabled={updatingId === cert.id}
                                  className="mob-card-action w-11 h-11 rounded-md text-zinc-600 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center justify-center shrink-0"
                                  title="Move to Trash"
                                >
                                  {updatingId === cert.id ? <Loader2 size={16} className="animate-spin" /> : <Trash2 size={16} />}
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Brutalist Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            transition={{ type: "spring", stiffness: 500, damping: 30 }}
            className={`fixed bottom-6 right-6 z-50 p-4 rounded-xl shadow-lg border border-zinc-200 ${
              toast.type === 'error' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'
            } flex items-center gap-3`}
          >
            {toast.type === 'error' ? <X size={20} strokeWidth={2} className="text-red-500" /> : <Check size={20} strokeWidth={2} className="text-emerald-500" />}
            <span className="font-medium text-sm">
              {toast.message}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
