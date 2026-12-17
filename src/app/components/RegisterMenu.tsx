"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";

const ITEMS = [
  { href: "/register", title: "Hospital", hint: "Register your hospital" },
  { href: "/register/ngo", title: "NGO", hint: "Apply for NGO access" },
];

/**
 * Nav "Register" button with a Hospital / NGO dropdown. Opens on hover or
 * keyboard focus; the button also toggles it on click so touch and keyboard
 * users get the same menu.
 */
export function RegisterMenu() {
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
      <motion.button
        type="button"
        className="nav-cta"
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
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.96 }}
      >
        Register
        <ChevronDown
          size={14}
          aria-hidden
          className={`transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label="Register as"
            initial={{ opacity: 0, y: -8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            style={{ transformOrigin: "top right" }}
            // pt-3 keeps the hover path unbroken between button and card.
            className="absolute right-0 top-full z-50 w-64 pt-3"
          >
            <div className="lp-popover rounded-2xl border border-slate-200 bg-white p-1.5">
              {ITEMS.map(({ href, title, hint }) => (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="group block rounded-xl px-4 py-3 text-left no-underline transition-colors duration-200 hover:bg-[var(--primary-soft,rgba(96,40,104,0.07))] focus-visible:bg-[var(--primary-soft,rgba(96,40,104,0.07))] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--primary)]"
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
