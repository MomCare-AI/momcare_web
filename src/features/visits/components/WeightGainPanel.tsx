"use client";

import { ChevronDown } from "lucide-react";

import { formatDay } from "@/shared/lib/zoned";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useWeightGain } from "../hooks";
import type { WeightGain, WeightPoint } from "../types";
import {
  BMI_LABEL,
  FEATURE_OFF_TEXT,
  MISSING_LABEL,
  NO_VALUE,
  WEIGHT_LABEL,
  decimalText,
  isFeatureOff,
} from "../words";
import s from "./visits.module.css";

const W = 560;
const H = 220;
const PAD = { l: 44, r: 12, t: 12, b: 28 };

const weeksOf = (p: WeightPoint) =>
  (p.gestational_age_weeks ?? 0) + (p.gestational_age_days ?? 0) / 7;

/** Her gain against the expected band, at each visit that has a weight. Drawn only when there is something to compare. */
function GainChart({ points }: { points: WeightPoint[] }) {
  const usable = points.filter(
    (p) => p.gain_kg !== null && p.gestational_age_weeks !== null
  );
  if (usable.length < 2) return null;
  const xs = usable.map(weeksOf);
  const values = usable.flatMap((p) =>
    [p.gain_kg, p.expected_min_kg, p.expected_max_kg]
      .filter((v): v is string => v !== null)
      .map(Number)
  );
  const x0 = Math.floor(Math.min(...xs));
  const x1 = Math.ceil(Math.max(...xs));
  const y0 = Math.floor(Math.min(0, ...values));
  const y1 = Math.ceil(Math.max(...values));
  const sx = (x: number) =>
    PAD.l + ((x - x0) / Math.max(1, x1 - x0)) * (W - PAD.l - PAD.r);
  const sy = (y: number) =>
    H - PAD.b - ((y - y0) / Math.max(1, y1 - y0)) * (H - PAD.t - PAD.b);
  const banded = usable.filter(
    (p) => p.expected_min_kg !== null && p.expected_max_kg !== null
  );
  const band =
    banded.length >= 2
      ? [
          ...banded.map(
            (p) => `${sx(weeksOf(p))},${sy(Number(p.expected_max_kg))}`
          ),
          ...[...banded]
            .reverse()
            .map((p) => `${sx(weeksOf(p))},${sy(Number(p.expected_min_kg))}`),
        ].join(" ")
      : null;
  const line = usable
    .map((p) => `${sx(weeksOf(p))},${sy(Number(p.gain_kg))}`)
    .join(" ");
  return (
    <figure className={s.chart}>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label="Weight gained so far, by week of pregnancy, with the expected range shaded"
      >
        {band && <polygon points={band} fill="var(--c-soft-card)" />}
        <polyline
          points={line}
          fill="none"
          stroke="var(--c-teal)"
          strokeWidth={2.5}
          strokeLinejoin="round"
          strokeLinecap="round"
        />
        {usable.map((p) => (
          <circle
            key={p.visit_id}
            cx={sx(weeksOf(p))}
            cy={sy(Number(p.gain_kg))}
            r={5}
            stroke={
              p.status === "above" || p.status === "below"
                ? "var(--c-ink)"
                : "var(--c-card)"
            }
            strokeWidth={1.5}
            fill={
              p.status === "within"
                ? "var(--c-teal)"
                : p.status === "unknown"
                  ? "var(--c-faint)"
                  : "var(--c-lime)"
            }
          >
            <title>{`Week ${p.gestational_age_weeks}: ${decimalText(p.gain_kg, "kg")} gained`}</title>
          </circle>
        ))}
        <text x={PAD.l} y={H - 6} fontSize="11" fill="var(--c-faint)">
          week {x0}
        </text>
        <text
          x={W - PAD.r}
          y={H - 6}
          fontSize="11"
          fill="var(--c-faint)"
          textAnchor="end"
        >
          week {x1}
        </text>
        <text x={4} y={sy(y1) + 4} fontSize="11" fill="var(--c-faint)">
          {y1} kg
        </text>
        <text x={4} y={sy(y0)} fontSize="11" fill="var(--c-faint)">
          {y0} kg
        </text>
      </svg>
      <ul className={s.key}>
        <li>
          <i />
          Her gain
        </li>
        {band && (
          <li>
            <i data-key="band" />
            Expected range
          </li>
        )}
      </ul>
    </figure>
  );
}

