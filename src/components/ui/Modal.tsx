"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  MODAL_BACKDROP_VARIANTS,
  MODAL_PANEL_VARIANTS,
  SHEET_PANEL_VARIANTS,
} from "@/lib/motion";

export interface ModalProps {
  open?: boolean;
  /** Alias for `open` for convenience with legacy modal call-sites. */
  isOpen?: boolean;
  onClose: () => void;
  children: React.ReactNode;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  ariaDescribedBy?: string;
  /** Disable backdrop click and Escape closing (e.g. while submitting). */
  locked?: boolean;
  /** Fine-grained control over closing on backdrop click (defaults to `!locked`). */
  closeOnBackdrop?: boolean;
  /** Fine-grained control over closing on Escape key (defaults to `!locked`). */
  closeOnEscape?: boolean;
  /** Optional max-width utility class (e.g. `max-w-lg`, `max-w-4xl`). */
  maxWidth?: string;
  /** Max-width / panel styling class applied to the animated dialog card. */
  panelClassName?: string;
  /** Z-index utility class for nested dialogs (default `z-[110]`). */
  zIndexClass?: string;
  /** Backdrop tint class (default `bg-espresso-950/70 backdrop-blur-sm`). */
  backdropClassName?: string;
  /** Optional element ref to focus when the modal opens. */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

const subscribeNoop = () => () => {};
const getClientMounted = () => true;
const getServerMounted = () => false;

export function Modal({
  open,
  isOpen,
  onClose,
  children,
  ariaLabel,
  ariaLabelledBy,
  ariaDescribedBy,
  locked = false,
  closeOnBackdrop,
  closeOnEscape,
  maxWidth,
  panelClassName = "w-full max-w-lg rounded-[24px] bg-white border border-espresso-900/12 shim-overlay-panel overflow-hidden",
  zIndexClass = "z-[110]",
  backdropClassName = "bg-espresso-950/55 backdrop-blur-[6px]",
  initialFocusRef,
}: ModalProps) {
  const isVisible = Boolean(open ?? isOpen);
  const allowBackdropClose = closeOnBackdrop ?? !locked;
  const allowEscapeClose = closeOnEscape ?? !locked;
  const resolvedPanelClass = maxWidth ? `w-full ${maxWidth} ${panelClassName}` : panelClassName;
  const mounted = useSyncExternalStore(subscribeNoop, getClientMounted, getServerMounted);
  const prevFocusRef = useRef<HTMLElement | null>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isVisible) return;
    prevFocusRef.current = document.activeElement as HTMLElement | null;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    if (initialFocusRef?.current) {
      initialFocusRef.current.focus();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && allowEscapeClose) {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = prevOverflow;
      prevFocusRef.current?.focus?.();
    };
  }, [isVisible, allowEscapeClose, initialFocusRef]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isVisible && (
        <motion.div
          key="shim-modal-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={`fixed inset-0 ${zIndexClass} flex items-center justify-center p-4 overscroll-contain ${backdropClassName}`}
          onClick={(e) => {
            if (e.target === e.currentTarget && allowBackdropClose) onClose();
          }}
        >
          <motion.div
            key="shim-modal-panel"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={ariaDescribedBy}
            variants={MODAL_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className={resolvedPanelClass}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  ariaLabel?: string;
  panelClassName?: string;
  zIndexClass?: string;
}

export function BottomSheet({
  open,
  onClose,
  children,
  ariaLabel = "Menu",
  panelClassName = "w-full rounded-t-[24px] bg-espresso-900 border-t border-white/12 text-parchment-100 p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] shim-overlay-dark",
  zIndexClass = "z-[105]",
}: BottomSheetProps) {
  const mounted = useSyncExternalStore(subscribeNoop, getClientMounted, getServerMounted);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="shim-sheet-backdrop"
          variants={MODAL_BACKDROP_VARIANTS}
          initial="hidden"
          animate="visible"
          exit="exit"
          className={`fixed inset-0 ${zIndexClass} flex items-end bg-espresso-950/65 backdrop-blur-sm overscroll-contain`}
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            key="shim-sheet-panel"
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            variants={SHEET_PANEL_VARIANTS}
            initial="hidden"
            animate="visible"
            exit="exit"
            onClick={(e) => e.stopPropagation()}
            className={panelClassName}
          >
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
