"use client";

import { useEffect, useRef } from "react";

/** The big figures that count up when they first appear. */
const SELECTOR = ".mc-kpi-value, .mc-kpi-number, .mc-donut-value";
const DURATION_MS = 900;
/** A whole number or one with decimals, with thousands commas allowed. */
const NUMBER = /^\s*(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?\s*$/;

function prefersStill(): boolean {
  if (typeof window === "undefined" || !window.matchMedia) return true;
  // Test runs (jsdom) read the final value at once.
  if (/jsdom/i.test(navigator.userAgent)) return true;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function easeOut(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

/**
 * Counts each big figure up from zero the first time it appears on the
 * page, the way a modern dashboard does. It works on the text the page
 * already rendered, so no page has to change and the number a screen reader
 * or a test reads is always the real one at the end.
 *
 * React owns that text: if React writes a new value mid-count, the count
 * notices its last write is gone and stops, so it can never overwrite real
 * data with a stale number.
 */
export function CountUpNumbers({ children }: { children: React.ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || prefersStill()) return;

    const seen = new WeakSet<Element>();
    const frames = new Set<number>();
    // Counts still running, so a cleanup can put the real value back.
    const running = new Map<
      Node,
      { original: string; written: () => string }
    >();

    const animate = (el: Element) => {
      if (seen.has(el)) return;
      // Only an element holding one plain text node is touched.
      if (el.childNodes.length !== 1) return;
      const node = el.firstChild;
      if (!node || node.nodeType !== Node.TEXT_NODE) return;
      const original = node.nodeValue ?? "";
      const match = NUMBER.exec(original);
      if (!match) return;
      const commas = match[1].includes(",");
      const decimals = match[2] ? match[2].length - 1 : 0;
      const target = Number(match[1].replace(/,/g, "") + (match[2] ?? ""));
      if (!Number.isFinite(target) || target === 0) return;
      // Marked only once it holds a number, so a "—" placeholder that later
      // becomes the real figure still counts up.
      seen.add(el);

      const format = (v: number) =>
        commas
          ? v.toLocaleString("en-US", {
              minimumFractionDigits: decimals,
              maximumFractionDigits: decimals,
            })
          : v.toFixed(decimals);

      let written = format(0);
      node.nodeValue = written;
      running.set(node, { original, written: () => written });
      const start = performance.now();
      const step = (now: number) => {
        // React replaced the value: leave it alone.
        if (node.nodeValue !== written) {
          running.delete(node);
          return;
        }
        const t = Math.min(1, (now - start) / DURATION_MS);
        written = t >= 1 ? original : format(target * easeOut(t));
        node.nodeValue = written;
        if (t < 1) frames.add(requestAnimationFrame(step));
        else running.delete(node);
      };
      frames.add(requestAnimationFrame(step));
    };

    const scan = (scope: ParentNode) => {
      if (scope instanceof Element && scope.matches(SELECTOR)) animate(scope);
      scope.querySelectorAll(SELECTOR).forEach(animate);
    };

    scan(root);
    const observer = new MutationObserver((records) => {
      for (const record of records) {
        if (record.type === "characterData") {
          const parent = record.target.parentElement;
          if (parent?.matches(SELECTOR)) animate(parent);
          continue;
        }
        if (
          record.target instanceof Element &&
          record.target.matches(SELECTOR)
        ) {
          animate(record.target);
        }
        record.addedNodes.forEach((added) => {
          if (added instanceof Element) scan(added);
        });
      }
    });
    observer.observe(root, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    return () => {
      observer.disconnect();
      frames.forEach((id) => cancelAnimationFrame(id));
      // A count stopped half way (a remount) leaves the real number.
      running.forEach(({ original, written }, node) => {
        if (node.nodeValue === written()) node.nodeValue = original;
      });
    };
  }, []);

  return (
    <div ref={rootRef} className="mc-page-enter">
      {children}
    </div>
  );
}
