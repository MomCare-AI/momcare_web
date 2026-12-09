"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * Lets a page put a few things on the same row as its hub's tabs (the
 * Overview's patient counts and alert bell sit beside "Overview | Quick
 * lookup"). The dashboard layout owns that row and provides the spot. A page
 * rendered without it (a test, or a hub with a single page and so no tab row)
 * shows the same content where it stands.
 */
export type HubAsideSlot = {
  /** True when the layout is showing a tab row with a spot for the page. */
  present: boolean;
  /** The spot itself; null until the row is attached. */
  node: HTMLElement | null;
};

export const HubAsideContext = createContext<HubAsideSlot>({
  present: false,
  node: null,
});

export function HubAside({ children }: { children: ReactNode }) {
  const { present, node } = useContext(HubAsideContext);
  if (!present) return <>{children}</>;
  // The row is there but its spot is not attached yet (the first render).
  if (!node) return null;
  return createPortal(children, node);
}
