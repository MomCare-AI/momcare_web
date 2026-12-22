"use client";

import { useState, type KeyboardEvent, type PointerEvent } from "react";

import {
  levelWord,
  shownValue,
  type VitalPoint,
  type VitalRange,
} from "../readingLevels";
import s from "./readingsChart.module.css";

/** One line on the graph. */
export interface ChartLine {
  key: string;
  label: string;
  tone: "main" | "ink" | "grey";
  read: (p: VitalPoint) => number | null;
}

const VALUE_LINE: ChartLine[] = [
  { key: "value", label: "Value", tone: "main", read: (p) => p.value },
];

/** Round steps that cover low to high, about `count` of them. */
export function niceTicks(low: number, high: number, count = 4): number[] {
  const span = Math.max(high - low, 0.1);
  const raw = span / count;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((x) => x >= raw)!;
  const first = Math.floor(low / step) * step;
  const ticks: number[] = [];
  for (let v = first; v < high + step - step / 1000; v += step)
    ticks.push(Math.round(v * 100) / 100);
  return ticks;
}

const dayOf = (at: number) =>
  new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });
const clockOf = (at: number) =>
  new Date(at).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });

/**
 * One vital's readings, as a bar each or as a graph over time, every one
 * marked with how serious it was. The pale band is this patient's normal
 * range and the red line is the urgent one, both from the server. A blood
 * pressure bar runs from the lower number to the upper one.
 *
 * Hover, touch or the arrow keys read a point out; Enter or a click picks it.
 */
