"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";

import { usePopMotion } from "./popMotion";

export interface SelectOption {
  value: string;
  label: string;
}

interface Props {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  placeholder: string;
  disabled?: boolean;
  "aria-label"?: string;
}

/**
 * A custom-styled dropdown, matching the reference platform's own filter
 * fields (teal focus ring, scrollable option list, a check mark on the
 * selected row) — a plain native `<select>` can't be restyled once open,
 * since the browser/OS renders that part, not CSS.
 *
 * First use: the Advance Filter modal's three fields. Built as a shared
 * primitive so it's a straight swap for other `<select className="mc-input">`
 * spots later, not a one-off.
 */
export function Select({
  id,
  value,
  onChange,
  options,
  placeholder,
  disabled,
  "aria-label": ariaLabel,
}: Props) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  // Where the list floats. It is drawn at the top of the page, not inside the
  // field, so a dialog's edge cannot cut it off.
  const [place, setPlace] = useState<Place | null>(null);
  const pop = usePopMotion(place?.up ? "bottom center" : "top center");

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const btn = rootRef.current?.querySelector("button");
    if (!btn) return;
    const r = btn.getBoundingClientRect();
    const compact = !!btn.closest(".mc-actions-compact");
    const cap = compact ? 320 : 220;
    const below = window.innerHeight - r.bottom - 12;
    const above = r.top - 12;
    const wanted = Math.min(cap, options.length * 36 + 10);
    const up = below < wanted && above > below;
    setPlace({
      ...(up
        ? { bottom: window.innerHeight - r.top + 4 }
        : { top: r.bottom + 4 }),
      left: r.left,
      width: r.width,
      maxHeight: Math.max(120, Math.min(cap, up ? above : below)),
      up,
      compact,
      root: btn.closest(".mc-portal") ?? document.body,
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const inside = (t: EventTarget | null) =>
      !!t &&
      (rootRef.current?.contains(t as Node) ||
        listRef.current?.contains(t as Node));
    const onDocClick = (e: MouseEvent) => {
      if (!inside(e.target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // The list stays where it opened, so moving the page closes it.
    const onScroll = (e: Event) => {
      if (!listRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onResize = () => setOpen(false);
    document.addEventListener("mousedown", onDocClick);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDocClick);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [open]);

  const selected = options.find((o) => o.value === value);

  return (
    <div
      ref={rootRef}
      style={{ position: "relative" }}
      className="mc-select-root"
    >
      <button
        id={id}
        type="button"
        className="mc-input mc-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={toggle}
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          width: "100%",
          textAlign: "left",
          cursor: disabled ? "not-allowed" : "pointer",
          borderColor: open ? "var(--c-teal)" : undefined,
          boxShadow: open ? "var(--ring-focus)" : undefined,
        }}
      >
        <span style={{ color: selected ? "var(--c-ink)" : "var(--c-faint)" }}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={15}
          strokeWidth={2}
          aria-hidden
          style={{
            flexShrink: 0,
            transition: "transform 0.28s cubic-bezier(0.16, 1, 0.3, 1)",
            transform: open ? "rotate(180deg)" : undefined,
            color: "var(--c-faint)",
          }}
        />
      </button>

      {place &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.ul
                key="list"
                ref={listRef}
                role="listbox"
                className={`mc-select-list${place.compact ? " mc-select-list-compact" : ""}`}
                {...pop.panel}
                style={{
                  ...pop.panel.style,
                  position: "fixed",
                  top: place.top,
                  bottom: place.bottom,
                  left: place.left,
                  ...(place.compact
                    ? { minWidth: place.width }
                    : { width: place.width }),
                  zIndex: 1000,
                  maxHeight: place.maxHeight,
                  overflowY: "auto",
                  background: "var(--c-card)",
                  border: "1px solid var(--c-border)",
                  borderRadius: "var(--r-control)",
                  boxShadow: "var(--shadow-pop)",
                  padding: 4,
                  margin: 0,
                  listStyle: "none",
                }}
              >
                {options.map((o, i) => (
                  <motion.li
                    key={o.value}
                    role="option"
                    aria-selected={o.value === value}
                    {...pop.item(i)}
                  >
                    <button
                      type="button"
                      className="mc-select-option"
                      onClick={() => {
                        onChange(o.value);
                        setOpen(false);
                      }}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        width: "100%",
                        textAlign: "left",
                        padding: "8px 10px",
                        border: "none",
                        background:
                          o.value === value
                            ? "var(--c-teal-wash)"
                            : "transparent",
                        color: "var(--c-ink)",
                        borderRadius: "calc(var(--r-control) - 3px)",
                        cursor: "pointer",
                        fontSize: 13.5,
                      }}
                    >
                      {o.label}
                      {o.value === value && (
                        <Check
                          size={14}
                          strokeWidth={2.4}
                          aria-hidden
                          style={{ color: "var(--c-teal)", flexShrink: 0 }}
                        />
                      )}
                    </button>
                  </motion.li>
                ))}
              </motion.ul>
            )}
          </AnimatePresence>,
          place.root
        )}
    </div>
  );
}

interface Place {
  top?: number;
  bottom?: number;
  left: number;
  width: number;
  maxHeight: number;
  up: boolean;
  compact: boolean;
  root: Element;
}
