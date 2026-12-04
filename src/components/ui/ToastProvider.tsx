"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { EASE_OUT, SPRING_SNAPPY } from "@/lib/motion";

export type ToastVariant = "success" | "error" | "info";

export interface ToastOptions {
  message: string;
  variant?: ToastVariant;
  durationMs?: number;
  actionLabel?: string;
  onAction?: () => void | Promise<void>;
}

interface ActiveToast extends ToastOptions {
  id: number;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (options: ToastOptions | string) => number;
  success: (message: string, extra?: Omit<ToastOptions, "message" | "variant">) => number;
  error: (message: string, extra?: Omit<ToastOptions, "message" | "variant">) => number;
  info: (message: string, extra?: Omit<ToastOptions, "message" | "variant">) => number;
  dismiss: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ActiveToast[]>([]);
  const [mounted, setMounted] = useState(false);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    setMounted(true);
    return () => {
      timersRef.current.forEach((t) => clearTimeout(t));
      timersRef.current.clear();
    };
  }, []);

  const dismiss = useCallback((id: number) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    (input: ToastOptions | string) => {
      const opts: ToastOptions = typeof input === "string" ? { message: input } : input;
      const id = nextIdRef.current++;
      const variant: ToastVariant = opts.variant ?? "info";
      const durationMs = opts.durationMs ?? (opts.actionLabel ? 6000 : 4000);

      setToasts((prev) => [...prev.slice(-2), { ...opts, id, variant }]);

      if (durationMs > 0) {
        const timer = setTimeout(() => {
          dismiss(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }

      return id;
    },
    [dismiss]
  );

  const success = useCallback(
    (message: string, extra?: Omit<ToastOptions, "message" | "variant">) =>
      toast({ ...extra, message, variant: "success" }),
    [toast]
  );

  const error = useCallback(
    (message: string, extra?: Omit<ToastOptions, "message" | "variant">) =>
      toast({ ...extra, message, variant: "error", durationMs: extra?.durationMs ?? 5500 }),
    [toast]
  );

  const info = useCallback(
    (message: string, extra?: Omit<ToastOptions, "message" | "variant">) =>
      toast({ ...extra, message, variant: "info" }),
    [toast]
  );

  return (
    <ToastContext.Provider value={{ toast, success, error, info, dismiss }}>
      {children}
      {mounted &&
        createPortal(
          <div
            aria-live="polite"
            aria-atomic="false"
            className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-[120] flex flex-col gap-2 max-w-[calc(100vw-2rem)] sm:max-w-sm pointer-events-none"
          >
            <AnimatePresence mode="popLayout" initial={false}>
              {toasts.map((item) => {
                const Icon =
                  item.variant === "success"
                    ? CheckCircle2
                    : item.variant === "error"
                      ? AlertCircle
                      : Info;
                const iconTone =
                  item.variant === "success"
                    ? "text-emerald-400"
                    : item.variant === "error"
                      ? "text-red-400"
                      : "text-copper-400";

                return (
                  <motion.div
                    key={item.id}
                    layout
                    role={item.variant === "error" ? "alert" : "status"}
                    initial={{ opacity: 0, y: 14, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, x: 24, scale: 0.96, transition: { duration: 0.16, ease: EASE_OUT } }}
                    transition={SPRING_SNAPPY}
                    drag="x"
                    dragConstraints={{ left: 0, right: 140 }}
                    dragElastic={0.18}
                    onDragEnd={(_, info) => {
                      if (info.offset.x > 64 || info.velocity.x > 300) {
                        dismiss(item.id);
                      }
                    }}
                    className="pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl bg-espresso-900 text-parchment-50 border border-white/10 shadow-xl text-sm font-medium cursor-grab active:cursor-grabbing"
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${iconTone}`} aria-hidden="true" />
                    <span className="flex-1 leading-snug break-words">{item.message}</span>
                    {item.actionLabel && item.onAction && (
                      <button
                        type="button"
                        data-compact
                        onClick={async () => {
                          try {
                            await item.onAction?.();
                          } finally {
                            dismiss(item.id);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-copper-600 hover:bg-copper-500 active:scale-[0.97] text-white text-xs font-semibold shrink-0 transition-[transform,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
                      >
                        {item.actionLabel}
                      </button>
                    )}
                    <button
                      type="button"
                      data-compact
                      onClick={() => dismiss(item.id)}
                      aria-label="Dismiss notification"
                      className="p-1 rounded-md text-parchment-200/70 hover:text-white hover:bg-white/10 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-copper-400"
                    >
                      <X className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>,
          document.body
        )}
    </ToastContext.Provider>
  );
}
