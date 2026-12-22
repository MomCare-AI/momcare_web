"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import s from "./parts.module.css";

/**
 * What the daily work pages (alerts, tasks, symptoms, labs, appointments,
 * transport, transfers, referrals, notifications, support, lookup) are built
 * from, so a filter or a headline number looks and works the same on each.
 */

/** A white card: its name, how many, one short line, and its filters at the right end. */
export function Panel({
  title,
  count,
  note,
  aside,
  children,
  className,
  flush,
  label,
  sticky,
}: {
  title?: ReactNode;
  count?: ReactNode;
  note?: ReactNode;
  /** Filters and actions, at the right end of the head (under it on a phone). */
  aside?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** Rows run to the card's edges: only the head keeps its padding. */
  flush?: boolean;
  /** Names the card for screen readers when the title is not enough. */
  label?: string;
  /** Beside a long list: ends after its own content and stays in view. */
  sticky?: boolean;
}) {
  return (
    <section
      className={`${s.panel}${className ? ` ${className}` : ""}`}
      data-flush={flush || undefined}
      data-sticky={sticky || undefined}
      aria-label={label}
    >
      {(title || aside) && (
        <div className={s.head}>
          {title && (
            <div className={s.headText}>
              <h2 className={s.title}>
                {title}
                {count !== undefined && (
                  <span className={s.count}>{count}</span>
                )}
              </h2>
              {note && <p className={s.note}>{note}</p>}
            </div>
          )}
          {aside && <div className={s.aside}>{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

/** The two to four numbers a chart card leads with. */
export function Figures({
  items,
}: {
  items: { label: string; value: ReactNode; tone?: "high" | "medium" }[];
}) {
  return (
    <ul
      className={`mc-figs ${s.figures}`}
      style={{ "--n": items.length } as CSSProperties}
      data-many={items.length > 2 || undefined}
    >
      {items.map((x) => (
        <li key={x.label} data-tone={x.tone}>
          <b className="mc-kpi-number">{x.value}</b>
          <span>{x.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** A labelled filter on one line: its name, then the control. */
export function Filter({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className={s.filter}>
      <label htmlFor={htmlFor}>{label}</label>
      {children}
    </div>
  );
}

/** A filter that is only on or off. */
export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className={s.toggle}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
      {label}
    </label>
  );
}

export interface TileItem {
  key: string;
  label: string;
  value: ReactNode;
  icon: ReactNode;
  tone?: "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium";
}

/** The page's counters. With `onPick` each one filters the page. */
export function Tiles({
  items,
  picked,
  onPick,
  label,
}: {
  items: TileItem[];
  picked?: string | null;
  onPick?: (key: string) => void;
  label: string;
}) {
  return (
    <div className={s.tiles} role="group" aria-label={label}>
      {items.map((x) => {
        const inside = (
          <>
            <span className="mc-dot" data-tone={x.tone ?? "soft"} aria-hidden>
              {x.icon}
            </span>
            <span className="mc-kpi-tile-value mc-kpi-number">{x.value}</span>
            <span className="mc-kpi-tile-label">{x.label}</span>
          </>
        );
        const cls = `mc-kpi-tile ${s.tile}${picked === x.key ? " mc-kpi-tile-selected" : ""}`;
        return onPick ? (
          <button
            key={x.key}
            type="button"
            className={cls}
            aria-pressed={picked === x.key}
            onClick={() => onPick(x.key)}
          >
            {inside}
          </button>
        ) : (
          <div key={x.key} className={cls} data-still="true">
            {inside}
          </div>
        );
      })}
    </div>
  );
}

/** A chart (or summary) beside a list or another chart. */
export function Split({
  children,
  wide = "first",
  filterFirst,
}: {
  children: ReactNode;
  /** The second card picks what the first one lists: above it when they stack. */
  filterFirst?: boolean;
  /** "list": the first card holds a list and needs most of the room; "table": a table, which stacks sooner. */
  wide?: "first" | "list" | "table" | "none";
}) {
  return (
    <div
      className={s.split}
      data-twocol
      data-wide={wide}
      data-filter-first={filterFirst || undefined}
    >
      {children}
    </div>
  );
}

/** The last part of a card, held at its foot when the card beside it is taller. */
export function Foot({ children }: { children: ReactNode }) {
  return <div className={s.foot}>{children}</div>;
}

/** Two or more cards on top of each other, beside a taller one. */
export function Side({ children }: { children: ReactNode }) {
  return <div className={s.side}>{children}</div>;
}

export interface QueueItem {
  key: string;
  face: ReactNode;
  name: ReactNode;
  detail?: ReactNode;
  /** How long, or when: at the right end. */
  time: ReactNode;
  tone?: "high" | "medium";
  /** Takes the reader to the row in the list. */
  onOpen?: () => void;
  /** Or to its own page. */
  href?: string;
  /** What the button says to a screen reader. */
  openLabel?: string;
}

/** The two or three people a summary card points at next: face, name, one line, time. */
export function Queue({
  title,
  items,
  empty,
}: {
  title: string;
  items: QueueItem[];
  /** Said in words when nobody qualifies. */
  empty: string;
}) {
  return (
    <div className={s.queue}>
      <h3 className={s.queueTitle}>{title}</h3>
      {items.length === 0 ? (
        <p className={s.queueEmpty}>{empty}</p>
      ) : (
        <ul>
          {items.map((x) => {
            const inside = (
              <>
                {x.face}
                <span className={s.queueText}>
                  <span className={s.queueName}>{x.name}</span>
                  {x.detail && (
                    <span className={s.queueDetail}>{x.detail}</span>
                  )}
                </span>
                <span className={s.queueTime} data-tone={x.tone}>
                  {x.time}
                </span>
                {(x.onOpen || x.href) && (
                  <ArrowUpRight
                    size={17}
                    strokeWidth={1.9}
                    aria-hidden
                    className={s.queueArrow}
                  />
                )}
              </>
            );
            return (
              <li key={x.key}>
                {x.href ? (
                  <Link
                    href={x.href}
                    className={s.queueRow}
                    aria-label={x.openLabel}
                  >
                    {inside}
                  </Link>
                ) : x.onOpen ? (
                  <button
                    type="button"
                    className={s.queueRow}
                    onClick={x.onOpen}
                    aria-label={x.openLabel}
                  >
                    {inside}
                  </button>
                ) : (
                  <div className={s.queueRow}>{inside}</div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** Brings a row of the list into view and puts the keyboard on it. */
export function showRow(id: string) {
  const row = document.getElementById(id);
  if (!row) return;
  const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  row.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "center" });
  const target = row.querySelector<HTMLElement>("button, a") ?? row;
  target.focus({ preventScroll: true });
}
