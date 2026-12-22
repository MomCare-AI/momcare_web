"use client";

import { useMemo } from "react";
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
 * Vitals over time: one vital, blood pressure as its two numbers (with heart
 * rate beside it if asked), or every vital at once on one chart ("all").
 *
 * The dashed lines are published clinical reference points, drawn so a
 * number means something to a reader who does not carry the ranges in their
 * head. They are NOT the model's decision boundary: risk is scored by a
 * trained model with no single cut-off, so a point crossing a line here does
 * not mean the model called it high, and staying under one does not mean it
 * did not.
 */

/** Every line the charts can draw, one per vital (blood pressure is two). */
export type SeriesKey =
  | "systolic"
  | "diastolic"
  | "heart_rate"
  | "body_temp_f"
  | "blood_glucose"
  | "spo2"
  | "hemoglobin"
  | "respiratory_rate"
  | "stress_score"
  | "phys_activity_score";

/**
 * One colour per vital, the same in every chart, tooltip and legend.
 *
 * Systolic blue, diastolic orange and heart rate black, as the owner's
 * reference does; the rest each a clearly different hue. In this order the
 * set passes the data-viz palette check for neighbouring series (colour-blind
 * separation and normal-vision separation); heart rate is black on purpose,
 * so it sits outside the check's colour band. The dashed reference lines use
 * the risk tones and are thinner and dashed, so no series is read as one.
 * SVG stroke props take plain strings, not CSS custom properties, which is
 * why these are hex.
 */
export const VITAL_COLOURS: Record<SeriesKey, string> = {
  systolic: "#0358FF",
  diastolic: "#F96A2E",
  heart_rate: "#040A0A",
  body_temp_f: "#D6338A",
  blood_glucose: "#2E9E3E",
  spo2: "#0095A8",
  hemoglobin: "#E5302F",
  respiratory_rate: "#7B4DE0",
  stress_score: "#A0662A",
  phys_activity_score: "#5B6CC8",
};

export interface VitalSeries {
  key: SeriesKey;
  label: string;
  unit: string;
  colour: string;
  /** Sits on the same 60 to 200 scale as blood pressure, so "All vitals"
   *  draws it at first. The small-scale ones (haemoglobin about 11, scores
   *  out of 10) would lie flat along the bottom; they start unticked. */
  sharesScale: boolean;
  read: (r: VitalReading) => number | null;
}

const asNumber = (raw: string | null | undefined): number | null => {
  if (raw === null || raw === undefined || raw === "") return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
};

const field =
  (name: Parameters<typeof vitalValue>[1]) =>
  (r: VitalReading): number | null =>
    vitalValue(r, name);

const SERIES_SPECS: Omit<VitalSeries, "colour">[] = [
  {
    key: "systolic",
    label: "Systolic",
    unit: "mmHg",
    sharesScale: true,
    read: field("systolic_bp"),
  },
  {
    key: "diastolic",
    label: "Diastolic",
    unit: "mmHg",
    sharesScale: true,
    read: field("diastolic_bp"),
  },
  {
    key: "heart_rate",
    label: "Heart rate",
    unit: "bpm",
    sharesScale: true,
    read: field("heart_rate"),
  },
  {
    key: "body_temp_f",
    label: "Temperature",
    unit: "\u00B0F",
    sharesScale: true,
    read: field("body_temp_f"),
  },
  {
    key: "blood_glucose",
    label: "Blood glucose",
    unit: "mg/dL",
    sharesScale: true,
    read: field("blood_glucose"),
  },
  {
    key: "spo2",
    label: "Oxygen",
    unit: "%",
    sharesScale: true,
    read: (r) => asNumber(r.spo2),
  },
  {
    key: "hemoglobin",
    label: "Hemoglobin",
    unit: "g/dL",
    sharesScale: false,
    read: field("hemoglobin"),
  },
  {
    key: "respiratory_rate",
    label: "Breathing",
    unit: "/min",
    sharesScale: false,
    read: (r) => asNumber(r.respiratory_rate),
  },
  {
    key: "stress_score",
    label: "Stress score",
    unit: "/10",
    sharesScale: false,
    read: field("stress_score"),
  },
  {
    key: "phys_activity_score",
    label: "Physical activity",
    unit: "/10",
    sharesScale: false,
    read: field("phys_activity_score"),
  },
];

/** In legend order, which is also the order the palette was checked in. */
export const VITAL_SERIES: VitalSeries[] = SERIES_SPECS.map((s) => ({
  ...s,
  colour: VITAL_COLOURS[s.key],
}));

const seriesOf = (key: SeriesKey) => VITAL_SERIES.find((s) => s.key === key)!;

/** The lines a chart of this vital draws, before any are switched off. */
export function seriesFor(
  metric: VitalMetric | "all",
  withHeartRate = false
): VitalSeries[] {
  if (metric === "all") return VITAL_SERIES;
  if (metric === "blood_pressure")
    return [
      seriesOf("systolic"),
      seriesOf("diastolic"),
      ...(withHeartRate ? [seriesOf("heart_rate")] : []),
    ];
  return [seriesOf(metric as SeriesKey)];
}

