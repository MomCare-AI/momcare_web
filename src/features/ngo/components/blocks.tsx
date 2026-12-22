"use client";

import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowUpRight,
  ChevronRight,
  LockKeyhole,
  Search as SearchIcon,
  type LucideIcon,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { Face } from "@/shared/faces/Face";
import type { ChartTone } from "@/shared/ui/charts";
import { ago, day } from "./when";

/** The larger pieces the NGO pages are built from. Styles: `ngo-theme.css`. */

/* ── Cards ─────────────────────────────────────────────────────────────── */

export function Card({
  title,
  count,
  note,
  tools,
  href,
  hrefLabel,
  className,
  children,
}: {
  title?: ReactNode;
  /** How many there are, in the lime circle beside the title. */
  count?: number;
  note?: ReactNode;
  /** Filters and buttons at the top right. */
  tools?: ReactNode;
  /** The page behind this card: a round arrow at the corner. */
  href?: string;
  hrefLabel?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`ngo-card${className ? ` ${className}` : ""}`}>
      {(title || tools || href) && (
        <div className="ngo-card-head">
          <div>
            {title && (
              <h2 className="ngo-card-title">
                {title}
                {count !== undefined && (
                  <span className="ngo-card-count">{count}</span>
                )}
              </h2>
            )}
            {note && <p className="ngo-card-note">{note}</p>}
          </div>
          {tools && <div className="ngo-card-tools">{tools}</div>}
          {href && (
            <Link href={href} className="ngo-go" aria-label={hrefLabel}>
              <ArrowUpRight size={18} strokeWidth={1.9} aria-hidden />
            </Link>
          )}
        </div>
      )}
      {children}
    </section>
  );
}

export interface Figure {
  label: string;
  value: ReactNode;
  unit?: string;
  tone?: ChartTone;
  /** The value is a sentence or a word, not a number. */
  words?: boolean;
}

