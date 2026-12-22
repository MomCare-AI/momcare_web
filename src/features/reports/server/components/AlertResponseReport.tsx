"use client";

import { useState } from "react";
import {
  BellRing,
  CheckCheck,
  CircleDot,
  Timer,
  TrendingUp,
} from "lucide-react";

import {
  NoFigures,
  Panel,
  Tile,
  Tiles,
} from "@/features/reports/components/Panel";
import { RowBars, type RowBar } from "@/features/reports/components/RowBars";
import type { AxisSeries } from "@/shared/ui/charts";
import { SelectField } from "@/shared/ui/SelectField";
import { Switch } from "@/shared/ui/Switch";

import type {
  AlertResponseReport as Report,
  AlertResponseRow,
  GroupBy,
} from "../types";
import { GROUPS, countText, minutesText } from "../words";
import { Explained, NUM, Notes, ReportLine } from "./ReportParts";
import s from "./serverReports.module.css";

const DEFINITION_NAMES: Record<string, string> = {
  cohort: "Which alerts",
  clock: "When the clock starts",
  time_to_acknowledge: "Time to acknowledge",
  time_to_resolve: "Time to resolve",
  clinician: "Who is named",
};

type Measure = "alerts" | "acknowledge" | "resolve";
const MEASURES: { value: Measure; label: string }[] = [
  { value: "alerts", label: "Alerts" },
  { value: "acknowledge", label: "Time to acknowledge" },
  { value: "resolve", label: "Time to resolve" },
];
const SERIES: Record<Measure, AxisSeries[]> = {
  alerts: [
    { key: "clinician", label: "Resolved by a clinician", tone: "main" },
    { key: "recovery", label: "Recovered", tone: "lime" },
    { key: "open", label: "Still open", tone: "ink" },
  ],
  acknowledge: [
    { key: "median", label: "Median", tone: "main" },
    { key: "p90", label: "Up to 90% of alerts", tone: "soft" },
  ],
  resolve: [
    { key: "median", label: "Median", tone: "main" },
    { key: "p90", label: "Up to 90% of alerts", tone: "soft" },
  ],
};

type Group = Report["groups"][number];

/** One group's bar for the chosen measure. A time nobody measured is said, never drawn as 0. */
function rowOf(g: Group, measure: Measure): RowBar {
  const row = { key: g.key ?? "none", name: g.label };
  if (measure === "alerts") {
    return {
      ...row,
      value: g.alerts,
      parts: [
        { key: "clinician", value: g.resolved_by_clinician },
        { key: "recovery", value: g.resolved_by_recovery },
        { key: "open", value: g.still_open },
      ],
    };
  }
  const time =
    measure === "acknowledge" ? g.time_to_acknowledge : g.time_to_resolve;
  const { median_minutes: median, p90_minutes: p90 } = time;
  if (median === null) {
    return {
      ...row,
      parts: [],
      value: "—",
      none:
        measure === "acknowledge"
          ? "Nothing acknowledged"
          : "Nothing resolved by a clinician",
    };
  }
  return {
    ...row,
    value: minutesText(median),
    parts: [
      { key: "median", value: median },
      ...(p90 !== null && p90 > median
        ? [{ key: "p90", value: p90 - median }]
        : []),
    ],
  };
}

export function AlertResponseReport({
  report,
  groupBy,
  onGroupBy,
  loading,
}: {
  report: Report;
  groupBy: GroupBy;
  onGroupBy: (g: GroupBy) => void;
  /** The groups on show are still the last ones asked for. */
  loading?: boolean;
}) {
  const t = report.totals;
  const [measure, setMeasure] = useState<Measure>("alerts");
  const icon = { size: 21, strokeWidth: 1.9 } as const;
  return (
    <>
      <ReportLine
        period={report.period}
        generatedAt={report.generated_at}
        scope={report.scope}
      />

      <Tiles>
        <Tile
          filled
          icon={<BellRing {...icon} />}
          label="Alerts raised"
          value={countText(t.alerts)}
        />
        <Tile
          icon={<Timer {...icon} />}
          tone="ink"
          label="Median time to acknowledge"
          value={minutesText(t.time_to_acknowledge.median_minutes)}
          note={`90% within ${minutesText(t.time_to_acknowledge.p90_minutes)}`}
        />
        <Tile
          icon={<CheckCheck {...icon} />}
          tone="lime"
          label="Median time to resolve"
          value={minutesText(t.time_to_resolve.median_minutes)}
          note="Resolved by a clinician only"
        />
        <Tile
          icon={<CircleDot {...icon} />}
          tone="soft"
          label="Still open"
          value={countText(t.still_open)}
        />
        <Tile
          icon={<TrendingUp {...icon} />}
          tone="green"
          label="Reached tier 3"
          value={countText(t.reached_tier_3)}
        />
      </Tiles>

      <Panel
        title="By group"
        className={s.wide}
        controls={
          <>
            <Switch
              label="What is compared"
              value={measure}
              options={MEASURES}
              onChange={setMeasure}
            />
            <SelectField
              className={`mc-input ${s.pick}`}
              aria-label="Group by"
              value={groupBy}
              onChange={(e) => onGroupBy(e.target.value as GroupBy)}
            >
              {GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </SelectField>
          </>
        }
      >
        {report.groups.length === 0 ? (
          <NoFigures>No alerts were raised in this period.</NoFigures>
        ) : (
          <div className={s.groups} aria-busy={loading || undefined}>
            <RowBars
              key={measure}
              label={`${MEASURES.find((m) => m.value === measure)?.label} by group`}
              xLabel={measure === "alerts" ? "Alerts" : "Minutes"}
              series={SERIES[measure]}
              rows={report.groups.map((g) => rowOf(g, measure))}
            />
            <GroupTable groups={report.groups} />
          </div>
        )}
      </Panel>

      <Panel title="How to read this">
        <Explained
          items={Object.entries(report.definitions).map(([k, v]) => [
            DEFINITION_NAMES[k] ?? k.replace(/_/g, " "),
            v,
          ])}
        />
      </Panel>

      <Notes notes={report.notes} />
    </>
  );
}

function GroupTable({ groups }: { groups: Group[] }) {
  return (
    <div className={s.full}>
      <div className="mc-dtable-wrap">
        <table className="mc-dtable" aria-label="Alert response by group">
          <thead>
            <tr>
              <th>Group</th>
              <th style={NUM}>Alerts</th>
              <th style={NUM}>Acknowledged</th>
              <th style={NUM}>Median ack.</th>
              <th style={NUM}>90% ack. within</th>
              <th style={NUM}>Resolved by clinician</th>
              <th style={NUM}>Median resolve</th>
              <th style={NUM}>Recovered</th>
              <th style={NUM}>Still open</th>
              <th style={NUM}>Tier 3</th>
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.key ?? "none"}>
                <td className="mc-dtable-primary">{g.label}</td>
                <Cells row={g} />
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Cells({ row }: { row: AlertResponseRow }) {
  return (
    <>
      <td style={NUM}>{row.alerts}</td>
      <td style={NUM}>{row.acknowledged}</td>
      <td style={NUM}>{minutesText(row.time_to_acknowledge.median_minutes)}</td>
      <td style={NUM}>{minutesText(row.time_to_acknowledge.p90_minutes)}</td>
      <td style={NUM}>{row.resolved_by_clinician}</td>
      <td style={NUM}>{minutesText(row.time_to_resolve.median_minutes)}</td>
      <td style={NUM}>{row.resolved_by_recovery}</td>
      <td style={NUM}>{row.still_open}</td>
      <td style={NUM}>{row.reached_tier_3}</td>
    </>
  );
}