export function ReadingsChart({
  points,
  unit,
  ranges,
  kind,
  lines = VALUE_LINE,
  height = 260,
  label,
  picked,
  onPick,
  compact = false,
}: {
  points: VitalPoint[];
  unit: string;
  ranges: VitalRange[];
  kind: "bars" | "graph";
  lines?: ChartLine[];
  height?: number;
  label: string;
  picked?: string | null;
  onPick?: (id: string) => void;
  /** A small one among many: fewer labels, no names on the lines. */
  compact?: boolean;
}) {
  const [over, setOver] = useState<number | null>(null);
  if (points.length === 0) return null;

  const drawn = points.flatMap((p) =>
    kind === "graph"
      ? lines.map((line) => line.read(p))
      : [p.value, p.second ?? p.value]
  );
  const values = drawn.filter((v): v is number => v !== null);
  const least = Math.min(...values);
  const most = Math.max(...values);
  // The normal range stays in view, and the urgent line once a value nears it.
  const near = (most - least || most) * 0.6;
  const lows = ranges.flatMap((r) => [
    r.min,
    r.urgentLow !== null && r.urgentLow > least - near ? r.urgentLow : null,
  ]);
  const highs = ranges.flatMap((r) => [
    r.max,
    r.urgentHigh !== null && r.urgentHigh < most + near ? r.urgentHigh : null,
  ]);
  const known = (list: (number | null)[]) =>
    list.filter((v): v is number => v !== null);
  const ticks = niceTicks(
    Math.min(least, ...known(lows)),
    Math.max(most, ...known(highs)),
    compact ? 3 : 5
  );
  const low = ticks[0];
  const high = ticks[ticks.length - 1];
  const y = (v: number) => ((v - low) / (high - low || 1)) * 100;

  const first = points[0].at;
  const last = points[points.length - 1].at;
  const shortSpan = last - first < 2 * 86_400_000;
  const x = (i: number) =>
    kind === "bars"
      ? ((i + 0.5) / points.length) * 100
      : last === first
        ? 50
        : 1.5 + ((points[i].at - first) / (last - first)) * 97;

  // A few evenly spaced names, always with the newest one.
  const every = Math.ceil(points.length / (compact ? 3 : 8));
  const named = points
    .map((_, i) => i)
    .filter((i) => (points.length - 1 - i) % every === 0)
    .filter((i, n, all) => n === all.length - 1 || x(all[n + 1]) - x(i) > 7);

  const at = over === null ? null : points[Math.min(over, points.length - 1)];
  const said = (p: VitalPoint) =>
    `${dayOf(p.at)}${p.count > 1 ? `, average of ${p.count} readings` : ` ${clockOf(p.at)}`}: ${shownValue(p)} ${unit}, ${levelWord(p.level)}`;

  const nearest = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const spot = ((event.clientX - box.left) / box.width) * 100;
    let best = 0;
    for (let i = 1; i < points.length; i++)
      if (Math.abs(x(i) - spot) < Math.abs(x(best) - spot)) best = i;
    return best;
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const from = over ?? points.length - 1;
    const to = {
      ArrowLeft: from - (over === null ? 0 : 1),
      ArrowRight: from + 1,
      Home: 0,
      End: points.length - 1,
    }[event.key];
    if (to !== undefined) {
      event.preventDefault();
      setOver(Math.max(0, Math.min(points.length - 1, to)));
    } else if ((event.key === "Enter" || event.key === " ") && at && onPick) {
      event.preventDefault();
      onPick(at.id);
    }
  };

  return (
    <figure className={s.chart} data-compact={compact} aria-label={label}>
      <div className={s.body} style={{ minHeight: height }}>
        <div className={s.yAxis} aria-hidden>
          {ticks.map((tick) => (
            <span key={tick} style={{ bottom: `${y(tick)}%` }}>
              {tick}
            </span>
          ))}
        </div>
        <div
          className={s.plot}
          role="group"
          tabIndex={0}
          aria-label={`${label}: ${points.length} on the chart. Use the arrow keys to read them.`}
          data-pickable={onPick ? "true" : undefined}
          onPointerMove={(e) => setOver(nearest(e))}
          onPointerLeave={() => setOver(null)}
          onBlur={() => setOver(null)}
          onKeyDown={onKeyDown}
          onClick={(e) =>
            onPick?.(
              points[nearest(e as unknown as PointerEvent<HTMLDivElement>)].id
            )
          }
        >
          {ranges.map((r) => {
            const top = Math.min(r.max ?? high, high);
            const bottom = Math.max(r.min ?? low, low);
            return top > bottom ? (
              <span
                key={r.of}
                className={s.normal}
                style={{
                  bottom: `${y(bottom)}%`,
                  height: `${y(top) - y(bottom)}%`,
                }}
                aria-hidden
              />
            ) : null;
          })}
          {ticks.map((tick) => (
            <span
              key={tick}
              className={s.grid}
              style={{ bottom: `${y(tick)}%` }}
              aria-hidden
            />
          ))}
          {ranges.map(
            (r) =>
              r.urgentHigh !== null &&
              r.urgentHigh <= high && (
                <span
                  key={r.of}
                  className={s.urgent}
                  style={{ bottom: `${y(r.urgentHigh)}%` }}
                  aria-hidden
                >
                  {!compact && <em>Urgent {r.urgentHigh}</em>}
                </span>
              )
          )}

          {kind === "bars" ? (
            points.map((p, i) => {
              const from = p.second === null ? low : p.second;
              return (
                <span
                  key={p.id}
                  className={s.bar}
                  data-level={p.level ?? "none"}
                  data-float={p.second !== null}
                  data-dim={picked && picked !== p.id ? "true" : undefined}
                  style={{
                    left: `${x(i)}%`,
                    width: `min(${62 / points.length}%, 34px)`,
                    bottom: `${y(from)}%`,
                    height: `${Math.max(y(p.value) - y(from), 1.2)}%`,
                    animationDelay: `${Math.min(i * 16, 420)}ms`,
                  }}
                  aria-hidden
                >
                  {!compact && points.length <= 12 && (
                    <b className={s.barValue}>{shownValue(p)}</b>
                  )}
                </span>
              );
            })
          ) : (
            <>
              <svg
                className={s.lines}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden
              >
                {lines.map((line) => {
                  const path = points
                    .map((p, i) => [x(i), line.read(p)] as const)
                    .filter(
                      (p): p is readonly [number, number] => p[1] !== null
                    )
                    .map(
                      ([px, v]) => `${px.toFixed(2)},${(100 - y(v)).toFixed(2)}`
                    )
                    .join(" ");
                  return (
                    <polyline
                      key={line.key}
                      points={path}
                      data-tone={line.tone}
                      pathLength={1}
                    />
                  );
                })}
              </svg>
              {(!compact || points.length <= 16) &&
                points.map((p, i) =>
                  lines.slice(0, 1).map((line) => {
                    const v = line.read(p);
                    return v === null ? null : (
                      <span
                        key={p.id}
                        className={s.dot}
                        data-level={p.level ?? "none"}
                        data-picked={picked === p.id ? "true" : undefined}
                        style={{ left: `${x(i)}%`, bottom: `${y(v)}%` }}
                        aria-hidden
                      />
                    );
                  })
                )}
            </>
          )}

          {at && over !== null && (
            <>
              <span
                className={s.cursor}
                style={{ left: `${x(over)}%` }}
                aria-hidden
              />
              <span
                className={s.tip}
                data-side={x(over) < 22 ? "start" : x(over) > 78 ? "end" : ""}
                style={{ left: `${x(over)}%` }}
                aria-hidden
              >
                <b>
                  {shownValue(at)} <small>{unit}</small>
                </b>
                {kind === "graph" &&
                  lines.length > 1 &&
                  lines.map((line) => (
                    <span key={line.key}>
                      <i data-line={line.tone} />
                      {line.label}
                      <em>{line.read(at) ?? "—"}</em>
                    </span>
                  ))}
                <span>
                  <i data-level={at.level ?? "none"} />
                  {levelWord(at.level)}
                </span>
                <span className={s.tipWhen}>
                  {at.count > 1
                    ? `${dayOf(at.at)}, average of ${at.count}`
                    : `${dayOf(at.at)}, ${clockOf(at.at)}`}
                </span>
              </span>
            </>
          )}
        </div>
      </div>
      <div className={s.xAxis} aria-hidden>
        {named.map((i) => (
          <span key={points[i].id} style={{ left: `${x(i)}%` }}>
            {shortSpan ? clockOf(points[i].at) : dayOf(points[i].at)}
          </span>
        ))}
      </div>
      <span className="sr-only" aria-live="polite">
        {at ? said(at) : ""}
      </span>
    </figure>
  );
}
