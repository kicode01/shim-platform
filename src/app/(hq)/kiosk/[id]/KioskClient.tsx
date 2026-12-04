"use client";

import { useEffect, useState, useRef } from "react";
import { Maximize2, Minimize2, ArrowLeft, WifiOff } from "lucide-react";
import Link from "next/link";
import { AnimatedCopyIcon } from "@/components/ui/AnimatedIcons";

interface KioskClientProps {
  eventId: string;
  eventName: string;
  initialCount: number;
}

export default function KioskClient({ eventId, eventName, initialCount }: KioskClientProps) {
  const [attendanceCount, setAttendanceCount] = useState(initialCount);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pollOffline, setPollOffline] = useState(false);
  const [attendUrl, setAttendUrl] = useState("");
  const qrRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const url = `${window.location.origin}/attend/${eventId}`;
    setAttendUrl(url);

    const generateQR = async () => {
      try {
        const QRCodeStyling = (await import("qr-code-styling")).default;

        // Dark modules on pure white card for maximum camera scan reliability
        const qrCode = new QRCodeStyling({
          width: 400,
          height: 400,
          type: "svg",
          data: url,
          image: `${window.location.origin}/logo-light.svg`,
          dotsOptions: {
            color: "#1A1512",
            type: "rounded",
          },
          cornersSquareOptions: {
            color: "#1A1512",
            type: "extra-rounded",
          },
          cornersDotOptions: {
            color: "#B55228",
            type: "dot",
          },
          backgroundOptions: {
            color: "#ffffff",
          },
          imageOptions: {
            margin: 10,
            imageSize: 0.22,
          },
        });

        if (qrRef.current) {
          qrRef.current.innerHTML = "";
          qrCode.append(qrRef.current);
        }
      } catch (err) {
        console.error("Failed to generate styled QR code", err);
      }
    };

    generateQR();
  }, [eventId]);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Polling for live attendance count with offline visibility
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/events/${eventId}/attendance-count`);
        if (res.ok) {
          const data = await res.json();
          setAttendanceCount(data.count);
          setPollOffline(false);
        } else {
          setPollOffline(true);
        }
      } catch {
        setPollOffline(true);
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [eventId]);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen rejection in unsupported browsers
    }
  };

  const handleCopyLink = async () => {
    if (!attendUrl) return;
    try {
      await navigator.clipboard.writeText(attendUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="flex-1 min-h-full copper-mesh-bg text-parchment-50 flex flex-col relative font-sans">
      {/* Subtle Top Controls Bar */}
      <div className="w-full px-4 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-3 relative z-10">
        <Link
          href={`/dashboard/events/${eventId}`}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-parchment-100 transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <span>Back to Event</span>
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-compact
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-semibold text-parchment-100 transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
          >
            <AnimatedCopyIcon copied={copied} size={14} className={copied ? "text-emerald-400" : ""} />
            <span>{copied ? "Link Copied" : "Copy Check-In Link"}</span>
          </button>

          <button
            type="button"
            data-compact
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? "Exit fullscreen" : "Enter fullscreen"}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-copper-600 hover:bg-copper-500 text-xs font-semibold text-white transition-[background-color,transform] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
          >
            {isFullscreen ? (
              <Minimize2 size={14} aria-hidden="true" />
            ) : (
              <Maximize2 size={14} aria-hidden="true" />
            )}
            <span className="hidden sm:inline">{isFullscreen ? "Exit Fullscreen" : "Fullscreen"}</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col items-center justify-center px-4 py-6 sm:p-6 w-full">
        <div className="flex flex-col items-center max-w-3xl w-full">
          {/* Top Live Attendance Pill */}
          <div className="flex items-center gap-2.5 mb-6 px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/10 shadow-sm text-xs font-semibold text-parchment-100">
            {pollOffline ? (
              <>
                <WifiOff size={13} className="text-amber-400" aria-hidden="true" />
                <span className="text-amber-300">Reconnecting live counter…</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" aria-hidden="true" />
                <span>Live Check-In QR</span>
              </>
            )}
            <span className="text-white/25" aria-hidden="true">·</span>
            <span className="tabular-nums">
              {attendanceCount} {attendanceCount === 1 ? "Attendee Checked In" : "Attendees Checked In"}
            </span>
          </div>

          <div className="text-center mb-6 sm:mb-8 max-w-full">
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-parchment-50 mb-3 leading-tight break-words text-balance">
              {eventName}
            </h1>
            <p className="text-sm sm:text-lg text-parchment-200/75 max-w-xl mx-auto font-medium px-2">
              Scan this QR code with your phone camera to check in and claim your event credential.
            </p>
          </div>

          {/* High-Contrast Dark-on-White QR Card for Optimal Camera Scannability */}
          <div className="relative mb-10 sm:mb-12 max-w-full">
            <div className="bg-white p-6 sm:p-8 rounded-3xl border-2 border-copper-500/40 relative shadow-2xl">
              <div
                ref={qrRef}
                className="w-[240px] h-[240px] sm:w-80 sm:h-80 md:w-[360px] md:h-[360px] flex items-center justify-center overflow-hidden [&>svg]:w-full [&>svg]:h-full [&>svg]:max-w-full [&>svg]:max-h-full relative"
              />
            </div>

            <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 bg-copper-600 text-white px-6 py-2 rounded-full text-xs sm:text-sm font-semibold flex items-center justify-center shadow-lg border border-copper-400/40 whitespace-nowrap">
              Ready to Scan
            </div>
          </div>

          {attendUrl && (
            <p className="text-xs font-mono text-parchment-300/70 bg-white/[0.04] border border-white/10 px-4 py-2 rounded-xl max-w-full truncate">
              {attendUrl}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
