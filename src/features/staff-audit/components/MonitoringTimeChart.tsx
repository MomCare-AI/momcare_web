"use client";

import { useState } from "react";

import {
  Figure,
  Figures,
  NoFigures,
  Panel,
} from "@/features/reports/components/Panel";
import { formatDuration } from "@/shared/lib/duration";
import { AxisBars } from "@/shared/ui/charts";
import { Switch } from "@/shared/ui/Switch";

import { bucketsFor, timeBars, type Bucket } from "../buckets";
import type { StaffAuditReport } from "../types";

const NAMES: Record<Bucket, { option: string; axis: string }> = {
  day: { option: "By day", axis: "Day" },
  week: { option: "By week", axis: "Week, from its Monday" },
  month: { option: "By month", axis: "Month" },
};

/** The time a member of staff spent monitoring, over the report's period. */
export function MonitoringTimeChart({
  report,
  periodDays,
}: {
  report: StaffAuditReport;
  /** The period's real length, for the daily average. */
  periodDays: number;
}) {
  const { total_seconds: total, distribution } = report.monitoring_time;
  const choices = bucketsFor(periodDays);
  const [picked, setPicked] = useState<Bucket | null>(null);
  const bucket = picked && choices.includes(picked) ? picked : choices[0];
  const { bars, unit } = timeBars(distribution, report.period, bucket);
  const worked = distribution.filter((p) => p.seconds > 0).length;

  return (
    <Panel
      title="Monitoring time"
      controls={
        choices.length > 1 && (
          <Switch
            label="Gather the days"
            value={bucket}
            options={choices.map((b) => ({ value: b, label: NAMES[b].option }))}
            onChange={setPicked}
          />
        )
      }
    >
      <Figures>
        <Figure label="In this period" value={formatDuration(total)} />
        <Figure
          label="Avg daily monitoring"
          value={formatDuration(total / periodDays)}
        />
        <Figure label="Days with monitoring" value={worked} />
      </Figures>
      {distribution.length === 0 ? (
        <NoFigures>No monitoring sessions logged in this period.</NoFigures>
      ) : (
        <AxisBars
          key={bucket}
          label={`Monitoring time, ${NAMES[bucket].option.toLowerCase()}`}
          yLabel={unit}
          xLabel={NAMES[bucket].axis}
          bars={bars}
          series={[{ key: "time", label: unit, tone: "main" }]}
          height={236}
        />
      )}
    </Panel>
  );
}
