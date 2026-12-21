"use client";

import { useId, useMemo } from "react";
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import {
  VITAL_METRICS,
  vitalValue,
  type VitalMetric,
  type VitalReading,
} from "../types";

/**
 * One vital over time.
 *
 * Blood pressure draws two lines because it is two measurements. The dashed
 * lines are published clinical reference points, drawn so a number means
 * something to a reader who does not carry the ranges in their head.
 *
 * They are NOT the model's decision boundary. Risk is scored by a trained
 * model with no single cut-off, so a point crossing a line here does not mean
 * the model called it high, and staying under one does not mean it did not.
 */

// Mirrors portal.css's own --c-* tokens rather than reading them live: an
// SVG `stroke` prop here is a plain string handed to recharts, not a DOM
// style, so CSS custom properties don't resolve through it the way they do
// in the contentStyle object below. Was a stale pre-rebrand teal-green
// palette that never got swept when the brand moved to blue — the primary
// line is now the brand color per the chart-colors spec (§21): "Brand data:
// --c-teal, neutral gray for secondary/reference data."
const CHART_COLOURS = {
  primary: "#4662e8",
  secondary: "#8a9aa3",
  heartRate: "#d65f58",
  grid: "#e8eef0",
  axis: "#607582",
  moderate: "#c98a2e",
  critical: "#b94343",
};

interface Threshold {
  value: number;
  label: string;
  tone: string;
  /** Which side is the abnormal one. Anemia is a floor, hypertension a ceiling. */
  direction: "above" | "below";
}

const THRESHOLDS: Partial<Record<VitalMetric, Threshold[]>> = {
  blood_pressure: [
    {
      value: 140,
      label: "140 systolic",
      tone: CHART_COLOURS.moderate,
      direction: "above",
    },
    {
      value: 160,
      label: "160 severe",
      tone: CHART_COLOURS.critical,
      direction: "above",
    },
  ],
  body_temp_f: [
    {
      value: 100.4,
      label: "100.4 \u00B0F fever",
      tone: CHART_COLOURS.moderate,
      direction: "above",
    },
  ],
  heart_rate: [
    {
      value: 120,
      label: "120 bpm",
      tone: CHART_COLOURS.moderate,
      direction: "above",
    },
  ],
  blood_glucose: [
    {
      value: 140,
      label: "140 mg/dL",
      tone: CHART_COLOURS.moderate,
      direction: "above",
    },
    {
      value: 200,
      label: "200 mg/dL",
      tone: CHART_COLOURS.critical,
      direction: "above",
    },
  ],
  hemoglobin: [
    {
      value: 11,
      label: "11 g/dL anaemia",
      tone: CHART_COLOURS.moderate,
      direction: "below",
    },
    {
      value: 16,
      label: "16 g/dL high",
      tone: CHART_COLOURS.moderate,
      direction: "above",
    },
  ],
};

interface Props {
  readings: VitalReading[];
  metric: VitalMetric;
  height?: number;
  /** Overlays heart rate as a third line on the blood pressure chart —
   *  matches the reference platform's own combined Systolic/Diastolic/
   *  Heart Rate view. Only meaningful for `metric: "blood_pressure"`, and
   *  only offered there: heart rate's numeric range (roughly 60–160 bpm) is
   *  close enough to blood pressure's (roughly 80–200 mmHg) to share one
   *  axis without misrepresenting either — temperature, glucose and
   *  haemoglobin are not (single digits to hundreds apart), so combining
   *  every vital onto one axis would just be a graph that lies about scale,
   *  not a real "all vitals" view. */
  showHeartRate?: boolean;
  /** Which lines are actually drawn, for the checkbox row below the chart
   *  to toggle. Defaults to every line visible. */
  visibleLines?: {
    systolic?: boolean;
    diastolic?: boolean;
    heartRate?: boolean;
  };
}

