"use client";

import { useReadingStatistics } from "@/features/monitoring/hooks/useMonitoring";
import type { ReadingPeriod } from "@/features/monitoring/api";
import { VITAL_COLOURS } from "@/features/monitoring/components/VitalsChart";
import {
  READING_STATS_SOURCE,
  VITAL_METRICS,
  type VitalMetric,
} from "@/features/monitoring/types";
import s from "./categories.module.css";

/**
 * The average of the selected vital over the chosen range, with the share of
 * readings that fell in each clinical band — a coloured bar plus a legend
 * giving each band's percentage and the rule that defines it.
 *
 * Everything numeric comes from the statistics endpoint (plain aggregation
 * over real readings, not model output). The band rules below only restate
 * the backend's `momcare_model/clinical_categories.py` thresholds as text, so
 * the legend can say what "Stage 1" actually means.
 */

interface BandMeta {
  label: string;
  rule: string;
  color: string;
}

// Lively, clearly different colours, one per band, as the owner asked for
// graphs: below normal in blues, normal in green, then yellow, orange, red and
// crimson as the band gets more serious. Every band is also named beside its
// share, so none relies on colour alone. The --chart-* tokens come from
// portal.css; the values after the comma only cover a page without them.
const BLUE = "var(--chart-blue, #0358ff)";
const LIGHT_BLUE = "var(--chart-sky, #5aa0ff)";
const GREEN = "var(--chart-green, #12b76a)";
const OLIVE = "var(--chart-yellow, #f5b800)";
const ORANGE = "var(--chart-orange, #ff8a00)";
const RED = "var(--chart-red, #f2364a)";
const DARK_RED = "var(--chart-crimson, #b0123a)";

/** Keyed by the backend's band key, in the order the backend sends them. */
const BANDS: Record<string, Record<string, BandMeta>> = {
  bp_category: {
    Hypotensive: {
      label: "Hypotensive",
      rule: "SBP < 90",
      color: BLUE,
    },
    Low: {
      label: "Low",
      rule: "SBP 90–99 or DBP ≤ 56",
      color: LIGHT_BLUE,
    },
    Normal: {
      label: "Normal",
      rule: "SBP 90–119 and DBP < 80",
      color: GREEN,
    },
    Elevated: {
      label: "Elevated",
      rule: "SBP 120–129 and DBP < 80",
      color: OLIVE,
    },
    "Stage 1": {
      label: "Stage 1 Hypertension",
      rule: "SBP ≥ 130 or DBP ≥ 80",
      color: ORANGE,
    },
    "Stage 2": {
      label: "Stage 2 Hypertension",
      rule: "SBP ≥ 140 or DBP ≥ 90",
      color: RED,
    },
    "Hypertensive Crisis": {
      label: "Hypertensive Crisis",
      rule: "SBP ≥ 180 or DBP ≥ 120",
      color: DARK_RED,
    },
  },
  heart_rate_category: {
    Bradycardia: { label: "Bradycardia", rule: "< 60 bpm", color: BLUE },
    Normal: { label: "Normal", rule: "60–100 bpm", color: GREEN },
    Tachycardia: { label: "Tachycardia", rule: "> 100 bpm", color: RED },
  },
  temperature_category: {
    Hypothermia: { label: "Hypothermia", rule: "< 95 °F", color: BLUE },
    Low: { label: "Low", rule: "95–96.9 °F", color: LIGHT_BLUE },
    Normal: { label: "Normal", rule: "97–98.9 °F", color: GREEN },
    "Low Grade Fever": {
      label: "Low Grade Fever",
      rule: "99–100.3 °F",
      color: ORANGE,
    },
    Fever: { label: "Fever", rule: "≥ 100.4 °F", color: RED },
  },
  // The upper limit depends on when the sample was taken (fasting 91, 1 h after
  // a meal 139, 2 h after 119, random or unknown 139), as the risk rules use.
  glucose_category: {
    Low: { label: "Low", rule: "< 70 mg/dL", color: BLUE },
    Normal: {
      label: "Normal",
      rule: "70 to the limit for its timing",
      color: GREEN,
    },
    High: {
      label: "High",
      rule: "Above 91 fasting, 139 after a meal or random",
      color: RED,
    },
  },
  hemoglobin_category: {
    "Severe Anemia": {
      label: "Severe Anemia",
      rule: "< 7 g/dL",
      color: DARK_RED,
    },
    "Moderate Anemia": {
      label: "Moderate Anemia",
      rule: "7–9.9 g/dL (weeks 14–27: 7–9.4)",
      color: RED,
    },
    "Mild Anemia": {
      label: "Mild Anemia",
      rule: "10–10.9 g/dL (weeks 14–27: 9.5–10.4)",
      color: ORANGE,
    },
    Normal: {
      label: "Normal",
      rule: "11–16 g/dL (weeks 14–27: from 10.5)",
      color: GREEN,
    },
    High: { label: "High", rule: "> 16 g/dL", color: OLIVE },
  },
};

