import type { Transition, Variants } from "framer-motion";

/**
 * Shared SHIM Motion Grammar (inspired by uipeak.io & useanimations.com)
 * GPU-only transform/opacity physics with snappy springs and faster exits.
 */

export const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];
export const EASE_DRAWER: [number, number, number, number] = [0.32, 0.72, 0, 1];

export const SPRING_SNAPPY: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.8,
};

export const SPRING_TACTILE: Transition = {
  type: "spring",
  stiffness: 520,
  damping: 32,
  mass: 0.72,
};

export const SPRING_ELASTIC: Transition = {
  type: "spring",
  stiffness: 540,
  damping: 26,
  mass: 0.7,
};

export const SPRING_MODAL: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.88,
};

export const SPRING_SHEET: Transition = {
  type: "spring",
  stiffness: 380,
  damping: 34,
  mass: 0.9,
};

export const MODAL_BACKDROP_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.18, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    transition: { duration: 0.14, ease: EASE_OUT },
  },
};

export const MODAL_PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.96, y: 10 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: SPRING_MODAL,
  },
  exit: {
    opacity: 0,
    scale: 0.97,
    y: 6,
    transition: { duration: 0.14, ease: EASE_OUT },
  },
};

export const SHEET_PANEL_VARIANTS: Variants = {
  hidden: { opacity: 0, y: "100%" },
  visible: {
    opacity: 1,
    y: 0,
    transition: SPRING_SHEET,
  },
  exit: {
    opacity: 0,
    y: "100%",
    transition: { duration: 0.18, ease: EASE_DRAWER },
  },
};

export const POPOVER_VARIANTS: Variants = {
  hidden: { opacity: 0, y: -4, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.16, ease: EASE_OUT },
  },
  exit: {
    opacity: 0,
    y: -3,
    scale: 0.98,
    transition: { duration: 0.12, ease: EASE_OUT },
  },
};
