"use client";

import { useState, useEffect, FormEvent } from "react";
import { createPortal } from "react-dom";
import { useSession } from "next-auth/react";
import { X, CheckCircle2, AlertCircle, Loader2, LifeBuoy, Send } from "lucide-react";
import { SUPPORT_ISSUE_TYPES, SupportIssueType } from "@/lib/support";
import { Select } from "@/components/ui/Select";

export interface SupportEventOption {
  id: string;
  name: string;
  date: string | null;
}

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  events: SupportEventOption[];
}

export default function SupportModal({
  isOpen,
  onClose,
  events,
}: SupportModalProps) {
  const { data: session } = useSession();

  const [reporterName, setReporterName] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [issueType, setIssueType] = useState<SupportIssueType>("Account/Profile Typo");
  const [eventId, setEventId] = useState("");
  const [customTopic, setCustomTopic] = useState("");
  const [description, setDescription] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (session?.user) {
      setReporterName((prev) => prev || session.user?.name || "");
      setReporterEmail((prev) => prev || session.user?.email || "");
    }
  }, [isOpen, session]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, submitting, onClose]);

  if (!isOpen || typeof document === "undefined") return null;

  const resetForm = () => {
    setReporterName(session?.user?.name || "");
    setReporterEmail(session?.user?.email || "");
    setIssueType("Account/Profile Typo");
    setEventId("");
    setCustomTopic("");
    setDescription("");
    setError(null);
    setSubmittedId(null);
  };

  const handleClose = () => {
    if (submitting) return;
    resetForm();
    onClose();
  };

  const trimmedTopic = issueType === "Others" ? customTopic.trim() : "";
  const topicPrefix = trimmedTopic ? `[Topic: ${trimmedTopic}]\n` : "";
  const descriptionMaxLength = Math.max(100, 2000 - topicPrefix.length);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!reporterEmail.trim()) {
      setError("Please enter your email address so we can follow up.");
      return;
    }

    if (issueType === "Event Concern" && !eventId) {
      setError("Please select the event related to your concern.");
      return;
    }

    if (!description.trim()) {
      setError("Please describe your issue or concern.");
      return;
    }

    const fullDescription = `${topicPrefix}${description.trim()}`;
    if (fullDescription.length > 2000) {
      setError("Topic and description combined must be 2000 characters or fewer.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reporterName: reporterName.trim() || undefined,
          reporterEmail: reporterEmail.trim(),
          issueType,
          eventId: issueType === "Event Concern" ? eventId : undefined,
          description: fullDescription,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data?.message || "Failed to submit support ticket.");
        return;
      }

      setSubmittedId(data?.ticket?.id || "submitted");
      setCustomTopic("");
      setDescription("");
      setEventId("");
    } catch {
      setError("Network error while submitting your request. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const formatEventOption = (ev: SupportEventOption) => {
    if (!ev.date) return ev.name;
    const d = new Date(ev.date);
    if (Number.isNaN(d.getTime())) return ev.name;
    const formatted = d.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
    return `${ev.name} (${formatted})`;
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-espresso-950/75 backdrop-blur-sm overscroll-contain"
      role="dialog"
      aria-modal="true"
      aria-labelledby="support-modal-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-lg max-h-[90dvh] overflow-y-auto bg-white text-ink-900 rounded-2xl border border-espresso-900/15 shadow-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-copper-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <LifeBuoy size={18} aria-hidden="true" />
            </div>
            <div>
              <h2
                id="support-modal-title"
                className="text-lg font-bold text-ink-900 leading-snug"
              >
                Help &amp; Support
              </h2>
              <p className="text-xs text-ink-600 mt-0.5">
                Report an account typo, raise an event concern, or send another inquiry.
              </p>
            </div>
          </div>

          <button
            type="button"
            data-compact
            onClick={handleClose}
            disabled={submitting}
            aria-label="Close support dialog"
            className="p-1.5 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-parchment-100 transition-colors"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        {submittedId ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 size={24} aria-hidden="true" />
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-ink-900">
                Support Ticket Submitted
              </h3>
              <p className="text-sm text-ink-600 max-w-sm mx-auto">
                Your concern has been queued for our administrators with status{" "}
                <span className="font-semibold text-amber-700">Pending</span>.
              </p>
              {submittedId !== "submitted" && (
                <p className="text-[11px] font-mono text-ink-500 pt-1">
                  Ticket ID: {submittedId}
                </p>
              )}
            </div>

            <div className="flex items-center justify-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2 rounded-xl border border-espresso-900/15 bg-white hover:bg-parchment-50 text-xs font-semibold text-ink-700 transition-colors"
              >
                Submit Another
              </button>
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-copper-600 hover:bg-copper-700 text-xs font-semibold text-white transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
                <AlertCircle size={15} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="supportReporterName"
                  className="block text-xs font-semibold text-ink-700 mb-1.5"
                >
                  Your Name <span className="text-ink-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="supportReporterName"
                  type="text"
                  value={reporterName}
                  onChange={(e) => setReporterName(e.target.value)}
                  placeholder="Jamie Cruz"
                  className="w-full h-10 px-3 rounded-xl border border-espresso-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                />
              </div>

              <div>
                <label
                  htmlFor="supportReporterEmail"
                  className="block text-xs font-semibold text-ink-700 mb-1.5"
                >
                  Email Address <span className="text-red-600">*</span>
                </label>
                <input
                  id="supportReporterEmail"
                  type="email"
                  required
                  value={reporterEmail}
                  onChange={(e) => setReporterEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-10 px-3 rounded-xl border border-espresso-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-semibold text-ink-700 mb-1.5">
                Issue Type <span className="text-red-600">*</span>
              </span>
              <Select
                value={issueType}
                onChange={(val) => {
                  const nextType = val as SupportIssueType;
                  setIssueType(nextType);
                  if (nextType !== "Event Concern") {
                    setEventId("");
                  }
                  if (nextType !== "Others") {
                    setCustomTopic("");
                  }
                }}
                options={SUPPORT_ISSUE_TYPES.map((typeOption) => ({
                  value: typeOption,
                  label: typeOption,
                }))}
                className="w-full"
                dropdownClassName="w-full"
              />
            </div>

            {issueType === "Event Concern" && (
              <div>
                <span className="block text-xs font-semibold text-ink-700 mb-1.5">
                  Related Event <span className="text-red-600">*</span>
                </span>
                <Select
                  value={eventId}
                  onChange={(val) => setEventId(val)}
                  options={[
                    {
                      value: "",
                      label:
                        events.length > 0
                          ? "Select an event…"
                          : "No events currently available",
                    },
                    ...events.map((ev) => ({
                      value: ev.id,
                      label: formatEventOption(ev),
                    })),
                  ]}
                  placeholder="Select an event…"
                  className="w-full"
                  dropdownClassName="w-full"
                />
              </div>
            )}

            {issueType === "Others" && (
              <div>
                <label
                  htmlFor="supportCustomTopic"
                  className="block text-xs font-semibold text-ink-700 mb-1.5"
                >
                  Topic <span className="text-ink-400 font-normal">(Optional)</span>
                </label>
                <input
                  id="supportCustomTopic"
                  type="text"
                  maxLength={120}
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  placeholder="e.g. Verification question, general feedback, inquiry…"
                  className="w-full h-10 px-3 rounded-xl border border-espresso-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="supportDescription"
                className="block text-xs font-semibold text-ink-700 mb-1.5"
              >
                Description <span className="text-red-600">*</span>
              </label>
              <textarea
                id="supportDescription"
                required
                rows={4}
                maxLength={descriptionMaxLength}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={
                  issueType === "Event Concern"
                    ? "Describe the concern with attendance, certificate delivery, or event details…"
                    : issueType === "Account/Profile Typo"
                      ? "Tell us what needs correcting (e.g. misspelled name, wrong email address, role update)…"
                      : "Describe your question, feedback, or issue in detail…"
                }
                className="w-full p-3 rounded-xl border border-espresso-900/15 bg-white text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 resize-y min-h-[104px]"
              />
              <div className="mt-1 flex justify-between text-[11px] text-ink-500">
                <span>
                  {issueType === "Event Concern"
                    ? "Reviewed by event administrators"
                    : "Reviewed by administrators"}
                </span>
                <span className="tabular-nums">{description.length}/{descriptionMaxLength}</span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-espresso-900/10">
              <button
                type="button"
                onClick={handleClose}
                disabled={submitting}
                className="px-4 py-2 rounded-xl border border-espresso-900/15 bg-white hover:bg-parchment-50 text-xs font-semibold text-ink-700 transition-colors"
              >
                Cancel
              </button>
              <button
                id="submitSupportBtn"
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-copper-600 hover:bg-copper-700 disabled:opacity-60 text-xs font-semibold text-white transition-colors shadow-sm"
              >
                {submitting ? (
                  <>
                    <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                    <span>Submitting…</span>
                  </>
                ) : (
                  <>
                    <Send size={14} aria-hidden="true" />
                    <span>Submit Concern</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
}
