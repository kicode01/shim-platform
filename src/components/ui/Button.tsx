"use client";

import React, { forwardRef } from "react";
import { AnimatedLoaderIcon } from "@/components/ui/AnimatedIcons";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "dark" | "danger" | "subtle";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  compact?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-copper-600 hover:bg-copper-700 text-white border border-copper-700/20 " +
    "focus-visible:ring-copper-600/40 [box-shadow:var(--shim-rim-copper)] hover:[box-shadow:inset_0_1px_0_rgba(255,255,255,0.22),0_2px_4px_rgba(28,22,19,0.16),0_10px_22px_-6px_rgba(181,82,40,0.34)]",
  secondary:
    "bg-white hover:bg-parchment-50 text-ink-900 border border-espresso-900/15 hover:border-espresso-900/25 " +
    "focus-visible:ring-copper-600/30 [box-shadow:var(--shim-rim-light),0_1px_2px_rgba(28,22,19,0.06)] hover:[box-shadow:var(--shim-rim-light),0_2px_6px_rgba(28,22,19,0.08)]",
  subtle:
    "bg-parchment-100 hover:bg-parchment-200 text-ink-800 border border-espresso-900/10 " +
    "focus-visible:ring-copper-600/30",
  ghost:
    "bg-transparent hover:bg-parchment-100 text-ink-700 hover:text-ink-900 border border-transparent " +
    "focus-visible:ring-copper-600/30",
  dark:
    "bg-espresso-900 hover:bg-espresso-800 text-parchment-50 border border-white/10 " +
    "focus-visible:ring-copper-400/50 [box-shadow:inset_0_1px_0_rgba(255,255,255,0.12),0_2px_6px_rgba(18,14,12,0.22)]",
  danger:
    "bg-red-600 hover:bg-red-700 text-white border border-red-700/20 " +
    "focus-visible:ring-red-500/40 [box-shadow:inset_0_1px_0_rgba(255,255,255,0.18),0_2px_6px_rgba(185,28,28,0.24)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs rounded-lg gap-1.5",
  md: "h-9 px-3.5 text-sm rounded-xl gap-2",
  lg: "h-10 px-4 text-sm rounded-xl gap-2",
  icon: "h-9 w-9 rounded-xl p-0",
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    loading = false,
    compact = false,
    disabled,
    className = "",
    children,
    type = "button",
    ...props
  },
  ref
) {
  const isDisabled = disabled || loading;

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      data-compact={compact || size === "sm" || size === "icon" ? "" : undefined}
      className={[
        "inline-flex items-center justify-center font-semibold select-none shrink-0",
        "transition-[transform,background-color,border-color,color,box-shadow,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)]",
        "active:scale-[0.97] disabled:active:scale-100 disabled:opacity-55 disabled:cursor-not-allowed",
        "focus-visible:outline-none focus-visible:ring-2",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      ].join(" ")}
      {...props}
    >
      {loading && <AnimatedLoaderIcon size={size === "sm" ? 15 : 17} />}
      {children}
    </button>
  );
});
