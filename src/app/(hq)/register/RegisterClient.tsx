"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Mail, Key, User, ShieldAlert, ArrowLeft, Award, Check,
} from "lucide-react";
import { AnimatedEyeIcon, AnimatedLoaderIcon, AnimatedUserPlusIcon } from "@/components/ui/AnimatedIcons";
import { SmartField } from "@/components/ui/SmartField";
import {
  MIN_PASSWORD_LENGTH,
  MAX_PASSWORD_LENGTH,
  validatePasswordStrength,
} from "@/lib/password";
import { isValidEmail } from "@/lib/validation";

/* Same tokens as LoginClient — see the notes there. Kept in sync deliberately
   so the two screens cannot drift apart again. */
const FIELD =
  "w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3.5 py-2.5 pl-10 text-sm text-ink-900 " +
  "placeholder:text-ink-400 transition-colors focus-visible:outline-none focus-visible:border-copper-600 focus-visible:bg-white " +
  "focus-visible:ring-2 focus-visible:ring-copper-600/25";

const FIELD_ICON = "pointer-events-none absolute left-3.5 top-1/2 z-10 -translate-y-1/2 text-ink-400";

const LABEL = "mb-1.5 block text-sm font-medium text-ink-700";

const FIELD_INVALID =
  "border-red-400 focus-visible:border-red-500 focus-visible:ring-red-500/20";

interface PasswordInputFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  show: boolean;
  onToggleShow: () => void;
  toggleLabel: string;
  invalid?: boolean;
  describedBy?: string;
  inputRef?: React.RefObject<HTMLInputElement | null>;
  minLength?: number;
  maxLength?: number;
}

/** Shared password input row with leading icon and show/hide visibility toggle. */
function PasswordInputField({
  id,
  label,
  value,
  onChange,
  show,
  onToggleShow,
  toggleLabel,
  invalid = false,
  describedBy,
  inputRef,
  minLength,
  maxLength,
}: PasswordInputFieldProps) {
  return (
    <div>
      <label htmlFor={id} className={LABEL}>
        {label}
      </label>
      <div className="relative">
        <Key size={16} className={FIELD_ICON} />
        <input
          ref={inputRef}
          id={id}
          type={show ? "text" : "password"}
          autoComplete="new-password"
          className={`${FIELD} pr-10 ${invalid ? FIELD_INVALID : ""}`}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="••••••••"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          minLength={minLength}
          maxLength={maxLength}
          required
        />
        <button
          type="button"
          data-compact
          onClick={onToggleShow}
          aria-label={toggleLabel}
          className="absolute right-2.5 top-1/2 z-10 -translate-y-1/2 rounded-md p-1 text-ink-400 transition-colors hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/30"
        >
          <AnimatedEyeIcon visible={show} size={16} />
        </button>
      </div>
    </div>
  );
}

const SUBMIT =
  "mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-copper-600 py-2.5 text-sm font-semibold " +
  "text-white transition-[background-color,transform] duration-150 active:scale-[0.98] hover:bg-copper-700 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40";

const LINK = "font-semibold text-copper-600 hover:text-copper-700 hover:underline";

const PANEL_LEFT =
  "relative hidden lg:flex lg:w-1/2 min-w-0 shrink-0 overflow-hidden bg-espresso-950 copper-mesh-bg border-r border-white/10";
const PANEL_LEFT_INNER =
  "auth-brand-panel dark-scrollbar relative z-10 flex w-full flex-col overflow-y-auto px-12 py-14 xl:px-16 xl:py-16";
const PANEL_RIGHT =
  "flex w-full min-w-0 flex-col overflow-y-auto overscroll-contain bg-parchment-50 lg:w-1/2";
const PANEL_RIGHT_INNER = "flex flex-1 flex-col justify-center px-5 py-10 sm:px-8 sm:py-14";

