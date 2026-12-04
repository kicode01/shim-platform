"use client";

import React, { useCallback, useRef, useState } from "react";

export interface TactileSliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (value: number) => void;
  surface?: "light" | "dark";
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * UIPeak-inspired filled-track scrubbable slider tailored for SHIM's Template Editor.
 * Click or drag anywhere along the bar to scrub smoothly, with live tabular-nums readout
 * and full keyboard Arrow/Home/End accessibility.
 */
export function TactileSlider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = "",
  onChange,
  surface = "light",
  disabled = false,
  ariaLabel,
  className = "",
}: TactileSliderProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const clamped = Math.min(max, Math.max(min, Number.isFinite(value) ? value : min));
  const pct = max > min ? ((clamped - min) / (max - min)) * 100 : 0;

  const snapValue = useCallback(
    (raw: number) => {
      const stepped = Math.round((raw - min) / step) * step + min;
      const decimals = step.toString().includes(".") ? step.toString().split(".")[1].length : 0;
      const rounded = Number(stepped.toFixed(decimals));
      return Math.min(max, Math.max(min, rounded));
    },
    [min, max, step]
  );

  const updateFromClientX = useCallback(
    (clientX: number) => {
      const el = trackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      const next = snapValue(min + ratio * (max - min));
      if (next !== clamped) onChange(next);
    },
    [min, max, clamped, snapValue, onChange]
  );

  const isDark = surface === "dark";

  return (
    <div className={`w-full select-none ${className}`}>
      {label && (
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <span
            className={`text-[10px] font-bold uppercase tracking-wider ${
              isDark ? "text-parchment-200/70" : "text-ink-500"
            }`}
          >
            {label}
          </span>
          <span
            className={`text-[11px] font-mono font-semibold tabular-nums px-1.5 py-0.5 rounded-md ${
              isDark
                ? "bg-white/10 text-parchment-100"
                : "bg-parchment-100 text-ink-800 border border-espresso-900/10"
            }`}
          >
            {clamped}
            {unit}
          </span>
        </div>
      )}

      <div
        ref={trackRef}
        role="slider"
        tabIndex={disabled ? -1 : 0}
        aria-label={ariaLabel || label || "Slider"}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={clamped}
        aria-valuetext={`${clamped}${unit}`}
        aria-disabled={disabled}
        onPointerDown={(e) => {
          if (disabled) return;
          e.currentTarget.setPointerCapture?.(e.pointerId);
          setDragging(true);
          updateFromClientX(e.clientX);
        }}
        onPointerMove={(e) => {
          if (!dragging || disabled) return;
          updateFromClientX(e.clientX);
        }}
        onPointerUp={() => setDragging(false)}
        onPointerCancel={() => setDragging(false)}
        onLostPointerCapture={() => setDragging(false)}
        onKeyDown={(e) => {
          if (disabled) return;
          const bigStep = step * 5;
          if (e.key === "ArrowRight" || e.key === "ArrowUp") {
            e.preventDefault();
            onChange(snapValue(clamped + (e.shiftKey ? bigStep : step)));
          } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(snapValue(clamped - (e.shiftKey ? bigStep : step)));
          } else if (e.key === "Home") {
            e.preventDefault();
            onChange(min);
          } else if (e.key === "End") {
            e.preventDefault();
            onChange(max);
          }
        }}
        className={[
          "relative h-7 w-full rounded-lg overflow-hidden border touch-none",
          "transition-[border-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-600/40",
          disabled ? "opacity-50 cursor-not-allowed" : "cursor-ew-resize",
          isDark
            ? dragging
              ? "bg-white/[0.09] border-copper-400/60"
              : "bg-white/[0.06] border-white/15 hover:border-white/25"
            : dragging
              ? "bg-parchment-100 border-copper-500/60"
              : "bg-parchment-100/90 border-espresso-900/12 hover:border-espresso-900/25",
        ].join(" ")}
        style={{
          boxShadow: isDark
            ? "inset 0 1px 2px rgba(0, 0, 0, 0.35)"
            : "inset 0 1px 2px rgba(28, 22, 19, 0.06)",
        }}
      >
        {/* Filled progress bar */}
        <div
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 pointer-events-none transition-[background-color] duration-150 ${
            isDark
              ? dragging
                ? "bg-copper-500/45"
                : "bg-copper-500/30"
              : dragging
                ? "bg-copper-600/25"
                : "bg-copper-600/18"
          }`}
          style={{ width: `${pct}%` }}
        />

        {/* Tactile vertical thumb indicator at the fill edge */}
        <div
          aria-hidden="true"
          className={`absolute top-1 bottom-1 w-1 rounded-full pointer-events-none transition-[transform,background-color] duration-150 ${
            isDark ? "bg-copper-400" : "bg-copper-600"
          } ${dragging ? "scale-y-110" : ""}`}
          style={{
            left: `calc(${pct}% - ${pct > 92 ? 6 : pct < 8 ? -2 : 2}px)`,
            boxShadow: isDark
              ? "0 0 8px rgba(201, 106, 59, 0.45)"
              : "0 1px 3px rgba(181, 82, 40, 0.35)",
          }}
        />
      </div>
    </div>
  );
}
