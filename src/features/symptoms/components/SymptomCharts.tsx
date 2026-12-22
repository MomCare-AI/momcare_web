"use client";

import { useState } from "react";

import {
  DAY_RANGES,
  dayBars,
  ranked,
  within,
} from "@/features/daily-work/days";
import { Figures, Panel, Split } from "@/features/daily-work/parts";
import { AxisBars, RankBars } from "@/shared/ui/charts";
import { Switch } from "@/shared/ui/Switch";

import type { SymptomReport } from "../types";
import { SEVERITY_LABEL } from "../words";

const at = (r: SymptomReport) => r.reported_at;
/** Signs shown before the rest are left to the list. */
const SIGNS = 6;

/** When reports came in and what they were about, from the reports on the page. */
export function SymptomCharts({
  reports,
  note,
}: {
  reports: SymptomReport[];
  /** Said when the page holds only part of the reports. */
  note?: string;
}) {
  const [range, setRange] = useState("14");
  const days = Number(range);
  const rows = within(reports, days, at);
  const count = (severity: string) =>
    rows.filter((r) => r.severity === severity).length;
  const signs = ranked(
    rows.flatMap((r) => r.signs),
    (x) => x.code,
    (x) => x.label_en
  );

  return (
    <Split>
      <Panel
        title="Reports by day"
        note={note}
        aside={
          <Switch
            label="Time range"
            options={DAY_RANGES}
            value={range}
            onChange={setRange}
          />
        }
      >
        <Figures
          items={[
            { label: `In ${range} days`, value: rows.length },
            {
              label: SEVERITY_LABEL.emergency,
              value: count("emergency"),
              tone: count("emergency") > 0 ? "high" : undefined,
            },
            {
              label: SEVERITY_LABEL.urgent,
              value: count("urgent"),
              tone: count("urgent") > 0 ? "medium" : undefined,
            },
            {
              label: "With no reading",
              value: rows.filter((r) => !r.vitals_snapshot).length,
            },
          ]}
        />
        <AxisBars
          key={range}
          label={`Symptom reports per day, last ${range} days`}
          yLabel="Reports"
          height={186}
          bars={dayBars(rows, {
            days,
            at,
            keys: ["none", "urgent", "emergency"],
            keyOf: (r) => r.severity,
            title: "Reports",
          })}
          series={[
            { key: "emergency", label: SEVERITY_LABEL.emergency, tone: "high" },
            { key: "urgent", label: SEVERITY_LABEL.urgent, tone: "medium" },
            { key: "none", label: SEVERITY_LABEL.none, tone: "main" },
          ]}
        />
      </Panel>
      <Panel title="Signs they report" note={`In the last ${range} days`}>
        {signs.length === 0 ? (
          <p className="mc-hint">No danger sign was reported in this time.</p>
        ) : (
          <RankBars
            // One colour for every sign: the length is the count, and a lime
            // first bar read as a different kind of sign.
            items={signs
              .slice(0, SIGNS)
              .map((x) => ({ ...x, tone: "main" as const }))}
          />
        )}
      </Panel>
    </Split>
  );
}
