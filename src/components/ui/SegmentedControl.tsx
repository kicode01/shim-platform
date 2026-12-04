"use client";

import React, { useId } from "react";
import { motion } from "framer-motion";
import { SPRING_SNAPPY } from "@/lib/motion";

export interface SegmentedOption<T extends string = string> {
  value: T;
  label: React.ReactNode;
  count?: number;
  icon?: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedControlProps<T extends string = string> {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** `copper` for primary status filter strips; `surface` for view switchers. */
  variant?: "copper" | "surface";
  size?: "sm" | "md";
  fullWidth?: boolean;
  className?: string;
  ariaLabel?: string;
  /** Optional shared layoutId prefix if multiple controls share a page. */
  layoutGroupId?: string;
  /** Alias for `layoutGroupId`. */
  layoutId?: string;
}

export function SegmentedControl<T extends string = string>({
  options,
  value,
  onChange,
  variant = "copper",
  size = "sm",
  fullWidth = false,
  className = "",
  ariaLabel,
  layoutGroupId,
  layoutId,
}: SegmentedControlProps<T>) {
  const autoId = useId();
  const pillId = `shim-seg-${layoutId || layoutGroupId || autoId}`;

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={[
        "inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-parchment-100 border border-espresso-900/10",
        fullWidth ? "w-full flex-nowrap" : "w-fit",
        className,
      ].join(" ")}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        const isCopper = variant === "copper";

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            data-compact
            aria-selected={selected}
            disabled={opt.disabled}
            onClick={() => onChange(opt.value)}
            className={[
              "relative z-0 inline-flex items-center justify-center gap-1.5 font-semibold rounded-lg select-none",
              "transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/35",
              "active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed",
              fullWidth ? "flex-1" : "",
              size === "md" ? "px-4 py-2 text-xs sm:text-sm" : "px-3 py-1.5 text-xs",
              selected
                ? isCopper
                  ? "text-white"
                  : "text-ink-900"
                : "text-ink-600 hover:text-ink-900",
            ].join(" ")}
          >
            {selected && (
              <motion.span
                layoutId={pillId}
                transition={SPRING_SNAPPY}
                aria-hidden="true"
                className={
                  isCopper
                    ? "absolute inset-0 -z-10 rounded-lg bg-copper-600 shadow-sm [box-shadow:0_1px_2px_rgba(18,14,12,0.12),inset_0_1px_0_rgba(255,255,255,0.16)]"
                    : "absolute inset-0 -z-10 rounded-lg bg-white shadow-sm border border-espresso-900/5"
                }
              />
            )}
            {opt.icon && <span className="shrink-0">{opt.icon}</span>}
            <span>{opt.label}</span>
            {typeof opt.count === "number" && (
              <span
                className={[
                  "tabular-nums text-[10px] font-bold px-1.5 py-0.5 rounded-md leading-none transition-colors duration-150",
                  selected
                    ? isCopper
                      ? "bg-white/20 text-white"
                      : "bg-parchment-100 text-ink-700"
                    : "bg-espresso-900/[0.06] text-ink-600",
                ].join(" ")}
              >
                {opt.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
