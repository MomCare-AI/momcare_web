"use client";

import { createContext, useContext, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { RiseText } from "./RiseText";

/**
 * Lets a page put its title on the row its group's tabs are on, instead of
 * spending a row of its own on it. The portal's shell owns that row (PageHead)
 * and provides the spot. A page rendered without one (a test, the admin
 * console) shows the same title where it stands.
 */
export type PageTitleSlot = {
  /** True when a shell is showing that row with a spot for the title. */
  present: boolean;
  /** The spot itself; null until the bar is attached. */
  node: HTMLElement | null;
};

export const PageTitleContext = createContext<PageTitleSlot>({
  present: false,
  node: null,
});

export function PageTitle({ children }: { children: ReactNode }) {
  const { present, node } = useContext(PageTitleContext);
  if (!present) return <h1 className="mc-h1">{children}</h1>;
  // The row is there but its spot is not attached yet (the first render).
  if (!node) return null;
  return createPortal(
    <h1 className="mc-h1">
      {typeof children === "string" ? (
        <RiseText>{children}</RiseText>
      ) : (
        children
      )}
    </h1>,
    node
  );
}

/** The same spot for a page one level down, whose own way back has to do
 *  something first (a patient's record asks to save the time spent on her). */
export function PageBack({ children }: { children: ReactNode }) {
  const { present, node } = useContext(PageTitleContext);
  if (!present) return <>{children}</>;
  return node ? createPortal(children, node) : null;
}

/** Whether titles go to the shell's row, so a header can drop its own. */
export function useTitleLifted(): boolean {
  return useContext(PageTitleContext).present;
}
