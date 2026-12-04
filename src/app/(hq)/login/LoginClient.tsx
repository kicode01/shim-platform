"use client";

import { signIn, getSession, useSession } from "next-auth/react";
import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { Mail, Key, ShieldAlert, ArrowLeft, Award, Check } from "lucide-react";
import { AnimatedEyeIcon, AnimatedLoaderIcon, AnimatedLogInIcon } from "@/components/ui/AnimatedIcons";
import { SmartField } from "@/components/ui/SmartField";
import { isValidEmail } from "@/lib/validation";
import {
  getHostSurface,
  getTargetSurfaceForRole,
  getWorkspaceHref,
  getWorkspacePath,
} from "@/lib/domain";
import {
  clearAuthRedirectGuard,
  ClientSessionUser,
  hasAuthErrorQuery,
  isActiveSessionUser,
  trySafeClientReplace,
} from "@/lib/client-auth";

/* ---------------------------------------------------------------------------
   Shared field styling.
   Kept at module scope so the login and register screens stay pixel-identical
   (they had drifted apart). The `dark:` variants are resolved by Tailwind's
   default `media` strategy, i.e. they follow the OS / browser light-dark
   preference — no class toggle and no theme provider required.
   --------------------------------------------------------------------------- */
const FIELD =
  "w-full rounded-xl border border-espresso-900/15 bg-parchment-50 px-3.5 py-2.5 pl-10 text-sm text-ink-900 " +
  "placeholder:text-ink-400 transition-colors focus-visible:outline-none focus-visible:border-copper-600 focus-visible:bg-white " +
  "focus-visible:ring-2 focus-visible:ring-copper-600/25";

const FIELD_ICON = "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-400";

const LABEL = "mb-1.5 block text-sm font-medium text-ink-700";

const SUBMIT =
  "mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-copper-600 py-2.5 text-sm font-semibold " +
  "text-white transition-[background-color,transform] duration-150 active:scale-[0.98] hover:bg-copper-700 disabled:cursor-not-allowed disabled:opacity-60 shadow-sm " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40";

const LINK = "font-semibold text-copper-600 hover:text-copper-700 hover:underline";

const DEMO_ACCOUNTS = [
  { key: "admin", label: "Admin", email: "admin@shim.app", password: "admin123" },
  { key: "organizer", label: "Organizer", email: "organizer@shim.app", password: "organizer123" },
  { key: "member", label: "Attendee", email: "member@shim.app", password: "member123" },
] as const;

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  account_suspended: "Your account has been suspended by an administrator.",
  session_expired: "Your session expired due to inactivity. Please sign in again.",
  expired_handoff: "Your workspace sign-in link expired. Please sign in again.",
  invalid_handoff: "Unable to verify workspace handoff. Please sign in again.",
  missing_handoff: "Missing workspace handoff token. Please sign in again.",
  user_not_found: "Account not found. Please sign in again.",
  handoff_failed: "Could not switch to your workspace domain. Please sign in again.",
  server_error: "An authentication error occurred. Please sign in again.",
};

/* The two halves of the split. The left panel is PINNED — it never scrolls —
   and the right panel owns its own scroller, so a long form no longer drags
   the brand copy up with it. */
const PANEL_LEFT =
  "relative hidden lg:flex lg:w-1/2 min-w-0 shrink-0 overflow-hidden bg-espresso-950 copper-mesh-bg border-r border-white/10";
const PANEL_LEFT_INNER =
  "auth-brand-panel dark-scrollbar relative z-10 flex w-full flex-col overflow-y-auto px-12 py-14 xl:px-16 xl:py-16";
const PANEL_RIGHT =
  "flex w-full min-w-0 flex-col overflow-y-auto overscroll-contain bg-parchment-50 lg:w-1/2";
const PANEL_RIGHT_INNER = "flex flex-1 flex-col justify-center px-5 py-10 sm:px-8 sm:py-14";

