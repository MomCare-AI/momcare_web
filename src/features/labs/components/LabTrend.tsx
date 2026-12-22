"use client";

import { day } from "@/features/daily-work/when";

import { valueTicks } from "../charts";
import type { Trend } from "../types";
import { labNumber } from "../words";
import s from "./labs.module.css";

const HEIGHT = 200;
/** Dates closer than this (in % of the width) would run into each other. */
const DATE_GAP = 15;
/** With more points than this the figures above them would overlap. */
const FIGURES = 10;

const at = (date: string) => `${date}T00:00:00`;

/** One analyte over time, oldest left. A point outside the report's own range is drawn open. */
export function LabTrend({ trend }: { trend: Trend }) {
  const pts = trend.points
    .map((p) => ({ ...p, n: Number(p.value) }))
    .filter((p) => Number.isFinite(p.n));
  if (pts.length === 0) return <p className="mc-hint">Nothing to plot.</p>;
  const lo = Math.min(...pts.map((p) => p.n));
  const hi = Math.max(...pts.map((p) => p.n));
  const ticks = valueTicks(pts.map((p) => p.n));
  const [bottom, top] = [ticks[0], ticks[ticks.length - 1]];
  const first = Date.parse(at(pts[0].collected_on));
  const time = Date.parse(at(pts[pts.length - 1].collected_on)) - first;
  const x = (date: string) =>
    time > 0 ? 4 + ((Date.parse(at(date)) - first) / time) * 92 : 50;
  const y = (n: number) => HEIGHT - ((n - bottom) / (top - bottom)) * HEIGHT;
  // The newest date is always named; the others where there is room.
  const dated = new Set<number>([pts.length - 1]);
  let left = -Infinity;
  const end = x(pts[pts.length - 1].collected_on);
  pts.forEach((p, i) => {
    const here = x(p.collected_on);
    if (here - left >= DATE_GAP && end - here >= DATE_GAP) {
      dated.add(i);
      left = here;
    }
  });

  return (
    <div>
      <div className={s.trend}>
        <svg
          height={HEIGHT}
          role="img"
          aria-label={`${trend.label} over time, ${pts.length} results from ${pts[0].collected_on} to ${pts[pts.length - 1].collected_on}`}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line
                x1="0"
                x2="100%"
                y1={y(t)}
                y2={y(t)}
                stroke="var(--c-border-soft)"
              />
              <text x={-12} y={y(t) + 4} textAnchor="end">
                {t}
              </text>
            </g>
          ))}
          {pts.slice(1).map((p, i) => (
            <line
              key={p.lab_result_id}
              x1={`${x(pts[i].collected_on)}%`}
              y1={y(pts[i].n)}
              x2={`${x(p.collected_on)}%`}
              y2={y(p.n)}
              stroke="var(--c-teal)"
              strokeWidth={2.5}
              strokeLinecap="round"
            />
          ))}
          {pts.map((p, i) => (
            <g key={p.lab_result_id}>
              <circle
                cx={`${x(p.collected_on)}%`}
                cy={y(p.n)}
                r={6}
                fill={p.out_of_reference ? "none" : "var(--c-teal)"}
                stroke={
                  p.out_of_reference ? "var(--c-moderate)" : "var(--c-teal)"
                }
                strokeWidth={3}
              >
                <title>{`${labNumber(p.value)} ${p.unit}, ${day(at(p.collected_on))}`}</title>
              </circle>
              {pts.length <= FIGURES && (
                <text
                  className={s.figure}
                  x={`${x(p.collected_on)}%`}
                  y={y(p.n) - 16}
                  textAnchor="middle"
                >
                  {labNumber(p.value)}
                </text>
              )}
              {dated.has(i) && (
                <text
                  x={`${x(p.collected_on)}%`}
                  y={HEIGHT + 24}
                  textAnchor="middle"
                >
                  {day(at(p.collected_on)).slice(0, -5)}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="mc-hint">
        {trend.label} ({trend.unit}) · lowest {lo} · highest {hi}. An open
        circle is outside the range printed on that report.
      </p>
      <ul className={s.past}>
        {[...pts].reverse().map((p) => (
          <li key={p.lab_result_id}>
            <b>
              {labNumber(p.value)} {p.unit}
            </b>
            {day(at(p.collected_on))}
            {p.out_of_reference === true && (
              <div>
                <span className="mc-badge mc-badge-medium">
                  Outside the printed range
                </span>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