// Greys from the portal's ink scale, and the vivid chart orange and red for
// the dashed reference lines (their names a darker step of the same hue, so
// they can be read on white).
const GRID = "#e6ebeb";
const AXIS = "#5d6969";
const MODERATE = { line: "#FF8A00", text: "#9A5300" };
const CRITICAL = { line: "#F2364A", text: "#A8182A" };

interface Threshold {
  value: number;
  label: string;
  tone: { line: string; text: string };
  /** Which side is the abnormal one. Anemia is a floor, hypertension a ceiling. */
  direction: "above" | "below";
}

const THRESHOLDS: Partial<Record<VitalMetric, Threshold[]>> = {
  blood_pressure: [
    { value: 140, label: "140 systolic", tone: MODERATE, direction: "above" },
    { value: 160, label: "160 severe", tone: CRITICAL, direction: "above" },
  ],
  body_temp_f: [
    {
      value: 100.4,
      label: "100.4 \u00B0F fever",
      tone: MODERATE,
      direction: "above",
    },
  ],
  heart_rate: [
    { value: 120, label: "120 bpm", tone: MODERATE, direction: "above" },
  ],
  blood_glucose: [
    { value: 140, label: "140 mg/dL", tone: MODERATE, direction: "above" },
    { value: 200, label: "200 mg/dL", tone: CRITICAL, direction: "above" },
  ],
  hemoglobin: [
    { value: 11, label: "11 g/dL anaemia", tone: MODERATE, direction: "below" },
    { value: 16, label: "16 g/dL high", tone: MODERATE, direction: "above" },
  ],
};

/** More points than this and the dots would crowd; the line alone reads. */
const MOST_DOTS = 60;

type Row = { time: number } & Partial<Record<SeriesKey, number | null>>;

interface Props {
  readings: VitalReading[];
  /** One vital, or "all" for every vital on one chart. */
  metric: VitalMetric | "all";
  height?: number;
  /** Adds heart rate to the blood pressure chart: its 60 to 160 bpm sits on
   *  the same scale as blood pressure, so the two share one axis honestly. */
  showHeartRate?: boolean;
  /** Lines switched off by the page's tick boxes. Every line is drawn when
   *  this leaves it out. */
  visible?: Partial<Record<SeriesKey, boolean>>;
  /** The chart's own legend. Off where the page shows tick boxes instead. */
  legend?: boolean;
}