export default function RegisterPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState("organizer");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [alreadyRegistered, setAlreadyRegistered] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmPasswordRef = useRef<HTMLInputElement>(null);

  const passwordStrengthError = password.length > 0 ? validatePasswordStrength(password) : null;
  const passwordInvalid = passwordStrengthError !== null;
  const passwordValid = password.length > 0 && passwordStrengthError === null;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  // Pre-fill from an emailed signup link (?email=...&claim=...) so the attendee
  // only has to choose a password. Default the role to attendee in that case.
  const claimId = searchParams.get("claim");
  const emailFromLink = searchParams.get("email");
  useEffect(() => {
    if (emailFromLink) {
      setEmail(emailFromLink);
      setRole("member");
    }
  }, [emailFromLink]);

  const loginHref = email
    ? `/login?email=${encodeURIComponent(email)}${claimId ? `&claim=${claimId}` : ""}`
    : "/login";

  const handlePasswordChange = (nextPassword: string) => {
    setPassword(nextPassword);
    const nextStrengthError = validatePasswordStrength(nextPassword);
    if (
      (error === "Passwords do not match." && (!confirmPassword || nextPassword === confirmPassword)) ||
      (error && nextStrengthError === null)
    ) {
      setError("");
    }
  };

  const handleConfirmPasswordChange = (nextConfirm: string) => {
    setConfirmPassword(nextConfirm);
    if (error === "Passwords do not match." && (!nextConfirm || password === nextConfirm)) {
      setError("");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setAlreadyRegistered(false);

    if (!isValidEmail(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    const strengthError = validatePasswordStrength(password);
    if (strengthError) {
      setError(strengthError);
      passwordRef.current?.focus();
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      confirmPasswordRef.current?.focus();
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        body: JSON.stringify({ name, email, password, confirmPassword, role }),
        headers: { "Content-Type": "application/json" },
      });

      if (res.ok) {
        // Send them straight to sign-in with the email pre-filled so the
        // certificate they were emailed is delivered to their new account.
        router.push(`/login?email=${encodeURIComponent(email)}${claimId ? `&claim=${claimId}` : ""}&registered=1`);
      } else {
        const data = await res.json();
        if (res.status === 409 || /already/i.test(data.message || "")) {
          setAlreadyRegistered(true);
          setError(data.message || "That email is already registered.");
        } else {
          setError(data.message || "Failed to register account.");
        }
      }
    } catch (err) {
      console.error(err);
      setError("An unexpected network error occurred.");
    } finally {
      setLoading(false);
    }
  };

  const roles = [
    { value: "organizer", title: "Host Events", blurb: "I am an organizer." },
    { value: "member", title: "Earn Credentials", blurb: "I am an attendee." },
  ];

  return (
    /* `flex-1 min-h-0 overflow-hidden` = exactly the height of <main>, with each
       column owning its own scroller. See the longer note in LoginClient for
       why this is not the old clipping bug. */
    <div className="auth-shell flex-1 min-h-0 flex w-full overflow-hidden font-sans bg-espresso-950">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.45 }}
        className={PANEL_LEFT}
      >

        <aside className={PANEL_LEFT_INNER}>
          <div className="auth-brand-copy my-auto w-full max-w-lg">
            <h1 className="mb-4 text-4xl font-bold leading-[1.1] tracking-tight text-balance text-parchment-50 xl:text-5xl">
              Stop sending{" "}
              <span className="text-copper-400">unverified PDFs.</span>
            </h1>
            <div className="mb-7 h-1.5 w-16 rounded-full bg-copper-500" aria-hidden="true" />
            <p className="mb-10 max-w-md text-base leading-relaxed text-parchment-200/80 xl:text-lg">
              Give your participants credentials they can be proud of, backed by immutable audit logs and instant QR
              verification.
            </p>

            <ul className="flex flex-col gap-4">
              {[
                "Visual template designer",
                "1-click batch generation",
                "Public verification portal",
                "Role-based multi-credential support",
              ].map((feature) => (
                <li key={feature} className="flex items-center gap-3 text-parchment-100">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-copper-600 text-white">
                    <Check size={13} strokeWidth={2.75} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-medium">{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="auth-brand-footer mt-10 text-sm text-parchment-300/60">&copy; {new Date().getFullYear()} shim Digital Platform</div>
        </aside>
      </motion.div>

      <section className={PANEL_RIGHT}>
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.08 }}
          className={PANEL_RIGHT_INNER}
        >
          <div className="mx-auto w-full max-w-[420px]">
            <Link
              href="/"
              className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-copper-600 transition-colors hover:text-copper-700"
            >
              <ArrowLeft size={14} aria-hidden="true" /> Back to Home
            </Link>

            <div className="rounded-[24px] border border-espresso-900/10 bg-white p-6 shim-surface sm:p-8">
              <div className="mb-6">
                <h2 className="mb-1 text-2xl font-bold tracking-tight text-ink-900">
                  Create Account
                </h2>
                <p className="text-sm text-ink-600">Join the standard in digital credentials.</p>
              </div>

              {claimId && (
                <div className="mb-6 flex items-start gap-2.5 rounded-xl bg-copper-50 border border-copper-100 p-3 text-sm text-copper-700">
                  <Award size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    Create your account with <strong className="break-all">{emailFromLink || "your email"}</strong> and
                    your certificate will be added to your wallet automatically.
                  </span>
                </div>
              )}

              {alreadyRegistered && (
                <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4">
                  <div className="mb-1 flex items-center gap-2 text-sm font-semibold text-amber-800">
                    <ShieldAlert size={16} className="shrink-0" aria-hidden="true" />
                    <span>That email is already registered</span>
                  </div>
                  <p className="mb-3 text-sm text-amber-700">
                    You already have a shim account with this email
                    {claimId ? ", and your new certificate has been added to it." : "."} Sign in instead to see your
                    wallet.
                  </p>
                  <Link
                    href={loginHref}
                    className="inline-flex items-center gap-2 rounded-xl bg-copper-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-copper-700"
                  >
                    <ArrowLeft size={14} aria-hidden="true" /> Go to sign in
                  </Link>
                </div>
              )}

              {error && !alreadyRegistered && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="mb-6 flex items-center gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-700"
                >
                  <ShieldAlert size={16} className="shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex flex-col gap-4">
                <SmartField
                  label="Full Name or Organization"
                  htmlFor="reg-name"
                  leadingIcon={<User size={16} />}
                  status={
                    loading
                      ? "checking"
                      : name.trim().length >= 2
                        ? "valid"
                        : "idle"
                  }
                >
                  <input
                    id="reg-name"
                    type="text"
                    autoComplete="name"
                    className="w-full bg-transparent py-2.5 pr-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Jane Doe / Tech Corp"
                    required
                  />
                </SmartField>

                <SmartField
                  label="Email Address"
                  htmlFor="reg-email"
                  leadingIcon={<Mail size={16} />}
                  status={
                    loading
                      ? "checking"
                      : alreadyRegistered
                        ? "invalid"
                        : email.trim().length > 0 && isValidEmail(email.trim())
                          ? "valid"
                          : "idle"
                  }
                >
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    className="w-full bg-transparent py-2.5 pr-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="jane@shim.app"
                    required
                  />
                </SmartField>

                <div>
                  <PasswordInputField
                    id="reg-password"
                    label="Password"
                    value={password}
                    onChange={handlePasswordChange}
                    show={showPassword}
                    onToggleShow={() => setShowPassword(!showPassword)}
                    toggleLabel={showPassword ? "Hide password" : "Show password"}
                    invalid={passwordInvalid}
                    describedBy="reg-password-feedback"
                    inputRef={passwordRef}
                    minLength={MIN_PASSWORD_LENGTH}
                    maxLength={MAX_PASSWORD_LENGTH}
                  />
                  {passwordInvalid ? (
                    <p
                      id="reg-password-feedback"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      {passwordStrengthError}
                    </p>
                  ) : passwordValid ? (
                    <p
                      id="reg-password-feedback"
                      className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600"
                    >
                      <Check size={12} strokeWidth={3} /> Password meets requirements
                    </p>
                  ) : (
                    <p
                      id="reg-password-feedback"
                      className="mt-1.5 text-xs text-ink-500"
                    >
                      At least {MIN_PASSWORD_LENGTH} characters with a letter and a number.
                    </p>
                  )}
                </div>

                <div>
                  <PasswordInputField
                    id="reg-confirm-password"
                    label="Confirm Password"
                    value={confirmPassword}
                    onChange={handleConfirmPasswordChange}
                    show={showConfirmPassword}
                    onToggleShow={() => setShowConfirmPassword(!showConfirmPassword)}
                    toggleLabel={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                    invalid={passwordsMismatch}
                    describedBy={confirmPassword.length > 0 ? "reg-confirm-password-feedback" : undefined}
                    inputRef={confirmPasswordRef}
                  />
                  {passwordsMismatch && (
                    <p
                      id="reg-confirm-password-feedback"
                      className="mt-1.5 text-xs text-red-600"
                    >
                      Passwords do not match.
                    </p>
                  )}
                  {passwordsMatch && (
                    <p
                      id="reg-confirm-password-feedback"
                      className="mt-1.5 flex items-center gap-1 text-xs text-emerald-600"
                    >
                      <Check size={12} strokeWidth={3} /> Passwords match
                    </p>
                  )}
                </div>

                <fieldset>
                  <legend className="mb-2 block text-sm font-medium text-ink-700">
                    I want to…
                  </legend>
                  <div className="grid grid-cols-2 gap-3">
                    {roles.map((option) => {
                      const selected = role === option.value;
                      return (
                        <label
                          key={option.value}
                          className={`relative flex cursor-pointer flex-col rounded-xl border p-3 transition-[background-color,border-color,box-shadow] focus-within:ring-2 focus-within:ring-copper-600/35 focus-within:border-copper-600 ${
                            selected
                              ? "border-copper-600 bg-copper-50/70"
                              : "border-espresso-900/15 bg-parchment-50 hover:border-copper-500/40"
                          }`}
                        >
                          <input
                            type="radio"
                            name="role"
                            value={option.value}
                            className="sr-only"
                            checked={selected}
                            onChange={() => setRole(option.value)}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute right-2.5 top-2.5 flex h-4 w-4 items-center justify-center rounded-full border transition-colors ${
                              selected
                                ? "border-copper-600 bg-copper-600 text-white"
                                : "border-espresso-900/20 bg-white"
                            }`}
                          >
                            {selected && <Check size={10} strokeWidth={3.5} />}
                          </span>
                          <span className="pr-5 text-sm font-semibold leading-tight text-ink-900">
                            {option.title}
                          </span>
                          <span className="mt-1 text-xs leading-snug text-ink-600">
                            {option.blurb}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </fieldset>

                <button
                  type="submit"
                  className={SUBMIT}
                  style={{ boxShadow: "var(--shim-rim-copper)" }}
                  disabled={loading}
                >
                  {loading ? <AnimatedLoaderIcon size={18} /> : <AnimatedUserPlusIcon size={18} />}
                  <span>{loading ? "Creating…" : "Create Account"}</span>
                </button>
              </form>
            </div>

            <div className="mt-6 text-center text-sm text-ink-600">
              Already have an account?{" "}
              <Link href={loginHref} className={LINK}>
                Sign In
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
