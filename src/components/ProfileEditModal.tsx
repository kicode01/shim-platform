"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  FlaskConical,
  KeyRound,
  Loader2,
  Lock,
  ShieldAlert,
  X,
} from "lucide-react";
import { ProfileAvatarGlyph } from "@/components/ProfileAvatarGlyph";
import {
  emitProfileSyncSignal,
  PROFILE_ICONS,
  ProfileIconKey,
} from "@/lib/profile";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { AnimatedEyeIcon } from "@/components/ui/AnimatedIcons";

export interface EditableProfileData {
  id: string;
  name: string | null;
  email: string | null;
  role: string;
  membershipId: string | null;
  avatarIcon: string | null;
  isDemo: boolean;
}

const ROLE_LABELS: Record<string, string> = {
  admin: "Admin",
  organizer: "Organizer",
  member: "Attendee",
};

export default function ProfileEditModal({
  open,
  onClose,
  onSaved,
  onFeatureDisabled,
}: {
  open: boolean;
  onClose: () => void;
  onSaved: (profile: EditableProfileData) => void;
  onFeatureDisabled: () => void;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [profile, setProfile] = useState<EditableProfileData | null>(null);
  const [featureEnabled, setFeatureEnabled] = useState(true);

  const [name, setName] = useState("");
  const [avatarIcon, setAvatarIcon] = useState<ProfileIconKey>("initials");
  const [showPasswordSection, setShowPasswordSection] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  useEffect(() => {
    if (!open) return;

    let active = true;
    setLoading(true);
    setError("");
    setShowPasswordSection(false);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setShowPasswords(false);

    fetch("/api/profile", { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        if (!active) return;
        if (!res.ok || !data?.user) {
          setError(data?.message || "Unable to load profile details.");
          return;
        }
        setProfile(data.user);
        setName(data.user.name || "");
        setAvatarIcon(
          (data.user.avatarIcon as ProfileIconKey | null) || "initials"
        );
        const enabled = Boolean(data.canEditProfile);
        setFeatureEnabled(enabled);
        if (!enabled) {
          emitProfileSyncSignal();
          onFeatureDisabled();
        }
      })
      .catch(() => {
        if (active) setError("Network error while loading profile details.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || loading || !featureEnabled) return;

    const cleanName = name.trim();
    if (!cleanName) {
      setError("Display name cannot be empty.");
      return;
    }

    if (showPasswordSection && (newPassword || confirmPassword || currentPassword)) {
      if (newPassword.length < 6) {
        setError("New password must be at least 6 characters.");
        return;
      }
      if (newPassword !== confirmPassword) {
        setError("New password and confirmation do not match.");
        return;
      }
    }

    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        name: cleanName,
        avatarIcon,
      };
      if (showPasswordSection && newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
        payload.confirmPassword = confirmPassword;
      }

      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        if (res.status === 403 && !data?.canEditProfile && !profile?.isDemo) {
          setFeatureEnabled(false);
          emitProfileSyncSignal();
          onFeatureDisabled();
        }
        setError(data?.message || "Failed to save profile changes.");
        return;
      }

      emitProfileSyncSignal();
      onSaved(data.user);
      router.refresh();
      onClose();
    } catch {
      setError("Network error while saving profile.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      locked={saving}
      ariaLabelledBy="edit-profile-title"
      zIndexClass="z-[110]"
      panelClassName="w-full max-w-md rounded-[24px] border border-espresso-900/12 bg-white shim-overlay-panel overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-espresso-900/10 flex items-center justify-between gap-3 bg-parchment-50">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-espresso-900 text-parchment-50 flex items-center justify-center font-bold text-sm shrink-0">
            <ProfileAvatarGlyph
              avatarIcon={avatarIcon === "initials" ? null : avatarIcon}
              name={name || profile?.name}
              size={16}
            />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2
                id="edit-profile-title"
                className="text-sm font-bold text-ink-900 truncate"
              >
                Edit Profile
              </h2>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-copper-50 text-copper-700 border border-copper-200 shrink-0">
                <FlaskConical size={10} aria-hidden="true" />
                Experimental
              </span>
            </div>
            <p className="text-[11px] text-ink-500 truncate">
              {profile?.email || "Account customization"}
            </p>
          </div>
        </div>

        <button
          type="button"
          data-compact
          onClick={onClose}
          disabled={saving}
          aria-label="Close edit profile modal"
          className="w-8 h-8 rounded-lg flex items-center justify-center text-ink-400 hover:text-ink-900 hover:bg-parchment-200/70 transition-colors cursor-pointer disabled:opacity-50"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      {loading ? (
        <div className="p-8 flex flex-col items-center justify-center gap-2 text-ink-600">
          <Loader2 size={20} className="animate-spin text-copper-600" aria-hidden="true" />
          <span className="text-xs font-medium">Loading profile…</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {!featureEnabled && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 flex items-start gap-2 text-xs text-amber-900">
              <ShieldAlert size={15} className="shrink-0 mt-0.5 text-amber-700" aria-hidden="true" />
              <span>
                Self-service profile editing was disabled by an administrator.
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div>
            <span className="block text-xs font-semibold text-ink-700 mb-2">
              Profile Icon
            </span>
            <div className="grid grid-cols-5 gap-2">
              {PROFILE_ICONS.map((icon) => {
                const selected = avatarIcon === icon.key;
                return (
                  <button
                    key={icon.key}
                    type="button"
                    data-compact
                    disabled={!featureEnabled || saving}
                    onClick={() => setAvatarIcon(icon.key)}
                    aria-label={`Select ${icon.label} profile icon`}
                    aria-pressed={selected}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border py-2 px-1 transition-[transform,background-color,border-color,color] duration-150 active:scale-[0.96] cursor-pointer disabled:opacity-50 ${
                      selected
                        ? "border-copper-600 bg-copper-600 text-white shadow-sm"
                        : "border-espresso-900/15 bg-white text-ink-600 hover:border-copper-600/40 hover:bg-parchment-50"
                    }`}
                  >
                    <ProfileAvatarGlyph
                      avatarIcon={icon.key === "initials" ? null : icon.key}
                      name={name || profile?.name}
                      size={15}
                      textClassName="text-xs font-bold leading-none"
                    />
                    <span className="text-[10px] font-medium truncate max-w-full">
                      {icon.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-display-name"
              className="block text-xs font-semibold text-ink-700 mb-1.5"
            >
              Display Name
            </label>
            <input
              id="profile-display-name"
              type="text"
              value={name}
              maxLength={80}
              required
              disabled={!featureEnabled || saving}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your display name"
              className="w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3 py-2 text-sm text-ink-900 focus-visible:bg-white focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-espresso-900/10 bg-parchment-50 p-3 text-xs">
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                Account Tier
              </span>
              <span className="font-semibold text-ink-800">
                {ROLE_LABELS[profile?.role || ""] || profile?.role || "Attendee"}
              </span>
            </div>
            <div>
              <span className="block text-[10px] font-semibold uppercase tracking-wider text-ink-400">
                {profile?.membershipId ? "Membership ID" : "Email Status"}
              </span>
              <span className="font-semibold text-ink-800">
                {profile?.membershipId || "Admin-managed"}
              </span>
            </div>
          </div>

          {profile?.isDemo ? (
            <div className="rounded-xl border border-espresso-900/10 bg-parchment-50 px-3 py-2.5 flex items-center gap-2 text-xs text-ink-600">
              <Lock size={14} className="shrink-0 text-ink-400" aria-hidden="true" />
              <span>
                Shared demo account passwords cannot be changed.
              </span>
            </div>
          ) : (
            <div className="rounded-xl border border-espresso-900/15 overflow-hidden">
              <button
                type="button"
                data-compact
                disabled={!featureEnabled || saving}
                onClick={() => setShowPasswordSection((prev) => !prev)}
                className="w-full px-3 py-2.5 flex items-center justify-between text-xs font-semibold text-ink-800 bg-parchment-50 hover:bg-parchment-100 transition-colors cursor-pointer disabled:opacity-50"
              >
                <span className="flex items-center gap-2">
                  <KeyRound size={13} className="text-copper-700" aria-hidden="true" />
                  Change Password
                </span>
                <span className="text-[11px] text-ink-500">
                  {showPasswordSection ? "Cancel" : "Optional"}
                </span>
              </button>

              {showPasswordSection && (
                <div className="p-3 space-y-2.5 border-t border-espresso-900/10 bg-white">
                  <div className="flex items-center justify-between">
                    <label
                      htmlFor="profile-current-password"
                      className="text-[11px] font-medium text-ink-600"
                    >
                      Current Password
                    </label>
                    <button
                      type="button"
                      data-compact
                      onClick={() => setShowPasswords((prev) => !prev)}
                      className="text-[11px] font-medium text-ink-500 hover:text-ink-900 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <AnimatedEyeIcon visible={showPasswords} size={13} />
                      <span>{showPasswords ? "Hide" : "Show"}</span>
                    </button>
                  </div>
                  <input
                    id="profile-current-password"
                    type={showPasswords ? "text" : "password"}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    disabled={saving}
                    className="w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3 py-1.5 text-xs text-ink-900 focus-visible:bg-white focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                  />
                  <input
                    id="profile-new-password"
                    type={showPasswords ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 6 characters)"
                    disabled={saving}
                    className="w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3 py-1.5 text-xs text-ink-900 focus-visible:bg-white focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                  />
                  <input
                    id="profile-confirm-password"
                    type={showPasswords ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    disabled={saving}
                    className="w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3 py-1.5 text-xs text-ink-900 focus-visible:bg-white focus-visible:outline-none focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25"
                  />
                </div>
              )}
            </div>
          )}

          <div className="pt-1 flex items-center justify-end gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={onClose}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              loading={saving}
              disabled={!featureEnabled}
            >
              {saving ? "Saving…" : "Save Profile"}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
