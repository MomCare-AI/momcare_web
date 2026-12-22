import type { ReactNode } from "react";

import type { ChartTone } from "@/shared/ui/charts";

import s from "./panel.module.css";

/**
 * The parts every management page's charts and lists are made of: a white card
 * whose title says what is counted, its filters in one row at the top right,
 * and the headline numbers above the drawing.
 */
export function Panel({
  title,
  note,
  controls,
  children,
  className,
  flush,
  level = 2,
}: {
  title: ReactNode;
  /** One short line under the title. */
  note?: ReactNode;
  /** The card's own filters and actions, at its top right. */
  controls?: ReactNode;
  children?: ReactNode;
  className?: string;
  /** The content touches the card's sides (a table). */
  flush?: boolean;
  level?: 2 | 3;
}) {
  const Heading = level === 2 ? "h2" : "h3";
  return (
    <section
      className={`${s.panel}${className ? ` ${className}` : ""}`}
      data-flush={flush ? "true" : undefined}
    >
      <div className={s.head}>
        <div className={s.headText}>
          <Heading className={s.title}>{title}</Heading>
          {note ? <p className={s.note}>{note}</p> : null}
        </div>
        {controls ? <div className={s.controls}>{controls}</div> : null}
      </div>
      {children}
    </section>
  );
}

/** Wider bars and bigger words for the chart in a card of its own making. */
export const boldBars = s.bold;

/** Cards side by side; the first is wider unless `even`. They stack when there is no room. */
export function PanelRow({
  even,
  children,
}: {
  even?: boolean;
  children: ReactNode;
}) {
  return (
    <div className={s.row} data-even={even ? "true" : undefined}>
      {children}
    </div>
  );
}

/** The two to four numbers that say what a chart is about. */
export function Figures({
  children,
  plain,
  wide,
}: {
  children: ReactNode;
  /** Kept for the callers that ask for quiet boxes: every box is grey now. */
  plain?: boolean;
  /** Fewer, larger boxes a row: for a narrow card that has the height to spare. */
  wide?: boolean;
}) {
  return (
    <dl
      className={s.figures}
      data-plain={plain ? "true" : undefined}
      data-wide={wide ? "true" : undefined}
    >
      {children}
    </dl>
  );
}

export function Figure({
  label,
  value,
  note,
  tone,
  accent,
}: {
  label: ReactNode;
  value: ReactNode;
  note?: ReactNode;
  /** Ties the number to the colour of its bars. */
  tone?: ChartTone;
  /** The one figure of its row that stands out; the others stay grey. */
  accent?: boolean;
}) {
  return (
    <div
      className={s.figure}
      data-testid="figure"
      data-accent={accent ? "true" : undefined}
    >
      <dt>
        {tone ? <i className={s.dot} data-tone={tone} aria-hidden /> : null}
        {label}
      </dt>
      <dd>{value}</dd>
      {note ? <dd className={s.figureNote}>{note}</dd> : null}
    </div>
  );
}

/** What a chart says instead of drawing nothing. */
export function NoFigures({
  children,
  icon,
}: {
  children: ReactNode;
  /** A small picture of what is missing, for a card that would otherwise stand empty. */
  icon?: ReactNode;
}) {
  return icon ? (
    <div className={s.noneBox}>
      <span className="mc-dot" data-tone="soft" aria-hidden>
        {icon}
      </span>
      <p className={s.none}>{children}</p>
    </div>
  ) : (
    <p className={s.none}>{children}</p>
  );
}

/** The counters across the top of a page; the first may be filled. */
export function Tiles({ children }: { children: ReactNode }) {
  return <div className={s.tiles}>{children}</div>;
}

export function Tile({
  icon,
  tone = "soft",
  label,
  value,
  note,
  filled,
}: {
  icon: ReactNode;
  tone?: "main" | "lime" | "green" | "ink" | "soft" | "high" | "medium";
  label: string;
  value: ReactNode;
  note?: ReactNode;
  filled?: boolean;
}) {
  return (
    <div className={s.tile} data-filled={filled ? "true" : undefined}>
      <span className="mc-dot" data-tone={filled ? "lime" : tone} aria-hidden>
        {icon}
      </span>
      <span className={s.tileText}>
        <b className="mc-kpi-number">{value}</b>
        <span>{label}</span>
        {note ? <small>{note}</small> : null}
      </span>
    </div>
  );
}
