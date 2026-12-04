"use client";

import { useState } from "react";
import { Mail, ArrowRight } from "lucide-react";
import Link from "next/link";
import { Select } from "@/components/ui/Select";
import { Button } from "@/components/ui/Button";
import { AnimatedCheckBadge } from "@/components/ui/AnimatedIcons";

const ATTENDEE_ROLE_OPTIONS = ["Speaker", "Participant", "Organizer", "Others"] as const;

interface AttendClientProps {
  event: {
    id: string;
    name: string;
    description: string | null;
    date: string | null;
    defaultRole?: string | null;
  };
}

type Result =
  | { kind: "deferred"; accountExists: boolean; emailSent: boolean }
  | { kind: "certificate"; certificateId: string; accountExists: boolean; emailSent: boolean };

export default function AttendClient({ event }: AttendClientProps) {
  const initialDefaultRole = (event.defaultRole || "").trim();
  const matchesPresetRole = (["Speaker", "Participant", "Organizer"] as const).find(
    (opt) => opt.toLowerCase() === initialDefaultRole.toLowerCase()
  );

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>(
    matchesPresetRole ? matchesPresetRole : initialDefaultRole ? "Others" : "Participant"
  );
  const [customRole, setCustomRole] = useState<string>(
    matchesPresetRole ? "" : initialDefaultRole
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<string | null>(null);

  const resolvedRole = selectedRole === "Others" ? customRole.trim() : selectedRole;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) {
      setError("Please fill in your name and email address.");
      return;
    }
    if (!selectedRole) {
      setError("Please select your role.");
      return;
    }
    if (selectedRole === "Others" && !customRole.trim()) {
      setError("Please enter your custom role.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch(`/api/attend/${event.id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          role: resolvedRole,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to check in");
      }

      if (data.certificateId) {
        setResult({
          kind: "certificate",
          certificateId: data.certificateId,
          accountExists: Boolean(data.accountExists),
          emailSent: Boolean(data.emailSent),
        });
      } else {
        setResult({
          kind: "deferred",
          accountExists: Boolean(data.accountExists),
          emailSent: Boolean(data.emailSent),
        });
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const claimEmail = encodeURIComponent(email);
  const signupHref = `/register?email=${claimEmail}${result?.kind === "certificate" ? `&claim=${result.certificateId}` : ""}`;
  const loginHref = `/login?email=${claimEmail}${result?.kind === "certificate" ? `&claim=${result.certificateId}` : ""}`;

  return (
    <div className="flex-1 flex flex-col bg-parchment-50 text-ink-900 font-sans min-h-full">
      {/* Custom Attend Header */}
      <header className="w-full px-6 py-4 flex items-center bg-espresso-950 border-b border-white/10 shrink-0">
        <div className="max-w-2xl w-full mx-auto flex items-center justify-between gap-2">
          <Link href="/" className="flex items-center gap-2.5">
            <img src="/logo-dark.svg" alt="shim logo" className="w-6 h-6 object-contain" />
            <span className="font-black text-xl tracking-[-0.07em] lowercase text-parchment-50">
              shim<span className="text-copper-500">.attend</span>
            </span>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex flex-col px-6 py-8 md:px-12 md:py-12 w-full max-w-2xl mx-auto">
        
        <div className="text-left mb-8">
          <p className="text-copper-600 font-bold uppercase tracking-widest text-xs mb-3">Event Check-In</p>
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight mb-2.5 text-ink-900 leading-tight">
            {event.name}
          </h1>
          {event.date && (
            <p className="text-ink-500 font-medium text-base">
              {new Date(event.date).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          )}
        </div>

        <div className="flex-1 flex flex-col justify-between">
          {result?.kind === "deferred" ? (
            <div className="animate-fade-in bg-white border border-espresso-900/10 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col">
              <div className="flex items-center gap-3.5 mb-6">
                <AnimatedCheckBadge size={44} className="shrink-0 text-emerald-600" />
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight leading-tight">
                    You&apos;re checked in
                  </h2>
                  <p className="text-ink-500 text-sm font-medium mt-1">
                    Thanks for attending {event.name} as <span className="text-ink-900 font-semibold">{resolvedRole}</span>.
                  </p>
                </div>
              </div>

              <div className="border border-espresso-900/10 rounded-xl p-4 sm:p-5 mb-6 bg-parchment-50">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-copper-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm">
                    {result.emailSent ? (
                      <>
                        <p className="text-ink-900 font-semibold mb-1">Check your inbox</p>
                        <p className="text-ink-600">
                          We sent a confirmation to <span className="font-medium text-ink-900">{email}</span>.
                          Your certificate will be emailed to you by the organizers once it&apos;s issued.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-ink-900 font-semibold mb-1">You&apos;re on the list</p>
                        <p className="text-ink-600">
                          Your certificate will be issued by the organizers soon and emailed to{" "}
                          <span className="font-medium text-ink-900">{email}</span>.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                {result.accountExists ? (
                  <Link
                    href={loginHref}
                    className="w-full py-3.5 px-6 bg-copper-600 text-white font-semibold text-base rounded-xl hover:bg-copper-700 transition-[background-color,transform] duration-150 active:scale-[0.98] flex items-center justify-center gap-2.5 shadow-sm"
                  >
                    Sign in to see it in your wallet <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <Link
                    href={signupHref}
                    className="w-full py-3.5 px-6 bg-copper-600 text-white font-semibold text-base rounded-xl hover:bg-copper-700 transition-[background-color,transform] duration-150 active:scale-[0.98] flex items-center justify-center gap-2.5 shadow-sm"
                  >
                    Create an account to keep it <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <p className="text-xs text-ink-500 mt-5 text-center leading-relaxed">
                {result.accountExists
                  ? "Your certificate will drop straight into your existing account."
                  : `Use ${email} to create your account and the certificate will land in your wallet the moment it's issued.`}
              </p>
            </div>
          ) : result?.kind === "certificate" ? (
            <div className="animate-fade-in bg-white border border-espresso-900/10 rounded-2xl p-6 sm:p-8 shadow-sm flex flex-col">
              <div className="flex items-center gap-3.5 mb-6">
                <AnimatedCheckBadge size={44} className="shrink-0 text-emerald-600" />
                <div>
                  <h2 className="text-2xl sm:text-3xl font-bold text-ink-900 tracking-tight leading-tight">
                    You&apos;re checked in
                  </h2>
                  <p className="text-ink-500 text-sm font-medium mt-1">
                    Certificate issued for {name} ({resolvedRole}).
                  </p>
                </div>
              </div>

              <div className="border border-espresso-900/10 rounded-xl p-4 sm:p-5 mb-6 bg-parchment-50">
                <div className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-copper-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm">
                    {result.emailSent ? (
                      <>
                        <p className="text-ink-900 font-semibold mb-1">We emailed your certificate</p>
                        <p className="text-ink-600">
                          Sent to <span className="font-medium text-ink-900">{email}</span>. Follow the link in that email to view, download, or save it.
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="text-ink-900 font-semibold mb-1">Certificate ready</p>
                        <p className="text-ink-600">
                          We couldn&apos;t send the email just now, but you can open your certificate directly below.
                        </p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <Link
                  href={`/validate?id=${result.certificateId}`}
                  className="w-full py-3.5 px-6 bg-copper-600 text-white font-semibold text-base rounded-xl hover:bg-copper-700 transition-[background-color,transform] duration-150 active:scale-[0.98] flex items-center justify-center gap-2.5 shadow-sm"
                >
                  View certificate now <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>

                {result.accountExists ? (
                  <Link
                    href={loginHref}
                    className="w-full py-3.5 px-6 bg-white text-ink-900 border border-espresso-900/15 font-semibold text-base rounded-xl hover:bg-parchment-100 transition-[background-color,transform] duration-150 active:scale-[0.98] flex items-center justify-center gap-2.5"
                  >
                    Sign in to see it in your wallet
                  </Link>
                ) : (
                  <Link
                    href={signupHref}
                    className="w-full py-3.5 px-6 bg-white text-ink-900 border border-espresso-900/15 font-semibold text-base rounded-xl hover:bg-parchment-100 transition-[background-color,transform] duration-150 active:scale-[0.98] flex items-center justify-center gap-2.5"
                  >
                    Create an account to keep it <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
              </div>

              <p className="text-xs text-ink-500 mt-5 text-center leading-relaxed">
                {result.accountExists
                  ? "This certificate has already been added to your existing Shim account."
                  : `Use ${email} to create your account and this certificate will land straight in your wallet.`}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5 flex-1 flex flex-col">
              {error && (
                <div role="alert" className="p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-xl font-medium">
                  {error}
                </div>
              )}
              
              <div className="space-y-5 bg-white p-6 sm:p-8 rounded-2xl border border-espresso-900/10 shadow-sm">
                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="name"
                    className="text-xs font-bold text-ink-600 uppercase tracking-wider"
                  >
                    Full Name *
                  </label>
                  <input
                    id="name"
                    type="text"
                    required
                    autoComplete="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Jamie Cruz"
                    className="w-full bg-parchment-50 border border-espresso-900/15 focus-visible:bg-white focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 rounded-xl text-ink-900 text-base px-4 py-3 focus:outline-none transition-colors placeholder:text-ink-400 disabled:opacity-50"
                    disabled={isSubmitting}
                  />
                  <p className="text-xs text-ink-400 font-medium">How it should appear on your certificate</p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="email"
                    className="text-xs font-bold text-ink-600 uppercase tracking-wider"
                  >
                    Email Address *
                  </label>
                  <input
                    id="email"
                    type="email"
                    required
                    autoComplete="email"
                    spellCheck={false}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full bg-parchment-50 border border-espresso-900/15 focus-visible:bg-white focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 rounded-xl text-ink-900 text-base px-4 py-3 focus:outline-none transition-colors placeholder:text-ink-400 disabled:opacity-50"
                    disabled={isSubmitting}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label
                    htmlFor="role"
                    className="text-xs font-bold text-ink-600 uppercase tracking-wider"
                  >
                    Role *
                  </label>
                  <Select
                    id="role"
                    value={selectedRole}
                    onChange={(next) => {
                      setSelectedRole(next);
                      if (next !== "Others") {
                        setCustomRole("");
                      }
                    }}
                    options={ATTENDEE_ROLE_OPTIONS.map((option) => ({
                      value: option,
                      label: option,
                    }))}
                    placeholder="Select your role"
                    disabled={isSubmitting}
                    triggerClassName="!h-12 !rounded-xl !text-base !px-4"
                  />
                  <p className="text-xs text-ink-400 font-medium">Printed on your event certificate</p>
                </div>

                {selectedRole === "Others" && (
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="customRole"
                      className="text-xs font-bold text-ink-600 uppercase tracking-wider"
                    >
                      Specify Your Role *
                    </label>
                    <input
                      id="customRole"
                      type="text"
                      required
                      value={customRole}
                      onChange={(e) => setCustomRole(e.target.value)}
                      placeholder="e.g. Judge, Panelist"
                      className="w-full bg-parchment-50 border border-espresso-900/15 focus-visible:bg-white focus-visible:border-copper-600 focus-visible:ring-2 focus-visible:ring-copper-600/25 rounded-xl text-ink-900 text-base px-4 py-3 focus:outline-none transition-colors placeholder:text-ink-400 disabled:opacity-50"
                      disabled={isSubmitting}
                    />
                    <p className="text-xs text-ink-400 font-medium">Enter your custom designation</p>
                  </div>
                )}

                <div className="pt-4 border-t border-espresso-900/10">
                  <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    loading={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? "Checking in…" : "Complete Check-In"}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </div>

        <div className="mt-10 text-center text-sm font-medium text-ink-400">
          <p>Powered by <Link href="/" className="text-ink-900 hover:text-copper-600 transition-colors font-bold">shim</Link></p>
        </div>
      </div>
    </div>
  );
}
