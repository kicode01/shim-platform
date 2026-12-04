"use client";

import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import {
  ArrowUpRight,
  X,
  Plus,
  Check,
  Award,
  CalendarDays,
  Building2,
  ShieldCheck,
  Search,
  Download,
  Link2,
  Loader2,
  LifeBuoy,
  Copy,
  Ban,
  Clock,
} from "lucide-react";
import { useState, useEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import QRCode from "qrcode";
import { useToast } from "@/components/ui/ToastProvider";
import { downloadCertificatePdf } from "@/lib/pdf-export";
import SupportModal, { type SupportEventOption } from "@/components/SupportModal";

interface Certificate {
  id: string;
  recipientName: string;
  role: string;
  status: string;
  issueDate: string;
  validityDate?: string | null;
  event: { name: string };
  template: { name: string; designData?: string };
}

interface PortalClientProps {
  user: { name: string; membershipId: string };
  certificates: Certificate[];
  stats: {
    totalCertificates: number;
    eventsAttended: number;
    organizations: number;
    verifications: number;
  };
  insights: {
    events: string[];
    organizations: string[];
  };
  supportEvents?: SupportEventOption[];
}

function IsometricMark({ size = 16, className = "" }: { size?: number; className?: string }) {
  const maskId = `shim-gap-${size}-${className.replace(/[^a-z0-9]/gi, "")}`;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 256 256"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <mask id={maskId}>
        <rect width="256" height="256" fill="#fff" />
        <line x1="28" y1="96" x2="164" y2="96" stroke="#000" strokeWidth="8" strokeLinecap="round" />
        <line x1="92" y1="160" x2="228" y2="160" stroke="#000" strokeWidth="8" strokeLinecap="round" />
      </mask>
      <g mask={`url(#${maskId})`} fill="currentColor">
        <polygon points="32,96 160,96 224,160 96,160" />
        <polygon points="96,32 224,32 160,96 32,96" />
        <polygon points="96,160 224,160 160,224 32,224" />
      </g>
    </svg>
  );
}

function QRGlyph({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="1" y="1" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="2.8" y="2.8" width="1.4" height="1.4" fill="currentColor" />
      <rect x="10" y="1" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="11.8" y="2.8" width="1.4" height="1.4" fill="currentColor" />
      <rect x="1" y="10" width="5" height="5" stroke="currentColor" strokeWidth="1.4" />
      <rect x="2.8" y="11.8" width="1.4" height="1.4" fill="currentColor" />
      <rect x="10" y="10" width="1.6" height="1.6" fill="currentColor" />
      <rect x="13.4" y="10" width="1.6" height="1.6" fill="currentColor" />
      <rect x="10" y="13.4" width="1.6" height="1.6" fill="currentColor" />
      <rect x="13.4" y="13.4" width="1.6" height="1.6" fill="currentColor" />
      <rect x="11.7" y="11.7" width="1.6" height="1.6" fill="currentColor" opacity="0.55" />
    </svg>
  );
}

const INK_ACCENTS = ["#C26328", "#0F766E", "#4338CA", "#8F471C", "#1E3A5F", "#065F46"];

