import type { ReactNode } from "react";

import { axisTicks, type AxisSeries } from "@/shared/ui/charts";

import s from "./rowBars.module.css";

export interface RowBar {
  key: string;
  /** Names the row for screen readers. */
  name: string;
  /** What stands at the left; the name when left out. */
  label?: ReactNode;
  /** Left to right. */
  parts: { key: string; value: number }[];
  /** What stands at the right end; the sum when left out. */
  value?: ReactNode;
  /** Said in the row's own line when there is nothing to draw. */
  none?: string;
}

/**
 * Bars lying down on a real axis, for names too long to stand under upright
 * bars (people, indicators, sources). The axis is shared by every row.
 */
export function RowBars({
  rows,
  series,
  label,
  xLabel,
  max,
  format = String,
  legend = true,
}: {
  rows: RowBar[];
  series: AxisSeries[];
  /** Names the chart for screen readers. */
  label: string;
  /** What the axis counts, under it. */
  xLabel: string;
  /** The axis' end when it is known (100 for a percentage). */
  max?: number;
  format?: (value: number) => string;
  legend?: boolean;
}) {
  const sum = (row: RowBar) => row.parts.reduce((n, p) => n + p.value, 0);
  const ticks = max
    ? [0, 0.25, 0.5, 0.75, 1].map((x) => x * max)
    : axisTicks(Math.max(0, ...rows.map(sum)));
  const top = ticks[ticks.length - 1];
  const named = (key: string) => series.find((x) => x.key === key);

  return (
    <figure className={s.chart} aria-label={label}>
      {legend && series.length > 1 && (
        <ul className={s.legend}>
          {series.map((x) => (
            <li key={x.key}>
              <i data-tone={x.tone} aria-hidden />
              {x.label}
            </li>
          ))}
        </ul>
      )}
      <ul className={s.rows}>
        {rows.map((row, i) => (
          <li key={row.key} className={s.row}>
            <span className={s.label}>{row.label ?? row.name}</span>
            <span
              className={s.lane}
              role="img"
              aria-label={
                row.none ??
                `${row.name}: ${row.parts
                  .map((p) =>
                    `${named(p.key)?.label ?? ""} ${format(p.value)}`.trim()
                  )
                  .join(", ")}`
              }
              title={
                row.none ??
                row.parts
                  .map((p) => `${named(p.key)?.label}: ${format(p.value)}`)
                  .join("\n")
              }
            >
              {ticks.map((tick) => (
                <span
                  key={tick}
                  className={s.grid}
                  data-base={tick === 0 ? "true" : undefined}
                  style={{ left: `${(tick / top) * 100}%` }}
                />
              ))}
              {row.none ? (
                <span className={s.none}>{row.none}</span>
              ) : (
                <>
                  {/* On a known scale (0 to 100%) the whole length shows
                      faintly, so a short bar reads as short of the end. */}
                  {max ? <span className={s.track} /> : null}
                  <span
                    className={s.bar}
                    style={{
                      width: `${Math.min(100, (sum(row) / top) * 100)}%`,
                      animationDelay: `${Math.min(i * 40, 320)}ms`,
                    }}
                  >
                    {row.parts
                      .filter((p) => p.value > 0)
                      .map((p) => (
                        <span
                          key={p.key}
                          data-tone={named(p.key)?.tone}
                          style={{ flexGrow: p.value }}
                        />
                      ))}
                  </span>
                </>
              )}
            </span>
            <span className={s.value}>{row.value ?? format(sum(row))}</span>
          </li>
        ))}
      </ul>
      <div className={s.axis} aria-hidden>
        <span />
        <span className={s.ticks}>
          {ticks.map((tick) => (
            <span key={tick} style={{ left: `${(tick / top) * 100}%` }}>
              {format(tick)}
            </span>
          ))}
        </span>
        <span />
      </div>
      <figcaption className={s.name}>{xLabel}</figcaption>
    </figure>
  );
}
