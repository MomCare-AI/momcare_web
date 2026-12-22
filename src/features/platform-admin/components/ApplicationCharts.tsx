"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { AxisBars, ShareRows } from "@/shared/ui/charts";

import { GROUP_LABEL, type ApplicationRow, type StatusGroup } from "../types";
import {
  gapWords,
  overTime,
  partial,
  shareOf,
  typicalGap,
} from "../ui/chartData";
import lines from "../ui/lines.module.css";
import { Figures, NoChart, OrgDot, Panel, Row } from "../ui/parts";
import { fmtDate, num } from "./format";

const STATUS = [
  { key: "pending", label: GROUP_LABEL.pending, tone: "lime" },
  { key: "approved", label: GROUP_LABEL.approved, tone: "main" },
  { key: "suspended", label: GROUP_LABEL.suspended, tone: "ink" },
  { key: "rejected", label: GROUP_LABEL.rejected, tone: "none" },
] as const;

/** The listed applications: when they came in, and where they stand. */
export function ApplicationCharts({
  rows,
  total,
  group,
  onGroup,
}: {
  rows: ApplicationRow[];
  /** How many match on the server; the list holds one page of them. */
  total: number;
  group: StatusGroup | "all";
  onGroup: (group: StatusGroup | "all") => void;
}) {
  const { unit, bars } = overTime(
    rows,
    (r) => r.submitted_at,
    (r) => r.type,
    ["hospital", "ngo"]
  );
  const waiting = rows.filter((r) => r.group === "pending").length;
  const oldest = rows
    .filter((r) => r.group === "pending")
    .sort((a, b) => a.submitted_at.localeCompare(b.submitted_at))
    .slice(0, 3);
  const wait = typicalGap(
    rows,
    (r) => r.submitted_at,
    (r) => r.reviewed_at
  );

  return (
    <Row>
      <Panel title="Applications received" sub={partial(rows.length, total)}>
        <div className="mc-chart-split">
          <Figures
            items={[
              { label: "applications", value: num(total) },
              { label: "waiting for you", value: num(waiting) },
              { label: "typical time to decide", value: gapWords(wait) },
            ]}
          />
          <AxisBars
            label={`Applications received each ${unit}`}
            yLabel={`Applications each ${unit}`}
            height={336}
            series={[
              { key: "hospital", label: "Hospitals", tone: "main" },
              { key: "ngo", label: "NGOs", tone: "lime" },
            ]}
            bars={bars}
          />
        </div>
      </Panel>
      <Panel title="Where they stand">
        <ShareRows
          label="Applications by status"
          slices={shareOf(rows, (r) => r.group, [...STATUS])}
          picked={group === "all" ? null : group}
          onPick={(key) =>
            onGroup(key === group ? "all" : (key as StatusGroup))
          }
        />
        <h3 className={lines.subhead}>Waiting longest</h3>
        {oldest.length === 0 ? (
          <NoChart>Nothing here is waiting for you.</NoChart>
        ) : (
          <ul className={lines.mini} aria-label="Waiting longest">
            {oldest.map((r) => (
              <li key={r.key}>
                <Link href={`/platform/applications/${r.type}/${r.id}`}>
                  <OrgDot type={r.type} />
                  <span className={lines.who}>
                    <b>{r.name}</b>
                    <small>Sent {fmtDate(r.submitted_at)}</small>
                  </span>
                  <ArrowRight size={17} strokeWidth={1.9} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </Row>
  );
}