/** The two to four numbers that say what the chart beside them says. */
export function Figures({ items }: { items: Figure[] }) {
  return (
    <dl className="ngo-figures">
      {items.map((f) => (
        <div key={f.label}>
          <dt>
            {f.tone && (
              <i className="ngo-tone" data-tone={f.tone} aria-hidden />
            )}
            {f.label}
          </dt>
          <dd data-words={f.words || undefined}>
            {f.value}
            {f.unit && <small>{f.unit}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** A form in its own card: what it is for on the left, its fields on the right. */
export function FormCard({
  icon: Icon,
  title,
  text,
  onSubmit,
  children,
}: {
  icon: LucideIcon;
  title: string;
  text?: ReactNode;
  onSubmit: (e: FormEvent<HTMLFormElement>) => void;
  children: ReactNode;
}) {
  return (
    <div className="ngo-formwrap">
      <form className="ngo-formcard" onSubmit={onSubmit}>
        <div className="ngo-formcard-side">
          <Dot icon={Icon} tone="lime" />
          <h2 className="ngo-card-title">{title}</h2>
          {text && <p className="ngo-hint">{text}</p>}
        </div>
        <div className="ngo-form">{children}</div>
      </form>
    </div>
  );
}

/* ── Counters ──────────────────────────────────────────────────────────── */

export type DotTone =
  "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium";

export function Dot({
  icon: Icon,
  tone,
  size = 20,
}: {
  icon: LucideIcon;
  tone?: DotTone;
  size?: number;
}) {
  return (
    <span className="mc-dot" data-tone={tone} aria-hidden>
      <Icon size={size} strokeWidth={1.9} />
    </span>
  );
}

export interface Counter {
  key: string;
  label: string;
  /** Left out while it is still loading. */
  value: number | string | undefined;
  icon: LucideIcon;
  tone?: DotTone;
  hint?: string;
  href?: string;
  /** Filled: the one counter that stands out, or the one filtering the page. */
  filled?: boolean;
}

/**
 * A row of counters. Each is a link, a filter button (`onPick`) or plain. One
 * of them is filled.
 */
export function Counters({
  items,
  across = 5,
  label,
  picked,
  onPick,
}: {
  items: Counter[];
  /** How many stand in a row on a wide screen. */
  across?: number;
  label: string;
  picked?: string | null;
  onPick?: (key: string) => void;
}) {
  return (
    <section
      className="ngo-counters"
      style={{ "--across": across } as React.CSSProperties}
      aria-label={label}
    >
      {items.map((c) => {
        const filled = onPick ? picked === c.key : c.filled;
        const className = `mc-kpi-tile${filled ? " mc-kpi-tile-selected" : ""}`;
        const inside = (
          <>
            <Dot icon={c.icon} tone={c.tone} />
            {c.value === undefined ? (
              <Skeleton className="h-7 w-12" aria-hidden />
            ) : (
              <span className="mc-kpi-tile-value">{c.value}</span>
            )}
            <span className="mc-kpi-tile-label">
              {c.label}
              {c.hint && <span className="ngo-counter-hint">{c.hint}</span>}
            </span>
          </>
        );
        if (onPick)
          return (
            <button
              key={c.key}
              type="button"
              className={className}
              aria-pressed={filled}
              onClick={() => onPick(c.key)}
            >
              {inside}
            </button>
          );
        return c.href ? (
          <Link key={c.key} href={c.href} className={className}>
            {inside}
          </Link>
        ) : (
          <div key={c.key} className={className}>
            {inside}
          </div>
        );
      })}
    </section>
  );
}

/* ── Choices ───────────────────────────────────────────────────────────── */

export interface Choice<T extends string> {
  value: T;
  label: string;
  count?: number;
}

/** A few answers to one question, all in view. `sm` sits in a card's corner. */
export function Choices<T extends string>({
  options,
  value,
  onChange,
  label,
  size,
}: {
  options: Choice<T>[];
  value: T;
  onChange: (value: T) => void;
  label: string;
  size?: "sm";
}) {
  return (
    <div className="ngo-chips" data-size={size} role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="ngo-chip"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
          {o.count !== undefined && <b>{o.count}</b>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({
  value,
  onChange,
  label,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <div className="ngo-search">
      <SearchIcon size={16} strokeWidth={1.9} aria-hidden />
      <input
        className="mc-input"
        aria-label={label}
        placeholder={placeholder ?? label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/* ── People ────────────────────────────────────────────────────────────── */

/**
 * A face, a name and one more line. Where she withdrew consent there is a lock
 * instead of a face: the page must not look as if it still knew her.
 */
export function Person({
  id,
  name,
  sub,
  staff,
  gender,
  withheld,
  size = 42,
  children,
}: {
  id: string;
  name: ReactNode;
  sub?: ReactNode;
  staff?: boolean;
  gender?: string | null;
  withheld?: boolean;
  size?: number;
  /** Instead of the plain name: a button that opens her record. */
  children?: ReactNode;
}) {
  return (
    <span className="ngo-who">
      {withheld ? (
        <span className="mc-dot" style={{ width: size, height: size }}>
          <LockKeyhole size={16} strokeWidth={1.9} aria-hidden />
        </span>
      ) : staff ? (
        <Face id={id} kind="staff" gender={gender} size={size} palette="ngo" />
      ) : (
        <Face id={id} size={size} palette="ngo" />
      )}
      <span className="ngo-item-main">
        {children ?? <span className="ngo-who-name">{name}</span>}
        {sub && <span className="ngo-item-sub">{sub}</span>}
      </span>
    </span>
  );
}

/* ── Lists ─────────────────────────────────────────────────────────────── */

/** One line of a list: picture, words, status, arrow. */
export function Item({
  lead,
  title,
  sub,
  end,
  href,
  onClick,
  label,
}: {
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  end?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** Read out for a line that is a button. */
  label?: string;
}) {
  const inside = (
    <>
      {lead}
      <span className="ngo-item-main">
        <span className="ngo-item-title">{title}</span>
        {sub && <span className="ngo-item-sub">{sub}</span>}
      </span>
      {end}
      {(href || onClick) && (
        <ChevronRight
          size={18}
          strokeWidth={1.9}
          className="ngo-item-go"
          aria-hidden
        />
      )}
    </>
  );
  return (
    <li>
      {href ? (
        <Link href={href} className="ngo-item">
          {inside}
        </Link>
      ) : onClick ? (
        <button
          type="button"
          className="ngo-item"
          onClick={onClick}
          aria-label={label}
        >
          {inside}
        </button>
      ) : (
        <div className="ngo-item">{inside}</div>
      )}
    </li>
  );
}

/** A table in its card, with its title, count and filters on one row above. */
export function TableCard({
  title,
  count,
  tools,
  more,
  children,
  label,
}: {
  title: string;
  count?: number;
  tools?: ReactNode;
  /** Under the table: the button for the rows not shown yet. */
  more?: ReactNode;
  children: ReactNode;
  label?: string;
}) {
  return (
    <section className="ngo-tablecard">
      <div className="ngo-toolbar">
        <h2 className="ngo-card-title">
          {title}
          {count !== undefined && (
            <span className="ngo-card-total">{count}</span>
          )}
        </h2>
        {tools && <div className="ngo-toolbar-end">{tools}</div>}
      </div>
      <div className="mc-dtable-wrap">
        <table className="mc-dtable" aria-label={label ?? title}>
          {children}
        </table>
      </div>
      {more}
    </section>
  );
}

/**
 * A long list in steps: the first `step` rows, then a button for the next ones.
 * Searching, filtering and counting still see every row.
 */
export function useSteps<T>(rows: T[] | undefined, step = 12) {
  const [shown, setShown] = useState(step);
  const left = Math.max(0, (rows?.length ?? 0) - shown);
  return {
    rows: rows?.slice(0, shown),
    more: left > 0 && (
      <div className="ngo-more">
        <button
          type="button"
          className="mc-btn-ghost"
          onClick={() => setShown((n) => n + step)}
        >
          Show {Math.min(step, left)} more
        </button>
        <span className="ngo-hint">{left} not shown yet</span>
      </div>
    ),
  };
}

/** The date, and under it how long ago while that still helps. */
export function When({ iso }: { iso: string }) {
  const date = day(iso);
  const since = ago(iso);
  return (
    <>
      {date}
      {since !== date && <span className="ngo-item-sub">{since}</span>}
    </>
  );
}

/** Nothing to show, and why. Never used for a failed request. */
export function Empty({
  icon,
  title,
  text,
  tone = "soft",
  action,
}: {
  icon: LucideIcon;
  title: ReactNode;
  text?: ReactNode;
  tone?: DotTone;
  action?: ReactNode;
}) {
  return (
    <div className="ngo-empty">
      <Dot icon={icon} tone={tone} size={24} />
      <b>{title}</b>
      {text && <span>{text}</span>}
      {action}
    </div>
  );
}

/** The same, filling a table's body. */
export function EmptyRow({
  cols,
  ...rest
}: { cols: number } & Parameters<typeof Empty>[0]) {
  return (
    <tr>
      <td colSpan={cols}>
        <Empty {...rest} />
      </td>
    </tr>
  );
}

/* ── Small drawings ────────────────────────────────────────────────────── */

/** How full something is: a battery, a shelf, a target. */
export function Meter({
  value,
  of = 100,
  tone = "main",
  mark,
  label,
}: {
  value: number;
  of?: number;
  tone?: ChartTone;
  /** A line across it: the level at which to order more. */
  mark?: number;
  label: string;
}) {
  const share = (n: number) => Math.min(100, Math.max(0, (n / of) * 100));
  return (
    <span className="ngo-meter" role="img" aria-label={label}>
      {value > 0 && (
        <span
          className="ngo-tone"
          data-tone={tone}
          style={{ width: `${share(value)}%` }}
        />
      )}
      {mark !== undefined && mark > 0 && (
        <i style={{ left: `${share(mark)}%` }} />
      )}
    </span>
  );
}

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });

/** A day as a small calendar leaf. */
export function DayLeaf({
  iso,
  tone,
}: {
  iso: string;
  tone?: "lime" | "none";
}) {
  const d = new Date(iso);
  return (
    <span className="ngo-day" data-tone={tone} aria-hidden>
      <b>{d.getDate()}</b>
      <span>{MONTH.format(d)}</span>
    </span>
  );
}

/** Names over values, in as many columns as fit. */
export function Facts({
  items,
}: {
  items: { label: string; value: ReactNode }[];
}) {
  return (
    <dl className="ngo-facts">
      {items.map((f) => (
        <div key={f.label}>
          <dt>{f.label}</dt>
          <dd>{f.value}</dd>
        </div>
      ))}
    </dl>
  );
}