export default function LoginPage() {
  const { data: session, status } = useSession();
  const searchParams = useSearchParams();
  const submittingRef = useRef(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const user = session?.user as ClientSessionUser | undefined;
    const errorParam = searchParams.get("error");
    if (
      status !== "authenticated" ||
      !isActiveSessionUser(user) ||
      loading ||
      submittingRef.current ||
      Boolean(errorParam) ||
      hasAuthErrorQuery()
    ) {
      return;
    }
    trySafeClientReplace(getWorkspaceHref(user.role, window.location.host));
  }, [status, session, loading, searchParams]);

  // Pre-fill from an emailed link (?email=...&claim=...) so an attendee who
  // already has an account can sign in and find their certificate waiting.
  const claimId = searchParams.get("claim");
  const registered = searchParams.get("registered");
  useEffect(() => {
    const emailFromLink = searchParams.get("email");
    if (emailFromLink) setEmail(emailFromLink);
    const errorCode = searchParams.get("error");
    if (errorCode && AUTH_ERROR_MESSAGES[errorCode]) {
      setError(AUTH_ERROR_MESSAGES[errorCode]);
    }
  }, [searchParams]);

  const handleDemoFill = (acct: (typeof DEMO_ACCOUNTS)[number]) => {
    setEmail(acct.email);
    setPassword(acct.password);
    setError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearAuthRedirectGuard();
    submittingRef.current = true;
    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email,
        password,
      });

      if (res?.error) {
        submittingRef.current = false;
        if (res.error === "ACCOUNT_SUSPENDED") {
          setError("Your account has been suspended by an administrator.");
        } else if (
          /prisma|database|too many connections|ECONNREFUSED|ETIMEDOUT|Timed out|Can't reach/i.test(res.error)
        ) {
          setError("Unable to reach the authentication server right now. Please try again in a moment.");
        } else {
          setError("Invalid credentials. Please try again.");
        }
      } else {
        const sess = await getSession();
        const role = (sess?.user as any)?.role as string | undefined;
        const currentSurface = getHostSurface(window.location.host);
        const targetSurface = getTargetSurfaceForRole(role);

        if (currentSurface !== "local" && currentSurface !== targetSurface) {
          let handoffUrl: string | null = null;
          try {
            const handoffRes = await fetch("/api/auth/handoff");
            if (handoffRes.ok) {
              const data = await handoffRes.json();
              handoffUrl = data.url || null;
            }
          } catch (e) {
            console.error("Handoff failed", e);
          }

          if (!handoffUrl) {
            submittingRef.current = false;
            setError(
              "Could not transfer your session to the workspace domain. Please try signing in again."
            );
            return;
          }

          window.location.replace(handoffUrl);
          return;
        }

        window.location.replace(getWorkspacePath(role));
      }
    } catch (err) {
      submittingRef.current = false;
      console.error(err);
      setError("An unexpected authentication error occurred.");
    } finally {
      setLoading(false);
    }
  };

  return (
    /* `flex-1 min-h-0` makes the shell EXACTLY the height of <main>, and
       `overflow-hidden` stops anything escaping it. That is deliberate and
       different from the old bug: there, the shell was `overflow-hidden` with
       `min-h-screen` children, so the columns were clamped to the viewport and
       the form was clipped with nowhere to scroll. Here each column owns its
       own scroller (see PANEL_LEFT_INNER / PANEL_RIGHT), so nothing is
       unreachable — the shell itself simply never needs to scroll.
       `min-h-0` is the load-bearing bit: without it a flex item keeps
       `min-height: auto` and would grow past the viewport instead. */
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
              The standard for{" "}
              <span className="text-copper-400">modern credentials.</span>
            </h1>
            <div className="mb-7 h-1.5 w-16 rounded-full bg-copper-500" aria-hidden="true" />
            <p className="mb-10 max-w-md text-base leading-relaxed text-parchment-200/80 xl:text-lg">
              Generate, distribute, and verify thousands of digital certificates in seconds. Secured by cryptographic
              ledgers.
            </p>

            <ul className="flex flex-col gap-4">
              {[
                "Cryptographically secured records",
                "Instant QR-code validation",
                "Bulk data import via JSON/CSV",
                "Tamper-proof audit logs",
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
                  Welcome Back
                </h2>
                <p className="text-sm text-ink-600">Access your admin, organizer, or attendee workspace.</p>
              </div>

              {(claimId || registered) && (
                <div className="mb-6 flex items-start gap-2.5 rounded-xl bg-copper-50 border border-copper-100 p-3 text-sm text-copper-700">
                  <Award size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>
                    {claimId
                      ? "Your certificate is waiting in your wallet. Sign in to see it."
                      : "Account created. Sign in to open your wallet."}
                  </span>
                </div>
              )}

              {error && (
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
                  label="Email Address"
                  htmlFor="login-email"
                  leadingIcon={<Mail size={16} />}
                  status={
                    loading
                      ? "checking"
                      : email.trim().length > 0 && isValidEmail(email.trim())
                        ? "valid"
                        : "idle"
                  }
                >
                  <input
                    id="login-email"
                    type="email"
                    autoComplete="email"
                    spellCheck={false}
                    className="w-full bg-transparent py-2.5 pr-2 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    required
                  />
                </SmartField>

                <SmartField
                  label="Password"
                  htmlFor="login-password"
                  leadingIcon={<Key size={16} />}
                  status={loading ? "checking" : "idle"}
                  trailingSlot={
                    <button
                      type="button"
                      data-compact
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="rounded-md p-1 text-ink-400 transition-colors hover:text-ink-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/30"
                    >
                      <AnimatedEyeIcon visible={showPassword} size={16} />
                    </button>
                  }
                >
                  <input
                    id="login-password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    className="w-full bg-transparent py-2.5 pr-1 text-sm text-ink-900 placeholder:text-ink-400 focus:outline-none"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    required
                  />
                </SmartField>

                <button
                  type="submit"
                  className={SUBMIT}
                  style={{ boxShadow: "var(--shim-rim-copper)" }}
                  disabled={loading}
                >
                  {loading ? <AnimatedLoaderIcon size={18} /> : <AnimatedLogInIcon size={18} knockoutColor="#B55228" />}
                  <span>{loading ? "Signing in…" : "Sign In"}</span>
                </button>
              </form>

              {/* Compact Demo Accounts strip BELOW Sign In (only when enabled or local dev) */}
              {(process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === "true" ||
                process.env.NODE_ENV !== "production") && (
                <div className="mt-6 pt-5 border-t border-espresso-900/10">
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-ink-400">
                      Quick Demo Fill
                    </span>
                    <span className="text-[11px] text-ink-400">One-click credentials</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {DEMO_ACCOUNTS.map((acct) => {
                      const isFilled = email === acct.email && password === acct.password;
                      return (
                        <button
                          key={acct.key}
                          type="button"
                          data-compact
                          onClick={() => handleDemoFill(acct)}
                          className={`rounded-xl border px-2.5 py-2 text-xs font-semibold transition-[background-color,border-color,color,transform] duration-150 active:scale-[0.97] text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/30 ${
                            isFilled
                              ? "border-copper-600 bg-copper-50 text-copper-700"
                              : "border-espresso-900/10 bg-parchment-50 text-ink-700 hover:border-copper-500/40 hover:bg-copper-50/50"
                          }`}
                        >
                          {acct.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 text-center text-sm text-ink-600">
              No account?{" "}
              <Link
                href={
                  email
                    ? `/register?email=${encodeURIComponent(email)}${claimId ? `&claim=${claimId}` : ""}`
                    : "/register"
                }
                className={LINK}
              >
                Create One
              </Link>
            </div>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
