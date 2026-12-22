import { useId } from "react";

import type { AgreementStats } from "../types";
import s from "./calibration.module.css";

interface PlotRow {
  label: string;
  stats: AgreementStats;
}

/** The far end of the axis: the widest difference drawn, up to the next 5. */
export function plotLimit(rows: PlotRow[]): number {
  const values = rows.flatMap(({ stats }) =>
    [
      stats.bias,
      stats.loa_lower,
      stats.loa_upper,
      stats.criterion_1?.max_abs_bias,
    ].map((v) => Math.abs(v ?? 0))
  );
  return Math.max(10, Math.ceil(Math.max(...values) / 5) * 5);
}

const signed = (v: number) => (v > 0 ? `+${v}` : String(v));

/**
 * How far the band reads from the cuff, on one axis: the dot is the average
 * difference, the bar is where 95% of the differences fall, and the shaded
 * part is how far off the standard lets the average be. Zero is agreement.
 */
export function AgreementPlot({
  unit,
  rows,
}: {
  unit: string;
  rows: PlotRow[];
}) {
  const id = useId();
  const limit = plotLimit(rows);
  const step = limit <= 10 ? 5 : limit <= 20 ? 5 : 10;
  const ticks: number[] = [];
  for (let v = -limit; v <= limit; v += step) ticks.push(v);
  const at = (v: number) => `${((v + limit) / (2 * limit)) * 100}%`;
  const allowed = rows.find((r) => r.stats.criterion_1)?.stats.criterion_1
    ?.max_abs_bias;

  return (
    <figure className={s.plot} aria-labelledby={id}>
      <figcaption id={id} className={s.plotHead}>
        <span>Band minus cuff, {unit}</span>
        <span className={s.plotKey}>
          <span data-key="dot">Average difference</span>
          <span data-key="range">95% of differences</span>
          {allowed ? (
            <span data-key="zone">Average allowed, ±{allowed}</span>
          ) : null}
        </span>
      </figcaption>
      <div className={s.plotGrid}>
        <div className={s.names}>
          {rows.map((r) => (
            <span key={r.label}>{r.label}</span>
          ))}
        </div>
        <div className={s.lanes}>
          {allowed ? (
            <span
              className={s.zone}
              style={{
                left: at(-allowed),
                right: `calc(100% - ${at(allowed)})`,
              }}
              aria-hidden
            />
          ) : null}
          {ticks.map((t) => (
            <span
              key={t}
              className={s.tick}
              data-zero={t === 0 ? "true" : undefined}
              style={{ left: at(t) }}
              aria-hidden
            />
          ))}
          {rows.map(({ label, stats }) => (
            <div
              key={label}
              className={s.lane}
              role="img"
              aria-label={
                stats.bias === null
                  ? `${label}: no pairs to compare`
                  : `${label}: average difference ${signed(stats.bias)} ${unit}${
                      stats.loa_lower !== null && stats.loa_upper !== null
                        ? `, 95% of differences between ${stats.loa_lower} and ${stats.loa_upper}`
                        : ""
                    }`
              }
            >
              {stats.loa_lower !== null && stats.loa_upper !== null && (
                <span
                  className={s.range}
                  style={{
                    left: at(stats.loa_lower),
                    right: `calc(100% - ${at(stats.loa_upper)})`,
                  }}
                />
              )}
              {stats.bias !== null ? (
                <span className={s.mean} style={{ left: at(stats.bias) }}>
                  <b>{signed(stats.bias)}</b>
                </span>
              ) : (
                <span className={s.noPairs}>No pairs to compare</span>
              )}
            </div>
          ))}
        </div>
      </div>
      <div className={s.axis} aria-hidden>
        {ticks.map((t) => (
          <span key={t} style={{ left: at(t) }}>
            {signed(t)}
          </span>
        ))}
      </div>
    </figure>
  );
}