export function VitalsChart({
  readings,
  metric,
  height = 260,
  showHeartRate = false,
  visible,
  legend = true,
}: Props) {
  const compact = height < 220;
  const all = metric === "all";
  const spec =
    metric === "all" ? null : VITAL_METRICS.find((m) => m.metric === metric);
  const allThresholds = useMemo(
    () => (metric === "all" ? [] : (THRESHOLDS[metric] ?? [])),
    [metric]
  );

  const drawn = useMemo(
    () =>
      seriesFor(metric, showHeartRate).filter((s) => visible?.[s.key] ?? true),
    [metric, showHeartRate, visible]
  );

  const data = useMemo(
    () =>
      [...readings]
        // The API returns newest first; a time axis reads oldest to newest.
        .reverse()
        .map((r) => {
          const row: Row = { time: new Date(r.recorded_at).getTime() };
          for (const s of drawn) row[s.key] = s.read(r);
          return row;
        })
        // A reading that measured none of these lines is not a zero: it is
        // left out, never drawn as a point.
        .filter((row) => drawn.some((s) => row[s.key] != null)),
    [readings, drawn]
  );

  /**
   * The axis is stretched to keep the nearest threshold in view even when
   * every reading sits well clear of it: seeing the margin is clinically
   * useful, and a line silently clipped off the edge would be worse than
   * none. Further thresholds appear only as the data approaches them.
   */
  const { domain, thresholds } = useMemo(() => {
    const values = data.flatMap((row) =>
      drawn
        .map((s) => row[s.key])
        .filter((v): v is number => v !== null && v !== undefined)
    );
    if (values.length === 0)
      return { domain: [0, 1] as [number, number], thresholds: [] };
    const dataMin = Math.min(...values);
    const dataMax = Math.max(...values);

    const ceilings = allThresholds.filter((t) => t.direction === "above");
    const floors = allThresholds.filter((t) => t.direction === "below");
    const ceiling =
      ceilings.length > 0 ? Math.max(dataMax, ceilings[0].value) : dataMax;
    const floor =
      floors.length > 0 ? Math.min(dataMin, floors[0].value) : dataMin;
    const visibleLines = allThresholds.filter((t) =>
      t.direction === "above" ? t.value <= ceiling + 12 : t.value >= floor - 12
    );
    return {
      // No vital can be below zero, so the axis never goes negative.
      domain: [Math.max(0, Math.floor(floor) - 5), Math.ceil(ceiling) + 8] as [
        number,
        number,
      ],
      thresholds: visibleLines,
    };
  }, [data, drawn, allThresholds]);

  if ((!spec && !all) || data.length === 0 || drawn.length === 0) return null;

  // A soft fill under the lead line only: never under every line of "all".
  const lead = all ? null : drawn[0];
  const dots = data.length <= MOST_DOTS;
  const tickSize = compact ? 12 : 13;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart
        data={data}
        margin={{ top: 8, right: compact ? 12 : 30, bottom: 4, left: -12 }}
      >
        <CartesianGrid stroke={GRID} strokeDasharray="3 6" vertical={false} />
        <XAxis
          dataKey="time"
          type="number"
          domain={["dataMin", "dataMax"]}
          scale="time"
          padding={{ left: 8, right: 8 }}
          tickFormatter={(t) =>
            new Date(t).toLocaleDateString("en-GB", {
              day: "numeric",
              month: "short",
            })
          }
          stroke={GRID}
          tick={{ fontSize: tickSize, fill: AXIS }}
          tickLine={false}
          tickCount={compact ? 4 : 6}
        />
        <YAxis
          stroke={GRID}
          tick={{ fontSize: tickSize, fill: AXIS }}
          tickLine={false}
          axisLine={false}
          domain={domain}
          tickCount={5}
          tickFormatter={(v) => String(Math.round(Number(v)))}
        />
        <Tooltip
          cursor={{ stroke: AXIS, strokeWidth: 1, strokeDasharray: "3 3" }}
          content={({ active, payload }) =>
            active && payload && payload.length > 0 ? (
              <ChartTip row={payload[0].payload as Row} series={drawn} />
            ) : null
          }
        />

        {thresholds.map((t) => (
          <ReferenceLine
            key={t.value}
            y={t.value}
            stroke={t.tone.line}
            strokeWidth={1.25}
            strokeDasharray="5 5"
            label={{
              value: t.label,
              // A small chart has no room beside the plot: the name sits
              // just above its line instead, so it is never cut off.
              position: compact ? "insideTopRight" : "right",
              fontSize: compact ? 11 : 11.5,
              fill: t.tone.text,
            }}
          />
        ))}

        {lead && (
          <Area
            type="monotone"
            dataKey={lead.key}
            stroke="none"
            fill={lead.colour}
            fillOpacity={0.07}
            connectNulls
            isAnimationActive={false}
            legendType="none"
            tooltipType="none"
          />
        )}
        {drawn.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.label}
            stroke={s.colour}
            strokeWidth={compact ? 2 : 2.5}
            strokeLinecap="round"
            dot={
              dots
                ? {
                    r: compact ? 2.5 : 3.5,
                    fill: s.colour,
                    stroke: "#fff",
                    strokeWidth: 1.5,
                  }
                : false
            }
            activeDot={{
              r: 5.5,
              fill: s.colour,
              stroke: "#fff",
              strokeWidth: 2,
            }}
            // A line joins this vital's own readings, as its own chart does;
            // it never starts before the first or runs past the last, and a
            // value is never made up. Each real reading has its dot.
            connectNulls
            isAnimationActive={false}
          />
        ))}
        {legend && drawn.length > 1 && (
          <Legend
            wrapperStyle={{ fontSize: compact ? 12 : 13.5, color: "#040a0a" }}
            iconType="plainline"
            iconSize={16}
          />
        )}
      </ComposedChart>
    </ResponsiveContainer>
  );
}

const when = (time: number) =>
  new Date(time).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });

/** The reading under the pointer: each line's value with its unit, beside a
 *  dot in the line's colour. A line with no value at that reading says so. */
function ChartTip({ row, series }: { row: Row; series: VitalSeries[] }) {
  return (
    <div
      style={{
        minWidth: 170,
        padding: "10px 12px",
        borderRadius: 12,
        border: "1px solid #e6ebeb",
        background: "#fff",
        boxShadow:
          "0 2px 6px rgba(4, 10, 10, 0.05), 0 18px 44px -10px rgba(4, 10, 10, 0.18)",
        fontSize: 13,
        color: "#040a0a",
      }}
    >
      <div style={{ marginBottom: 6, color: AXIS, fontSize: 12.5 }}>
        {when(row.time)}
      </div>
      {series.map((s) => {
        const value = row[s.key];
        return (
          <div
            key={s.key}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "2px 0",
            }}
          >
            <span
              aria-hidden
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: s.colour,
                flex: "none",
              }}
            />
            {/* The dot carries the colour; the words stay ink, because
                orange or teal text on white is too faint to read. */}
            <span style={{ fontWeight: 500 }}>{s.label}</span>
            <b
              style={{
                marginLeft: "auto",
                paddingLeft: 12,
                fontWeight: 600,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {value === null || value === undefined
                ? "No reading"
                : `${value} ${s.unit}`}
            </b>
          </div>
        );
      })}
    </div>
  );
}
