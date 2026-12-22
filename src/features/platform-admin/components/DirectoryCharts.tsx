"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { RankBars, ShareRows } from "@/shared/ui/charts";

import type { DirectoryRow } from "../types";
import { partial, ranked } from "../ui/chartData";
import lines from "../ui/lines.module.css";
import { Figures, NoChart, OrgDot, Panel, Row, Segments } from "../ui/parts";
import { fmtDate, num } from "./format";

const MEASURE = {
  patients: { label: "Patients", of: (o: DirectoryRow) => o.patient_total },
  staff: { label: "Staff", of: (o: DirectoryRow) => o.staff_total },
  branches: { label: "Branches", of: (o: DirectoryRow) => o.location_total },
};
type Measure = keyof typeof MEASURE;

const MOST = 8;

/** How big the listed hospitals are, and where they stand. */
export function DirectoryCharts({
  rows,
  total,
}: {
  rows: DirectoryRow[];
  total: number;
}) {
  const [measure, setMeasure] = useState<Measure>("patients");
  const [view, setView] = useState<"status" | "place">("status");
  const { of, label } = MEASURE[measure];
  const sum = (count: (o: DirectoryRow) => number) =>
    num(rows.reduce((n, o) => n + count(o), 0));
  const biggest = rows
    .map((o) => ({ key: o.id, label: o.name, value: of(o) }))
    .filter((o) => o.value > 0)
    .sort((a, b) => b.value - a.value)
    .slice(0, MOST);
  const newest = [...rows]
    .sort((a, b) =>
      (b.reviewed_at ?? b.submitted_at).localeCompare(
        a.reviewed_at ?? a.submitted_at
      )
    )
    .slice(0, 3);
  const places = ranked(rows, (o) => o.city || o.state || o.country, MOST);

  return (
    <Row>
      <Panel
        title="Largest hospitals"
        sub={partial(rows.length, total)}
        tools={
          <Segments
            label="Measured by"
            options={(Object.keys(MEASURE) as Measure[]).map((value) => ({
              value,
              label: MEASURE[value].label,
            }))}
            value={measure}
            onChange={setMeasure}
          />
        }
      >
        <div className="mc-chart-split">
          <Figures
            items={[
              { label: "patients in all", value: sum(MEASURE.patients.of) },
              { label: "staff in all", value: sum(MEASURE.staff.of) },
              { label: "branches in all", value: sum(MEASURE.branches.of) },
            ]}
          />
          {biggest.length === 0 ? (
            <NoChart>
              None of these hospitals has {label.toLowerCase()} yet.
            </NoChart>
          ) : (
            <RankBars key={measure} items={biggest} format={num} />
          )}
        </div>
      </Panel>

      <Panel
        title="Hospitals"
        tools={
          <Segments
            label="Split by"
            options={[
              { value: "status", label: "Status" },
              { value: "place", label: "City" },
            ]}
            value={view}
            onChange={setView}
          />
        }
      >
        <p className="mc-chart-lead">
          <b>{num(total)}</b> {total === 1 ? "hospital" : "hospitals"} listed
        </p>
        {view === "place" ? (
          <RankBars items={places} />
        ) : (
          <ShareRows
            label="Hospitals by status"
            slices={[
              {
                key: "live",
                label: "Live",
                tone: "main",
                value: rows.filter(
                  (o) => o.is_active && o.status !== "suspended"
                ).length,
              },
              {
                key: "suspended",
                label: "On hold",
                tone: "ink",
                value: rows.filter(
                  (o) => o.is_active && o.status === "suspended"
                ).length,
              },
              {
                key: "off",
                label: "Switched off",
                tone: "none",
                value: rows.filter((o) => !o.is_active).length,
              },
            ]}
          />
        )}
        {view === "status" && newest.length > 0 && (
          <>
            <h3 className={lines.subhead}>Newest here</h3>
            <ul className={lines.mini} aria-label="Newest hospitals">
              {newest.map((o) => (
                <li key={o.id}>
                  <Link href={`/platform/applications/hospital/${o.id}`}>
                    <OrgDot type="hospital" />
                    <span className={lines.who}>
                      <b>{o.name}</b>
                      <small>
                        {o.reviewed_at
                          ? `Approved ${fmtDate(o.reviewed_at)}`
                          : `Applied ${fmtDate(o.submitted_at)}`}
                      </small>
                    </span>
                    <ArrowRight size={17} strokeWidth={1.9} aria-hidden />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Panel>
    </Row>
  );
}
