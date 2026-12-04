"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Stamp, Edit3, Trash2, FileSpreadsheet, Maximize2, X, Sparkles, Loader2, Search, Eye, Copy } from "lucide-react";
import CertificateView, { CertificateDesignConfig } from "@/components/CertificateView";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface TemplateItem {
  id: string;
  name: string;
  description?: string | null;
  designData: string;
  createdAt: string;
  _count?: { certificates: number };
}

export default function TemplatesListClient({ initialTemplates }: { initialTemplates: TemplateItem[] }) {
  const toast = useToast();
  const [templates, setTemplates] = useState<TemplateItem[]>(initialTemplates);
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingDeleteTemplate, setPendingDeleteTemplate] = useState<TemplateItem | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [inspectingTemplate, setInspectingTemplate] = useState<TemplateItem | null>(null);

  useEffect(() => {
    if (!inspectingTemplate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setInspectingTemplate(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [inspectingTemplate]);

  const executeDelete = async (id: string) => {
    setDeletingId(id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/templates/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        setTemplates(prev => prev.filter(t => t.id !== id));
        setPendingDeleteTemplate(null);
        toast.success("Template deleted.");
      } else {
        const data = await res.json();
        const msg = data.message || "Failed to delete template";
        setDeleteError(msg);
        toast.error(msg);
      }
    } catch (e) {
      console.error(e);
      setDeleteError("Error deleting template");
      toast.error("Error deleting template.");
    } finally {
      setDeletingId(null);
    }
  };

  const handleDuplicate = async (t: TemplateItem) => {
    setDuplicatingId(t.id);
    try {
      let parsedDesign: unknown = t.designData;
      try {
        parsedDesign = JSON.parse(t.designData);
      } catch {
        // pass raw string if already non-JSON
      }
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${t.name} (Copy)`,
          description: t.description || undefined,
          designData: parsedDesign,
        }),
      });
      const data = await res.json();
      if (res.ok && data?.id) {
        const created: TemplateItem = {
          id: data.id,
          name: data.name || `${t.name} (Copy)`,
          description: data.description ?? t.description,
          designData: typeof data.designData === "string" ? data.designData : JSON.stringify(data.designData),
          createdAt: data.createdAt || new Date().toISOString(),
          _count: { certificates: 0 },
        };
        setTemplates((prev) => [created, ...prev]);
        toast.success(`Duplicated "${t.name}".`);
      } else {
        toast.error(data?.message || data?.error || "Failed to duplicate template.");
      }
    } catch {
      toast.error("Error duplicating template.");
    } finally {
      setDuplicatingId(null);
    }
  };



  const filteredTemplates = templates.filter(t => 
    t.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
    (t.description || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden">
      
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 mb-4 sm:mb-6 shrink-0">
        <div>
          <div className="flex items-center gap-2.5 mb-1">
            <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight">
              Templates
            </h1>
            <span className="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full bg-copper-50 text-copper-700 border border-copper-100">
              {templates.length}
            </span>
          </div>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3">
            Manage certificate designs and layouts
          </p>
        </div>

        <div className="flex items-center gap-2.5 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
            <input
              type="text"
              aria-label="Search templates"
              placeholder="Search templates…"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-8 py-2 text-sm rounded-xl border border-espresso-900/15 bg-white text-ink-900 placeholder-ink-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                data-compact
                aria-label="Clear search"
                onClick={() => setSearchQuery("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ink-400 hover:text-ink-900 p-0.5 rounded"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>
          <Link
            href="/dashboard/templates/new"
            className="inline-flex items-center gap-1.5 shrink-0 h-9 px-4 rounded-xl bg-copper-600 hover:bg-copper-700 text-white font-semibold text-sm transition-colors shadow-sm"
          >
            <Plus size={15} strokeWidth={2.5} aria-hidden="true" />
            <span>New</span>
          </Link>
        </div>
      </div>

      {deleteError && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-medium rounded-xl flex items-center justify-between shrink-0 shadow-xs">
          <span>{deleteError}</span>
          <button onClick={() => setDeleteError(null)} className="text-red-500 hover:text-red-800 ml-2" title="Dismiss error">
            <X size={14} />
          </button>
        </div>
      )}

      {/* Templates Grid / List */}
      {templates.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-12 text-center bg-white border border-zinc-200 rounded-xl shadow-sm min-h-0">
          <div className="w-16 h-16 bg-zinc-50 border border-zinc-200 rounded-xl flex items-center justify-center mb-6">
            <Stamp size={28} className="text-zinc-400" />
          </div>
          <h2 className="text-xl font-bold text-zinc-700 mb-2">No templates created yet</h2>
          <p className="text-zinc-500 font-medium max-w-md mx-auto mb-8 text-sm">
            Create your first event credential design using our visual builder.
          </p>
          <Link href="/dashboard/templates/new" className="btn-primary px-6 py-3">
            <Plus size={16} />
            <span>Create First Template</span>
          </Link>
        </div>
      ) : filteredTemplates.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center p-10 text-center bg-white border border-zinc-200 rounded-xl shadow-sm min-h-0">
          <p className="text-sm font-semibold text-zinc-700 mb-1">No matching templates found</p>
          <p className="text-xs text-zinc-500 mb-4">Try searching with a different term.</p>
          <button onClick={() => setSearchQuery("")} className="btn-secondary text-xs px-3 py-1.5">
            Clear Search
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 pr-1 pb-16 lg:pb-0">
          
          {/* ================= MOBILE CARDS (lg:hidden) ================= */}
          <div className="lg:hidden flex flex-col gap-4">
            {filteredTemplates.map(t => {
              let parsedDesign: CertificateDesignConfig = {};
              try { parsedDesign = JSON.parse(t.designData); } catch (e) {}

              return (
                <div
                  key={t.id}
                  className="bg-white border border-zinc-200 rounded-2xl overflow-hidden shadow-sm flex flex-col"
                >
                  {/* Card Header */}
                  <div className="p-4 pb-2.5 flex items-start justify-between gap-2 border-b border-zinc-100/80">
                    <div className="min-w-0 flex-1">
                      <h3 className="text-base font-semibold text-zinc-800 leading-tight truncate">
                        {t.name}
                      </h3>
                      <p className="text-xs text-zinc-500 mt-0.5 line-clamp-1">
                        {t.description || "Custom certificate template layout."}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] font-bold uppercase tracking-wider text-zinc-600 bg-zinc-100 px-2.5 py-1 rounded-full border border-zinc-200/60">
                      {t._count?.certificates || 0} Issued
                    </span>
                  </div>

                  {/* Certificate Specimen Thumbnail Frame */}
                  <button
                    type="button"
                    data-compact
                    aria-label={`Inspect preview of ${t.name}`}
                    className="p-3 w-full text-left cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/35 rounded-xl"
                    onClick={() => setInspectingTemplate(t)}
                  >
                    <div className="relative w-full aspect-[1.414/1] bg-parchment-50 border border-espresso-900/10 rounded-xl overflow-hidden shadow-sm flex items-center justify-center">
                      <div className={parsedDesign.orientation === "portrait" ? "h-full aspect-[1/1.414] bg-white shadow-sm overflow-hidden" : "w-full h-full"}>
                        <CertificateView 
                          certificateId={`PREVIEW-${t.id.slice(-6).toUpperCase()}`}
                          recipientName="Candidate Name"
                          role={t.name}
                          design={parsedDesign}
                        />
                      </div>
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/60 to-transparent flex items-center justify-center">
                        <span className="text-[11px] font-medium text-white flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-3 py-1 rounded-full border border-white/20">
                          <Eye size={12} aria-hidden="true" /> Inspect Specimen
                        </span>
                      </div>
                    </div>
                  </button>

                  {/* Mobile Tactile Action Buttons */}
                  <div className="p-3 pt-0 flex items-center gap-2">
                    <Link
                      href={`/dashboard/templates/${t.id}`}
                      className="flex-1 py-2.5 px-3 bg-parchment-100 hover:bg-parchment-200 text-ink-800 text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Edit3 size={14} aria-hidden="true" /> Studio
                    </Link>
                    <Link
                      href={`/dashboard/generate?templateId=${t.id}`}
                      className="flex-1 py-2.5 px-3 bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-1.5 transition-colors shadow-sm"
                    >
                      <FileSpreadsheet size={14} aria-hidden="true" /> Issue
                    </Link>
                    <button
                      type="button"
                      data-compact
                      onClick={() => handleDuplicate(t)}
                      disabled={duplicatingId === t.id}
                      aria-label={`Duplicate template ${t.name}`}
                      className="p-2.5 text-ink-600 hover:text-ink-900 hover:bg-parchment-100 rounded-xl transition-colors disabled:opacity-50"
                      title="Duplicate Template"
                    >
                      {duplicatingId === t.id ? <Loader2 size={16} className="animate-spin" aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    </button>
                    <button
                      type="button"
                      data-compact
                      onClick={() => { setPendingDeleteTemplate(t); setDeleteError(null); }}
                      disabled={deletingId === t.id}
                      aria-label={`Delete template ${t.name}`}
                      className="p-2.5 text-ink-400 hover:text-red-700 hover:bg-red-50 rounded-xl transition-colors disabled:opacity-50"
                      title="Delete Template"
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* ================= DESKTOP GRID (hidden lg:grid) ================= */}
          <div className="hidden lg:grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
            {filteredTemplates.map(t => {
              let parsedDesign: CertificateDesignConfig = {};
              try {
                parsedDesign = JSON.parse(t.designData);
              } catch (e) {}

              return (
                <div 
                  key={t.id} 
                  className="flex flex-col border border-zinc-200 bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-md transition-shadow"
                >
                  {/* Preview Container */}
                  <button
                    type="button"
                    data-compact
                    aria-label={`Expand preview of ${t.name}`}
                    className="w-full text-left bg-parchment-50 p-6 border-b border-espresso-900/10 relative group cursor-pointer flex items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-copper-600/35"
                    onClick={() => setInspectingTemplate(t)}
                  >
                    <div className="w-full aspect-[1.414/1] flex items-center justify-center duration-300 group-hover:scale-[1.02]">
                      <div className={`${parsedDesign.orientation === "portrait" ? "h-full aspect-[1/1.414]" : "w-full h-full"} bg-white border border-espresso-900/10 shadow-sm relative rounded-sm overflow-hidden`}>
                        <CertificateView 
                          certificateId={`PREVIEW-${t.id.slice(-6).toUpperCase()}`}
                          recipientName="Candidate Name"
                          role={t.name}
                          design={parsedDesign}
                        />
                      </div>
                    </div>
                    <div className="absolute inset-0 bg-espresso-950/15 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                      <span className="bg-white text-ink-900 text-xs font-semibold px-4 py-2 rounded-full shadow-sm flex items-center gap-2">
                        <Maximize2 size={14} aria-hidden="true" /> Expand Preview
                      </span>
                    </div>
                  </button>

                  {/* Info Block */}
                  <div className="p-5 bg-white flex-1 flex flex-col">
                    <div className="flex justify-between items-start gap-2 mb-1">
                      <h3 className="text-lg font-semibold text-zinc-700 leading-tight line-clamp-1">
                        {t.name}
                      </h3>
                      <span className="shrink-0 text-[0.65rem] font-bold uppercase tracking-widest text-zinc-500 bg-zinc-100 px-2 py-1 rounded">
                        {t._count?.certificates || 0} Issued
                      </span>
                    </div>
                    <p className="text-sm text-zinc-500 line-clamp-2">
                      {t.description || "Custom certificate template layout."}
                    </p>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center border-t border-espresso-900/10 bg-white divide-x divide-espresso-900/10">
                    <Link 
                      href={`/dashboard/templates/${t.id}`} 
                      className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs sm:text-sm font-medium text-ink-700 hover:bg-parchment-50 hover:text-ink-900 transition-colors"
                    >
                      <Edit3 size={15} aria-hidden="true" /> Edit
                    </Link>

                    <Link 
                      href={`/dashboard/generate?templateId=${t.id}`} 
                      className="flex-1 flex items-center justify-center gap-1.5 py-3 text-xs sm:text-sm font-semibold text-copper-700 hover:bg-copper-50 transition-colors"
                    >
                      <FileSpreadsheet size={15} aria-hidden="true" /> Issue
                    </Link>

                    <button
                      type="button"
                      data-compact
                      onClick={() => handleDuplicate(t)}
                      disabled={duplicatingId === t.id}
                      aria-label={`Duplicate template ${t.name}`}
                      title="Duplicate template"
                      className="px-3.5 py-3 flex items-center justify-center text-ink-600 hover:bg-parchment-50 hover:text-ink-900 transition-colors disabled:opacity-50"
                    >
                      {duplicatingId === t.id ? <Loader2 size={15} className="animate-spin" aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                    </button>

                    <button
                      type="button"
                      data-compact
                      onClick={() => { setPendingDeleteTemplate(t); setDeleteError(null); }}
                      disabled={deletingId === t.id}
                      aria-label={`Delete template ${t.name}`}
                      title="Delete template"
                      className="px-3.5 py-3 flex items-center justify-center text-ink-400 hover:bg-red-50 hover:text-red-700 transition-colors disabled:opacity-50"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(pendingDeleteTemplate)}
        title={`Delete "${pendingDeleteTemplate?.name || "template"}"?`}
        description="This removes the template from your workspace. Templates already linked to issued certificates cannot be deleted until those certificates are purged."
        confirmLabel="Delete Template"
        variant="danger"
        loading={Boolean(pendingDeleteTemplate && deletingId === pendingDeleteTemplate.id)}
        onCancel={() => setPendingDeleteTemplate(null)}
        onConfirm={async () => {
          if (pendingDeleteTemplate) {
            await executeDelete(pendingDeleteTemplate.id);
          }
        }}
      />

      {/* Specimen Inspector Modal */}
      <AnimatePresence>
        {inspectingTemplate && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-espresso-950/80 backdrop-blur-md z-[100] flex items-center justify-center p-4 lg:p-10 overscroll-contain"
            onClick={() => setInspectingTemplate(null)}
          >
            <motion.div 
              role="dialog"
              aria-modal="true"
              aria-label={`Preview ${inspectingTemplate.name}`}
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              transition={{ duration: 0.2, ease: "easeOut" }}
              className="w-full max-w-4xl bg-white border border-espresso-900/15 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
              onClick={e => e.stopPropagation()}
            >
              {/* Modal Header */}
              <div className="flex justify-between items-start px-6 py-5 border-b border-espresso-900/10 bg-white shrink-0">
                <div>
                  <h2 className="text-xl font-bold text-ink-900 mb-0.5">
                    {inspectingTemplate.name}
                  </h2>
                  <p className="text-sm text-ink-600">
                    Previewing certificate template
                  </p>
                </div>

                <button 
                  type="button"
                  data-compact
                  aria-label="Close template preview"
                  onClick={() => setInspectingTemplate(null)}
                  className="p-2 rounded-xl text-ink-400 hover:text-ink-900 hover:bg-parchment-100 transition-colors"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              {/* High-Resolution Certificate Render */}
              <div className="p-4 sm:p-6 md:p-10 bg-parchment-50 flex-1 overflow-y-auto flex items-center justify-center">
                {(() => {
                  let inspectOrientation: string | undefined;
                  try {
                    inspectOrientation = JSON.parse(inspectingTemplate.designData)?.orientation;
                  } catch {}
                  return (
                    <div className={`w-full mx-auto ${inspectOrientation === "portrait" ? "max-w-md aspect-[1/1.414]" : "max-w-3xl aspect-[1.414/1]"} bg-white rounded-lg shadow-md overflow-hidden relative border border-espresso-900/10 shrink-0`}>
                      <CertificateView 
                        certificateId={`PREVIEW-${inspectingTemplate.id.slice(-6).toUpperCase()}`}
                        recipientName="Recipient Name"
                        role="Participant"
                        design={inspectingTemplate.designData}
                      />
                    </div>
                  );
                })()}
              </div>

              {/* Mobile & Desktop Action Bar in Modal */}
              <div className="p-4 bg-white border-t border-espresso-900/10 flex items-center gap-3 shrink-0">
                <Link
                  href={`/dashboard/templates/${inspectingTemplate.id}`}
                  className="flex-1 py-2.5 px-4 bg-parchment-100 hover:bg-parchment-200 text-ink-900 text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-2 transition-colors"
                >
                  <Edit3 size={15} aria-hidden="true" /> Edit in Studio
                </Link>
                <Link
                  href={`/dashboard/generate?templateId=${inspectingTemplate.id}`}
                  className="flex-1 py-2.5 px-4 bg-copper-600 hover:bg-copper-700 text-white text-xs font-semibold rounded-xl text-center flex items-center justify-center gap-2 transition-colors shadow-sm"
                >
                  <FileSpreadsheet size={15} aria-hidden="true" /> Issue With This
                </Link>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
