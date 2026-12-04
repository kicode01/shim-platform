"use client";

import React, { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { SPRING_ELASTIC, EASE_OUT } from "@/lib/motion";

export interface SpringSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  ariaLabel: string;
  size?: "sm" | "md";
  tone?: "emerald" | "copper";
  surface?: "light" | "dark";
  className?: string;
}

/**
 * UIPeak-inspired elastic pill-stretch SpringSwitch tailored to SHIM.
 * Pressing or toggling briefly elongates the thumb along the travel axis before
 * springing back into a crisp circle on landing.
 */
export function SpringSwitch({
  checked,
  onChange,
  disabled = false,
  ariaLabel,
  size = "md",
  tone = "copper",
  surface = "light",
  className = "",
}: SpringSwitchProps) {
  const [pressed, setPressed] = useState(false);
  const [stretching, setStretching] = useState(false);
  const prevCheckedRef = useRef(checked);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (prevCheckedRef.current !== checked) {
      prevCheckedRef.current = checked;
      setStretching(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setStretching(false), 160);
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [checked]);

  const isSm = size === "sm";
  const trackClasses = isSm ? "h-5 w-9 p-0.5" : "h-6 w-11 p-0.5";
  const restWidth = isSm ? 16 : 20;
  const stretchWidth = isSm ? 21 : 26;
  const thumbHeight = isSm ? 16 : 20;

  const activeBg = tone === "emerald" ? "bg-emerald-500" : "bg-copper-600";
  const inactiveBg =
    surface === "dark"
      ? "bg-white/15 ring-1 ring-inset ring-white/20"
      : "bg-espresso-900/20";

  return (
    <button
      type="button"
      role="switch"
      data-compact
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onPointerDown={() => !disabled && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onClick={() => !disabled && onChange(!checked)}
      className={[
        "relative inline-flex shrink-0 items-center rounded-full cursor-pointer",
        "transition-[background-color,box-shadow] duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-500/50",
        "disabled:opacity-55 disabled:cursor-not-allowed",
        trackClasses,
        checked ? activeBg : inactiveBg,
        checked ? "justify-end" : "justify-start",
        className,
      ].join(" ")}
      style={{
        boxShadow: checked
          ? "inset 0 1px 2px rgba(28, 22, 19, 0.16)"
          : surface === "dark"
            ? "inset 0 1px 2px rgba(0, 0, 0, 0.35)"
            : "inset 0 1px 2px rgba(28, 22, 19, 0.12)",
      }}
    >
      <motion.span
        layout
        animate={{
          width: pressed || stretching ? stretchWidth : restWidth,
          height: thumbHeight,
        }}
        transition={SPRING_ELASTIC}
        className="block rounded-full bg-white"
        style={{
          boxShadow:
            "0 1px 2px rgba(28, 22, 19, 0.22), 0 3px 6px -1px rgba(28, 22, 19, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
        }}
      />
    </button>
  );
}

export interface AnimatedCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  label?: React.ReactNode;
  id?: string;
  className?: string;
}

export function AnimatedCheckbox({
  checked,
  onChange,
  disabled = false,
  label,
  id,
  className = "",
}: AnimatedCheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={[
        "inline-flex items-center gap-2 select-none",
        disabled ? "opacity-55 cursor-not-allowed" : "cursor-pointer",
        className,
      ].join(" ")}
    >
      <span className="relative inline-flex items-center justify-center">
        <input
          id={id}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <motion.span
          animate={{ scale: checked ? [0.9, 1.04, 1] : 1 }}
          transition={{ duration: 0.2, ease: EASE_OUT }}
          className={[
            "w-4 h-4 rounded-md border flex items-center justify-center transition-colors duration-150",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-copper-600/35 peer-focus-visible:ring-offset-1",
            checked
              ? "bg-copper-600 border-copper-600 text-white shadow-sm"
              : "bg-white border-espresso-900/25 hover:border-copper-600/60 text-transparent",
          ].join(" ")}
        >
          <svg
            width="10"
            height="10"
            viewBox="0 0 12 12"
            fill="none"
            aria-hidden="true"
          >
            <motion.path
              d="M2.2 6.4L4.8 9L9.8 3.2"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={false}
              animate={{ pathLength: checked ? 1 : 0, opacity: checked ? 1 : 0 }}
              transition={{ duration: 0.18, ease: EASE_OUT }}
            />
          </svg>
        </motion.span>
      </span>
      {label && <span>{label}</span>}
    </label>
  );
}
