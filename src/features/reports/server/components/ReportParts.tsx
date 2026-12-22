"use client";

import { Fragment, type ReactNode } from "react";
import { CalendarRange, Clock3, Hospital } from "lucide-react";

import { NoFigures } from "@/features/reports/components/Panel";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { formatDay } from "@/shared/lib/zoned";
import { ShareRows, type Slice } from "@/shared/ui/charts";

import type { ReportPeriod, ReportScopeInfo } from "../types";
import s from "./serverReports.module.css";

/** What the report covers, on whose clock, and when it was built. */
export function ReportLine({
  period,
  generatedAt,
  scope,
}: {
  period: ReportPeriod;
  generatedAt: string;
  scope?: ReportScopeInfo;
}) {
  const icon = { size: 16, strokeWidth: 1.9, "aria-hidden": true } as const;
  const branches = scope?.location_ids?.length;
  return (
    <p className={s.line}>
      <span>
        <CalendarRange {...icon} />
        {formatDay(period.from)} to {formatDay(period.to)}
        {period.days ? ` · ${period.days} days` : ""}
      </span>
      {scope ? (
        <span>
          <Hospital {...icon} />
          {branches !== undefined
            ? `${branches} branch${branches === 1 ? "" : "es"}`
            : "whole hospital"}
        </span>
      ) : null}
      <span>
        <Clock3 {...icon} />
        times in {period.timezone} · built {formatDateTime(generatedAt)}
      </span>
    </p>
  );
}

/** One subject of a long report: its heading, then its cards. */
export function Group({
  id,
  title,
  note,
  children,
}: {
  id: string;
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className={s.group}>
      <div className={s.groupHead}>
        <h2>{title}</h2>
        {note ? <p>{note}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Links down to each subject of a long report. */
export function JumpTo({
  groups,
}: {
  groups: { id: string; title: string }[];
}) {
  return (
    <nav className={s.jump} aria-label="Parts of this report">
      {groups.map((g) => (
        <a key={g.id} href={`#${g.id}`}>
          {g.title}
        </a>
      ))}
    </nav>
  );
}

/** A server breakdown as shares, or its own words when there was nothing. */
export function Shares({
  label,
  slices,
  empty = "Nothing in this period.",
}: {
  label: string;
  slices: Slice[];
  empty?: string;
}) {
  if (slices.every((x) => x.value === 0)) return <NoFigures>{empty}</NoFigures>;
  return <ShareRows label={label} slices={slices} />;
}

/** A number column of a report table: right-aligned so the digits line up under their heading. */
export const NUM = { textAlign: "right" } as const;

/** What a reader should know about the numbers. */
export function Notes({ notes }: { notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <aside className={s.notes} aria-label="About these numbers">
      {notes.map((n) => (
        <p key={n}>{n}</p>
      ))}
    </aside>
  );
}

/** Words and what they mean. */
export function Explained({ items }: { items: [string, string][] }) {
  return (
    <dl className={s.explained}>
      {items.map(([word, meaning]) => (
        <Fragment key={word}>
          <dt>{word}</dt>
          <dd>{meaning}</dd>
        </Fragment>
      ))}
    </dl>
  );
}
