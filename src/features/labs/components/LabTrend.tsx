"use client";

import type { Trend } from "../types";
import { labNumber } from "../words";

const W = 320;
const H = 96;
const PAD = 14;

/** One analyte over time, oldest left. A point outside the report's own range is drawn open. */
export function LabTrend({ trend }: { trend: Trend }) {
  const pts = trend.points
    .map((p) => ({ ...p, n: Number(p.value) }))
    .filter((p) => Number.isFinite(p.n));
  if (pts.length === 0) return <p className="mc-hint">Nothing to plot.</p>;
  const lo = Math.min(...pts.map((p) => p.n));
  const hi = Math.max(...pts.map((p) => p.n));
  const span = hi - lo || 1;
  const x = (i: number) =>
    pts.length === 1 ? W / 2 : PAD + (i * (W - 2 * PAD)) / (pts.length - 1);
  const y = (n: number) => H - PAD - ((n - lo) * (H - 2 * PAD)) / span;

  return (
    <div>
      <div
        style={{
          border: "1px solid var(--c-border-soft)",
          borderRadius: "var(--r-control)",
          background: "var(--c-ground)",
          padding: "8px 12px",
          maxWidth: 444,
          color: "var(--c-ink)",
        }}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`${trend.label} over time, ${pts.length} results from ${pts[0].collected_on} to ${pts[pts.length - 1].collected_on}`}
          style={{ display: "block", width: "100%", height: "auto" }}
        >
          <polyline
            fill="none"
            stroke="currentColor"
            strokeOpacity={0.45}
            strokeWidth={1.5}
            points={pts.map((p, i) => `${x(i)},${y(p.n)}`).join(" ")}
          />
          {pts.map((p, i) => (
            <circle
              key={p.lab_result_id}
              cx={x(i)}
              cy={y(p.n)}
              r={4}
              fill={p.out_of_reference ? "none" : "currentColor"}
              stroke="currentColor"
              strokeWidth={1.5}
            />
          ))}
        </svg>
      </div>
      <div className="mc-hint" style={{ marginTop: 8 }}>
        {trend.label} ({trend.unit}) · lowest {lo} · highest {hi}. An open
        circle is outside the range printed on that report.
      </div>
      <div className="mc-rows" style={{ marginTop: 8 }}>
        {[...pts].reverse().map((p) => (
          <div key={p.lab_result_id} className="mc-row">
            <div className="mc-row-main">
              <div className="mc-row-title">
                {labNumber(p.value)} {p.unit}
              </div>
              <div className="mc-row-meta">{p.collected_on}</div>
            </div>
            {p.out_of_reference === true && (
              <span className="mc-badge mc-badge-medium">
                Outside the printed range
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
