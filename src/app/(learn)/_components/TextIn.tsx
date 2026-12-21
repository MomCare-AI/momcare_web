"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import styles from "../learn.module.css";

/** What plays an entrance once it is well on screen. The key numbers are not
 *  here: they start as soon as their dark band shows, never an empty box. */
const WATCH = [styles.reveal, styles.h2, styles.bulletCard, styles.media]
  .map((name) => `.${name}`)
  .join(",");

/**
 * Marks each heading, label, paragraph and card of a learn page (data-in)
 * once it is well on screen, so its entrance plays in full where the reader
 * is looking, the homepage's way. It flags the page first (data-text-motion),
 * so without this script, or with reduced motion, nothing is ever hidden.
 * Runs again on every learn page the reader moves to.
 */
export function TextIn() {
  const pathname = usePathname();
  useEffect(() => {
    const shell = document.querySelector<HTMLElement>(`.${styles.shell}`);
    if (!shell) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const watch = (selector: string, bottom: string) => {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.setAttribute("data-in", "");
            io.unobserve(entry.target);
          }
        },
        // The tall top margin counts what was jumped over (End, a menu link)
        // as seen, so nothing above the reader is ever left hidden.
        { rootMargin: `100000px 0px ${bottom} 0px` }
      );
      shell.querySelectorAll(selector).forEach((el) => {
        if (!el.hasAttribute("data-in")) io.observe(el);
      });
      return io;
    };
    const watching = [watch(WATCH, "-12%"), watch(`.${styles.fact}`, "0px")];
    shell.setAttribute("data-text-motion", "");
    return () => watching.forEach((io) => io.disconnect());
  }, [pathname]);
  return null;
}
