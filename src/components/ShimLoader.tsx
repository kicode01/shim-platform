"use client";

import { motion } from "framer-motion";

export default function ShimLoader({
  theme = "light",
  label = "Loading",
}: {
  theme?: "light" | "dark";
  label?: string;
}) {
  const isDark = theme === "dark";

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex-1 flex flex-col items-center justify-center h-full w-full min-h-[60vh] gap-4 ${
        isDark ? "bg-espresso-950" : "bg-parchment-50"
      }`}
    >
      <div className="relative flex items-center justify-center w-11 h-11">
        <motion.span
          aria-hidden="true"
          className={`absolute inset-0 rounded-full border-2 ${
            isDark
              ? "border-white/10 border-t-copper-400"
              : "border-espresso-900/10 border-t-copper-600"
          }`}
          animate={{ rotate: 360 }}
          transition={{ duration: 0.78, ease: "linear", repeat: Infinity }}
        />
        <motion.span
          aria-hidden="true"
          className={`w-2 h-2 rounded-full ${
            isDark ? "bg-copper-400/80" : "bg-copper-600/80"
          }`}
          animate={{ scale: [0.85, 1.15, 0.85], opacity: [0.55, 1, 0.55] }}
          transition={{ duration: 1.4, ease: "easeInOut", repeat: Infinity }}
        />
      </div>
      <motion.p
        className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${
          isDark ? "text-parchment-200/60" : "text-ink-500"
        }`}
        animate={{ opacity: [0.45, 1, 0.45] }}
        transition={{ duration: 1.5, ease: "easeInOut", repeat: Infinity }}
      >
        {label}
      </motion.p>
    </div>
  );
}
