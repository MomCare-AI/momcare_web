"use client";

import type { ScorePoint } from "../words";
import s from "./mood.module.css";

const dayLabel = (iso: string, zone: string | null) =>
  new Date(iso).toLocaleDateString("en-GB", {
    timeZone: zone ?? undefined,
    day: "numeric",
    month: "short",
  });

/**
 * One questionnaire's scores over time, on its own full scale, with its follow-up line dashed across.
 * A point at or over the line is amber; the words for it are on the screening below.
 */
export function ScoreChart({
  name,
  points,
  zone,
}: {
  name: string;
  points: ScorePoint[];
  zone: string | null;
}) {
  const max = Math.max(...points.map((p) => p.max));
  const threshold = points[points.length - 1].threshold;
  const ticks = [0, Math.round(max / 3), Math.round((2 * max) / 3), max];
  // Points sit inside the plot, a little off each edge, as a share of its width and height.
  const left = (i: number) =>
    points.length === 1 ? 50 : 4 + (92 * i) / (points.length - 1);
  const bottom = (v: number) => (100 * v) / max;
  return (
    <figure
      className={s.chart}
      role="img"
      aria-label={`${name} scores over time, out of ${max}, with the follow-up line at ${threshold}`}
    >
      <div className={s.body} aria-hidden>
        <div className={s.yAxis}>
          {ticks
            .filter((t) => Math.abs(t - threshold) > max / 12)
            .map((t) => (
              <span key={t} style={{ bottom: `${bottom(t)}%` }}>
                {t}
              </span>
            ))}
          <span
            className={s.lineTick}
            style={{ bottom: `${bottom(threshold)}%` }}
          >
            {threshold}
          </span>
        </div>
        <div className={s.plot}>
          {ticks.map((t) => (
            <i key={t} className={s.grid} style={{ bottom: `${bottom(t)}%` }} />
          ))}
          <i className={s.line} style={{ bottom: `${bottom(threshold)}%` }} />
          {points.length > 1 && (
            <svg
              className={s.trail}
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
            >
              {/* A soft area in the line's own colour under it; the line stays straight between screenings, so it never suggests a score nobody recorded. */}
              <polygon
                className={s.area}
                points={`${left(0)},100 ${points
                  .map((p, i) => `${left(i)},${100 - bottom(p.score)}`)
                  .join(" ")} ${left(points.length - 1)},100`}
              />
              <polyline
                vectorEffect="non-scaling-stroke"
                points={points
                  .map((p, i) => `${left(i)},${100 - bottom(p.score)}`)
                  .join(" ")}
              />
            </svg>
          )}
          {points.map((p, i) => (
            <span
              key={p.key}
              className={s.point}
              data-above={p.above}
              style={{ left: `${left(i)}%`, bottom: `${bottom(p.score)}%` }}
            >
              <b>{p.score}</b>
            </span>
          ))}
        </div>
      </div>
      <div className={s.xAxis} aria-hidden>
        {points.map((p, i) => (
          <span key={p.key} style={{ left: `${left(i)}%` }}>
            {dayLabel(p.at, zone)}
          </span>
        ))}
      </div>
      <ul className={s.key}>
        <li>
          <i aria-hidden /> Below the line
        </li>
        <li>
          <i data-above="true" aria-hidden /> At or above the line
        </li>
        <li>
          <i data-line="true" aria-hidden /> The follow-up line, {threshold}
        </li>
      </ul>
    </figure>
  );
}