interface Props {
  pregnancyId: string;
  metric: VitalMetric;
  period: ReadingPeriod;
}

/** The colour of this vital's line on the graph above, so the row and the
 *  line read as the same thing. */
const KEY_COLOUR: Partial<Record<VitalMetric, string>> = {
  blood_pressure: VITAL_COLOURS.systolic,
  heart_rate: VITAL_COLOURS.heart_rate,
  body_temp_f: VITAL_COLOURS.body_temp_f,
  blood_glucose: VITAL_COLOURS.blood_glucose,
  hemoglobin: VITAL_COLOURS.hemoglobin,
};

export function AverageVitalSummary({ pregnancyId, metric, period }: Props) {
  const source = READING_STATS_SOURCE[metric];
  const stats = useReadingStatistics(
    pregnancyId,
    source?.readingType ?? null,
    period
  );
  const spec = VITAL_METRICS.find((m) => m.metric === metric);

  // Stress and activity scores have no clinical bands or average.
  if (!source || !spec) return null;

  const name = (
    <div className={s.name}>
      <span
        className={s.key}
        style={{ background: KEY_COLOUR[metric] ?? "var(--c-faint)" }}
        aria-hidden
      />
      {spec.label}
    </div>
  );

  // A failure says so: an empty space would read as "nothing to show".
  if (stats.isError) {
    return (
      <div className={s.row}>
        {name}
        <p className={s.note}>
          Could not load the categories for {spec.label.toLowerCase()}. Try
          again in a moment.
        </p>
      </div>
    );
  }
  if (!stats.data) {
    return (
      <div className={s.row} aria-busy="true">
        {name}
        <p className={s.note}>Working out the categories…</p>
      </div>
    );
  }

  const average = stats.data.average[spec.field];
  // No reading of this vital in the period: nothing to average.
  if (average === undefined) return null;
  const secondary = spec.secondaryField
    ? stats.data.average[spec.secondaryField]
    : undefined;
  const count = stats.data.readings_count[spec.field] ?? 0;
  const category = stats.data.categories[source.categoryKey];
  const meta = BANDS[source.categoryKey] ?? {};
  const shown = category?.bands.filter((b) => b.percentage > 0) ?? [];

  return (
    <div className={s.row}>
      <div>
        {name}
        <div className={s.average}>
          {secondary !== undefined ? `${average}/${secondary}` : average}
          <span className={s.unit}>{spec.unit}</span>
        </div>
        <div className={s.count}>
          Average of {count} reading{count === 1 ? "" : "s"}
        </div>
      </div>

      {category ? (
        <div className={s.detail}>
          <div
            className={s.bar}
            role="img"
            aria-label={shown
              .map((b) => `${meta[b.key]?.label ?? b.key} ${b.percentage}%`)
              .join(", ")}
          >
            {shown.map((band) => (
              <span
                key={band.key}
                className={s.segment}
                title={`${meta[band.key]?.label ?? band.key}: ${band.percentage}%`}
                style={{
                  flexGrow: band.percentage,
                  background: meta[band.key]?.color ?? "var(--c-faint)",
                }}
              />
            ))}
          </div>

          <ul className={s.legend}>
            {category.bands.map((band) => {
              const info = meta[band.key];
              return (
                <li
                  key={band.key}
                  className={s.band}
                  data-empty={band.percentage === 0 ? "" : undefined}
                >
                  <span
                    className={s.dot}
                    style={{ background: info?.color ?? "var(--c-faint)" }}
                    aria-hidden
                  />
                  <span className={s.label}>{info?.label ?? band.key}</span>
                  <span className={s.pct}>{band.percentage}%</span>
                  {info && <span className={s.rule}>{info.rule}</span>}
                </li>
              );
            })}
          </ul>
          <div className={s.source}>Source: {category.guideline}</div>
        </div>
      ) : (
        <p className={s.note}>No categories are defined for this vital.</p>
      )}
    </div>
  );
}
