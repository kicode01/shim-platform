"use client";

import { motion } from "framer-motion";
import { CryptoMeshLoader } from "@/components/ui/CryptoMeshLoader";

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
        className={`flex items-center justify-center w-16 h-16 rounded-2xl border ${
          isDark
            ? "bg-espresso-900/95 border-white/12 shim-overlay-dark"
            : "bg-white border-espresso-900/10 shim-surface"
        }`}
      >
        <CryptoMeshLoader size={42} theme={theme} variant="filled" />
      </div>
      <motion.p
        className={`text-[11px] font-semibold tracking-[0.18em] uppercase ${
          isDark ? "text-parchment-200/65" : "text-ink-500"
        }`}
        animate={{ opacity: [0.45, 1, 0.45] }}
        transition={{ duration: 1.6, ease: "easeInOut", repeat: Infinity }}
      >
        {label}
      </motion.p>
    </div>
  );
}
