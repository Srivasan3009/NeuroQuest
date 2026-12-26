import type { Transition, Variants } from "motion/react";

/**
 * Unified Apple-inspired spring & easing system for NeuroQuest.
 * Strictly animates GPU-composited properties (transform, opacity).
 */

export const APPLE_EASE = [0.22, 1, 0.36, 1] as const;

export const APPLE_SPRINGS = {
  /** Crisp, tactile press/hover feedback for buttons, cards, and nodes */
  press: {
    type: "spring",
    stiffness: 420,
    damping: 30,
    mass: 0.72,
  } satisfies Transition,

  /** Fluid shared-element glide for dock pills, segmented tabs, and theme switchers */
  pill: {
    type: "spring",
    stiffness: 380,
    damping: 32,
    mass: 0.78,
  } satisfies Transition,

  /** Silky view & phase glide with responsive settling and zero bounce */
  view: {
    type: "spring",
    stiffness: 320,
    damping: 32,
    mass: 0.85,
  } satisfies Transition,

  /** Softly damped dialog & popover entrance/exit */
  modal: {
    type: "spring",
    stiffness: 360,
    damping: 32,
    mass: 0.8,
  } satisfies Transition,

  /** Slide-over sheet / drawer physics */
  sheet: {
    type: "spring",
    stiffness: 330,
    damping: 34,
    mass: 0.88,
  } satisfies Transition,

  /** Smooth progress bar scaleX fill */
  progress: {
    type: "spring",
    stiffness: 180,
    damping: 26,
    mass: 0.8,
  } satisfies Transition,
} as const;

export const BACKDROP_TRANSITION: Transition = {
  duration: 0.18,
  ease: APPLE_EASE,
};

/** Snappy directional view transition for top-level tab switching */
export const createViewVariants = (offset = 14): Variants => ({
  initial: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? offset : -offset,
    y: 4,
    scale: 0.996,
  }),
  animate: {
    opacity: 1,
    x: 0,
    y: 0,
    scale: 1,
    transition: {
      x: APPLE_SPRINGS.view,
      y: APPLE_SPRINGS.view,
      scale: APPLE_SPRINGS.view,
      opacity: { duration: 0.2, ease: APPLE_EASE },
    },
  },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction > 0 ? -offset * 0.65 : offset * 0.65,
    y: -2,
    scale: 0.998,
    transition: {
      duration: 0.13,
      ease: APPLE_EASE,
    },
  }),
});

/** Reusable modal dialog scale + subtle rise variants */
export const modalDialogVariants: Variants = {
  initial: { opacity: 0, scale: 0.965, y: 12 },
  animate: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      scale: APPLE_SPRINGS.modal,
      y: APPLE_SPRINGS.modal,
      opacity: { duration: 0.16, ease: APPLE_EASE },
    },
  },
  exit: {
    opacity: 0,
    scale: 0.975,
    y: 8,
    transition: {
      duration: 0.14,
      ease: APPLE_EASE,
    },
  },
};

/** Reusable backdrop fade variants */
export const backdropVariants: Variants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: BACKDROP_TRANSITION },
  exit: { opacity: 0, transition: { duration: 0.15, ease: APPLE_EASE } },
};
