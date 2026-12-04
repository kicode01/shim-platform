"use client";

import { motion } from "framer-motion";
import { AnimatedLoaderIcon } from "@/components/ui/AnimatedIcons";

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
      <div
        className={`flex items-center justify-center w-14 h-14 rounded-2xl border shadow-sm ${
          isDark
            ? "bg-espresso-900/90 border-white/10 text-copper-400"
            : "bg-white border-espresso-900/10 text-copper-600"
        }`}
      >
        <AnimatedLoaderIcon size={32} />
      </div>
      <motion.p
        className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${
          isDark ? "text-parchment-200/65" : "text-ink-500"
        }`}
        animate={{ opacity: [0.45, 1, 0.45] }}
        transition={{ duration: 1.5, ease: "easeInOut", repeat: Infinity }}
      >
        {label}
      </motion.p>
    </div>
  );
}
