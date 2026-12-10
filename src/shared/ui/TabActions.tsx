"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

/**
 * The right end of a page's tab row (`.mc-tabs-bar` > `.mc-tabs-actions`),
 * where the current tab puts its controls: Export CSV, the report period,
 * a "group by" picker. The page that draws the tab row provides the element.
 */
export const TabActionsSlot = createContext<HTMLElement | null>(null);

/** Whether this tab's controls go on the tab row (true) or stay in the tab's own content. */
export function useOnTabRow(): boolean {
  return useContext(TabActionsSlot) !== null;
}

/** Puts its children on the tab row when there is one; renders them where they stand otherwise. */
export function TabActions({ children }: { children: ReactNode }) {
  const slot = useContext(TabActionsSlot);
  return slot ? createPortal(children, slot) : <>{children}</>;
}
