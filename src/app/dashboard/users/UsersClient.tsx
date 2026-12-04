"use client";

import { useState, useMemo, useEffect } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  Users as UsersIcon,
  Pencil,
  X,
  Loader2,
  ShieldCheck,
  Ban,
  CheckCircle2,
  SlidersHorizontal,
  FlaskConical,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { Select } from "@/components/ui/Select";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { CERTIFICATE_ROLES } from "@/lib/roles";
import {
  ACCOUNT_TIERS,
  AccountTier,
  DEFAULT_ORGANIZER_PAGES,
  ORGANIZER_PAGES,
  ORGANIZER_PAGE_KEYS,
  OrganizerPageKey,
} from "@/lib/permissions";
import type { ProfileEditingFeature } from "@/lib/features";
import { emitProfileSyncSignal, isDemoAccountEmail } from "@/lib/profile";

export interface ManageUser {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  isActive: boolean;
  allowedPages: string[];
  certificateRole: string;
  membershipId: string | null;
  eventCount: number;
  certificateCount: number;
}

const ROLE_BADGE_CLASSES: Record<string, string> = {
  Organizer: "text-indigo-700 bg-indigo-50 border-indigo-200/80",
  Speaker: "text-amber-700 bg-amber-50 border-amber-200/80",
  Participant: "text-emerald-700 bg-emerald-50 border-emerald-200/80",
  Others: "text-zinc-700 bg-zinc-100 border-zinc-200/80",
};

const TIER_BADGE_CLASSES: Record<string, string> = {
  admin: "text-zinc-900 bg-zinc-200/80 border-zinc-300",
  organizer: "text-sky-700 bg-sky-50 border-sky-200/80",
  member: "text-emerald-700 bg-emerald-50 border-emerald-200/80",
};

const TIER_LABELS: Record<string, string> = {
  admin: "Admin",
  organizer: "Organizer",
  member: "Attendee",
};

const TIER_SHORT_LABELS: Record<AccountTier, string> = {
  admin: "Admin",
  organizer: "Organizer",
  member: "Attendee",
};

