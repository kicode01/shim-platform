"use client";

import React, { forwardRef } from "react";
import { Loader2 } from "lucide-react";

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
    "bg-copper-600 hover:bg-copper-700 text-white border border-transparent shadow-sm " +
    "focus-visible:ring-copper-600/40 [box-shadow:0_1px_2px_rgba(18,14,12,0.1),inset_0_1px_0_rgba(255,255,255,0.16)]",
  secondary:
    "bg-white hover:bg-parchment-50 text-ink-900 border border-espresso-900/15 hover:border-espresso-900/25 shadow-sm " +
    "focus-visible:ring-copper-600/30",
  subtle:
    "bg-parchment-100 hover:bg-parchment-200 text-ink-800 border border-espresso-900/10 " +
    "focus-visible:ring-copper-600/30",
  ghost:
    "bg-transparent hover:bg-parchment-100 text-ink-700 hover:text-ink-900 border border-transparent " +
    "focus-visible:ring-copper-600/30",
  dark:
    "bg-espresso-900 hover:bg-espresso-800 text-parchment-50 border border-white/10 shadow-sm " +
    "focus-visible:ring-copper-400/50",
  danger:
    "bg-red-600 hover:bg-red-700 text-white border border-transparent shadow-sm " +
    "focus-visible:ring-red-500/40",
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
      {loading && <Loader2 size={size === "sm" ? 13 : 15} className="animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  );
});
