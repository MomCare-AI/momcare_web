import type { CSSProperties } from "react";

import { formatDateTime } from "@/shared/lib/formatDateTime";
import {
  levelWord,
  shownValue,
  type VitalPoint,
  type VitalRange,
  type VitalSpec,
} from "../readingLevels";
import s from "./vitalFocus.module.css";

const tidy = (n: number) => Math.round(n * 10) / 10;

/**
 * The vital that is chosen: its value, how serious it is, where it stands
 * against this patient's normal range, and what the chosen time range holds.
 */
export function VitalFocus({
  vital,
  now,
  points,
  ranges,
  rangeLabel,
}: {
  vital: VitalSpec;
  /** The value on show: the latest, or the one at the chosen moment. */
  now: VitalPoint | null;
  /** Every reading of it in the time range. */
  points: VitalPoint[];
  ranges: VitalRange[];
  rangeLabel: string;
}) {
  const before = now ? points.filter((p) => p.at < now.at).at(-1) : undefined;
  const change = now && before ? tidy(now.value - before.value) : null;
  const values = points.map((p) => p.value);
  const stat = (pick: (v: VitalPoint) => number | null) => {
    const list = points.map(pick).filter((v): v is number => v !== null);
    return list.length
      ? Math.round(list.reduce((sum, v) => sum + v, 0) / list.length)
      : null;
  };
  const average = stat((p) => p.value);
  const averageSecond = stat((p) => p.second);

  return (
    <section
      className={s.focus}
      data-level={now?.level ?? "none"}
      aria-label={vital.label}
    >
      <header className={s.head}>
        <h2>{vital.label}</h2>
        {now && <span className={s.level}>{levelWord(now.level)}</span>}
      </header>

      {now ? (
        <>
          <p className={s.value}>
            <b key={now.id}>{shownValue(now)}</b> {vital.unit}
          </p>
          <p className={s.when}>
            {formatDateTime(new Date(now.at).toISOString())}
            {change !== null &&
              (change === 0
                ? ", same as before"
                : `, ${Math.abs(change)} ${change > 0 ? "higher" : "lower"} than before`)}
          </p>
          {ranges.map((range) => {
            const value = range.of === "value" ? now.value : now.second;
            return value === null ? null : (
              <Gauge
                key={range.of}
                range={range}
                value={value}
                name={
                  ranges.length > 1
                    ? range.of === "value"
                      ? "Upper"
                      : "Lower"
                    : "Normal range"
                }
              />
            );
          })}
        </>
      ) : (
        <p className={s.none}>
          Nobody has measured this yet. That is not the same as normal.
        </p>
      )}

      {points.length > 0 && (
        <dl className={s.stats}>
          <div>
            <dt>Average</dt>
            <dd>
              {average}
              {averageSecond !== null && `/${averageSecond}`}
            </dd>
          </div>
          <div>
            <dt>Lowest</dt>
            <dd>{Math.min(...values)}</dd>
          </div>
          <div>
            <dt>Highest</dt>
            <dd>{Math.max(...values)}</dd>
          </div>
          <div>
            <dt>Readings</dt>
            <dd>{points.length}</dd>
          </div>
        </dl>
      )}
      {points.length > 0 && <p className={s.note}>Over {rangeLabel}</p>}
    </section>
  );
}

/** A strip from low to high with the normal part marked, and the value on it. */
function Gauge({
  range,
  value,
  name,
}: {
  range: VitalRange;
  value: number;
  name: string;
}) {
  const { min, max, urgentLow, urgentHigh } = range;
  const width = (max ?? value) - (min ?? value) || 10;
  const from = Math.min(
    urgentLow ?? (min ?? value) - width * 0.5,
    value - width * 0.12
  );
  const to = Math.max(
    urgentHigh ?? (max ?? value) + width * 0.5,
    value + width * 0.12
  );
  const at = (n: number) =>
    `${Math.max(0, Math.min(100, ((n - from) / (to - from)) * 100))}%`;
  const left = min ?? from;
  const right = max ?? to;

  return (
    <div className={s.gauge}>
      <div className={s.gaugeWords}>
        <span>{name}</span>
        <span>
          {min !== null && max !== null
            ? `${min} to ${max}`
            : min !== null
              ? `from ${min}`
              : max !== null
                ? `up to ${max}`
                : ""}
        </span>
      </div>
      <div className={s.track} aria-hidden>
        <span
          className={s.normal}
          style={{ left: at(left), right: `calc(100% - ${at(right)})` }}
        />
        <span
          className={s.pin}
          style={{ "--at": at(value) } as CSSProperties}
        />
      </div>
    </div>
  );
}
