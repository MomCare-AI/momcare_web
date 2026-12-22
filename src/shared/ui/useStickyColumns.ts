"use client";

import { useEffect } from "react";

const GAP = 16;

/**
 * Two columns side by side, one longer than the other: the shorter one stays
 * in view while the longer one scrolls, and when the page goes back up both
 * reach the top together.
 *
 * Mark the row with `data-twocol` (its two children are the columns) and any
 * bar that stays at the top of the window with `data-stuck-bar`, so the
 * column stops just under it. A column that fits in the window sticks by its
 * top; one taller than the window scrolls until its foot is in view and
 * sticks there. Stacked on a narrow screen, nothing sticks.
 */
export function useStickyColumns() {
  useEffect(() => {
    let frame = 0;
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => schedule());
    const watched = new Set<Element>();

    function barsBottom(): number {
      let bottom = 0;
      document
        .querySelectorAll<HTMLElement>("[data-stuck-bar]")
        .forEach((bar) => {
          const sticky = stickyAncestor(bar);
          if (!sticky || bar.getClientRects().length === 0) return;
          const top = parseFloat(getComputedStyle(sticky).top) || 0;
          bottom = Math.max(bottom, top + bar.offsetHeight);
        });
      return bottom;
    }

    function place() {
      frame = 0;
      const offset = barsBottom() + GAP;
      const room = window.innerHeight - offset - GAP;
      document.querySelectorAll<HTMLElement>("[data-twocol]").forEach((row) => {
        const cols = Array.from(row.children).filter(
          (c): c is HTMLElement =>
            c instanceof HTMLElement && c.getClientRects().length > 0
        );
        cols.forEach(watch);
        const [a, b] = cols;
        // Side by side: neither overlaps the other across the page.
        const ra = a?.getBoundingClientRect();
        const rb = b?.getBoundingClientRect();
        const beside =
          cols.length === 2 &&
          (ra.right <= rb.left + 1 || rb.right <= ra.left + 1);
        if (!beside) {
          cols.forEach(release);
          return;
        }
        const [short, long] =
          a.offsetHeight <= b.offsetHeight ? [a, b] : [b, a];
        release(long);
        if (long.offsetHeight - short.offsetHeight < 24) {
          release(short);
          return;
        }
        const top =
          short.offsetHeight <= room
            ? offset
            : window.innerHeight - GAP - short.offsetHeight;
        if (short.style.position !== "sticky") short.style.position = "sticky";
        const next = `${Math.round(top)}px`;
        if (short.style.top !== next) short.style.top = next;
      });
    }

    function release(col: HTMLElement) {
      if (col.style.position === "sticky") {
        col.style.position = "";
        col.style.top = "";
      }
    }

    function watch(el: Element) {
      if (!observer || watched.has(el)) return;
      watched.add(el);
      observer.observe(el);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(place);
    }

    // New pages and tabs bring new rows; the header changes size as it folds.
    const mutations = new MutationObserver(() => {
      document.querySelectorAll("[data-stuck-bar]").forEach(watch);
      schedule();
    });
    mutations.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", schedule);
    document.querySelectorAll("[data-stuck-bar]").forEach(watch);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      mutations.disconnect();
      observer?.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);
}

/** The element itself or the nearest one above it that sticks. */
function stickyAncestor(el: HTMLElement): HTMLElement | null {
  for (let node: HTMLElement | null = el, i = 0; node && i < 4; i++) {
    if (getComputedStyle(node).position === "sticky") return node;
    node = node.parentElement;
  }
  return null;
}
