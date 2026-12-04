"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { AnimatedLoaderIcon } from "@/components/ui/AnimatedIcons";
import { SPRING_SNAPPY } from "@/lib/motion";

export interface HoldToConfirmButtonProps {
  onConfirm: () => void | Promise<void>;
  label: string;
  holdingLabel?: string;
  durationMs?: number;
  variant?: "danger" | "copper";
  size?: "sm" | "md" | "lg";
  loading?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * UIPeak-inspired Hold-to-Confirm tactile button customized for SHIM.
 * Press and hold (pointer or Space/Enter) to sweep a liquid fill from 0% to 100%;
 * releasing early smoothly drains the fill back to 0% with zero accidental triggers.
 */
export function HoldToConfirmButton({
  onConfirm,
  label,
  holdingLabel,
  durationMs = 900,
  variant = "danger",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
}: HoldToConfirmButtonProps) {
  const [progress, setProgress] = useState(0);
  const [holding, setHolding] = useState(false);
  const [confirmedFlash, setConfirmedFlash] = useState(false);

  const rafRef = useRef<number | null>(null);
  const progressRef = useRef(0);
  const lastFrameRef = useRef<number>(0);
  const holdingRef = useRef(false);
  const triggeredRef = useRef(false);
  const onConfirmRef = useRef(onConfirm);

  useEffect(() => {
    onConfirmRef.current = onConfirm;
  }, [onConfirm]);

  const stopLoop = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopLoop();
  }, [stopLoop]);

  // Reset flash once loading finishes
  useEffect(() => {
    if (!loading) {
      triggeredRef.current = false;
      setConfirmedFlash(false);
      if (!holdingRef.current) {
        progressRef.current = 0;
        setProgress(0);
      }
    }
  }, [loading]);

  const tick = useCallback(
    (now: number) => {
      const dt = Math.min(48, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;

      if (holdingRef.current) {
        const next = Math.min(1, progressRef.current + dt / durationMs);
        progressRef.current = next;
        setProgress(next);

        if (next >= 1 && !triggeredRef.current) {
          triggeredRef.current = true;
          holdingRef.current = false;
          setHolding(false);
          setConfirmedFlash(true);
          stopLoop();
          void Promise.resolve(onConfirmRef.current());
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      } else {
        // Smooth elastic drain back when released early
        const drainDuration = 280;
        const next = Math.max(0, progressRef.current - dt / drainDuration);
        progressRef.current = next;
        setProgress(next);

        if (next <= 0) {
          stopLoop();
          return;
        }
        rafRef.current = requestAnimationFrame(tick);
      }
    },
    [durationMs, stopLoop]
  );

  const startHold = useCallback(() => {
    if (disabled || loading || triggeredRef.current) return;
    holdingRef.current = true;
    setHolding(true);
    lastFrameRef.current = performance.now();
    if (rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [disabled, loading, tick]);

  const cancelHold = useCallback(() => {
    if (!holdingRef.current) return;
    holdingRef.current = false;
    setHolding(false);
    lastFrameRef.current = performance.now();
    if (progressRef.current > 0 && rafRef.current === null) {
      rafRef.current = requestAnimationFrame(tick);
    }
  }, [tick]);

  const sizeClass =
    size === "sm"
      ? "h-8 px-3 text-xs rounded-lg"
      : size === "lg"
        ? "h-10 px-4 text-sm rounded-xl"
        : "h-9 px-3.5 text-sm rounded-xl";

  const isDanger = variant === "danger";
  const baseClasses = isDanger
    ? "bg-red-50 text-red-700 border-red-200/90 hover:border-red-300 focus-visible:ring-red-500/40"
    : "bg-copper-50 text-copper-700 border-copper-200 hover:border-copper-300 focus-visible:ring-copper-600/40";

  const fillBg = isDanger ? "bg-red-600" : "bg-copper-600";
  const activeText = holding && holdingLabel ? holdingLabel : label;
  const pct = loading || confirmedFlash ? 100 : Math.round(progress * 100);

  return (
    <motion.button
      type="button"
      disabled={disabled || loading}
      aria-label={`${label}. Press and hold to confirm.`}
      animate={{ scale: holding ? 0.975 : confirmedFlash ? 1.015 : 1 }}
      transition={SPRING_SNAPPY}
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === "mouse") return;
        e.currentTarget.setPointerCapture?.(e.pointerId);
        startHold();
      }}
      onPointerUp={cancelHold}
      onPointerCancel={cancelHold}
      onLostPointerCapture={cancelHold}
      onKeyDown={(e) => {
        if ((e.key === " " || e.key === "Enter") && !e.repeat) {
          e.preventDefault();
          startHold();
        }
      }}
      onKeyUp={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          cancelHold();
        }
      }}
      onBlur={cancelHold}
      className={[
        "relative overflow-hidden inline-flex items-center justify-center font-semibold select-none shrink-0 border",
        "transition-[border-color,box-shadow,opacity] duration-150 touch-none",
        "focus-visible:outline-none focus-visible:ring-2 disabled:opacity-60 disabled:cursor-not-allowed",
        sizeClass,
        baseClasses,
        className,
      ].join(" ")}
      style={{
        boxShadow:
          pct > 0
            ? isDanger
              ? "0 2px 10px -2px rgba(185, 28, 28, 0.28)"
              : "0 2px 10px -2px rgba(181, 82, 40, 0.28)"
            : "0 1px 2px rgba(28, 22, 19, 0.05)",
      }}
    >
      {/* Liquid progress fill */}
      <span
        aria-hidden="true"
        className={`absolute inset-y-0 left-0 ${fillBg} pointer-events-none`}
        style={{
          width: `${pct}%`,
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
        }}
      />

      {/* Base label (unfilled side) */}
      <span className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">
        {loading ? (
          <AnimatedLoaderIcon size={16} className="text-white" />
        ) : (
          <span
            aria-hidden="true"
            className={`w-1.5 h-1.5 rounded-full transition-transform duration-150 ${
              isDanger ? "bg-red-500" : "bg-copper-600"
            } ${holding ? "scale-125" : ""}`}
          />
        )}
        <span>{activeText}</span>
      </span>

      {/* White label masked to filled region so color flips smoothly across the liquid edge */}
      <span
        aria-hidden="true"
        className="absolute inset-0 z-20 inline-flex items-center justify-center gap-2 whitespace-nowrap text-white pointer-events-none"
        style={{
          clipPath: `inset(0 ${Math.max(0, 100 - pct)}% 0 0)`,
        }}
      >
        {loading ? (
          <AnimatedLoaderIcon size={16} className="text-white" />
        ) : (
          <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
        )}
        <span>{activeText}</span>
      </span>
    </motion.button>
  );
}
