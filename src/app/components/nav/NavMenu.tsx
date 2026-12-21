"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import type { NavItem } from "../navMenus";
import styles from "./SiteNav.module.css";

/** Sent when a menu opens, so any other open menu shuts at once. */
const OPENED = "momcare:nav-menu-opened";

/**
 * A menu button with a card of pages under it (Platform, Resources, Register).
 * Opens on hover or keyboard focus, toggles on click for touch, closes on
 * Escape or a click outside. The same links are in the footer's server HTML,
 * so the card being closed on first render costs crawlers nothing.
 */
export function NavMenu({
  label,
  items,
  className,
  align = "center",
  menuLabel = label,
  here,
}: {
  label: string;
  items: NavItem[];
  className?: string;
  align?: "center" | "end";
  menuLabel?: string;
  /** The menu's "you are here" pill, when this part of the page is showing. */
  here?: ReactNode;
}) {
  const id = useId();
  const [open, setOpenState] = useState(false);
  // Shut by another menu opening: vanish at once instead of fading, so the
  // two cards never sit on top of each other.
  const [instant, setInstant] = useState(false);
  const setOpen = (next: boolean) => {
    setInstant(false);
    setOpenState(next);
    if (next) window.dispatchEvent(new CustomEvent(OPENED, { detail: id }));
  };
  const wrapRef = useRef<HTMLDivElement>(null);
  const openAtPress = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
  };
  const openNow = () => {
    cancelClose();
    setOpen(true);
  };
  // A short grace period so crossing the gap to the card doesn't shut it.
  const closeSoon = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => setOpen(false), 140);
  };

  useEffect(() => cancelClose, []);

  useEffect(() => {
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail === id) return;
      cancelClose();
      setInstant(true);
      setOpenState(false);
    };
    window.addEventListener(OPENED, onOther);
    return () => window.removeEventListener(OPENED, onOther);
  }, [id]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpenState(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close();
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
      className={styles.menu}
      onPointerEnter={(e) => e.pointerType === "mouse" && openNow()}
      onPointerLeave={(e) => e.pointerType === "mouse" && closeSoon()}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <button
        type="button"
        className={className}
        aria-haspopup="menu"
        aria-expanded={open}
        onPointerDown={() => {
          openAtPress.current = open;
        }}
        // A mouse has already opened it by hovering: a click must not shut it
        // again. A tap focuses the button first, which opens it, so a tap goes
        // by how it stood when the finger came down. Keys simply toggle.
        onClick={(e) => {
          const { pointerType } = e.nativeEvent as PointerEvent;
          if (pointerType === "mouse") openNow();
          else if (pointerType) setOpen(!openAtPress.current);
          else setOpen(!open);
        }}
        onFocus={openNow}
        data-here={here ? "" : undefined}
      >
        {here}
        <span className={styles.itemText}>{label}</span>
        <ChevronDown size={15} aria-hidden className={styles.chevron} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="menu"
            aria-label={menuLabel}
            className={styles.card}
            data-align={align}
            data-wide={items.length > 3 || undefined}
            initial={{ opacity: 0, y: -10, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={
              instant
                ? { opacity: 0, transition: { duration: 0 } }
                : { opacity: 0, y: -8, scale: 0.98 }
            }
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className={styles.cardInner}>
              {items.map(({ href, title, hint, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  role="menuitem"
                  className={styles.cardItem}
                  onClick={() => setOpen(false)}
                >
                  <span className={styles.cardIcon}>
                    <Icon size={19} aria-hidden />
                  </span>
                  <span>
                    <span className={styles.cardTitle}>{title}</span>
                    <span className={styles.cardHint}>{hint}</span>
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
