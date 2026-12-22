"use client";

import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  CircleAlert,
  HeartHandshake,
  RefreshCw,
  Search,
  type LucideIcon,
} from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { Face } from "@/shared/faces/Face";
import { EmptyState } from "@/shared/ui/EmptyState";

import type { OrgType } from "../types";
import s from "./parts.module.css";

/** The console's own building blocks: every page of it is made of these. */

export type DotTone =
  "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium" | "none";

/* ── Counters ── */

export interface Counter {
  key?: string;
  label: string;
  /** Leave undefined while it loads. */
  value: ReactNode;
  Icon: LucideIcon;
  tone?: DotTone;
  /** One short line under the label. */
  note?: ReactNode;
  href?: string;
  onClick?: () => void;
  /** The one filled tile: the selected filter, or the figure that matters. */
  selected?: boolean;
}

/**
 * One soft circle on every tile, so colour does not compete across a row: the
 * filled lead tile keeps its own, and red stays for a warning, beside its words.
 */
function dotTone(tone: DotTone | undefined, selected?: boolean): DotTone {
  if (selected) return tone ?? "soft";
  return tone === "high" ? "high" : "soft";
}

/** Columns on a narrower screen, never leaving one tile alone on a row
 *  (ten tiles in threes left "Open alerts" by itself). */
function midColumns(count: number, columns: number): number {
  const mid = Math.min(columns, columns > 4 ? 3 : 2);
  if (count % mid === 1 && mid === 3 && count % 4 !== 1) return 4;
  return mid;
}

/** A row of figures. Each may lead somewhere or filter the page. */
export function Counters({
  items,
  columns = Math.min(items.length, 5),
}: {
  items: Counter[];
  /** On a wide screen; tablets and phones use fewer. */
  columns?: number;
}) {
  return (
    <div
      className={s.counters}
      style={
        {
          "--cols": columns,
          "--cols-mid": midColumns(items.length, columns),
        } as CSSProperties
      }
    >
      {items.map(({ key, label, value, Icon, tone, note, ...rest }) => {
        const className = `mc-kpi-tile ${s.counter}${rest.selected ? " mc-kpi-tile-selected" : ""}`;
        const inside = (
          <>
            <span className="mc-dot" data-tone={dotTone(tone, rest.selected)}>
              <Icon size={20} strokeWidth={1.9} aria-hidden />
            </span>
            {value === undefined ? (
              <Skeleton className={s.counterWait} aria-hidden />
            ) : (
              <span className="mc-kpi-tile-value mc-kpi-number">{value}</span>
            )}
            <span className="mc-kpi-tile-label">{label}</span>
            {note && <span className={s.counterNote}>{note}</span>}
          </>
        );
        if (rest.href)
          return (
            <Link key={key ?? label} href={rest.href} className={className}>
              {inside}
              <ArrowUpRight
                className={s.counterGo}
                size={18}
                strokeWidth={2}
                aria-hidden
              />
            </Link>
          );
        if (rest.onClick)
          return (
            <button
              key={key ?? label}
              type="button"
              className={className}
              aria-pressed={Boolean(rest.selected)}
              onClick={rest.onClick}
            >
              {inside}
            </button>
          );
        return (
          <div key={key ?? label} className={className}>
            {inside}
          </div>
        );
      })}
    </div>
  );
}

/* ── Cards ── */

/** A white card: what it is on the left, its filters on the right. */
export function Panel({
  title,
  count,
  sub,
  tools,
  bar,
  children,
  flush,
  className,
  id,
}: {
  title?: ReactNode;
  /** How many the card holds, beside its title. */
  count?: number;
  sub?: ReactNode;
  tools?: ReactNode;
  /** A second row of filters, under the title. */
  bar?: ReactNode;
  children?: ReactNode;
  /** The content runs to the card's edges (tables, lists). */
  flush?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <section
      id={id}
      className={`${s.panel}${className ? ` ${className}` : ""}`}
      data-flush={flush ? "true" : undefined}
    >
      {(title || tools) && (
        <header className={s.panelHead}>
          <div className={s.panelTitles}>
            {title && (
              <h2 className="mc-chart-title">
                {title}
                {count !== undefined && (
                  <span className="mc-chart-count">{count}</span>
                )}
              </h2>
            )}
            {sub && <p className={s.panelSub}>{sub}</p>}
          </div>
          {tools && <div className={s.tools}>{tools}</div>}
        </header>
      )}
      {bar && <div className={s.bar}>{bar}</div>}
      {children}
    </section>
  );
}

/** Cards side by side. `wide` gives the first one more room. */
export function Row({
  children,
  split = "wide",
}: {
  children: ReactNode;
  split?: "wide" | "even" | "three" | "side";
}) {
  return (
    <div className={s.row} data-split={split} data-twocol>
      {children}
    </div>
  );
}

