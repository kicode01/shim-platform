"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Layout,
  Users,
  Upload,
  CheckCircle,
  LifeBuoy,
  ShieldCheck,
  Pause,
  Play,
} from "lucide-react";
import { motion } from "framer-motion";
import LiveSpecimenCarousel from "@/components/LiveSpecimenCarousel";
import SupportModal, { SupportEventOption } from "@/components/SupportModal";

export default function HomeClient({
  events = [],
}: {
  events?: SupportEventOption[];
}) {
  const [supportOpen, setSupportOpen] = useState(false);
  const [carouselPaused, setCarouselPaused] = useState(false);

  return (
    <div className="flex-1 flex flex-col bg-espresso-950 min-h-0">
      <div className="flex-1 relative copper-mesh-bg text-parchment-50 overflow-x-hidden">
        {/* Subtle geometric copper filament accents (matching reference aesthetic) */}
        <svg
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 w-[420px] h-[240px] opacity-35"
          viewBox="0 0 420 240"
          fill="none"
        >
          <path d="M-20 180 C 80 120, 160 40, 290 0" stroke="#C96A3B" strokeWidth="1" strokeOpacity="0.6" />
          <path d="M-20 165 C 85 110, 175 45, 315 0" stroke="#C96A3B" strokeWidth="0.75" strokeOpacity="0.4" />
          <path d="M-20 150 C 90 100, 190 50, 340 0" stroke="#C96A3B" strokeWidth="0.6" strokeOpacity="0.25" />
        </svg>

        <section className="max-w-7xl mx-auto px-6 pt-16 sm:pt-20 pb-24 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-16 items-center">
            {/* Left Hero Content */}
            <motion.div
              className="flex flex-col gap-7"
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            >
              <h1 className="text-5xl sm:text-6xl font-bold text-parchment-50 leading-[1.06] tracking-[-0.03em] text-balance">
                Beautiful
                <br />
                Certificates.
                <br />
                <span className="text-copper-400">Verified.</span>
              </h1>

              <p className="text-base sm:text-lg text-parchment-200/80 leading-relaxed max-w-lg">
                Stop manually generating PDFs. shim automates verifiable, QR-secured credentials for your webinars, summits, and hackathons in minutes.
              </p>

              {/* Primary + Secondary CTAs */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href="/register"
                  prefetch={false}
                  className="bg-copper-600 hover:bg-copper-500 text-white font-semibold rounded-xl py-3 px-7 transition-[background-color,transform] duration-150 active:scale-[0.97] inline-flex items-center justify-center gap-2 shadow-lg shadow-espresso-950/40 group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
                >
                  <span>Get Started</span>
                  <ArrowRight size={17} aria-hidden="true" className="group-hover:translate-x-0.5 transition-transform" />
                </Link>
                <Link
                  href="/validate"
                  prefetch={false}
                  className="bg-white/[0.04] hover:bg-white/[0.09] text-parchment-50 border border-copper-500/45 font-medium rounded-xl py-3 px-6 transition-[background-color,border-color,transform] duration-150 active:scale-[0.97] inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
                >
                  <ShieldCheck size={17} aria-hidden="true" className="text-copper-400" />
                  <span>Verify a Credential</span>
                </Link>
              </div>
            </motion.div>

            {/* Right Hero Specimen Showcase */}
            <motion.div
              className="relative"
              initial={{ opacity: 0, scale: 0.97 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.65, delay: 0.15, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="p-5 sm:p-7 bg-espresso-900/90 border border-white/10 rounded-2xl relative shadow-2xl">
                <div className="flex justify-between items-center mb-4 pb-3.5 border-b border-copper-500/35">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-copper-500 rounded-full" aria-hidden="true" />
                    <span className="text-sm font-medium text-parchment-100">Live Preview</span>
                  </div>
                  <button
                    type="button"
                    data-compact
                    onClick={() => setCarouselPaused((prev) => !prev)}
                    aria-label={carouselPaused ? "Resume specimen preview rotation" : "Pause specimen preview rotation"}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/10 text-parchment-200 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
                  >
                    {carouselPaused ? (
                      <>
                        <Play size={12} aria-hidden="true" />
                        <span>Resume</span>
                      </>
                    ) : (
                      <>
                        <Pause size={12} aria-hidden="true" />
                        <span>Pause</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="pointer-events-none bg-white p-2 border border-white/15 rounded-xl shadow-2xl">
                  <LiveSpecimenCarousel paused={carouselPaused} />
                </div>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Feature Grid */}
        <section className="bg-espresso-950/95 py-24 sm:py-28 border-t border-white/10 relative z-10">
          <div className="max-w-7xl mx-auto px-6">
            <motion.div
              className="mb-16"
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5 }}
            >
              <h2 className="text-3xl sm:text-4xl font-bold text-parchment-50 mb-4 tracking-tight text-balance">
                Built for organizers, verifiers, and attendees.
              </h2>
              <p className="text-parchment-200/75 text-base sm:text-lg max-w-2xl">
                Mint custom credentials at scale, verify authenticity in one scan, and give every attendee a permanent digital wallet.
              </p>
            </motion.div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
              {[
                {
                  icon: Layout,
                  title: "Custom Design",
                  desc: "Build branded portrait or landscape templates with live typography and QR placement.",
                },
                {
                  icon: Users,
                  title: "Role-Based Issuance",
                  desc: "Segment participants, speakers, and organizers automatically from check-in or rosters.",
                },
                {
                  icon: Upload,
                  title: "Bulk CSV & JSON",
                  desc: "Upload attendee rosters and mint verifiable credentials in a single batch.",
                },
                {
                  icon: CheckCircle,
                  title: "Instant Verification",
                  desc: "Every credential carries a cryptographic ledger hash and forensic QR verification.",
                },
              ].map((feature, idx) => (
                <motion.div
                  key={feature.title}
                  className="mob-feature group p-5 rounded-2xl bg-white/[0.02] border border-white/[0.07] hover:border-copper-500/35 transition-colors"
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-40px" }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                >
                  <div className="w-10 h-10 flex items-center justify-center mb-5 rounded-xl bg-copper-600/15 border border-copper-500/30 text-copper-400">
                    <feature.icon size={18} strokeWidth={1.75} aria-hidden="true" />
                  </div>
                  <h3 className="font-semibold text-parchment-50 text-base mb-2">{feature.title}</h3>
                  <p className="text-parchment-200/70 text-sm leading-relaxed">{feature.desc}</p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Closing CTA Section */}
        <section className="py-24 sm:py-28 bg-espresso-900/60 relative overflow-hidden border-t border-white/10">
          <motion.div
            className="max-w-3xl mx-auto px-6 relative z-10 text-center"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.55 }}
          >
            <h2 className="text-3xl sm:text-4xl font-bold text-parchment-50 mb-4 tracking-tight text-balance">
              Issue your first credential today.
            </h2>
            <p className="text-parchment-200/75 text-base sm:text-lg mb-8 max-w-xl mx-auto">
              Start issuing QR-verified credentials for your next event—or sign in to access your attendee wallet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3.5">
              <Link
                href="/register"
                prefetch={false}
                className="bg-copper-600 hover:bg-copper-500 text-white text-sm font-semibold py-3 px-8 rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.97] shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
              >
                Create an account
              </Link>
              <Link
                href="/login"
                prefetch={false}
                className="bg-white/[0.05] hover:bg-white/10 text-parchment-100 border border-white/15 text-sm font-medium py-3 px-7 rounded-xl transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
              >
                Sign In
              </Link>
            </div>
          </motion.div>
        </section>

        {/* Footer */}
        <footer className="bg-espresso-950 border-t border-white/10 py-10 relative z-10">
          <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-parchment-300/70">
            <div className="flex items-center gap-2 text-parchment-100 font-semibold tracking-tight">
              <span>shim</span>
              <span className="text-white/25" aria-hidden="true">·</span>
              <span className="font-normal text-parchment-300/70">Digital Credential Platform</span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-5">
              <Link href="/validate" prefetch={false} className="hover:text-parchment-50 transition-colors">
                Verify Credential
              </Link>
              <Link href="/login" prefetch={false} className="hover:text-parchment-50 transition-colors">
                Sign In
              </Link>
              <Link href="/register" prefetch={false} className="hover:text-parchment-50 transition-colors">
                Register
              </Link>
              <button
                type="button"
                data-compact
                onClick={() => setSupportOpen(true)}
                className="inline-flex items-center gap-1.5 text-copper-400 hover:text-copper-300 font-medium transition-colors"
              >
                <LifeBuoy size={13} aria-hidden="true" />
                <span>Help &amp; Support</span>
              </button>
            </div>
            <div>&copy; 2026 shim. All rights reserved.</div>
          </div>
        </footer>
      </div>

      {/* Desktop-only subtle Help pill positioned cleanly above the footer bar */}
      <button
        id="landingHelpBtn"
        type="button"
        onClick={() => setSupportOpen(true)}
        aria-label="Open Help and Support Form"
        className="hidden sm:inline-flex fixed bottom-20 right-6 z-40 items-center gap-2 rounded-full bg-espresso-900/95 hover:bg-espresso-800 text-parchment-50 px-4 py-2.5 text-sm font-semibold shadow-2xl border border-copper-500/35 backdrop-blur-md transition-[background-color,border-color,transform] duration-150 active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
      >
        <LifeBuoy size={16} className="shrink-0 text-copper-400" aria-hidden="true" />
        <span>Help</span>
      </button>

      <SupportModal
        isOpen={supportOpen}
        onClose={() => setSupportOpen(false)}
        events={events}
      />
    </div>
  );
}
