"use client";

import React from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { EASE_OUT, SPRING_ELASTIC } from "@/lib/motion";

export type SmartFieldStatus = "idle" | "checking" | "valid" | "invalid";

export interface SmartFieldProps {
  label?: string;
  htmlFor?: string;
  hint?: string;
  error?: string | null;
  status?: SmartFieldStatus;
  surface?: "light" | "dark";
  leadingIcon?: React.ReactNode;
  trailingSlot?: React.ReactNode;
  className?: string;
  shellClassName?: string;
  children: React.ReactNode;
}

/**
 * UIPeak-inspired Smart Field wrapper tailored for SHIM.
 * Renders a tactile recessed input container with a horizontal shimmer sweep
 * while checking/verifying, plus a spring-popped inline status slot and helper text.
 */
export function SmartField({
  label,
  htmlFor,
  hint,
  error,
  status = "idle",
  surface = "light",
  leadingIcon,
  trailingSlot,
  className = "",
  shellClassName = "",
  children,
}: SmartFieldProps) {
  const isDark = surface === "dark";
  const resolvedStatus: SmartFieldStatus = error ? "invalid" : status;

  const borderTone =
    resolvedStatus === "invalid"
      ? isDark
        ? "border-red-400/60 focus-within:border-red-400 focus-within:ring-red-400/25"
        : "border-red-300 focus-within:border-red-500 focus-within:ring-red-500/20"
      : resolvedStatus === "valid"
        ? isDark
          ? "border-emerald-400/50 focus-within:border-emerald-400 focus-within:ring-emerald-400/25"
          : "border-emerald-300 focus-within:border-emerald-500 focus-within:ring-emerald-500/20"
        : isDark
          ? "border-white/15 focus-within:border-copper-400 focus-within:ring-copper-400/25"
          : "border-espresso-900/15 focus-within:border-copper-600 focus-within:ring-copper-600/20";

  const surfaceTone = isDark
    ? "bg-white/[0.06] text-parchment-50"
    : "bg-parchment-50/80 focus-within:bg-white text-ink-900";

  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={htmlFor}
          className={`text-xs font-semibold tracking-tight ${
            isDark ? "text-parchment-100/90" : "text-ink-800"
          }`}
        >
          {label}
        </label>
      )}

      <div
        className={[
          "relative overflow-hidden flex items-center gap-2 rounded-xl border transition-[background-color,border-color,box-shadow] duration-200",
          "focus-within:ring-2",
          surfaceTone,
          borderTone,
          shellClassName,
        ].join(" ")}
        style={{
          boxShadow: isDark
            ? "inset 0 1px 2px rgba(0, 0, 0, 0.25)"
            : "inset 0 1px 2px rgba(28, 22, 19, 0.04), 0 1px 0 rgba(255, 255, 255, 0.7)",
        }}
      >
        {/* Horizontal shimmer wave while checking */}
        {resolvedStatus === "checking" && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 shim-field-shimmer"
            style={{
              background: isDark
                ? "linear-gradient(90deg, transparent, rgba(201, 106, 59, 0.24), transparent)"
                : "linear-gradient(90deg, transparent, rgba(181, 82, 40, 0.14), transparent)",
            }}
          />
        )}

        {leadingIcon && (
          <span
            aria-hidden="true"
            className={`pl-3 shrink-0 flex items-center justify-center ${
              isDark ? "text-parchment-200/55" : "text-ink-400"
            }`}
          >
            {leadingIcon}
          </span>
        )}

        <div className="relative z-10 flex-1 min-w-0 flex items-center">{children}</div>

        {/* Spring-popped inline status indicator + optional trailing slot */}
        {(resolvedStatus !== "idle" || trailingSlot) && (
          <div className="relative z-10 pr-2.5 flex items-center gap-1.5 shrink-0">
            <AnimatePresence mode="wait" initial={false}>
              {resolvedStatus === "checking" && (
                <motion.span
                  key="checking"
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  transition={SPRING_ELASTIC}
                  className={isDark ? "text-copper-400" : "text-copper-600"}
                >
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                </motion.span>
              )}
              {resolvedStatus === "valid" && (
                <motion.span
                  key="valid"
                  initial={{ opacity: 0, scale: 0.55 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.55 }}
                  transition={SPRING_ELASTIC}
                  className={isDark ? "text-emerald-400" : "text-emerald-600"}
                >
                  <CheckCircle2 size={15} aria-hidden="true" />
                </motion.span>
              )}
              {resolvedStatus === "invalid" && (
                <motion.span
                  key="invalid"
                  initial={{ opacity: 0, scale: 0.55 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.55 }}
                  transition={SPRING_ELASTIC}
                  className={isDark ? "text-red-400" : "text-red-600"}
                >
                  <AlertCircle size={15} aria-hidden="true" />
                </motion.span>
              )}
            </AnimatePresence>
            {trailingSlot}
          </div>
        )}
      </div>

      <AnimatePresence mode="wait" initial={false}>
        {error ? (
          <motion.p
            key="error"
            role="alert"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.16, ease: EASE_OUT }}
            className={`text-xs font-medium ${isDark ? "text-red-300" : "text-red-600"}`}
          >
            {error}
          </motion.p>
        ) : hint ? (
          <motion.p
            key="hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className={`text-[11px] ${isDark ? "text-parchment-200/55" : "text-ink-500"}`}
          >
            {hint}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  );
}