export function VitalsChart({
  readings,
  metric,
  height = 260,
  showHeartRate = false,
  visibleLines,
}: Props) {
  const spec = VITAL_METRICS.find((m) => m.metric === metric);
  const allThresholds = useMemo(() => THRESHOLDS[metric] ?? [], [metric]);
  const combineHeartRate = showHeartRate && metric === "blood_pressure";
  const showSystolic = visibleLines?.systolic ?? true;
  const showDiastolic = visibleLines?.diastolic ?? true;
  const showHeartRateLine = visibleLines?.heartRate ?? true;

  const data = useMemo(() => {
    if (!spec) return [];
    return (
      [...readings]
        // The API returns newest first; a time axis reads oldest to newest.
        .reverse()
        .map((r) => ({
          time: new Date(r.recorded_at).getTime(),
          value: vitalValue(r, spec.field),
          secondary: spec.secondaryField
            ? vitalValue(r, spec.secondaryField)
            : null,
          heartRate: combineHeartRate ? vitalValue(r, "heart_rate") : null,
        }))
        // An event that did not measure this vital is not a zero — dropping
        // the point leaves a gap, which is the honest shape of the data.
        // In combined mode a reading with only a heart rate (no BP that
        // day) still belongs on the chart, so the drop condition widens to
        // "measured nothing shown here" rather than "missing the primary
        // vital alone."
        .filter((d) =>
          combineHeartRate
            ? d.value !== null || d.secondary !== null || d.heartRate !== null
            : d.value !== null
        )
    );
  }, [readings, spec, combineHeartRate]);

  /**
   * The axis is stretched to keep the nearest threshold in view even when
   * every reading sits well clear of it: seeing the margin is clinically
   * useful, and a line silently clipped off the edge would be worse than
   * none. Further thresholds appear only as the data approaches them.
   */
  const { domain, thresholds } = useMemo(() => {
    if (data.length === 0)
      return { domain: [0, 1] as [number, number], thresholds: [] };

    const values = data.flatMap((d) =>
      [d.value, d.secondary, d.heartRate].filter((v): v is number => v !== null)
    );
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);

    const ceilings = allThresholds.filter((t) => t.direction === "above");
    const floors = allThresholds.filter((t) => t.direction === "below");

    const ceiling =
      ceilings.length > 0 ? Math.max(dataMax, ceilings[0].value) : dataMax;
    const floor =
      floors.length > 0 ? Math.min(dataMin, floors[0].value) : dataMin;

    const visible = allThresholds.filter((t) =>
      t.direction === "above" ? t.value <= ceiling + 12 : t.value >= floor - 12
    );

    return {
      // No vital can be below zero, so the axis never goes negative.
      domain: [Math.max(0, Math.floor(floor) - 5), Math.ceil(ceiling) + 8] as [
        number,
        number,
      ],
      thresholds: visible,
    };
  }, [data, allThresholds]);

  // Unique per mount: the inline card and the "expand" modal can both have
  // a VitalsChart on screen at once, and an SVG gradient id is global to
  // the document — a hardcoded id would make the second instance paint
  // with whichever <defs> happened to register last.
  const gradientId = useId();

  if (!spec || data.length === 0) return null;

  const isBloodPressure = Boolean(spec.secondaryField);

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart
        data={data}
        margin={{ top: 8, right: 30, bottom: 4, left: -12 }}
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop
              offset="5%"
              stopColor={CHART_COLOURS.primary}
              stopOpacity={0.25}
            />
            <stop
              offset="95%"
              stopColor={CHART_COLOURS.primary}
              stopOpacity={0}
            />
          </linearGradient>
        </defs>
        <CartesianGrid
          stroke={CHART_COLOURS.grid}
          strokeDasharray="3 6"
          vertical={false}
        />
        <XAxis
          dataKey="time"
          type="number"
          domain={["dataMin", "dataMax"]}
          scale="time"
          padding={{ left: 8, right: 8 }}
          tickFormatter={(t) =>
            new Date(t).toLocaleDateString([], {
              day: "numeric",
              month: "short",
            })
          }
          stroke={CHART_COLOURS.axis}
          tick={{ fontSize: 11 }}
          tickLine={false}
          tickCount={5}
        />
        <YAxis
          stroke={CHART_COLOURS.axis}
          tick={{ fontSize: 11 }}
          tickLine={false}
          axisLine={false}
          domain={domain}
          tickCount={5}
          tickFormatter={(v) => String(Math.round(Number(v)))}
        />
        <Tooltip
          labelFormatter={(t) => new Date(Number(t)).toLocaleString()}
          formatter={(value, name) => [
            `${Number(value).toFixed(1)} ${name === "Heart Rate" ? "bpm" : spec.unit}`,
            String(name),
          ]}
          contentStyle={{
            borderRadius: 12,
            border: "1px solid var(--c-border-soft)",
            boxShadow: "0 8px 24px rgba(23, 59, 77, 0.12)",
            fontSize: 12.5,
            padding: "8px 12px",
          }}
          labelStyle={{
            color: CHART_COLOURS.axis,
            fontSize: 11.5,
            marginBottom: 4,
          }}
          itemStyle={{ padding: "1px 0" }}
          cursor={{ stroke: CHART_COLOURS.grid, strokeWidth: 1 }}
        />

        {thresholds.map((t) => (
          <ReferenceLine
            key={t.value}
            y={t.value}
            stroke={t.tone}
            strokeDasharray="4 4"
            label={{
              value: t.label,
              position: "right",
              fontSize: 10,
              fill: t.tone,
            }}
          />
        ))}

        {(!isBloodPressure || showSystolic) && (
          <Area
            type="monotone"
            dataKey="value"
            stroke="none"
            fill={`url(#${gradientId})`}
            connectNulls={false}
            isAnimationActive={false}
            legendType="none"
            tooltipType="none"
          />
        )}
        {(!isBloodPressure || showSystolic) && (
          <Line
            type="monotone"
            dataKey="value"
            name={isBloodPressure ? "Systolic" : spec.label}
            stroke={CHART_COLOURS.primary}
            strokeWidth={2.5}
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
            connectNulls={false}
            isAnimationActive={false}
          />
        )}
        {isBloodPressure && showDiastolic && (
          <Line
            type="monotone"
            dataKey="secondary"
            name="Diastolic"
            stroke={CHART_COLOURS.secondary}
            strokeWidth={2.5}
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
            connectNulls={false}
            isAnimationActive={false}
          />
        )}
        {combineHeartRate && showHeartRateLine && (
          <Line
            type="monotone"
            dataKey="heartRate"
            name="Heart Rate"
            stroke={CHART_COLOURS.heartRate}
            strokeWidth={2.5}
            strokeLinecap="round"
            dot={false}
            activeDot={{ r: 5, strokeWidth: 2, stroke: "#fff" }}
            connectNulls={false}
            isAnimationActive={false}
          />
        )}
        {(isBloodPressure || combineHeartRate) && (
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            iconType="plainline"
            iconSize={16}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}