export default function UsersClient({
  initialUsers,
  currentUserId,
  initialSearch = "",
  initialProfileFeature = {
    enabled: false,
    roles: [...ACCOUNT_TIERS],
    updatedAt: null,
  },
}: {
  initialUsers: ManageUser[];
  currentUserId: string;
  initialSearch?: string;
  initialProfileFeature?: ProfileEditingFeature;
}) {
  const router = useRouter();
  const appToast = useToast();
  const [users, setUsers] = useState<ManageUser[]>(initialUsers);
  const [profileFeature, setProfileFeature] = useState<ProfileEditingFeature>(
    initialProfileFeature
  );
  const [featurePanelOpen, setFeaturePanelOpen] = useState<boolean>(
    initialProfileFeature.enabled
  );
  const [savingFeature, setSavingFeature] = useState(false);
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [tierFilter, setTierFilter] = useState<string>("all");
  const [editingUser, setEditingUser] = useState<ManageUser | null>(null);
  const [confirmSuspendOpen, setConfirmSuspendOpen] = useState(false);

  const [formName, setFormName] = useState("");
  const [formEmail, setFormEmail] = useState("");
  const [formRole, setFormRole] = useState<string>("member");
  const [formIsActive, setFormIsActive] = useState<boolean>(true);
  const [formCertRole, setFormCertRole] = useState<string>("Participant");
  const [formAllowedPages, setFormAllowedPages] = useState<OrganizerPageKey[]>([
    ...DEFAULT_ORGANIZER_PAGES,
  ]);
  const [syncProfileToRecords, setSyncProfileToRecords] = useState<boolean>(true);

  const [saving, setSaving] = useState(false);

  const showToast = (
    message: string,
    type: "error" | "success" = "success"
  ) => {
    if (type === "error") appToast.error(message);
    else appToast.success(message);
  };

  useEffect(() => {
    if (!editingUser || confirmSuspendOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) setEditingUser(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingUser, confirmSuspendOpen, saving]);

  const tierCounts = useMemo(() => {
    let admin = 0;
    let organizer = 0;
    let member = 0;
    for (const u of users) {
      if (u.role === "admin") admin += 1;
      else if (u.role === "organizer") organizer += 1;
      else member += 1;
    }
    return { all: users.length, admin, organizer, member };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return users.filter((u) => {
      if (tierFilter !== "all" && u.role !== tierFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q) ||
        (u.membershipId || "").toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q) ||
        u.certificateRole.toLowerCase().includes(q) ||
        (u.id === currentUserId && "you".includes(q))
      );
    });
  }, [users, searchTerm, tierFilter]);

  const openEditModal = (u: ManageUser) => {
    setEditingUser(u);
    setFormName(u.name || "");
    setFormEmail(u.email || "");
    setFormRole(u.role || "member");
    setFormIsActive(u.isActive);
    const matchedCertRole = CERTIFICATE_ROLES.find((r) => r === u.certificateRole);
    setFormCertRole(matchedCertRole ?? "Participant");
    const validPages = u.allowedPages.filter((p): p is OrganizerPageKey =>
      (ORGANIZER_PAGE_KEYS as readonly string[]).includes(p)
    );
    setFormAllowedPages(validPages);
    setSyncProfileToRecords(true);
  };

  const toggleAllowedPage = (key: OrganizerPageKey) => {
    setFormAllowedPages((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const executeSaveUser = async () => {
    if (!editingUser) return;

    setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        name: formName.trim(),
        email: formEmail.trim(),
        role: formRole,
        isActive: formIsActive,
        certificateRole: formCertRole,
        syncProfileToRecords,
      };
      if (formRole === "organizer") {
        payload.allowedPages = formAllowedPages;
      }

      const res = await fetch(`/api/users/${editingUser.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok) {
        showToast(data?.message || "Failed to update user.", "error");
        return;
      }

      setUsers((prev) =>
        prev.map((u) =>
          u.id === editingUser.id
            ? {
                ...u,
                name: data.user.name,
                email: data.user.email,
                role: data.user.role,
                isActive: data.user.isActive,
                allowedPages: data.user.allowedPages,
                certificateRole: data.user.certificateRole,
              }
            : u
        )
      );

      showToast(
        `Saved changes for ${data.user.name || data.user.email || "user"}.`,
        "success"
      );
      setConfirmSuspendOpen(false);
      setEditingUser(null);
    } catch (err) {
      console.error("Failed updating user:", err);
      showToast("Network error while saving user settings.", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;
    if (editingUser.isActive && !formIsActive) {
      setConfirmSuspendOpen(true);
      return;
    }
    await executeSaveUser();
  };

  const renderTierBadge = (tier: string) => {
    const badgeClass =
      TIER_BADGE_CLASSES[tier] || "text-zinc-700 bg-zinc-100 border-zinc-200/80";
    return (
      <span
        className={`inline-flex items-center px-2.5 py-1 rounded-md text-[11px] leading-none font-bold tracking-wider uppercase border shrink-0 ${badgeClass}`}
      >
        {tier}
      </span>
    );
  };

  const renderStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
        <CheckCircle2 size={11} />
        Active
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
        <Ban size={11} />
        Suspended
      </span>
    );
  };

  const renderAccessSummary = (u: ManageUser) => {
    if (u.role === "admin") {
      return (
        <span className="text-[11px] font-semibold text-zinc-600">
          Full HQ Control
        </span>
      );
    }
    if (u.role === "organizer") {
      const enabledCount = u.allowedPages.length;
      const hasSupport = u.allowedPages.includes("support");
      return (
        <div className="flex flex-wrap items-center gap-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-zinc-700 bg-zinc-100 border border-zinc-200 px-2 py-0.5 rounded">
            <SlidersHorizontal size={11} className="text-zinc-500" />
            {enabledCount}/{ORGANIZER_PAGES.length} pages
          </span>
          {hasSupport && (
            <span className="text-[10px] font-bold uppercase tracking-wide text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded">
              +Support
            </span>
          )}
        </div>
      );
    }
    const certBadgeClass =
      ROLE_BADGE_CLASSES[u.certificateRole] ||
      "text-zinc-700 bg-zinc-100 border-zinc-200/80";
    return (
      <span
        className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold border ${certBadgeClass}`}
      >
        {u.certificateRole || "Participant"}
      </span>
    );
  };

  const saveProfileFeature = async (next: {
    enabled: boolean;
    roles: AccountTier[];
  }) => {
    if (savingFeature) return;
    setSavingFeature(true);
    try {
      const res = await fetch("/api/features", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(next),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.profileEditing) {
        showToast(
          data?.message || "Failed to update experimental feature toggle.",
          "error"
        );
        return;
      }

      const updated: ProfileEditingFeature = {
        enabled: Boolean(data.profileEditing.enabled),
        roles: data.profileEditing.roles,
        updatedAt: data.profileEditing.updatedAt ?? null,
      };
      setProfileFeature(updated);
      emitProfileSyncSignal();
      router.refresh();
      showToast(
        updated.enabled
          ? `Experimental Profile Editing enabled (${updated.roles.map((r) => TIER_SHORT_LABELS[r]).join(", ")}).`
          : "Experimental Profile Editing turned OFF.",
        "success"
      );
    } catch {
      showToast("Network error while updating feature toggle.", "error");
    } finally {
      setSavingFeature(false);
    }
  };

  const handleToggleProfileMaster = () => {
    const nextEnabled = !profileFeature.enabled;
    const nextRoles =
      nextEnabled && profileFeature.roles.length === 0
        ? [...ACCOUNT_TIERS]
        : profileFeature.roles;
    void saveProfileFeature({ enabled: nextEnabled, roles: nextRoles });
  };

  const handleToggleProfileRole = (tier: AccountTier) => {
    const exists = profileFeature.roles.includes(tier);
    const nextRoles = exists
      ? profileFeature.roles.filter((r) => r !== tier)
      : ACCOUNT_TIERS.filter(
          (t) => t === tier || profileFeature.roles.includes(t)
        );
    const nextEnabled = nextRoles.length === 0 ? false : profileFeature.enabled;
    void saveProfileFeature({ enabled: nextEnabled, roles: nextRoles });
  };

  const isEditingSelf = editingUser?.id === currentUserId;

  return (
    <>
      <div className="flex-1 bg-white border border-espresso-900/10 rounded-xl overflow-hidden shadow-sm flex flex-col h-full min-h-0">
        {/* Experimental Feature Rollout Gate (compact collapsible bar when Off) */}
        <div className="px-4 sm:px-6 py-2.5 border-b border-espresso-900/10 bg-parchment-50 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white border border-espresso-900/10 flex items-center justify-center shrink-0 shadow-sm">
                <FlaskConical size={14} className="text-copper-700" aria-hidden="true" />
              </div>
              <span className="text-xs sm:text-sm font-semibold text-ink-900 truncate">
                Self-Service Profile Editing
              </span>
              <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-amber-50 text-amber-800 border border-amber-200">
                Experimental
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${
                  profileFeature.enabled
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-parchment-100 text-ink-600 border-espresso-900/10"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    profileFeature.enabled ? "bg-emerald-500" : "bg-ink-400"
                  }`}
                />
                {profileFeature.enabled ? "Live" : "Off"}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                data-compact
                aria-expanded={featurePanelOpen}
                onClick={() => setFeaturePanelOpen((v) => !v)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-ink-700 hover:text-ink-900 bg-white border border-espresso-900/15 hover:bg-parchment-100 transition-colors"
              >
                <span>{featurePanelOpen ? "Hide" : "Configure"}</span>
                {featurePanelOpen ? <ChevronUp size={13} aria-hidden="true" /> : <ChevronDown size={13} aria-hidden="true" />}
              </button>

              <button
                type="button"
                data-compact
                role="switch"
                aria-checked={profileFeature.enabled}
                aria-label="Toggle experimental self-service profile editing"
                disabled={savingFeature}
                onClick={handleToggleProfileMaster}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                  profileFeature.enabled
                    ? "bg-espresso-900 border-espresso-900 text-white hover:bg-espresso-800"
                    : "bg-white border-espresso-900/20 text-ink-800 hover:border-espresso-900/35"
                }`}
              >
                {savingFeature ? (
                  <Loader2 size={13} className="animate-spin" aria-hidden="true" />
                ) : (
                  <span
                    className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                      profileFeature.enabled ? "bg-emerald-500" : "bg-ink-400/50"
                    }`}
                  >
                    <span
                      className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                        profileFeature.enabled ? "translate-x-3.5" : "translate-x-0.5"
                      }`}
                    />
                  </span>
                )}
                <span>{profileFeature.enabled ? "Enabled" : "Disabled"}</span>
              </button>
            </div>
          </div>

          {featurePanelOpen && (
            <div className="mt-2.5 pt-2.5 border-t border-espresso-900/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <p className="text-xs text-ink-600">
                Lets selected roles update display name, monochrome profile icon, and non-demo password from the Navbar account menu. Flipping Off disables it immediately.
              </p>
              <div className="flex items-center gap-1 rounded-xl bg-white border border-espresso-900/15 p-1 shrink-0 w-fit">
                {ACCOUNT_TIERS.map((tier) => {
                  const active = profileFeature.roles.includes(tier);
                  return (
                    <button
                      key={tier}
                      type="button"
                      data-compact
                      disabled={savingFeature}
                      onClick={() => handleToggleProfileRole(tier)}
                      aria-pressed={active}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                        active
                          ? "bg-copper-600 text-white"
                          : "text-ink-600 hover:text-ink-900 hover:bg-parchment-100"
                      }`}
                    >
                      {TIER_SHORT_LABELS[tier]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Controls Bar */}
        <div className="p-4 sm:p-5 border-b border-espresso-900/10 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 bg-white">
          <div className="mob-filter-row flex flex-wrap bg-parchment-100 border border-espresso-900/10 rounded-xl p-1 w-full sm:w-auto">
            {[
              { key: "all", label: `All (${tierCounts.all})` },
              { key: "admin", label: `Admins (${tierCounts.admin})` },
              { key: "organizer", label: `Organizers (${tierCounts.organizer})` },
              { key: "member", label: `Attendees (${tierCounts.member})` },
            ].map((filter) => {
              const isSelected = tierFilter === filter.key;
              return (
                <button
                  key={filter.key}
                  type="button"
                  onClick={() => setTierFilter(filter.key)}
                  className={`relative px-3 sm:px-4 py-1.5 text-xs sm:text-sm font-semibold rounded-lg transition-colors duration-200 flex items-center justify-center tabular-nums ${
                    isSelected
                      ? "bg-white text-ink-900 shadow-sm"
                      : "text-ink-600 hover:text-ink-900 hover:bg-parchment-200/50"
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>

          <div className="relative w-full sm:w-64 lg:w-72">
            <Search
              size={15}
              aria-hidden="true"
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
            />
            <input
              type="text"
              aria-label="Search users"
              placeholder="Search name, email, ID…"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-8 py-2 bg-white border border-espresso-900/15 text-ink-900 rounded-xl focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 transition-all placeholder:text-ink-400 text-sm"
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

        {/* User List */}
        <div className="flex-1 flex flex-col min-h-0 bg-white">
          {filteredUsers.length === 0 ? (
            <div className="h-[360px] flex flex-col items-center justify-center p-12 text-center">
              <div className="w-12 h-12 rounded-xl bg-parchment-50 border border-espresso-900/10 flex items-center justify-center mb-4">
                <UsersIcon size={24} className="text-ink-400" aria-hidden="true" />
              </div>
              <h3 className="text-lg font-semibold text-ink-900 mb-1">
                No matching accounts found
              </h3>
              <p className="text-sm text-ink-600 max-w-sm">
                Try clearing your search query or switching the account tier filter above.
              </p>
            </div>
          ) : (
            <>
              {/* Desktop Single Semantic Table */}
              <div className="hidden lg:block flex-1 min-h-0 overflow-y-auto bg-white">
                <table className="table-modern w-full table-fixed border-collapse">
                  <thead className="sticky top-0 z-10 bg-parchment-50 border-b border-espresso-900/10">
                    <tr>
                      <th scope="col" className="w-[29%] px-5 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                        Account
                      </th>
                      <th scope="col" className="w-[14%] px-3 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                        Tier
                      </th>
                      <th scope="col" className="w-[14%] px-3 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                        Status
                      </th>
                      <th scope="col" className="w-[21%] px-3 py-3 text-left text-xs font-semibold text-ink-600 tracking-wide">
                        Access / Default Role
                      </th>
                      <th scope="col" className="w-[10%] px-3 py-3 text-center text-xs font-semibold text-ink-600 tracking-wide">
                        Activity
                      </th>
                      <th scope="col" className="w-[12%] px-5 py-3 text-right text-xs font-semibold text-ink-600 tracking-wide">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-espresso-900/10">
                    {filteredUsers.map((u) => (
                      <tr
                        key={u.id}
                        className="hover:bg-parchment-50/70 transition-colors bg-white"
                      >
                        <td className="px-5 py-3.5 align-middle overflow-hidden">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="font-semibold text-sm text-ink-900 truncate">
                              {u.name || "Unnamed User"}
                            </span>
                            {u.id === currentUserId && (
                              <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-parchment-100 text-ink-600 border border-espresso-900/10 shrink-0">
                                You
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-ink-600 truncate mt-0.5">
                            {u.email || "No email"}
                          </div>
                          <div className="text-[10px] font-mono text-ink-500 truncate mt-0.5 select-all" title={u.id}>
                            ID: {u.id}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          {renderTierBadge(u.role)}
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          {renderStatusBadge(u.isActive)}
                        </td>
                        <td className="px-3 py-3.5 align-middle">
                          {renderAccessSummary(u)}
                        </td>
                        <td className="px-3 py-3.5 align-middle text-center tabular-nums">
                          <span className="text-xs font-semibold text-ink-700">
                            {u.role === "organizer" || u.role === "admin"
                              ? `${u.eventCount} evt`
                              : `${u.certificateCount} cert`}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 align-middle text-right">
                          <button
                            type="button"
                            data-compact
                            onClick={() => openEditModal(u)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-ink-800 bg-parchment-100 hover:bg-parchment-200 border border-espresso-900/15 transition-colors whitespace-nowrap"
                          >
                            <Pencil size={12} aria-hidden="true" />
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Stacked Cards */}
              <div className="lg:hidden flex-1 overflow-y-auto overflow-x-hidden bg-white">
                {filteredUsers.map((u) => (
                  <div
                    key={u.id}
                    className="border-b border-zinc-100 px-4 py-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-semibold text-sm text-zinc-800 truncate">
                          {u.name || "Unnamed User"}
                        </div>
                        <div className="text-xs text-zinc-500 truncate mt-0.5">
                          {u.email || "No email"}
                        </div>
                        <div className="text-[10px] font-mono text-zinc-400 truncate mt-0.5 select-all">
                          ID: {u.id}
                        </div>
                      </div>
                      {renderStatusBadge(u.isActive)}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      {renderTierBadge(u.role)}
                      {renderAccessSummary(u)}
                    </div>

                    <div className="pt-1 flex items-center justify-between gap-3">
                      <span className="text-xs text-zinc-400">
                        {u.role === "organizer" || u.role === "admin"
                          ? `${u.eventCount} events`
                          : `${u.certificateCount} certificates`}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditModal(u)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-zinc-700 bg-zinc-100 hover:bg-zinc-200 border border-zinc-200 transition-colors"
                      >
                        <Pencil size={12} />
                        Manage
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Manage User Modal */}
      <AnimatePresence>
        {editingUser && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso-950/60 backdrop-blur-sm overscroll-contain"
            onClick={() => {
              if (!saving) setEditingUser(null);
            }}
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="manage-user-modal-title"
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-xl border border-espresso-900/15"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-copper-50 border border-copper-100 flex items-center justify-center text-copper-700">
                    <ShieldCheck size={18} aria-hidden="true" />
                  </div>
                  <div>
                    <h2 id="manage-user-modal-title" className="text-lg font-bold text-ink-900">
                      Manage Account
                    </h2>
                    <p className="text-xs text-ink-600 truncate max-w-[260px]">
                      {editingUser.email}
                    </p>
                    <p className="text-[10px] font-mono text-ink-500 truncate max-w-[260px] select-all">
                      ID: {editingUser.id}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  data-compact
                  aria-label="Close manage account modal"
                  onClick={() => setEditingUser(null)}
                  className="p-1.5 text-ink-400 hover:text-ink-900 rounded-lg hover:bg-parchment-100"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>

              <form onSubmit={handleSaveUser} className="space-y-4">
                {/* Profile Typo Correction */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="manage-user-name" className="block text-xs font-semibold text-ink-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="manage-user-name"
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-espresso-900/15 rounded-xl text-sm font-medium text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="manage-user-email" className="block text-xs font-semibold text-ink-700 mb-1">
                      Email Address
                    </label>
                    <input
                      id="manage-user-email"
                      type="email"
                      required
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      className="w-full px-3 py-2 bg-white border border-espresso-900/15 rounded-xl text-sm font-medium text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/25 focus-visible:border-copper-600"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-xs text-ink-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={syncProfileToRecords}
                    onChange={(e) => setSyncProfileToRecords(e.target.checked)}
                    className="rounded border-espresso-900/20 text-copper-600 focus:ring-copper-600"
                  />
                  <span>
                    Sync name &amp; email typo fixes to attendance records
                  </span>
                </label>

                <div className="border-t border-espresso-900/10 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Account Tier */}
                  <div>
                    <span className="block text-xs font-semibold text-ink-700 mb-1">
                      Workspace Tier
                    </span>
                    <Select
                      value={formRole}
                      disabled={isEditingSelf}
                      onChange={(val) => setFormRole(val)}
                      options={ACCOUNT_TIERS.map((tier) => ({
                        value: tier,
                        label: TIER_LABELS[tier] || tier,
                      }))}
                      className="w-full"
                      dropdownClassName="w-full"
                    />
                    {isEditingSelf && (
                      <p className="text-[11px] text-ink-500 mt-1">
                        Own admin tier is locked
                      </p>
                    )}
                  </div>

                  {/* Certificate Role */}
                  <div>
                    <span className="block text-xs font-semibold text-ink-700 mb-1">
                      Default Certificate Role
                    </span>
                    <Select
                      value={formCertRole}
                      onChange={(val) => setFormCertRole(val)}
                      options={CERTIFICATE_ROLES.map((r) => ({
                        value: r,
                        label: r,
                      }))}
                      className="w-full"
                      dropdownClassName="w-full"
                    />
                  </div>
                </div>

                {/* Account Active / Suspended Toggle */}
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-espresso-900/10 bg-parchment-50">
                  <div>
                    <div className="text-xs font-semibold text-ink-900">
                      Account Status
                    </div>
                    <div className="text-[11px] text-ink-600">
                      {isDemoAccountEmail(editingUser.email)
                        ? "Built-in demo accounts are protected and cannot be suspended"
                        : "Suspended users cannot sign in or call dashboard APIs"}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-compact
                    disabled={isEditingSelf || isDemoAccountEmail(editingUser.email)}
                    onClick={() => setFormIsActive((v) => !v)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors disabled:opacity-50 ${
                      formIsActive
                        ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        : "bg-red-50 text-red-700 border-red-200 hover:bg-red-100"
                    }`}
                  >
                    {formIsActive ? "Active" : "Suspended"}
                  </button>
                </div>

                {/* Per-Organizer Page Access Controls */}
                {formRole === "organizer" && (
                  <div className="rounded-xl border border-espresso-900/10 bg-parchment-50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-ink-900 uppercase tracking-wide">
                          Organizer Studio Pages
                        </div>
                        <div className="text-[11px] text-ink-600">
                          Choose which dashboard pages this organizer can access in shim.studio
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          data-compact
                          onClick={() =>
                            setFormAllowedPages([...ORGANIZER_PAGE_KEYS])
                          }
                          className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 px-2 py-1 rounded bg-white border border-espresso-900/15"
                        >
                          All
                        </button>
                        <button
                          type="button"
                          data-compact
                          onClick={() =>
                            setFormAllowedPages([...DEFAULT_ORGANIZER_PAGES])
                          }
                          className="text-[11px] font-semibold text-ink-700 hover:text-ink-900 px-2 py-1 rounded bg-white border border-espresso-900/15"
                        >
                          Default
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                      {ORGANIZER_PAGES.map((page) => {
                        const checked = formAllowedPages.includes(page.key);
                        return (
                          <label
                            key={page.key}
                            className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                              checked
                                ? "bg-white border-copper-600 text-ink-900 shadow-sm"
                                : "bg-parchment-100/70 border-espresso-900/10 text-ink-600 hover:bg-white"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleAllowedPage(page.key)}
                              className="rounded border-espresso-900/25 text-copper-600 focus:ring-copper-600"
                            />
                            <span>{page.label}</span>
                          </label>
                        );
                      })}
                    </div>

                    <p className="text-[11px] text-ink-600 leading-relaxed pt-0.5">
                      Note: When <strong>Support</strong> is enabled, this organizer only receives{" "}
                      <em>Event Concern</em> tickets for their own events where the reporter checked into attendance (or was explicitly shared by Admin).
                    </p>
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setEditingUser(null)}
                    className="px-4 py-2 text-xs font-semibold text-ink-700 bg-parchment-100 hover:bg-parchment-200 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-copper-600 hover:bg-copper-700 rounded-xl transition-colors disabled:opacity-50 shadow-sm"
                  >
                    {saving && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                    Save Changes
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={confirmSuspendOpen}
        title={`Suspend ${editingUser?.name || editingUser?.email || "this account"}?`}
        description="Suspended accounts immediately lose access to sign in and call dashboard APIs until you restore them."
        confirmLabel="Suspend Account"
        variant="danger"
        loading={saving}
        onCancel={() => setConfirmSuspendOpen(false)}
        onConfirm={executeSaveUser}
      />
    </>
  );
}
