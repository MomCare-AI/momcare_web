"use client";

import { useEffect } from "react";

/** Matches the width under which the portal's tables turn into cards. */
const PHONE = "(max-width: 859px)";

/**
 * On a phone a wide table becomes a stack of cards (portal.css), and each value
 * needs its column's name beside it. This copies those names from the table's
 * own header onto its cells, so no table has to write them twice.
 */
export function TableLabels() {
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const phone = window.matchMedia(PHONE);
    let frame = 0;

    const label = () => {
      frame = 0;
      for (const table of document.querySelectorAll<HTMLTableElement>(
        "table.mc-dtable"
      )) {
        const names = [...(table.tHead?.rows[0]?.cells ?? [])].map((cell) =>
          (cell.textContent ?? "").trim()
        );
        if (names.length < 3) continue;
        table.dataset.cards = "true";
        for (const body of table.tBodies)
          for (const row of body.rows) {
            // A row that opens under another spans every column: no names.
            if (row.cells.length !== names.length) continue;
            [...row.cells].forEach((cell, i) => {
              if (cell.dataset.label !== names[i])
                cell.dataset.label = names[i];
            });
          }
      }
    };
    const soon = () => {
      if (phone.matches && !frame) frame = requestAnimationFrame(label);
    };

    const observer = new MutationObserver(soon);
    observer.observe(document.body, { childList: true, subtree: true });
    phone.addEventListener("change", soon);
    soon();
    return () => {
      observer.disconnect();
      phone.removeEventListener("change", soon);
      cancelAnimationFrame(frame);
    };
  }, []);

  return null;
}
