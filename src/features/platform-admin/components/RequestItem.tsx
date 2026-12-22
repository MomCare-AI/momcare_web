import type { ReactNode } from "react";

import { AxisBars } from "@/shared/ui/charts";

import { gapWords, overTime, partial, typicalGap } from "../ui/chartData";
import { Figures, Panel } from "../ui/parts";
import { fmtDateTime, num } from "./format";
import s from "./requestItem.module.css";

/** One request that somebody has to decide: who asks, why, what came of it. */
export function RequestItem({
  picture,
  name,
  badges,
  sub,
  asked,
  reason,
  children,
  actions,
}: {
  picture: ReactNode;
  name: ReactNode;
  badges: ReactNode;
  sub?: ReactNode;
  asked: ReactNode;
  /** The words of whoever asked. */
  reason: ReactNode;
  /** The decision, once there is one. */
  children?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <li className={s.item}>
      <div className={s.head}>
        {picture}
        <div className={s.who}>
          <div className={s.name}>
            {name}
            {badges}
          </div>
          {sub && <div className={s.line}>{sub}</div>}
        </div>
        <div className={s.asked}>{asked}</div>
      </div>
      <blockquote className={s.reason}>{reason}</blockquote>
      {children && <div className={s.done}>{children}</div>}
      {actions && <div className={s.actions}>{actions}</div>}
    </li>
  );
}

export function RequestList({
  label,
  busy,
  children,
}: {
  label: string;
  busy?: boolean;
  children: ReactNode;
}) {
  return (
    <ul
      className={s.list}
      aria-label={label}
      aria-busy={busy}
      style={{ opacity: busy ? 0.55 : 1 }}
    >
      {children}
    </ul>
  );
}

/** "Decided 6 Dec 2026, 14:00 by Sam Admin", with the note under it. */
export function Decided({
  at,
  by,
  note,
  extra,
}: {
  /** Null only if the server left it out; the rest is still said. */
  at: string | null;
  by?: string;
  note?: string;
  extra?: string[];
}) {
  return (
    <>
      {at && (
        <p className={s.line}>
          Decided {fmtDateTime(at)}
          {by && <> by {by}</>}
        </p>
      )}
      {note && <p className={s.line}>Note: {note}</p>}
      {extra && extra.length > 0 && (
        <ul className={s.extra}>
          {extra.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      )}
    </>
  );
}

/** The listed requests over time, and how long a decision usually takes. */
export function RequestTrend<
  T extends { created_at: string; decided: string | null },
>({ rows, total, noun }: { rows: T[]; total: number; noun: string }) {
  const { unit, bars } = overTime(
    rows,
    (r) => r.created_at,
    (r) => (r.decided ? "decided" : "waiting"),
    ["waiting", "decided"]
  );
  const wait = typicalGap(
    rows,
    (r) => r.created_at,
    (r) => r.decided
  );
  return (
    <Panel title="Requests received" sub={partial(rows.length, total)}>
      <Figures
        row
        items={[
          { label: noun, value: num(total) },
          { label: "typical time to decide", value: gapWords(wait) },
        ]}
      />
      <AxisBars
        label={`Requests received each ${unit}`}
        yLabel={`Requests each ${unit}`}
        height={150}
        series={[
          { key: "waiting", label: "Waiting", tone: "lime" },
          { key: "decided", label: "Decided", tone: "main" },
        ]}
        bars={bars}
      />
    </Panel>
  );
}
