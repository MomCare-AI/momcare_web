"use client";

import { useState } from "react";

import { AxisBars, RankBars } from "@/shared/ui/charts";

import { fmtDate } from "../../components/format";
import { dayLabel, daysBetween, thinLabels } from "../../ui/chartData";
import { NoChart, Panel, Segments } from "../../ui/parts";
import type { AiGroup, AiUsage } from "../types";
import { GROUPS, ms, num, usd } from "../words";

type Metric = "calls" | "tokens" | "cost" | "speed";

const METRICS: { value: Metric; label: string }[] = [
  { value: "calls", label: "Calls" },
  { value: "tokens", label: "Tokens" },
  { value: "cost", label: "Cost" },
  { value: "speed", label: "Speed" },
];

const SERIES = {
  calls: [
    { key: "ok", label: "Answered", tone: "main" },
    { key: "failed", label: "Failed", tone: "ink" },
  ],
  tokens: [
    { key: "in", label: "Sent", tone: "main" },
    { key: "out", label: "Written by the AI", tone: "lime" },
  ],
  cost: [{ key: "cost", label: "Reported cost", tone: "main" }],
  speed: [{ key: "ms", label: "Typical time", tone: "main" }],
} as const;

const partsOf = (metric: Metric, g: AiGroup | undefined, cents: boolean) => {
  switch (metric) {
    case "calls":
      return [
        { key: "ok", value: g ? g.calls - g.failures : 0 },
        { key: "failed", value: g?.failures ?? 0 },
      ];
    case "tokens":
      return [
        { key: "in", value: g?.prompt_tokens ?? 0 },
        { key: "out", value: g?.completion_tokens ?? 0 },
      ];
    case "cost": {
      const cost = Number(g?.cost_usd ?? 0) * (cents ? 100 : 1);
      return [{ key: "cost", value: Math.round(cost * 100) / 100 }];
    }
    case "speed":
      return [{ key: "ms", value: g?.latency_ms_p50 ?? 0 }];
  }
};

const valueOf = (metric: Metric, g: AiGroup) =>
  metric === "calls"
    ? g.calls
    : metric === "tokens"
      ? g.total_tokens
      : metric === "cost"
        ? Number(g.cost_usd ?? 0)
        : (g.latency_ms_p50 ?? 0);

const format = (metric: Metric) => (v: number) =>
  metric === "cost" ? usd(String(v)) : metric === "speed" ? ms(v) : num(v);

/** The same figures as the table under it, drawn: one measure at a time. */
export function AiUsageChart({ data }: { data: AiUsage }) {
  const [metric, setMetric] = useState<Metric>("calls");
  const by = GROUPS.find((g) => g.value === data.group_by)!;
  const nothing = data.groups.every((g) => valueOf(metric, g) === 0);
  // Below US$ 10 the axis counts cents, so a small day is still a bar.
  const cents = !data.groups.some((g) => Number(g.cost_usd ?? 0) >= 10);
  const unit = {
    calls: "Calls",
    tokens: "Tokens",
    cost: cents ? "US cents" : "US dollars",
    speed: "Milliseconds",
  }[metric];

  const byDay = new Map(data.groups.map((g) => [g.key ?? "", g]));
  // A day with no calls is a real zero. A very long period shows only the days with calls.
  const days =
    daysBetween(data.period.from, data.period.to) ??
    data.groups.map((g) => g.key ?? "");

  return (
    <Panel
      title={`AI use by ${by.label.toLowerCase()}`}
      sub={`${fmtDate(data.period.from)} to ${fmtDate(data.period.to)}, UTC days`}
      tools={
        <Segments
          label="Measure"
          options={METRICS}
          value={metric}
          onChange={setMetric}
        />
      }
    >
      {nothing ? (
        <NoChart>
          {metric === "cost"
            ? "The provider reported no cost for these calls."
            : "Nothing was recorded for these filters."}
        </NoChart>
      ) : data.group_by === "day" ? (
        <AxisBars
          key={metric}
          label={`${unit} each day`}
          yLabel={unit}
          height={230}
          series={[...SERIES[metric]]}
          bars={thinLabels(
            days.map((day) => ({
              key: day,
              label: dayLabel(day),
              title: fmtDate(day),
              parts: partsOf(metric, byDay.get(day), cents),
            })),
            7
          )}
        />
      ) : (
        <div role="group" aria-label={`${unit}, highest first`}>
          <RankBars
            key={metric}
            items={[...data.groups]
              .sort((a, b) => valueOf(metric, b) - valueOf(metric, a))
              .slice(0, 8)
              .filter((g) => valueOf(metric, g) > 0)
              .map((g) => ({
                key: g.key ?? "platform",
                label: g.label,
                value: valueOf(metric, g),
              }))}
            format={format(metric)}
          />
        </div>
      )}
    </Panel>
  );
}