function seedOf(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function initialsOf(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "??";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

type StatusFilter = "all" | "valid" | "expired" | "revoked";

export default function PortalClient({
  user,
  certificates,
  stats,
  insights,
  supportEvents = [],
}: PortalClientProps) {
  const toast = useToast();
  const [showQR, setShowQR] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [downloadingPass, setDownloadingPass] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const isMounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  useEffect(() => {
    if (!showQR) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setShowQR(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showQR]);

  const marks = useMemo(() => {
    const map = new Map<string, number>();
    certificates.forEach((c) => map.set(c.id, seedOf(c.id)));
    return map;
  }, [certificates]);

  const inkOf = (id: string) =>
    INK_ACCENTS[(marks.get(id) ?? seedOf(id)) % INK_ACCENTS.length];

  const statusCounts = useMemo(() => {
    let valid = 0;
    let expired = 0;
    let revoked = 0;
    for (const c of certificates) {
      if (c.status === "valid") valid += 1;
      else if (c.status === "expired") expired += 1;
      else if (c.status === "revoked") revoked += 1;
    }
    return { all: certificates.length, valid, expired, revoked };
  }, [certificates]);

  const filteredCertificates = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return certificates.filter((cert) => {
      if (statusFilter !== "all" && cert.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        cert.role.toLowerCase().includes(q) ||
        cert.event.name.toLowerCase().includes(q) ||
        cert.template.name.toLowerCase().includes(q) ||
        cert.id.toLowerCase().includes(q)
      );
    });
  }, [certificates, searchQuery, statusFilter]);

  const copyText = async (value: string, key: string, successMessage: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(key);
      toast.success(successMessage);
      setTimeout(() => setCopied(null), 1800);
    } catch {
      toast.error("Unable to access clipboard.");
    }
  };

  const handleDownloadPdf = async (cert: Certificate) => {
    setDownloadingId(cert.id);
    try {
      await downloadCertificatePdf({
        certificateId: cert.id,
        recipientName: cert.recipientName,
        role: cert.role,
        eventName: cert.event.name,
        issueDate: cert.issueDate,
        design: cert.template.designData || "{}",
        status: cert.status,
      });
      toast.success(`Downloaded PDF for ${cert.event.name}.`);
    } catch (err) {
      console.error("Wallet PDF download error:", err);
      toast.error("Could not generate PDF. Open the credential to download instead.");
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDownloadPassPng = async () => {
    if (!user.membershipId) return;
    setDownloadingPass(true);
    try {
      const qrDataUrl = await QRCode.toDataURL(user.membershipId, {
        width: 520,
        margin: 2,
        errorCorrectionLevel: "H",
        color: {
          dark: "#120E0C",
          light: "#FFFFFF",
        },
      });

      const canvas = document.createElement("canvas");
      canvas.width = 760;
      canvas.height = 980;
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Canvas unavailable");

      // Dark espresso background
      ctx.fillStyle = "#181310";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Subtle copper accent top rule
      ctx.fillStyle = "#C26328";
      ctx.fillRect(0, 0, canvas.width, 10);

      // Header text
      ctx.fillStyle = "#F5EFE8";
      ctx.font = "700 32px system-ui, -apple-system, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("shim.wallet", canvas.width / 2, 78);

      ctx.fillStyle = "#C8A68E";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("ATTENDEE CHECK-IN PASS", canvas.width / 2, 114);

      // White plate for high-contrast scannable QR
      const plateSize = 540;
      const plateX = (canvas.width - plateSize) / 2;
      const plateY = 156;
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.roundRect(plateX, plateY, plateSize, plateSize, 24);
      ctx.fill();

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error("QR image load failed"));
        img.src = qrDataUrl;
      });
      ctx.drawImage(img, plateX + 20, plateY + 20, plateSize - 40, plateSize - 40);

      // Holder Name & Membership ID
      ctx.fillStyle = "#B8A99D";
      ctx.font = "600 18px system-ui, -apple-system, sans-serif";
      ctx.fillText("HOLDER", canvas.width / 2, 762);

      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 34px system-ui, -apple-system, sans-serif";
      ctx.fillText(user.name, canvas.width / 2, 810);

      ctx.fillStyle = "#E7B48E";
      ctx.font = "700 28px ui-monospace, SFMono-Regular, Menlo, monospace";
      ctx.fillText(user.membershipId, canvas.width / 2, 876);

      ctx.fillStyle = "#8C7D72";
      ctx.font = "500 16px system-ui, -apple-system, sans-serif";
      ctx.fillText("Present this pass at event check-in", canvas.width / 2, 932);

      const pngUrl = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = pngUrl;
      a.download = `SHIM_Pass_${user.membershipId}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast.success("Check-in pass saved as PNG.");
    } catch (err) {
      console.error("Download pass error:", err);
      toast.error("Failed to download pass image.");
    } finally {
      setDownloadingPass(false);
    }
  };

  const totalEvents = Math.max(
    stats.eventsAttended,
    new Set(certificates.map((c) => c.event.name)).size
  );

  const cells = [
    {
      id: "total",
      value: stats.totalCertificates,
      label: "Credentials",
      Icon: Award,
      iconBg: "bg-copper-50 text-copper-700 border-copper-100",
    },
    {
      id: "events",
      value: totalEvents,
      label: "Events",
      Icon: CalendarDays,
      iconBg: "bg-amber-50 text-amber-700 border-amber-100",
    },
    {
      id: "issuers",
      value: stats.organizations,
      label: "Issuers",
      Icon: Building2,
      iconBg: "bg-parchment-100 text-ink-700 border-espresso-900/10",
    },
    {
      id: "verifs",
      value: stats.verifications,
      label: "Verifications",
      Icon: ShieldCheck,
      iconBg: "bg-emerald-50 text-emerald-700 border-emerald-100",
    },
  ];

  const issuedYear = certificates.length
    ? new Date(certificates[0].issueDate).getFullYear()
    : new Date().getFullYear();

  return (
    <div className="flex-1 w-full font-sans bg-parchment-50">
      <div className="max-w-5xl mx-auto w-full px-4 sm:px-8 py-6 sm:py-8">
        {/* Page Header + Holder Identity Card */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white border border-espresso-900/10 rounded-2xl shadow-sm mb-6 overflow-hidden"
        >
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-5">
            <div className="flex items-center gap-4 sm:gap-5 min-w-0 flex-1">
              <div className="w-16 h-16 shrink-0 bg-espresso-950 rounded-2xl flex items-center justify-center overflow-hidden shadow-sm border border-copper-600/30">
                <span className="text-parchment-50 text-[22px] font-bold tracking-[-0.03em] leading-none select-none">
                  {initialsOf(user.name)}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <h1 className="section-title-accent text-xl sm:text-2xl font-bold text-ink-900 tracking-tight leading-tight truncate">
                  {user.name}
                </h1>
                <div className="mt-1.5 pl-3 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    data-compact
                    onClick={() =>
                      copyText(user.membershipId, "id", "Membership ID copied to clipboard.")
                    }
                    className="group inline-flex items-center gap-1.5 text-ink-600 hover:text-copper-700 transition-colors"
                    title="Copy membership ID"
                  >
                    <span className="font-mono text-xs font-semibold tracking-[0.12em] uppercase">
                      {user.membershipId}
                    </span>
                    {copied === "id" ? (
                      <Check size={12} className="text-emerald-600" aria-hidden="true" />
                    ) : (
                      <Copy size={12} className="text-ink-400 group-hover:text-copper-700" aria-hidden="true" />
                    )}
                  </button>
                  <span className="text-ink-400" aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                    Wallet Synced
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0 flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setShowQR(true)}
                className="inline-flex items-center justify-center gap-2 bg-copper-600 hover:bg-copper-700 text-white rounded-xl px-4 h-10 active:translate-y-px transition-all shadow-sm text-sm font-semibold"
              >
                <QRGlyph size={14} />
                <span>Check-In Pass</span>
              </button>
              <Link
                href="/validate"
                className="group inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-ink-800 hover:text-ink-900 border border-espresso-900/15 bg-white rounded-xl px-4 h-10 hover:bg-parchment-50 transition-colors shadow-sm"
              >
                <span>Verify</span>
                <ArrowUpRight size={14} strokeWidth={2} className="text-ink-400 group-hover:text-copper-700 transition-colors" aria-hidden="true" />
              </Link>
              <button
                type="button"
                onClick={() => setShowSupport(true)}
                className="inline-flex items-center justify-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900 border border-espresso-900/15 bg-parchment-50 hover:bg-parchment-100 rounded-xl px-3.5 h-10 transition-colors"
                title="Contact Help & Support"
              >
                <LifeBuoy size={15} aria-hidden="true" />
                <span>Help</span>
              </button>
            </div>
          </div>
        </motion.section>

        {/* Semantic KPI Ribbon */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.06, ease: [0.22, 1, 0.36, 1] }}
          className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6"
        >
          {cells.map((c) => (
            <div
              key={c.id}
              className="relative p-4 sm:p-5 bg-white border border-espresso-900/10 rounded-2xl shadow-sm flex flex-col justify-between hover:border-copper-600/30 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs sm:text-sm font-medium text-ink-600">{c.label}</span>
                <span className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${c.iconBg}`}>
                  <c.Icon size={16} aria-hidden="true" />
                </span>
              </div>
              <AnimatedNumber value={c.value} />
            </div>
          ))}
        </motion.div>

        {/* Credentials List */}
        <motion.section
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white border border-espresso-900/10 rounded-2xl shadow-sm overflow-hidden mb-6"
        >
          <div className="p-5 sm:p-6 border-b border-espresso-900/10 bg-parchment-50/70 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="section-title-accent text-lg font-bold text-ink-900 tracking-tight">
                  My Credentials
                </h2>
                <p className="text-ink-600 text-xs sm:text-sm font-medium mt-0.5 pl-3 tabular-nums">
                  {certificates.length}{" "}
                  {certificates.length === 1 ? "credential" : "credentials"} on file
                </p>
              </div>
              <span
                suppressHydrationWarning
                className="font-mono text-[11px] font-bold tracking-widest uppercase text-ink-600 bg-white border border-espresso-900/10 px-3 py-1.5 rounded-lg tabular-nums shrink-0"
              >
                {String(certificates.length).padStart(2, "0")} / {issuedYear}
              </span>
            </div>

            {certificates.length > 0 && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-parchment-100 border border-espresso-900/10 rounded-xl w-fit">
                  {(
                    [
                      { key: "all", label: `All (${statusCounts.all})` },
                      { key: "valid", label: `Valid (${statusCounts.valid})` },
                      { key: "expired", label: `Expired (${statusCounts.expired})` },
                      { key: "revoked", label: `Revoked (${statusCounts.revoked})` },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.key}
                      type="button"
                      data-compact
                      onClick={() => setStatusFilter(pill.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors tabular-nums ${
                        statusFilter === pill.key
                          ? "bg-white text-ink-900 shadow-sm"
                          : "text-ink-600 hover:text-ink-900"
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search
                    size={15}
                    aria-hidden="true"
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
                  />
                  <input
                    type="text"
                    aria-label="Search credentials"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search role, event, ID…"
                    className="w-full h-9 pl-9 pr-8 rounded-xl border border-espresso-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      data-compact
                      aria-label="Clear credential search"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 p-1 rounded"
                    >
                      <X size={13} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {certificates.length === 0 ? (
            <EmptyLedger userName={user.name} onOpenPass={() => setShowQR(true)} />
          ) : filteredCertificates.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <p className="text-sm font-semibold text-ink-900">No credentials match your filters</p>
              <p className="text-xs text-ink-600 mt-1">
                Try clearing your search or switching back to All credentials.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                }}
                className="mt-4 px-3.5 py-2 rounded-xl border border-espresso-900/15 text-xs font-semibold text-ink-800 hover:bg-parchment-50 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-espresso-900/10">
              {filteredCertificates.map((cert, i) => {
                const ink = inkOf(cert.id);
                const valid = cert.status === "valid";
                const expired = cert.status === "expired";
                const revoked = cert.status === "revoked";
                const isDownloading = downloadingId === cert.id;

                return (
                  <motion.li
                    key={cert.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.25, delay: 0.025 * Math.min(i, 6) }}
                    className="group relative flex flex-col sm:flex-row sm:items-center gap-4 p-5 hover:bg-parchment-50/70 transition-colors"
                  >
                    <span
                      className="absolute left-0 top-0 bottom-0 w-[3px] opacity-0 group-hover:opacity-100 transition-opacity"
                      style={{ backgroundColor: revoked ? "#DC2626" : ink }}
                      aria-hidden="true"
                    />

                    <div className="flex items-start gap-3.5 min-w-0 flex-1">
                      <span
                        className="shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-[13px] font-bold"
                        style={{ backgroundColor: `${ink}16`, color: ink }}
                        aria-hidden="true"
                      >
                        {initialsOf(cert.role || cert.event.name)}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Link
                            href={`/validate?id=${encodeURIComponent(cert.id)}`}
                            className="text-sm sm:text-base font-bold text-ink-900 hover:text-copper-700 tracking-tight truncate transition-colors"
                          >
                            {cert.role}
                          </Link>
                          {valid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest uppercase text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-md">
                              <Check size={9} strokeWidth={3} aria-hidden="true" />
                              Valid
                            </span>
                          ) : expired ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest uppercase text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                              <Clock size={9} strokeWidth={2.5} aria-hidden="true" />
                              Expired
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold tracking-widest uppercase text-red-700 bg-red-50 border border-red-200 px-2 py-0.5 rounded-md">
                              <Ban size={9} strokeWidth={2.5} aria-hidden="true" />
                              {revoked ? "Revoked" : cert.status}
                            </span>
                          )}
                        </div>

                        <p className="text-sm font-medium text-ink-600 truncate mt-0.5">
                          {cert.event.name}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1.5 font-mono text-[11px] text-ink-500">
                          <span className="truncate max-w-[11rem]">{cert.template.name}</span>
                          <span className="text-ink-400" aria-hidden="true">·</span>
                          <span suppressHydrationWarning className="tabular-nums whitespace-nowrap">
                            Issued {formatDate(cert.issueDate)}
                          </span>
                          {cert.validityDate && (
                            <>
                              <span className="text-ink-400" aria-hidden="true">·</span>
                              <span
                                suppressHydrationWarning
                                className={`tabular-nums whitespace-nowrap ${
                                  expired ? "text-amber-800 font-semibold" : ""
                                }`}
                              >
                                {expired ? "Expired" : "Valid til"} {formatDate(cert.validityDate)}
                              </span>
                            </>
                          )}
                          <span className="hidden md:inline text-ink-400" aria-hidden="true">·</span>
                          <span className="hidden md:inline text-ink-500 truncate max-w-[10rem] select-all">
                            {cert.id}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Direct, non-nested action controls */}
                    <div className="flex items-center gap-2 shrink-0 pl-14 sm:pl-0 flex-wrap">
                      <button
                        type="button"
                        data-compact
                        onClick={() => handleDownloadPdf(cert)}
                        disabled={isDownloading}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-parchment-100 hover:bg-parchment-200 text-ink-900 border border-espresso-900/10 transition-colors disabled:opacity-60"
                        title="Download PDF certificate"
                      >
                        {isDownloading ? (
                          <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                        ) : (
                          <Download size={13} aria-hidden="true" />
                        )}
                        <span>{isDownloading ? "Exporting…" : "PDF"}</span>
                      </button>

                      <button
                        type="button"
                        data-compact
                        onClick={() => {
                          const verifyUrl = `${window.location.origin}/validate?id=${encodeURIComponent(cert.id)}`;
                          void copyText(verifyUrl, `link-${cert.id}`, "Verification link copied.");
                        }}
                        className="inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-xl text-xs font-semibold bg-white hover:bg-parchment-50 text-ink-700 border border-espresso-900/15 transition-colors"
                        title="Copy public verification link"
                      >
                        {copied === `link-${cert.id}` ? (
                          <Check size={13} className="text-emerald-600" aria-hidden="true" />
                        ) : (
                          <Link2 size={13} aria-hidden="true" />
                        )}
                        <span>{copied === `link-${cert.id}` ? "Copied" : "Copy Link"}</span>
                      </button>

                      <Link
                        href={`/validate?id=${encodeURIComponent(cert.id)}`}
                        className="inline-flex items-center justify-center gap-1 h-9 px-3 rounded-xl text-xs font-semibold bg-copper-600 hover:bg-copper-700 text-white transition-colors shadow-sm"
                      >
                        <span>Open</span>
                        <ArrowUpRight size={13} aria-hidden="true" />
                      </Link>
                    </div>
                  </motion.li>
                );
              })}
            </ul>
          )}
        </motion.section>

        {/* Provenance Summary */}
        {certificates.length > 0 &&
          (insights.events.length > 0 || insights.organizations.length > 0) && (
            <motion.section
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.14, ease: [0.22, 1, 0.36, 1] }}
              className="grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              {insights.organizations.length > 0 && (
                <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 sm:p-6 shadow-sm">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-500 mb-3.5">
                    Issued By
                  </div>
                  <ul className="space-y-2.5">
                    {insights.organizations.slice(0, 4).map((name) => (
                      <li key={name} className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-copper-600 shrink-0" />
                        <span className="text-sm font-medium text-ink-800 truncate">{name}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {insights.events.length > 0 && (
                <div className="bg-white border border-espresso-900/10 rounded-2xl p-5 sm:p-6 shadow-sm">
                  <div className="text-xs font-bold uppercase tracking-wider text-ink-500 mb-3.5">
                    Event History
                  </div>
                  <ul className="space-y-2.5">
                    {insights.events.slice(0, 5).map((name) => (
                      <li key={name} className="flex items-center gap-2.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-copper-600 shrink-0" />
                        <span className="text-sm font-medium text-ink-800 truncate">{name}</span>
                      </li>
                    ))}
                    {insights.events.length > 5 && (
                      <li className="font-mono text-xs text-ink-500 pl-4">
                        +{insights.events.length - 5} more
                      </li>
                    )}
                  </ul>
                </div>
              )}
            </motion.section>
          )}
      </div>

      {/* Check-In Pass Modal (AnimatePresence properly wraps conditional mount) */}
      {isMounted
        ? createPortal(
            <AnimatePresence>
              {showQR && (
                <motion.div
                  key="checkin-pass-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-espresso-950/75 backdrop-blur-sm overscroll-contain"
                  onClick={() => setShowQR(false)}
                >
                  <motion.div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="checkin-pass-title"
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.96, y: 10 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-[420px] max-h-[calc(100vh-2rem)] overflow-y-auto"
                  >
                    <div className="bg-white border border-espresso-900/15 rounded-2xl shadow-2xl overflow-hidden">
                      <div className="flex items-center justify-between px-5 py-3.5 border-b border-espresso-900/10 bg-parchment-50">
                        <div className="flex items-center gap-2">
                          <IsometricMark size={13} className="text-copper-700" />
                          <h2
                            id="checkin-pass-title"
                            className="text-xs font-bold tracking-widest uppercase text-ink-700"
                          >
                            Check-In Pass
                          </h2>
                        </div>
                        <button
                          type="button"
                          data-compact
                          onClick={() => setShowQR(false)}
                          className="p-1 rounded-lg text-ink-500 hover:text-ink-900 hover:bg-parchment-200/70 transition-colors"
                          aria-label="Close check-in pass"
                        >
                          <X size={16} aria-hidden="true" />
                        </button>
                      </div>

                      <div className="bg-espresso-950 relative overflow-hidden">
                        <div
                          className="absolute inset-0 opacity-[0.06] pointer-events-none"
                          style={{
                            backgroundImage:
                              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                            backgroundSize: "24px 24px",
                          }}
                        />
                        <span className="absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-copper-500/60" aria-hidden="true" />
                        <span className="absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-copper-500/60" aria-hidden="true" />

                        <div className="relative z-10 p-6 flex flex-col items-center">
                          {/* High-contrast 208px QR code on crisp white plate for reliable door scanning */}
                          <div className="bg-white p-4 rounded-2xl shadow-lg">
                            <QRCodeSVG
                              value={user.membershipId}
                              size={208}
                              level="H"
                              includeMargin={false}
                              fgColor="#120E0C"
                              bgColor="#FFFFFF"
                            />
                          </div>

                          <div className="mt-5 w-full">
                            <div className="text-[10px] font-bold tracking-widest uppercase text-parchment-300/80 mb-0.5">
                              Holder
                            </div>
                            <div className="text-white text-base font-bold tracking-tight truncate">
                              {user.name}
                            </div>
                          </div>

                          <button
                            type="button"
                            data-compact
                            onClick={() =>
                              copyText(user.membershipId, "modal", "Membership ID copied.")
                            }
                            className="mt-4 w-full flex items-center justify-between border-t border-white/15 pt-3.5 group"
                          >
                            <span className="font-mono text-xs tracking-[0.16em] text-parchment-100 group-hover:text-white transition-colors break-all pr-3">
                              {user.membershipId}
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-copper-300 group-hover:text-copper-200 transition-colors shrink-0">
                              {copied === "modal" ? "Copied" : "Copy"}
                            </span>
                          </button>
                        </div>
                      </div>

                      <div className="px-5 py-4 space-y-3 bg-white">
                        <p className="text-xs leading-relaxed text-ink-600">
                          Present this pass at event check-in. Every credential issued to{" "}
                          <span className="text-ink-900 font-semibold font-mono">
                            {user.membershipId}
                          </span>{" "}
                          appears in your wallet automatically.
                        </p>
                        <button
                          type="button"
                          onClick={handleDownloadPassPng}
                          disabled={downloadingPass}
                          className="w-full h-10 rounded-xl bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-60"
                        >
                          {downloadingPass ? (
                            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                          ) : (
                            <Download size={14} aria-hidden="true" />
                          )}
                          <span>{downloadingPass ? "Generating PNG…" : "Download Pass (PNG)"}</span>
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>,
            document.body
          )
        : null}

      <SupportModal
        isOpen={showSupport}
        onClose={() => setShowSupport(false)}
        events={supportEvents}
      />
    </div>
  );
}

function AnimatedNumber({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const first = useRef(true);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!first.current) {
      el.textContent = String(value);
      return;
    }
    first.current = false;
    if (value === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = String(value);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const dur = 480;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(value * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);

  return (
    <span ref={ref} className="mt-2 text-3xl font-bold text-ink-900 tracking-tight tabular-nums">
      {value}
    </span>
  );
}

function EmptyLedger({
  userName,
  onOpenPass,
}: {
  userName: string;
  onOpenPass: () => void;
}) {
  return (
    <div className="relative min-h-[300px] flex items-center justify-center px-6 py-10">
      <div className="flex flex-col items-center text-center max-w-md">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-2xl border border-dashed border-copper-600/40 bg-copper-50 mb-4">
          <Plus size={18} className="text-copper-700" strokeWidth={2} aria-hidden="true" />
        </span>
        <h3 className="text-base font-bold text-ink-900 tracking-tight">
          No credentials on file yet
        </h3>
        <p className="text-sm text-ink-600 mt-1.5 leading-relaxed">
          Nothing has been issued to{" "}
          <span className="text-ink-900 font-semibold">{userName}</span> yet. Show your
          check-in pass at an event and your credentials will appear here automatically.
        </p>
        <button
          type="button"
          onClick={onOpenPass}
          className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold transition-colors shadow-sm"
        >
          <QRGlyph size={13} />
          <span>Open Check-In Pass</span>
        </button>
      </div>
    </div>
  );
}
