"use client";

import { useReducedMotion } from "motion/react";

/**
 * One motion for every popup in the portal (location switcher, Select, table
 * Action menus): a quick spring open from the trigger's edge, a shorter fade
 * on close, rows that settle in one after another. Only `transform` and
 * `opacity` move, so it stays on the GPU. Reduced motion, and the test
 * runner, get a plain instant show/hide.
 */
export function usePopMotion(origin = "top left") {
  const reduce = useReducedMotion();
  const instant =
    !!reduce ||
    (typeof navigator !== "undefined" && /jsdom/i.test(navigator.userAgent));

  if (instant) {
    return {
      panel: {
        initial: false as const,
        animate: { opacity: 1 },
        exit: { opacity: 0, transition: { duration: 0 } },
        style: { transformOrigin: origin },
      },
      item: () => ({ initial: false as const }),
    };
  }

  return {
    panel: {
      initial: { opacity: 0, y: -6, scale: 0.96 },
      animate: {
        opacity: 1,
        y: 0,
        scale: 1,
        transition: {
          type: "spring" as const,
          stiffness: 560,
          damping: 36,
          mass: 0.7,
        },
      },
      exit: {
        opacity: 0,
        y: -4,
        scale: 0.97,
        transition: { duration: 0.12, ease: [0.4, 0, 1, 1] as const },
      },
      style: { transformOrigin: origin, willChange: "transform, opacity" },
    },
    // Rows settle in a beat after the panel; capped so a long list never lags.
    item: (i: number) => ({
      initial: { opacity: 0, x: -6 },
      animate: {
        opacity: 1,
        x: 0,
        transition: {
          delay: 0.04 + Math.min(i, 8) * 0.022,
          duration: 0.22,
          ease: [0.16, 1, 0.3, 1] as const,
        },
      },
    }),
  };
}