/* ── Filters ── */

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

/** The shared Switch's look, for the places that announce their choices as tabs
 *  (`tabs`) and for filters that sit on the page itself. */
export function Segments<T extends string>({
  label,
  options,
  value,
  onChange,
  tabs,
}: {
  label: string;
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  tabs?: boolean;
}) {
  return (
    <div
      className={`mc-switch ${s.segments}`}
      role={tabs ? "tablist" : "group"}
      aria-label={label}
    >
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={o.value}
            type="button"
            className={`mc-switch-option ${s.segment}`}
            data-on={on ? "true" : undefined}
            {...(tabs
              ? { role: "tab", "aria-selected": on }
              : { "aria-pressed": on })}
            onClick={() => onChange(o.value)}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function SearchBox({
  label,
  placeholder,
  value,
  onChange,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <span className={s.search}>
      <Search size={18} strokeWidth={1.9} aria-hidden />
      <input
        type="search"
        maxLength={100}
        className="mc-input"
        placeholder={placeholder}
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </span>
  );
}

/* ── Figures beside a chart ── */

/** The numbers that sum a chart up: beside it, or in a row above it. */
export function Figures({
  items,
  row,
}: {
  items: { label: string; value: ReactNode }[];
  row?: boolean;
}) {
  return (
    <ul
      className={`mc-figs${row ? ` mc-figs-row ${s.figsRow}` : ""}`}
      style={{ "--figs": items.length } as CSSProperties}
    >
      {items.map((item) => (
        <li key={item.label}>
          <b className="mc-kpi-number">{item.value}</b>
          <span>{item.label}</span>
        </li>
      ))}
    </ul>
  );
}

/** A round button at a card's corner that opens the whole list. */
export function OpenAll({ href, label }: { href: string; label: string }) {
  return (
    <Link href={href} className="mc-chart-open" aria-label={label}>
      <ArrowUpRight size={19} strokeWidth={1.9} aria-hidden />
    </Link>
  );
}

/** What a chart says when there is nothing to draw. */
export function NoChart({ children }: { children: ReactNode }) {
  return <p className="mc-chart-empty">{children}</p>;
}

/* ── Who and what ── */

const ORG = {
  hospital: { Icon: Building2, tone: "soft" },
  ngo: { Icon: HeartHandshake, tone: "soft" },
} as const;

/** A hospital and an NGO each have their own icon, in the same soft circle. */
export function OrgDot({ type }: { type: OrgType }) {
  const { Icon, tone } = ORG[type];
  return (
    <span className="mc-dot" data-tone={tone}>
      <Icon size={20} strokeWidth={1.9} aria-hidden />
    </span>
  );
}

/** First cell of a row: a picture, the name, one line under it. */
export function Who({
  picture,
  name,
  sub,
}: {
  picture?: ReactNode;
  name: ReactNode;
  sub?: ReactNode;
}) {
  return (
    <span className={s.who}>
      {picture}
      <span className={s.whoText}>
        <span className={s.whoName}>{name}</span>
        {sub ? <span className={s.whoSub}>{sub}</span> : null}
      </span>
    </span>
  );
}

export function PersonWho({
  id,
  name,
  sub,
  size = 46,
}: {
  id: string;
  name: ReactNode;
  sub?: ReactNode;
  size?: number;
}) {
  return (
    <Who
      picture={<Face kind="staff" id={id} size={size} />}
      name={name}
      sub={sub}
    />
  );
}

/* ── A table ── */

export interface Column<T> {
  key: string;
  label: string;
  /** A grid track: "minmax(0, 2fr)", "120px". */
  width: string;
  cell: (row: T) => ReactNode;
  /** Takes the whole width of the card a row becomes on a phone. */
  full?: boolean;
  end?: boolean;
}

/**
 * Rows under named columns; on a phone each row is a card with named values. A
 * whole row may open a page (`hrefOf`) or a dialog (`onOpen`).
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  keyOf,
  hrefOf,
  onOpen,
  nameOf,
  onWarm,
  below,
  busy,
}: {
  label: string;
  columns: Column<T>[];
  rows: T[];
  keyOf: (row: T) => string;
  /** Undefined for a row that opens nothing. */
  hrefOf?: (row: T) => string | undefined;
  onOpen?: (row: T) => void;
  /** What a row that opens something is called, instead of all its values. */
  nameOf?: (row: T) => string;
  /** Pointing at a row: fetch its page early. */
  onWarm?: (row: T) => void;
  /** A line across the whole row, under its values (a note). */
  below?: (row: T) => ReactNode;
  /** Older rows, kept on screen while new ones load. */
  busy?: boolean;
}) {
  return (
    <div
      className={s.table}
      style={
        { "--tracks": columns.map((c) => c.width).join(" ") } as CSSProperties
      }
      aria-busy={busy}
      data-busy={busy ? "true" : undefined}
    >
      <div className={s.tableHead} aria-hidden>
        {columns.map((c) => (
          <span key={c.key} data-end={c.end ? "true" : undefined}>
            {c.label}
          </span>
        ))}
      </div>
      <ul className={s.tableBody} aria-label={label}>
        {rows.map((row) => {
          const warm = onWarm ? () => onWarm(row) : undefined;
          const href = hrefOf?.(row);
          const under = below?.(row);
          const inside = (
            <>
              {columns.map((c, i) => (
                <span
                  key={c.key}
                  className={s.cell}
                  data-label={i === 0 ? undefined : c.label}
                  data-full={c.full || i === 0 ? "true" : undefined}
                  data-end={c.end ? "true" : undefined}
                >
                  {c.cell(row)}
                </span>
              ))}
              {under ? <span className={s.below}>{under}</span> : null}
            </>
          );
          return (
            <li key={keyOf(row)}>
              {href ? (
                <Link
                  href={href}
                  className={s.tableRow}
                  aria-label={nameOf?.(row)}
                  onMouseEnter={warm}
                  onFocus={warm}
                  onTouchStart={warm}
                >
                  {inside}
                </Link>
              ) : onOpen ? (
                <button
                  type="button"
                  className={s.tableRow}
                  aria-label={nameOf?.(row)}
                  onClick={() => onOpen(row)}
                >
                  {inside}
                </button>
              ) : (
                <div className={s.tableRow} data-still="true">
                  {inside}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Rows of a list on their way, in the shape they will have. */
export function RowsWait({ count = 5 }: { count?: number }) {
  return (
    <div className={s.wait} aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i}>
          <Skeleton className={s.waitDot} />
          <span>
            <Skeleton style={{ width: 150 + ((i * 47) % 90), height: 15 }} />
            <Skeleton style={{ width: 210 + ((i * 31) % 70), height: 12 }} />
          </span>
          <Skeleton className={s.waitBadge} />
        </div>
      ))}
    </div>
  );
}

/* ── Nothing here, and could not find out ── */

export function Nothing({
  Icon,
  title,
  text,
  actions,
}: {
  Icon: LucideIcon;
  title: ReactNode;
  text?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <EmptyState
      icon={<Icon size={24} strokeWidth={1.8} aria-hidden />}
      title={title}
      text={text}
      actions={actions}
    />
  );
}

/** An error never looks like an empty list: red icon, the server's own words
 *  and a way to ask again. */
export function LoadError({
  title,
  message,
  onRetry,
}: {
  title: ReactNode;
  message?: string | null;
  onRetry?: () => void;
}) {
  return (
    <div className="mc-empty">
      <span className="mc-dot" data-tone="high">
        <CircleAlert size={22} strokeWidth={1.9} aria-hidden />
      </span>
      <span className="mc-empty-title">{title}</span>
      <span className="mc-empty-text">
        {message || "Try again in a moment."}
      </span>
      {onRetry && (
        <span className="mc-empty-actions">
          <button type="button" className="mc-btn-ghost" onClick={onRetry}>
            <RefreshCw size={16} strokeWidth={2} aria-hidden />
            Try again
          </button>
        </span>
      )}
    </div>
  );
}

/* ── Facts ── */

/** Short facts, each a name and a value. */
export function Facts({
  items,
  columns,
}: {
  items: { label: string; value: ReactNode }[];
  columns?: 1 | 2 | 3;
}) {
  return (
    <dl className={s.facts} data-columns={columns}>
      {items.map((item) => (
        <div key={item.label}>
          <dt>{item.label}</dt>
          <dd>{item.value || "—"}</dd>
        </div>
      ))}
    </dl>
  );
}

/** The filters of a whole page: they change its charts and its list together. */
export function FilterBar({ children }: { children: ReactNode }) {
  return (
    <div className={s.filters} role="search">
      {children}
    </div>
  );
}

/** The one quiet coloured card of a page: what an action here really does. */
export function NoteCard({
  title,
  items,
  children,
}: {
  title: ReactNode;
  items?: { Icon: LucideIcon; text: ReactNode }[];
  children?: ReactNode;
}) {
  return (
    <section className={`mc-tone-leaf ${s.note}`}>
      <h2 className={s.noteTitle}>{title}</h2>
      {items && (
        <ul className={s.noteList}>
          {items.map(({ Icon, text }, i) => (
            <li key={i}>
              <span className="mc-dot" data-tone="ink">
                <Icon size={16} strokeWidth={2} aria-hidden />
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </section>
  );
}

/** Cards under each other in one column of a `Row`. */
export function Stack({ children }: { children: ReactNode }) {
  return <div className={s.stack}>{children}</div>;
}
