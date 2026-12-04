"use client";

import React, { useId, useState } from "react";
import { motion } from "framer-motion";
import { SPRING_TACTILE } from "@/lib/motion";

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
  const hoverPillId = `${pillId}-hover`;
  const [hoveredValue, setHoveredValue] = useState<T | null>(null);

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      onMouseLeave={() => setHoveredValue(null)}
      className={[
        "inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-parchment-100/95 border border-espresso-900/10",
        fullWidth ? "w-full flex-nowrap" : "w-fit",
        className,
      ].join(" ")}
      style={{
        boxShadow: "inset 0 1px 2px rgba(28, 22, 19, 0.05), 0 1px 0 rgba(255, 255, 255, 0.7)",
      }}
    >
      {options.map((opt) => {
        const selected = opt.value === value;
        const isHovered = hoveredValue === opt.value && !selected && !opt.disabled;
        const isCopper = variant === "copper";

        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            data-compact
            aria-selected={selected}
            disabled={opt.disabled}
            onMouseEnter={() => !opt.disabled && setHoveredValue(opt.value)}
            onFocus={() => !opt.disabled && setHoveredValue(opt.value)}
            onBlur={() => setHoveredValue(null)}
            onClick={() => onChange(opt.value)}
            className={[
              "relative z-0 inline-flex items-center justify-center gap-1.5 font-semibold rounded-lg select-none",
              "transition-[color,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/35",
              "active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed",
              fullWidth ? "flex-1" : "",
              size === "md" ? "px-4 py-2 text-xs sm:text-sm" : "px-3 py-1.5 text-xs",
              selected
                ? isCopper
                  ? "text-white"
                  : "text-ink-900"
                : "text-ink-600 hover:text-ink-900",
            ].join(" ")}
          >
            {/* Magnetic hover puddle gliding beneath inactive tabs */}
            {isHovered && (
              <motion.span
                layoutId={hoverPillId}
                transition={SPRING_TACTILE}
                aria-hidden="true"
                className="absolute inset-0 -z-20 rounded-lg bg-espresso-900/[0.06]"
              />
            )}

            {/* Active specular pill */}
            {selected && (
              <motion.span
                layoutId={pillId}
                transition={SPRING_TACTILE}
                aria-hidden="true"
                className={
                  isCopper
                    ? "absolute inset-0 -z-10 rounded-lg bg-copper-600"
                    : "absolute inset-0 -z-10 rounded-lg bg-white border border-espresso-900/[0.06]"
                }
                style={{
                  boxShadow: isCopper
                    ? "var(--shim-rim-copper)"
                    : "var(--shim-rim-light), 0 1px 3px rgba(28, 22, 19, 0.08), 0 4px 10px -2px rgba(28, 22, 19, 0.05)",
                }}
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
