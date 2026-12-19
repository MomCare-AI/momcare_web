"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "./navMenus";

/**
 * A nav link with a dropdown of pages (Platform, Resources). Same behaviour as
 * the Register menu: opens on hover or keyboard focus, toggles on click for
 * touch, closes on Escape or a click outside. The links are always in the
 * server HTML's reach through the footer too, so the menu being closed on
 * first render costs crawlers nothing.
 */
export function NavDropdown({
  label,
  items,
}: {
  label: string;
  items: NavItem[];
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const openNow = () => {
    cancelClose();
    setOpen(true);
  };
  // A short grace period so crossing the gap to the menu doesn't flicker it shut.
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  useEffect(() => cancelClose, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  return (
    <div
      ref={wrapRef}
      className="relative"
      onMouseEnter={openNow}
      onMouseLeave={closeSoon}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className={`nav-link nav-dropdown-trigger${open ? " open" : ""}`}
        aria-haspopup="menu"
        aria-expanded={open}
        // A mouse has already opened it by hovering: a click must not shut it
        // again. Touch and keyboard (no hover) toggle.
        onClick={(e) => {
          const pointer = (e.nativeEvent as PointerEvent).pointerType;
          if (pointer === "mouse") setOpen(true);
          else setOpen((o) => !o);
        }}
        onFocus={openNow}
      >
        {label}
        <ChevronDown
          size={14}
          aria-hidden
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={label}
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: "top center" }}
            // pt-3 keeps the hover path unbroken between button and card.
            className="absolute left-1/2 top-full z-50 w-72 -translate-x-1/2 pt-3"
          >
            <div className="lp-popover rounded-2xl border border-slate-200 bg-white p-1.5">
              {items.map(({ href, title, hint }) => (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="group block rounded-xl px-4 py-2.5 text-left no-underline transition-colors duration-200 hover:bg-[var(--primary-soft,rgba(70,98,232,0.08))] focus-visible:bg-[var(--primary-soft,rgba(70,98,232,0.08))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--primary)]"
                >
                  <span className="block text-sm font-semibold text-slate-900 transition-colors duration-200 group-hover:text-[var(--primary)] group-focus-visible:text-[var(--primary)]">
                    {title}
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    {hint}
                  </span>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
