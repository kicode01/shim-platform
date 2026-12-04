"use client";

import { motion } from "framer-motion";
import { usePathname } from "next/navigation";

export default function DashboardTemplate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const allowPageScroll = pathname === "/dashboard";

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.35, ease: "easeInOut" }}
      className={`flex-1 flex flex-col relative min-h-0 w-full ${
        allowPageScroll ? "min-h-full" : "h-full"
      }`}
    >
      {children}
    </motion.div>
  );
}
