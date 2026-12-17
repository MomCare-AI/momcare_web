"use client";

import type { ReactNode } from "react";

import { Card, CardBody, CardHeader } from "@/shared/ui/Card";

/** One number with its label, in the portal's own tile style. */
export function Stat({
  label,
  value,
  foot,
}: {
  label: string;
  value: ReactNode;
  foot?: ReactNode;
}) {
  return (
    <div className="mc-kpi" data-testid="stat">
      <div className="mc-kpi-top">
        <span className="mc-kpi-label">{label}</span>
      </div>
      <span className="mc-kpi-value">{value}</span>
      {foot ? <span className="mc-kpi-foot">{foot}</span> : null}
    </div>
  );
}

export function Stats({ children }: { children: ReactNode }) {
  return <div className="mc-kpis mc-kpis-compact">{children}</div>;
}

export function Section({
  title,
  sub,
  children,
}: {
  title: string;
  sub?: string;
  children: ReactNode;
}) {
  return (
    <Card style={{ marginBottom: 16 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">{title}</h2>
          {sub ? <p className="mc-card-sub">{sub}</p> : null}
        </div>
      </CardHeader>
      <CardBody>{children}</CardBody>
    </Card>
  );
}

/** A number column of a report table: right-aligned so the digits line up under their heading. */
export const NUM = { textAlign: "right" } as const;

/** `.mc-grid-even` asks for 330px columns, wider than a phone's card body; this lets a column shrink to fit instead of scrolling the page sideways. */
export const EVEN_GRID = {
  gridTemplateColumns: "repeat(auto-fit, minmax(min(330px, 100%), 1fr))",
} as const;

/** A small heading inside a report section, above its own table. */
export const SUBHEAD = { marginBottom: 8 } as const;

/** The count column of a breakdown: right-aligned so the digits line up, in ink so the number reads before its label. */
export const COUNT_CELL = {
  textAlign: "right",
  fontVariantNumeric: "tabular-nums",
  fontWeight: 600,
  color: "var(--c-ink)",
} as const;

/** A plain two-column list of "name — count" for a breakdown. */
export function Breakdown({
  rows,
  empty = "Nothing in this period.",
}: {
  rows: { label: string; value: ReactNode }[];
  empty?: string;
}) {
  if (rows.length === 0) return <p className="mc-hint">{empty}</p>;
  return (
    <div className="mc-dtable-wrap">
      <table className="mc-dtable">
        <tbody>
          {rows.map((r) => (
            <tr key={r.label}>
              <td>{r.label}</td>
              <td style={COUNT_CELL}>{r.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Notes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <ul
      className="mc-hint"
      style={{ paddingLeft: 18, margin: "0 0 16px", lineHeight: 1.6 }}
    >
      {notes.map((n) => (
        <li key={n}>{n}</li>
      ))}
    </ul>
  );
}
