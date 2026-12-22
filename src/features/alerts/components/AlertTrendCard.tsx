"use client";

import { useState } from "react";

import { AxisBars } from "@/shared/ui/charts";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";
import { useAlertTrend } from "../hooks/useAlerts";
import {
  ALERT_SERIES,
  alertDays,
  raisedWithin,
  shortTime,
  typicalAnswer,
} from "../trend";

const RANGES = [
  { value: "7", label: "7 days" },
  { value: "14", label: "14 days" },
  { value: "30", label: "30 days" },
];

/** How many alerts came in each day, how many are answered, and how fast. */
export function AlertTrendCard({ assignedToMe }: { assignedToMe: boolean }) {
  const [range, setRange] = useState("14");
  const days = Number(range);
  const trend = useAlertTrend(assignedToMe);
  const raised = raisedWithin(trend.data?.alerts ?? [], days);
  const answered = raised.filter((a) => a.status !== "open").length;
  const typical = typicalAnswer(raised);

  return (
    <section className="mc-chart mc-chart-trend" aria-label="Alerts per day">
      <div className="mc-chart-head">
        <h2 className="mc-chart-title">Alerts per day</h2>
        <Switch
          label="Time range"
          options={RANGES}
          value={range}
          onChange={setRange}
        />
      </div>
      {trend.isPending ? (
        <Loader size="sm" kind="pulse" label="Loading alerts" />
      ) : trend.isError ? (
        <p className="mc-chart-empty">
          Alerts could not be loaded. This is not confirmation that there were
          none.
        </p>
      ) : (
        <>
          <ul className="mc-figs mc-figs-row">
            <li>
              <b className="mc-kpi-number">{raised.length}</b>
              <span>raised</span>
            </li>
            <li>
              <b className="mc-kpi-number">{answered}</b>
              <span>answered</span>
            </li>
            <li>
              <b className="mc-kpi-number">
                {typical === null ? "—" : shortTime(typical)}
              </b>
              <span>typical answer time</span>
            </li>
          </ul>
          <AxisBars
            key={range}
            label={`Alerts raised per day, last ${days} days`}
            bars={alertDays(raised, days)}
            series={ALERT_SERIES}
            yLabel="Alerts raised"
            height={168}
          />
          {!trend.data.complete && (
            <p className="mc-chart-note">
              There are too many alerts to count them all here, so older days
              may be higher.
            </p>
          )}
        </>
      )}
    </section>
  );
}
