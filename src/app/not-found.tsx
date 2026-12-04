import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "404",
  description: "Page not found.",
};

export default function NotFound() {
  return (
    <div className="flex-1 copper-mesh-bg flex flex-col items-center justify-center p-6 text-parchment-50 font-sans">
      <div className="flex flex-col items-center text-center max-w-lg w-full">
        <div className="flex items-center gap-5 mb-6">
          <h1 className="text-3xl sm:text-4xl font-mono font-bold tracking-tight text-copper-400 tabular-nums">
            404
          </h1>
          <div className="w-px h-8 bg-white/15" aria-hidden="true" />
          <h2 className="text-sm sm:text-base font-semibold tracking-wider uppercase text-parchment-100">
            Record Not Found
          </h2>
        </div>

        <p className="text-parchment-200/75 text-sm leading-relaxed mb-8 max-w-sm">
          The requested registry record, URL, or credential could not be located.
        </p>

        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-2.5 bg-copper-600 hover:bg-copper-500 text-white font-semibold text-sm rounded-xl transition-colors shadow-sm"
          >
            Return Home
          </Link>
          <Link
            href="/validate"
            className="inline-flex items-center justify-center px-5 py-2.5 bg-white/[0.06] hover:bg-white/10 text-parchment-100 font-medium text-sm rounded-xl transition-colors border border-white/15"
          >
            Verify a Credential
          </Link>
        </div>
      </div>
    </div>
  );
}
