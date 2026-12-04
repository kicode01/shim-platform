"use client";

import { useState } from "react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { Plus, Calendar, Loader2, QrCode, Users, Search, Award } from "lucide-react";
import {
  sortEventsByDateDesc,
  validateEventDateRange,
  validateMeaningfulTitle,
} from "@/lib/validation";

interface EventItem {
  id: string;
  name: string;
  date: string | null;
  description: string | null;
  createdAt: string;
  _count: { certificates: number };
  defaultTemplateId?: string | null;
  organizer?: { name?: string | null; email?: string | null };
}

interface EventsClientProps {
  initialEvents: EventItem[];
  templates: { id: string; name: string }[];
  isAdmin?: boolean;
}

export default function EventsClient({ initialEvents, templates, isAdmin = false }: EventsClientProps) {
  const [events, setEvents] = useState<EventItem[]>(initialEvents);
  const [activeMobileTab, setActiveMobileTab] = useState<"list" | "create">("list");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newEventName, setNewEventName] = useState("");
  const [newEventDate, setNewEventDate] = useState("");
  const [newEventDesc, setNewEventDesc] = useState("");
  const [defaultTemplateId, setDefaultTemplateId] = useState("");
  const [defaultRole, setDefaultRole] = useState("Participant");
  const [createError, setCreateError] = useState<string | null>(null);

  const totalCertificates = events.reduce((sum, e) => sum + (e._count?.certificates || 0), 0);
  const filteredEvents = events.filter(e =>
    e.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (e.description && e.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const handleCreateEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);

    const nameError = validateMeaningfulTitle(newEventName, "Event name");
    if (nameError) {
      setCreateError(nameError);
      return;
    }

    const descError = validateMeaningfulTitle(newEventDesc, "Event description", {
      allowEmpty: true,
    });
    if (descError) {
      setCreateError(descError);
      return;
    }

    const dateError = validateEventDateRange(newEventDate || null);
    if (dateError) {
      setCreateError(dateError);
      return;
    }

    setIsCreating(true);
    try {
      const res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newEventName.trim(),
          date: newEventDate || null,
          description: newEventDesc.trim(),
          defaultTemplateId: defaultTemplateId || null,
          defaultRole: defaultRole
        })
      });

      if (res.ok) {
        const created = await res.json();
        setEvents(sortEventsByDateDesc([{ ...created, _count: { certificates: 0 } }, ...events]));
        setNewEventName("");
        setNewEventDate("");
        setNewEventDesc("");
        setDefaultTemplateId("");
        setDefaultRole("Participant");
        setActiveMobileTab("list");
      } else {
        const errData = await res.json().catch(() => null);
        setCreateError(errData?.message || "Failed to create event.");
      }
    } catch (error) {
      console.error(error);
      setCreateError("Network error while creating event.");
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col max-w-7xl mx-auto w-full px-4 sm:px-8 py-4 sm:py-6 min-h-0 overflow-hidden">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 mb-4 sm:mb-6 shrink-0">
        <div>
          <h1 className="section-title-accent text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight mb-1">
            Events
          </h1>
          <p className="text-ink-600 text-xs sm:text-sm font-medium pl-3">
            Organize events, attendance check-in, and batch credentials
          </p>
        </div>
      </div>

      {/* Mobile App Segmented Control (Pinned under header, hidden on desktop xl) */}
      <div className="xl:hidden flex p-1 bg-parchment-100 rounded-xl mb-3 sm:mb-6 border border-espresso-900/10 shrink-0">
        <button
          type="button"
          onClick={() => setActiveMobileTab("list")}
          className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeMobileTab === "list"
              ? "bg-white text-ink-900 shadow-sm"
              : "text-ink-600 hover:text-ink-900"
          }`}
        >
          <Calendar size={14} aria-hidden="true" />
          <span>All Events ({events.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveMobileTab("create")}
          className={`flex-1 py-2.5 text-xs font-semibold rounded-lg transition-all flex items-center justify-center gap-1.5 ${
            activeMobileTab === "create"
              ? "bg-white text-ink-900 shadow-sm"
              : "text-ink-600 hover:text-ink-900"
          }`}
        >
          <Plus size={14} aria-hidden="true" />
          <span>New Event</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 flex-1 min-h-0 overflow-hidden">
        
        {/* LEFT COLUMN: Event List */}
        <div className={`xl:col-span-2 bg-white border border-zinc-200 rounded-xl shadow-sm overflow-hidden flex-col h-full min-h-0 ${
          activeMobileTab === "list" ? "flex flex-1" : "hidden xl:flex"
        }`}>
          {/* Desktop-only inner section title + search */}
          <div className="hidden lg:flex px-6 py-4 border-b border-espresso-900/10 bg-white shrink-0 items-center justify-between gap-4">
            <h2 className="text-lg font-semibold text-ink-900">
              Your Events
            </h2>
            {events.length > 0 && (
              <div className="relative w-64">
                <Search size={15} aria-hidden="true" className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search events…"
                  aria-label="Search events"
                  className="w-full pl-9 pr-8 py-1.5 text-sm bg-parchment-50 border border-espresso-900/15 rounded-xl text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 transition-colors"
                />
                {searchQuery && (
                  <button
                    type="button"
                    data-compact
                    aria-label="Clear search"
                    onClick={() => setSearchQuery("")}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-xs text-ink-400 hover:text-ink-900 px-1 py-0.5 rounded"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
            {events.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                <div className="w-12 h-12 bg-zinc-50 border border-zinc-200 rounded-lg flex items-center justify-center mb-4">
                  <Calendar size={20} className="text-zinc-400" />
                </div>
                <h3 className="text-sm font-semibold text-zinc-700 mb-1">No events found</h3>
                <p className="text-zinc-500 text-sm max-w-sm mb-6">
                  Create your first event to start issuing credentials.
                </p>
              </div>
            ) : (
              <>
                {/* Mobile: stats, search, and touch-optimized card list */}
                <div className="lg:hidden flex-1 min-h-0 flex flex-col overflow-hidden bg-white">
                  {/* Stats pills */}
                  <div className="p-3 bg-zinc-50 border-b border-zinc-100 grid grid-cols-2 gap-2 shrink-0">
                    <div className="bg-white p-2.5 rounded-lg border border-zinc-200/70 shadow-xs flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-zinc-100 flex items-center justify-center text-zinc-700 shrink-0">
                        <Calendar size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Events</div>
                        <div className="text-sm font-bold text-zinc-900 leading-tight">{events.length}</div>
                      </div>
                    </div>
                    <div className="bg-white p-2.5 rounded-lg border border-zinc-200/70 shadow-xs flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Award size={15} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-medium text-zinc-400 uppercase tracking-wider">Issued</div>
                        <div className="text-sm font-bold text-zinc-900 leading-tight">{totalCertificates}</div>
                      </div>
                    </div>
                  </div>

                  {/* Search bar */}
                  <div className="p-3 border-b border-zinc-100 bg-white shrink-0">
                    <div className="relative">
                      <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 pointer-events-none" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search events..."
                        className="w-full pl-9 pr-7 py-2 text-xs bg-zinc-50 border border-zinc-200 rounded-lg text-zinc-800 placeholder:text-zinc-400 focus:outline-none focus:bg-white focus:border-zinc-500 transition-colors"
                      />
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => setSearchQuery("")}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-zinc-600 px-1 py-0.5"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Cards stream */}
                  <div 
                    className="flex-1 min-h-0 overflow-y-auto divide-y divide-zinc-100 overscroll-contain touch-pan-y"
                    style={{ WebkitOverflowScrolling: "touch" }}
                  >
                    {filteredEvents.length === 0 ? (
                      <div className="p-8 text-center text-xs text-zinc-500">
                        No events matching &ldquo;{searchQuery}&rdquo;
                      </div>
                    ) : (
                      filteredEvents.map((evt) => (
                        <div key={evt.id} className="p-4 hover:bg-zinc-50/50 transition-colors">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="font-semibold text-zinc-800 text-sm leading-snug truncate">{evt.name}</div>
                              {isAdmin && evt.organizer && (
                                <div className="mt-0.5 text-[11px] font-medium text-zinc-400 truncate">
                                  Organizer: {evt.organizer.name || evt.organizer.email}
                                </div>
                              )}
                              {evt.description && (
                                <div className="mt-0.5 line-clamp-2 text-xs text-zinc-500">{evt.description}</div>
                              )}
                            </div>
                            <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-zinc-100 px-2.5 py-1 text-xs font-semibold text-zinc-700 border border-zinc-200/50">
                              <Award size={12} className="text-zinc-500" />
                              {evt._count.certificates}
                            </span>
                          </div>

                          <div className="mt-2.5 flex items-center justify-between text-xs text-zinc-500">
                            <span suppressHydrationWarning className="inline-flex items-center gap-1.5">
                              <Calendar size={13} className="text-zinc-400" />
                              {evt.date
                                ? new Date(evt.date).toLocaleDateString("en-US", {
                                    year: "numeric",
                                    month: "short",
                                    day: "numeric",
                                    timeZone: "UTC",
                                  })
                                : "Date TBA"}
                            </span>
                          </div>

                          {/* Action triad: Roster, Issue, Check-In QR */}
                          <div className="mt-3 grid grid-cols-3 gap-2">
                            <Link
                              href={`/dashboard/events/${evt.id}`}
                              title="View Attendees Roster"
                              className="mob-card-action flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold bg-zinc-100 text-zinc-800 hover:bg-zinc-200 active:scale-[0.98] transition-all min-h-[44px] whitespace-nowrap"
                            >
                              <Users size={14} />
                              <span>Roster</span>
                            </Link>
                            <Link
                              href={`/dashboard/generate?event=${evt.id}`}
                              title="Issue Certificate for Event"
                              className="mob-card-action flex items-center justify-center gap-1.5 py-2.5 px-2 rounded-xl text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/80 hover:bg-emerald-100 active:scale-[0.98] transition-all min-h-[44px] whitespace-nowrap"
                            >
                              <Award size={14} />
                              <span>Issue</span>
                            </Link>
                            <Link
                              href={`/kiosk/${evt.id}`}
                              target="_blank"
                              title="Show Check-In QR"
                              className="mob-card-action flex items-center justify-center gap-1 py-2.5 px-1.5 rounded-xl text-[11px] sm:text-xs font-semibold bg-zinc-900 text-white hover:bg-zinc-800 active:scale-[0.98] transition-all min-h-[44px] whitespace-nowrap"
                            >
                              <QrCode size={14} className="shrink-0" />
                              <span>Check-In QR</span>
                            </Link>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Desktop: the original table, now behind `hidden lg:flex`.
                    The wrapper is the same flex column the fragment used to be
                    laid out as, so nothing shifts at lg and up. */}
                <div className="hidden lg:flex flex-1 flex-col min-h-0 overflow-y-auto overflow-x-hidden bg-white">
                  {filteredEvents.length === 0 ? (
                    <div className="flex flex-col items-center justify-center p-12 text-center h-full">
                      <p className="text-sm font-medium text-ink-600">
                        No events matching &ldquo;{searchQuery}&rdquo;
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        className="mt-3 px-3.5 py-1.5 rounded-lg text-xs font-semibold text-copper-700 bg-copper-50 hover:bg-copper-100 transition-colors"
                      >
                        Clear search
                      </button>
                    </div>
                  ) : (
                    <table className="table-modern w-full table-fixed text-sm">
                      <thead className="sticky top-0 z-10">
                        <tr>
                          <th className="w-[40%] px-6 py-3 text-left">Event Name</th>
                          <th className="w-[22%] px-6 py-3 text-left">Date</th>
                          <th className="w-[16%] px-6 py-3 text-center">Issued</th>
                          <th className="w-[22%] px-6 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-espresso-900/5">
                        {filteredEvents.map((evt) => (
                          <tr key={evt.id} className="hover:bg-parchment-50 transition-colors group">
                            <td className="w-[40%] px-6 py-4 overflow-hidden">
                              <Link
                                href={`/dashboard/events/${evt.id}`}
                                className="font-semibold text-ink-900 hover:text-copper-600 transition-colors truncate block"
                              >
                                {evt.name}
                              </Link>
                              {isAdmin && evt.organizer && (
                                <div className="text-[11px] font-medium text-ink-400 truncate mt-0.5">
                                  Organizer: {evt.organizer.name || evt.organizer.email}
                                </div>
                              )}
                              {evt.description && <div className="text-ink-600 truncate mt-0.5 text-xs">{evt.description}</div>}
                            </td>
                            <td className="w-[22%] px-6 py-4">
                              <div suppressHydrationWarning className="text-ink-600 tabular-nums">
                                {evt.date ? new Date(evt.date).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }) : "TBA"}
                              </div>
                            </td>
                            <td className="w-[16%] px-6 py-4 text-center">
                              <span className="inline-flex items-center justify-center px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums bg-parchment-100 text-ink-900">
                                {evt._count.certificates}
                              </span>
                            </td>
                            <td className="w-[22%] px-6 py-4 text-right">
                              <div className="flex justify-end gap-1.5">
                                <Link
                                  href={`/dashboard/events/${evt.id}`}
                                  aria-label={`View attendees for ${evt.name}`}
                                  className="inline-flex items-center justify-center p-2 text-ink-400 hover:text-ink-900 hover:bg-parchment-100 rounded-xl transition-colors"
                                  title="View Attendees"
                                >
                                  <Users size={17} aria-hidden="true" />
                                </Link>
                                <Link
                                  href={`/dashboard/generate?eventId=${evt.id}`}
                                  aria-label={`Issue credentials for ${evt.name}`}
                                  className="inline-flex items-center justify-center p-2 text-ink-400 hover:text-copper-600 hover:bg-copper-50 rounded-xl transition-colors"
                                  title="Issue Credentials"
                                >
                                  <Award size={17} aria-hidden="true" />
                                </Link>
                                <Link
                                  href={`/kiosk/${evt.id}`}
                                  target="_blank"
                                  aria-label={`Open check-in QR kiosk for ${evt.name}`}
                                  className="inline-flex items-center justify-center p-2 text-ink-400 hover:text-ink-900 hover:bg-parchment-100 rounded-xl transition-colors"
                                  title="Show Check-In QR"
                                >
                                  <QrCode size={17} aria-hidden="true" />
                                </Link>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Create Event Form */}
        <div className={`bg-white border border-espresso-900/10 rounded-2xl shadow-sm flex-col h-full min-h-0 overflow-hidden ${
          activeMobileTab === "create" ? "flex flex-1" : "hidden xl:flex"
        }`}>
          <div className="px-6 py-4 border-b border-espresso-900/10 bg-white shrink-0 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-ink-900">
              Create New Event
            </h3>
          </div>
          <form id="create-event-form" onSubmit={handleCreateEvent} className="p-4 sm:p-6 flex flex-col gap-4 flex-1 min-h-0 overflow-y-auto">
            {createError && (
              <div role="alert" className="px-3.5 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-medium">
                {createError}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="event-name-input" className="text-sm font-medium text-ink-700">Event Name</label>
              <input 
                id="event-name-input"
                type="text" 
                className="w-full bg-parchment-50 border border-espresso-900/15 rounded-xl px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 transition-colors" 
                value={newEventName} 
                onChange={e => { setNewEventName(e.target.value); if (createError) setCreateError(null); }} 
                required 
                placeholder="e.g. Tech Summit 2026" 
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="event-date-input" className="text-sm font-medium text-ink-700">Event Date</label>
              <input 
                id="event-date-input"
                type="date" 
                min="1950-01-01"
                max={`${new Date().getFullYear() + 20}-12-31`}
                className="w-full bg-parchment-50 border border-espresso-900/15 rounded-xl px-3 py-2 text-sm text-ink-900 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 transition-colors" 
                value={newEventDate} 
                onChange={e => { setNewEventDate(e.target.value); if (createError) setCreateError(null); }} 
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="event-desc-input" className="text-sm font-medium text-ink-700">Description (Optional)</label>
              <textarea 
                id="event-desc-input"
                className="w-full bg-parchment-50 border border-espresso-900/15 rounded-xl px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 transition-colors resize-none overflow-y-auto min-h-[80px]" 
                value={newEventDesc} 
                onChange={e => setNewEventDesc(e.target.value)} 
                placeholder="Brief description of the event…" 
              />
            </div>
            
            <div className="flex flex-col gap-1.5">
              <label htmlFor="event-role-input" className="text-sm font-medium text-ink-700">Default Role</label>
              <input 
                id="event-role-input"
                type="text" 
                className="w-full bg-parchment-50 border border-espresso-900/15 rounded-xl px-3 py-2 text-sm text-ink-900 placeholder:text-ink-400 focus-visible:outline-none focus-visible:bg-white focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600 transition-colors" 
                value={defaultRole} 
                onChange={e => setDefaultRole(e.target.value)} 
                placeholder="e.g. Participant" 
              />
            </div>
            
            <div className="flex flex-col gap-1.5 pb-1">
              <label htmlFor="event-template-select" className="text-sm font-medium text-ink-700">Auto-Issue on Check-In (Optional)</label>
              <div className="relative">
                <Select
                  id="event-template-select"
                  value={defaultTemplateId}
                  onChange={setDefaultTemplateId}
                  options={[
                    { value: "", label: "None (Deferred Batch Issue)" },
                    ...templates.map(t => ({
                      value: t.id,
                      label: t.name
                    }))
                  ]}
                  placeholder="None (Deferred Batch Issue)"
                  className="w-full"
                  dropdownClassName="w-full"
                />
              </div>
              <p className="text-xs text-ink-600">
                If selected, attendees receive this certificate instantly on Check-In QR scan.{" "}
                {templates.length === 0 && (
                  <Link href="/dashboard/templates/new" className="text-copper-600 hover:text-copper-700 font-semibold underline">
                    Create a template first
                  </Link>
                )}
              </p>
            </div>

            {/* Submit Button (visible on both desktop and mobile) */}
            <div className="pt-2 mt-auto shrink-0">
              <button
                type="submit"
                disabled={isCreating || !newEventName.trim()}
                className="w-full py-2.5 bg-copper-600 hover:bg-copper-700 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-colors disabled:opacity-50 disabled:cursor-not-allowed min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="animate-spin" size={16} aria-hidden="true" />
                    <span>Creating Event…</span>
                  </>
                ) : (
                  <>
                    <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
                    <span>Create Event</span>
                  </>
                )}
              </button>
            </div>

          </form>
        </div>

      </div>
    </div>
  );
}
