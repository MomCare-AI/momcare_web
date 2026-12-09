"use client";

import { useSyncExternalStore } from "react";

/** The portals' desktop tier starts here; below it the sidebar is an icon rail or a drawer. */
const DESKTOP_QUERY = "(min-width: 1024px)";

function canMatchMedia(): boolean {
  return (
    typeof window !== "undefined" && typeof window.matchMedia === "function"
  );
}

function subscribe(onChange: () => void) {
  if (!canMatchMedia()) return () => {};
  const media = window.matchMedia(DESKTOP_QUERY);
  media.addEventListener("change", onChange);
  // `resize` is a second signal for the same thing: React drops any call that
  // did not cross the breakpoint, so listening to both costs nothing.
  window.addEventListener("resize", onChange);
  return () => {
    media.removeEventListener("change", onChange);
    window.removeEventListener("resize", onChange);
  };
}

function getSnapshot(): boolean {
  return canMatchMedia() ? window.matchMedia(DESKTOP_QUERY).matches : true;
}

/** True at the desktop width (>= 1024px). Server and unknown environments say true. */
export function useIsDesktopTier(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, () => true);
}