function Body({ w }: { w: WeightGain }) {
  const missing = w.missing.map((m) => MISSING_LABEL[m] ?? m);
  return (
    <>
      {missing.length > 0 && (
        <p className="mc-alert mc-alert-notice" role="status">
          The expected range cannot be worked out until the record has{" "}
          {missing.join(" and ")}.
        </p>
      )}
      <p className={s.basis}>
        {w.bmi_category
          ? `Starting from ${BMI_LABEL[w.bmi_category]?.toLowerCase() ?? w.bmi_category} (BMI ${decimalText(w.bmi)}), ${w.basis === "twins" ? "twins" : "one baby"}.`
          : "Her body mass index is not known yet."}
        {w.recommendation
          ? ` Expected total gain ${decimalText(w.recommendation.total_gain_kg.min)} to ${decimalText(w.recommendation.total_gain_kg.max, "kg")}.`
          : ""}{" "}
        This does not change her risk score.
      </p>
      {w.points.length === 0 ? (
        <p className="mc-hint" style={{ fontSize: 13 }}>
          No visit has a weight yet.
        </p>
      ) : (
        <div className={s.weightGrid}>
          <GainChart points={w.points} />
          <div className="mc-dtable-wrap">
            <table className="mc-dtable" aria-label="Weight at each visit">
              <thead>
                <tr>
                  <th>Visit</th>
                  <th>Week</th>
                  <th>Weight</th>
                  <th>Gained</th>
                  <th>Expected</th>
                  <th>Compared</th>
                </tr>
              </thead>
              <tbody>
                {w.points.map((p) => (
                  <tr key={p.visit_id}>
                    <td>{formatDay(p.visited_at.slice(0, 10))}</td>
                    <td>{p.gestational_age_weeks ?? NO_VALUE}</td>
                    <td>{decimalText(p.weight_kg, "kg")}</td>
                    <td>{decimalText(p.gain_kg, "kg")}</td>
                    <td>
                      {p.expected_min_kg !== null && p.expected_max_kg !== null
                        ? `${decimalText(p.expected_min_kg)} to ${decimalText(p.expected_max_kg, "kg")}`
                        : NO_VALUE}
                    </td>
                    <td>
                      <span className={s.chip} data-weight={p.status}>
                        {WEIGHT_LABEL[p.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      <details className={s.why}>
        <summary>
          Where the expected range comes from
          <ChevronDown size={16} strokeWidth={2} aria-hidden />
        </summary>
        <ul className="mc-hint" style={{ paddingLeft: 18 }}>
          {[...w.sources, ...w.builder_calls, w.clinical_review].map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </details>
    </>
  );
}

export function WeightGainPanel({ pregnancyId }: { pregnancyId: string }) {
  const q = useWeightGain(pregnancyId);
  return (
    <Card style={{ marginBottom: 18 }}>
      <CardHeader>
        <div>
          <h2 className="mc-card-title">Weight gain</h2>
          <p className="mc-card-sub">
            From the weights recorded at visits, against the Institute of
            Medicine&apos;s ranges.
          </p>
        </div>
      </CardHeader>
      <CardBody>
        {q.isPending ? (
          <RowSkeleton count={2} />
        ) : q.isError ? (
          <p
            className={
              isFeatureOff(q.error)
                ? "mc-alert mc-alert-notice"
                : "mc-alert mc-alert-error"
            }
            role="alert"
          >
            {isFeatureOff(q.error)
              ? FEATURE_OFF_TEXT
              : q.error instanceof Error
                ? q.error.message
                : "Could not load weight gain."}
          </p>
        ) : (
          <Body w={q.data} />
        )}
      </CardBody>
    </Card>
  );
}
