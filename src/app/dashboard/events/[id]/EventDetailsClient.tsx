"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  ArrowLeft,
  Download,
  CheckCircle2,
  CircleDashed,
  Users,
  Search,
  X,
  Settings2,
  Save,
  Loader2,
  LayoutTemplate,
  Trash2,
  ShieldAlert,
  QrCode,
  Mail,
  Sparkles,
} from "lucide-react";

interface AttendeeItem {
  id: string;
  name: string;
  email: string;
  role: string;
  checkedInAt: string;
  hasCertificate: boolean;
  certificateId?: string;
  certificateStatus?: string;
}

interface EventItem {
  id: string;
  name: string;
  date: string | null;
  description: string | null;
  defaultRole: string;
  defaultTemplateId: string | null;
}

interface TemplateItem {
  id: string;
  name: string;
}

export default function EventDetailsClient({
  event: initialEvent,
  attendances,
  templates,
}: {
  event: EventItem;
  attendances: AttendeeItem[];
  templates: TemplateItem[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [activeMobileTab, setActiveMobileTab] = useState<"roster" | "settings">("roster");
  const [searchTerm, setSearchTerm] = useState("");
  const [savedEvent, setSavedEvent] = useState(initialEvent);
  const [event, setEvent] = useState(initialEvent);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [pendingRevokeAttendee, setPendingRevokeAttendee] = useState<AttendeeItem | null>(null);
  const [showBulkIssueDialog, setShowBulkIssueDialog] = useState(false);
  const [isBulkIssuing, setIsBulkIssuing] = useState(false);

  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [issuingId, setIssuingId] = useState<string | null>(null);

  const pendingAttendees = useMemo(
    () => attendances.filter((a) => !a.hasCertificate),
    [attendances]
  );

  const activeTemplate = useMemo(() => {
    const id = event.defaultTemplateId || templates[0]?.id;
    return templates.find((t) => t.id === id) || null;
  }, [event.defaultTemplateId, templates]);

  const isDirty = useMemo(() => {
    const dateA = event.date ? event.date.split("T")[0] : "";
    const dateB = savedEvent.date ? savedEvent.date.split("T")[0] : "";
    return (
      event.name !== savedEvent.name ||
      dateA !== dateB ||
      (event.description || "") !== (savedEvent.description || "") ||
      (event.defaultRole || "") !== (savedEvent.defaultRole || "") ||
      (event.defaultTemplateId || "") !== (savedEvent.defaultTemplateId || "")
    );
  }, [event, savedEvent]);

  const handleResendEmail = async (att: AttendeeItem) => {
    if (!att.certificateId) return;
    setResendingId(att.certificateId);
    try {
      const res = await fetch(`/api/certificates/${att.certificateId}/resend`, {
        method: "POST",
      });
      if (res.ok) {
        toast.success(`Certificate email resent to ${att.email}.`);
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.error || data?.message || "Failed to resend email.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error resending email.");
    } finally {
      setResendingId(null);
    }
  };

  const handleIssueCertificate = async (att: AttendeeItem) => {
    const templateIdToUse = event.defaultTemplateId || templates[0]?.id;
    if (!templateIdToUse) {
      toast.error("Create or select a template before issuing credentials.");
      return;
    }
    setIssuingId(att.id);
    try {
      const res = await fetch("/api/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          recipientName: att.name,
          recipientEmail: att.email,
          role: att.role || event.defaultRole || "Participant",
          eventId: event.id,
          templateId: templateIdToUse,
        }),
      });
      if (res.ok) {
        toast.success(`Issued credential to ${att.name}.`);
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Failed to issue credential.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error issuing credential.");
    } finally {
      setIssuingId(null);
    }
  };

  const handleBulkIssuePending = async () => {
    if (!activeTemplate || pendingAttendees.length === 0) {
      toast.error("Create or select a template before bulk issuing.");
      setShowBulkIssueDialog(false);
      return;
    }
    setIsBulkIssuing(true);
    try {
      const res = await fetch("/api/certificates/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          templateId: activeTemplate.id,
          defaultRole: event.defaultRole || "Participant",
          defaultEventId: event.id,
          recipients: pendingAttendees.map((a) => ({
            name: a.name,
            email: a.email,
            role: a.role || event.defaultRole || "Participant",
          })),
        }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok) {
        const issuedCount = Array.isArray(data?.certificates)
          ? data.certificates.length
          : data?.count ?? pendingAttendees.length;
        toast.success(`Issued ${issuedCount} pending credential${issuedCount === 1 ? "" : "s"}.`);
        setShowBulkIssueDialog(false);
        router.refresh();
      } else {
        toast.error(data?.message || "Failed to bulk issue credentials.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error during bulk credential issuance.");
    } finally {
      setIsBulkIssuing(false);
    }
  };

  const filtered = attendances.filter(
    (a) =>
      a.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      a.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDeleteEvent = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success(`Deleted "${event.name}".`);
        router.push("/dashboard/events");
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Failed to delete event.");
        setIsDeleting(false);
        setShowDeleteDialog(false);
      }
    } catch (e) {
      console.error(e);
      toast.error("Error deleting event.");
      setIsDeleting(false);
      setShowDeleteDialog(false);
    }
  };

  const executeToggleRevoke = async (att: AttendeeItem) => {
    if (!att.certificateId) return;
    setRevokingId(att.certificateId);
    try {
      const res = await fetch(`/api/certificates/${att.certificateId}/revoke`, {
        method: "PUT",
      });
      if (res.ok) {
        toast.success(
          att.certificateStatus === "revoked"
            ? `Restored credential for ${att.name}.`
            : `Revoked credential for ${att.name}.`
        );
        setPendingRevokeAttendee(null);
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Failed to update credential status.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error updating credential status.");
    } finally {
      setRevokingId(null);
    }
  };

  const handleExportCsv = () => {
    if (attendances.length === 0) {
      toast.info("No attendee records available to export.");
      return;
    }
    const headers = ["name", "email", "role"];
    const escapeCsv = (val: string | null | undefined) =>
      `"${String(val || "").replace(/"/g, '""')}"`;
    const rows = filtered.map((a) => [
      escapeCsv(a.name),
      escapeCsv(a.email),
      escapeCsv(a.role),
    ]);
    const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    const safeTitle = (event.name || "Event").replace(/[^\w\s-]/g, "").replace(/\s+/g, "_");
    link.setAttribute("download", `Attendees_${safeTitle}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    toast.success(`Exported ${filtered.length} attendee${filtered.length === 1 ? "" : "s"} to CSV.`);
  };

  const handleSaveSettings = async () => {
    if (!event.name.trim()) {
      toast.error("Event name is required.");
      return;
    }
    setSaving(true);
    setSaveSuccess(false);
    try {
      const res = await fetch(`/api/events/${event.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: event.name.trim(),
          date: event.date,
          description: event.description,
          defaultRole: event.defaultRole,
          defaultTemplateId: event.defaultTemplateId,
        }),
      });
      if (res.ok) {
        setSavedEvent({ ...event, name: event.name.trim() });
        setSaveSuccess(true);
        toast.success("Event configuration saved.");
        setTimeout(() => setSaveSuccess(false), 2000);
        router.refresh();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.message || "Failed to save settings.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Error saving settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 sm:gap-6 mb-4 sm:mb-6 shrink-0">
        <div className="min-w-0">
          <Link
            href="/dashboard/events"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-ink-600 hover:text-ink-900 transition-colors mb-2"
          >
            <ArrowLeft size={15} aria-hidden="true" /> Back to Events
          </Link>
          <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight truncate">
            {event.name}
          </h1>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3 mt-0.5">
            Manage attendee check-ins, kiosk display, and credential defaults
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 shrink-0">
          {pendingAttendees.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!activeTemplate) {
                  toast.error("Create a certificate template first before issuing credentials.");
                  return;
                }
                setShowBulkIssueDialog(true);
              }}
              className="h-9 sm:h-10 px-3 sm:px-4 bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
            >
              <Sparkles size={15} aria-hidden="true" />
              <span>Issue Pending ({pendingAttendees.length})</span>
            </button>
          )}
          <Link
            href={`/kiosk/${event.id}`}
            target="_blank"
            title="Open full-screen Kiosk QR display for projector or tablet"
            className="h-9 sm:h-10 px-3 sm:px-4 bg-white border border-espresso-900/15 text-ink-800 text-xs sm:text-sm font-semibold rounded-xl hover:bg-parchment-50 hover:border-espresso-900/25 transition-colors shadow-sm flex items-center gap-1.5"
          >
            <LayoutTemplate size={15} aria-hidden="true" />
            <span>Kiosk QR</span>
          </Link>
          <Link
            href={`/scanner/${event.id}`}
            title="Open staff door scanner to scan attendee passes"
            className="h-9 sm:h-10 px-3 sm:px-4 bg-copper-600 hover:bg-copper-700 text-white text-xs sm:text-sm font-semibold rounded-xl transition-colors shadow-sm flex items-center gap-1.5"
          >
            <QrCode size={15} aria-hidden="true" />
            <span>Door Scanner</span>
          </Link>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={attendances.length === 0}
            className="h-9 sm:h-10 px-3 sm:px-4 bg-white border border-espresso-900/15 text-ink-700 hover:bg-parchment-50 text-xs sm:text-sm font-medium rounded-xl transition-colors shadow-sm flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download size={15} aria-hidden="true" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>
        </div>
      </div>

      {/* Mobile App Segmented Control */}
      <div className="lg:hidden flex p-1 bg-parchment-100 rounded-xl mb-3 sm:mb-6 border border-espresso-900/10 shrink-0">
        <button
          type="button"
          onClick={() => setActiveMobileTab("roster")}
          className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeMobileTab === "roster"
              ? "bg-white text-ink-900 shadow-sm"
              : "text-ink-600 hover:text-ink-900"
          }`}
        >
          <Users size={14} aria-hidden="true" />
          <span className="tabular-nums">Attendees ({attendances.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMobileTab("settings")}
          className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeMobileTab === "settings"
              ? "bg-white text-ink-900 shadow-sm"
              : "text-ink-600 hover:text-ink-900"
          }`}
        >
          <Settings2 size={14} aria-hidden="true" />
          <span>Settings</span>
          {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-copper-600" aria-hidden="true" />}
        </button>
      </div>

      {/* Split Layout: Attendees (Left) & Settings (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0 overflow-hidden">
        {/* Left: Attendees Viewer */}
        <div
          className={`lg:col-span-8 flex-col min-h-0 bg-white border border-espresso-900/10 rounded-xl overflow-hidden shadow-sm relative ${
            activeMobileTab === "roster" ? "flex flex-1" : "hidden lg:flex"
          }`}
        >
          {/* Table Header & Search */}
          <div className="p-3 sm:p-4 border-b border-espresso-900/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 bg-parchment-50 shrink-0">
            <div className="hidden sm:flex items-center gap-2 text-ink-900 font-semibold text-sm tabular-nums">
              <Users size={17} className="text-copper-700" aria-hidden="true" />
              <span>Attendees ({attendances.length})</span>
              {pendingAttendees.length > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200/70">
                  {pendingAttendees.length} pending
                </span>
              )}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                aria-hidden="true"
                className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
              />
              <input
                type="text"
                placeholder="Search attendees…"
                aria-label="Search attendees"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-8 py-2 sm:py-1.5 bg-white border border-espresso-900/15 text-ink-900 rounded-xl focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 transition-all placeholder:text-ink-400 text-xs sm:text-sm shadow-sm"
              />
              {searchTerm && (
                <button
                  type="button"
                  data-compact
                  aria-label="Clear search"
                  onClick={() => setSearchTerm("")}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 p-1 rounded"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* Content */}
          <div className="flex-1 flex flex-col min-h-0 bg-white overflow-hidden">
            {attendances.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center h-full text-ink-500">
                <Users size={32} className="mx-auto mb-3 text-ink-400" aria-hidden="true" />
                <p className="text-sm font-semibold text-ink-800">No one has checked in yet</p>
                <p className="text-xs mt-1 text-ink-500 max-w-xs">
                  Open Kiosk QR on a screen or scan attendee passes with the Door Scanner to record check-ins.
                </p>
              </div>
            ) : filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center h-full text-ink-500">
                <p className="text-sm font-semibold text-ink-800">No attendees match your search.</p>
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="mt-3 px-3 py-1.5 rounded-lg border border-espresso-900/15 text-xs font-medium text-ink-700 hover:bg-parchment-50"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <>
                {/* Mobile Cards */}
                <div
                  className="lg:hidden flex-1 min-h-0 overflow-y-auto bg-white divide-y divide-espresso-900/10 overscroll-contain touch-pan-y"
                  style={{ WebkitOverflowScrolling: "touch" }}
                >
                  {filtered.map((att) => (
                    <div key={att.id} className="p-4 flex flex-col gap-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="font-semibold text-sm text-ink-900 truncate">{att.name}</div>
                          <div className="text-xs text-ink-600 truncate mt-0.5">{att.email}</div>
                        </div>
                        <span className="shrink-0 inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-parchment-100 text-ink-700 border border-espresso-900/10">
                          {att.role}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2 border-t border-espresso-900/10 text-xs flex-wrap">
                        <span suppressHydrationWarning className="text-ink-500 tabular-nums">
                          {new Date(att.checkedInAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </span>
                        <div>
                          {att.hasCertificate ? (
                            att.certificateStatus === "revoked" ? (
                              <div className="flex items-center gap-2">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                                  <ShieldAlert size={10} aria-hidden="true" /> Revoked
                                </span>
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => executeToggleRevoke(att)}
                                  disabled={revokingId === att.certificateId}
                                  className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 underline disabled:opacity-50"
                                >
                                  {revokingId === att.certificateId ? "Wait…" : "Restore"}
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2.5">
                                {att.certificateStatus === "expired" ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200">
                                    <ShieldAlert size={10} aria-hidden="true" /> Expired
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    <CheckCircle2 size={10} aria-hidden="true" /> Issued
                                  </span>
                                )}
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => handleResendEmail(att)}
                                  disabled={resendingId === att.certificateId}
                                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-copper-700 hover:text-copper-800 disabled:opacity-50"
                                  title="Resend email"
                                >
                                  <Mail size={11} aria-hidden="true" />
                                  <span>{resendingId === att.certificateId ? "…" : "Resend"}</span>
                                </button>
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => setPendingRevokeAttendee(att)}
                                  disabled={revokingId === att.certificateId}
                                  className="text-[11px] font-semibold text-red-700 hover:text-red-800 underline disabled:opacity-50"
                                >
                                  {revokingId === att.certificateId ? "Wait…" : "Revoke"}
                                </button>
                              </div>
                            )
                          ) : (
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-parchment-100 text-ink-600 border border-espresso-900/10 shrink-0">
                                <CircleDashed size={10} className="shrink-0" aria-hidden="true" /> Pending
                              </span>
                              <button
                                type="button"
                                data-compact
                                onClick={() => handleIssueCertificate(att)}
                                disabled={issuingId === att.id}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-copper-50 text-copper-700 hover:bg-copper-100 border border-copper-200 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                              >
                                {issuingId === att.id ? (
                                  <Loader2 size={10} className="animate-spin shrink-0" aria-hidden="true" />
                                ) : (
                                  <CheckCircle2 size={10} className="shrink-0" aria-hidden="true" />
                                )}
                                <span>{issuingId === att.id ? "Issuing…" : "Issue Now"}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop: single semantic table with sticky header */}
                <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto bg-white">
                  <table className="w-full table-fixed text-sm border-collapse">
                    <thead className="sticky top-0 z-10 bg-parchment-50 border-b border-espresso-900/10">
                      <tr>
                        <th scope="col" className="w-[30%] px-5 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                          Attendee
                        </th>
                        <th scope="col" className="w-[16%] px-5 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                          Role
                        </th>
                        <th scope="col" className="w-[20%] px-5 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                          Checked In
                        </th>
                        <th scope="col" className="w-[34%] px-5 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                          Credential Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-espresso-900/10">
                      {filtered.map((att) => (
                        <tr key={att.id} className="hover:bg-parchment-50/70 transition-colors">
                          <td className="px-5 py-3 overflow-hidden">
                            <div className="font-semibold text-ink-900 truncate">{att.name}</div>
                            <div className="text-ink-600 truncate mt-0.5 text-xs">{att.email}</div>
                          </td>
                          <td className="px-5 py-3">
                            <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-xs font-medium bg-parchment-100 text-ink-700 border border-espresso-900/10 truncate max-w-full">
                              {att.role}
                            </span>
                          </td>
                          <td className="px-5 py-3">
                            <div suppressHydrationWarning className="text-ink-600 text-xs whitespace-nowrap tabular-nums">
                              {new Date(att.checkedInAt).toLocaleString("en-US", {
                                month: "short",
                                day: "numeric",
                                hour: "numeric",
                                minute: "2-digit",
                              })}
                            </div>
                          </td>
                          <td className="px-5 py-3">
                            {att.hasCertificate ? (
                              att.certificateStatus === "revoked" ? (
                                <div className="flex items-center gap-2.5 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200 shrink-0">
                                    <ShieldAlert size={10} className="shrink-0" aria-hidden="true" /> Revoked
                                  </span>
                                  <button
                                    type="button"
                                    data-compact
                                    onClick={() => executeToggleRevoke(att)}
                                    disabled={revokingId === att.certificateId}
                                    className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 underline disabled:opacity-50 shrink-0"
                                  >
                                    {revokingId === att.certificateId ? "Wait…" : "Restore"}
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center gap-2.5 whitespace-nowrap">
                                  {att.certificateStatus === "expired" ? (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-orange-50 text-orange-700 border border-orange-200 shrink-0">
                                      <ShieldAlert size={10} className="shrink-0" aria-hidden="true" /> Expired
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                                      <CheckCircle2 size={10} className="shrink-0" aria-hidden="true" /> Issued
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    data-compact
                                    onClick={() => handleResendEmail(att)}
                                    disabled={resendingId === att.certificateId}
                                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-copper-700 hover:text-copper-800 disabled:opacity-50 shrink-0"
                                    title="Resend email"
                                  >
                                    <Mail size={12} className="shrink-0" aria-hidden="true" />
                                    <span>{resendingId === att.certificateId ? "Sending…" : "Resend"}</span>
                                  </button>
                                  <button
                                    type="button"
                                    data-compact
                                    onClick={() => setPendingRevokeAttendee(att)}
                                    disabled={revokingId === att.certificateId}
                                    className="text-[11px] font-semibold text-red-700 hover:text-red-800 underline disabled:opacity-50 shrink-0"
                                  >
                                    {revokingId === att.certificateId ? "Wait…" : "Revoke"}
                                  </button>
                                </div>
                              )
                            ) : (
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-parchment-100 text-ink-600 border border-espresso-900/10 shrink-0">
                                  <CircleDashed size={10} className="shrink-0" aria-hidden="true" /> Pending
                                </span>
                                <button
                                  type="button"
                                  data-compact
                                  onClick={() => handleIssueCertificate(att)}
                                  disabled={issuingId === att.id}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-copper-50 text-copper-700 hover:bg-copper-100 border border-copper-200 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
                                  title="Issue certificate now"
                                >
                                  {issuingId === att.id ? (
                                    <Loader2 size={10} className="animate-spin shrink-0" aria-hidden="true" />
                                  ) : (
                                    <CheckCircle2 size={10} className="shrink-0" aria-hidden="true" />
                                  )}
                                  <span>{issuingId === att.id ? "Issuing…" : "Issue Now"}</span>
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Right: Administrative Settings */}
        <div
          className={`lg:col-span-4 flex-col bg-white border border-espresso-900/10 rounded-xl overflow-hidden shadow-sm ${
            activeMobileTab === "settings" ? "flex flex-1 min-h-0" : "hidden lg:flex"
          }`}
        >
          <div className="p-4 border-b border-espresso-900/10 bg-parchment-50 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Settings2 size={17} className="text-copper-700" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-ink-900">Configuration</h2>
            </div>
            <button
              type="button"
              data-compact
              title="Delete Event"
              aria-label="Delete Event"
              onClick={() => setShowDeleteDialog(true)}
              disabled={isDeleting}
              className="inline-flex items-center justify-center h-8 px-2.5 gap-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
            >
              {isDeleting ? <Loader2 size={14} className="animate-spin" aria-hidden="true" /> : <Trash2 size={14} aria-hidden="true" />}
              <span>Delete</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <div>
              <label htmlFor="evt-edit-name" className="block text-sm font-medium text-ink-800 mb-1">
                Event Name *
              </label>
              <input
                id="evt-edit-name"
                type="text"
                className="input-field py-2"
                value={event.name}
                onChange={(e) => setEvent({ ...event, name: e.target.value })}
                required
              />
            </div>

            <div>
              <label htmlFor="evt-edit-date" className="block text-sm font-medium text-ink-800 mb-1">
                Event Date
              </label>
              <input
                id="evt-edit-date"
                type="date"
                className="input-field py-2"
                value={event.date ? event.date.split("T")[0] : ""}
                onChange={(e) =>
                  setEvent({
                    ...event,
                    date: e.target.value ? new Date(e.target.value).toISOString() : null,
                  })
                }
              />
            </div>

            <div>
              <label htmlFor="evt-edit-desc" className="block text-sm font-medium text-ink-800 mb-1">
                Description
              </label>
              <textarea
                id="evt-edit-desc"
                className="input-field py-2"
                rows={2}
                value={event.description || ""}
                onChange={(e) => setEvent({ ...event, description: e.target.value })}
                placeholder="Brief description of the event…"
              />
            </div>

            <div className="h-px bg-espresso-900/10 my-2" />

            <div>
              <label htmlFor="evt-edit-role" className="block text-sm font-medium text-ink-800 mb-1">
                Default Attendee Role
              </label>
              <p className="text-xs text-ink-500 mb-2">
                Pre-selected role assigned when attendees check in.
              </p>
              <input
                id="evt-edit-role"
                type="text"
                className="input-field py-2"
                value={event.defaultRole}
                onChange={(e) => setEvent({ ...event, defaultRole: e.target.value })}
                placeholder="e.g. Participant, Speaker, VIP"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-ink-800 mb-1">
                Auto-Issue on Check-In
              </span>
              <p className="text-xs text-ink-500 mb-2">
                Select a template to instantly issue credentials upon check-in.
              </p>
              <div className="relative">
                <Select
                  value={event.defaultTemplateId || ""}
                  onChange={(value) => setEvent({ ...event, defaultTemplateId: value || null })}
                  options={[
                    { value: "", label: "No Automated Issuance" },
                    ...templates.map((t) => ({ value: t.id, label: t.name })),
                  ]}
                  placeholder="No Automated Issuance"
                  className="w-full"
                  dropdownClassName="w-full"
                />
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-espresso-900/10 bg-parchment-50 shrink-0">
            <button
              type="button"
              onClick={handleSaveSettings}
              disabled={saving || (!isDirty && !saveSuccess)}
              className="w-full h-10 px-4 bg-copper-600 hover:bg-copper-700 text-white text-sm font-semibold rounded-xl transition-colors shadow-sm flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  <span>Saving…</span>
                </>
              ) : saveSuccess ? (
                <>
                  <CheckCircle2 size={15} aria-hidden="true" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Save size={15} aria-hidden="true" />
                  <span>{isDirty ? "Save Changes" : "No Unsaved Changes"}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Delete Event Dialog */}
      <ConfirmDialog
        open={showDeleteDialog}
        title={`Delete "${event.name}"?`}
        description="This permanently removes the event and its attendance check-in records. Previously issued credentials remain in your Credentials ledger."
        confirmLabel="Delete Event"
        variant="danger"
        loading={isDeleting}
        onCancel={() => setShowDeleteDialog(false)}
        onConfirm={handleDeleteEvent}
      />

      {/* Revoke Attendee Credential Dialog */}
      <ConfirmDialog
        open={Boolean(pendingRevokeAttendee)}
        title={`Revoke credential for ${pendingRevokeAttendee?.name || "attendee"}?`}
        description="Public verification links for this credential will immediately report it as Revoked. You can restore it anytime."
        confirmLabel="Revoke Credential"
        variant="danger"
        loading={Boolean(pendingRevokeAttendee && revokingId === pendingRevokeAttendee.certificateId)}
        onCancel={() => setPendingRevokeAttendee(null)}
        onConfirm={async () => {
          if (pendingRevokeAttendee) {
            await executeToggleRevoke(pendingRevokeAttendee);
          }
        }}
      />

      {/* Bulk Issue Pending Attendees Dialog */}
      <ConfirmDialog
        open={showBulkIssueDialog}
        title={`Issue ${pendingAttendees.length} pending credential${pendingAttendees.length === 1 ? "" : "s"}?`}
        description={`Credentials will be issued using "${activeTemplate?.name || "your default template"}" for all ${pendingAttendees.length} checked-in attendee${pendingAttendees.length === 1 ? "" : "s"} who do not yet have one.`}
        confirmLabel={`Issue ${pendingAttendees.length} Credential${pendingAttendees.length === 1 ? "" : "s"}`}
        variant="primary"
        loading={isBulkIssuing}
        onCancel={() => setShowBulkIssueDialog(false)}
        onConfirm={handleBulkIssuePending}
      />
    </div>
  );
}
