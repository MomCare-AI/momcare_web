import type { CSSProperties } from "react";

import type { AxisBar, AxisSeries } from "@/shared/ui/charts";

import s from "./countRows.module.css";

const sum = (row: AxisBar) => row.parts.reduce((n, p) => n + p.value, 0);

/**
 * Counts that are few or small, one row each: the name, a bar to compare
 * them by with the number in bold at its end, and (when there is more than
 * one series) what it is made of in words, "2 High · 5 Medium". The busiest
 * row stands out in lime. A row with nothing says "None" instead of drawing
 * an empty space. Give `onPick` to let a row filter the page.
 */
export function CountRows({
  rows,
  series,
  label,
  highlight,
  picked,
  onPick,
}: {
  /** Top to bottom. A row's name is its `title`, else its `label`. */
  rows: AxisBar[];
  /** Names and colours the parts; with one series no words are added. */
  series: AxisSeries[];
  /** Names the list for screen readers. */
  label: string;
  /** The row to stand out; `null` for none. Left out, the busiest unless two tie. */
  highlight?: string | null;
  picked?: string | null;
  onPick?: (key: string) => void;
}) {
  const top = Math.max(1, ...rows.map(sum));
  const busiest = rows.reduce<AxisBar | null>(
    (best, row) => (sum(row) > (best ? sum(best) : 0) ? row : best),
    null
  );
  // A tie has no busiest: lime on one of two equal rows would say otherwise.
  const tied =
    busiest !== null &&
    rows.filter((row) => sum(row) === sum(busiest)).length > 1;
  const marked =
    highlight !== undefined ? highlight : tied ? null : (busiest?.key ?? null);
  const named = (key: string) => series.find((x) => x.key === key);

  return (
    <ul
      className={s.rows}
      aria-label={label}
      data-split={series.length > 1 ? "true" : undefined}
    >
      {rows.map((row, i) => {
        const n = sum(row);
        const name = row.title ?? row.label;
        const split =
          series.length > 1 ? row.parts.filter((p) => p.value > 0) : [];
        const inside = (
          <>
            <span className={s.name}>{name}</span>
            <span className={s.lane}>
              {n > 0 ? (
                <>
                  <span
                    className={s.bar}
                    data-top={row.key === marked ? "true" : undefined}
                    style={
                      {
                        "--share": n / top,
                        animationDelay: `${Math.min(i * 40, 400)}ms`,
                      } as CSSProperties
                    }
                    aria-hidden
                  />
                  <b className={s.count}>{n.toLocaleString("en-GB")}</b>
                </>
              ) : (
                <span className={s.none}>None</span>
              )}
            </span>
            {split.length > 0 ? (
              <span className={s.split}>
                {split.map((p) => (
                  <span key={p.key}>
                    <i data-tone={named(p.key)?.tone} aria-hidden />
                    {p.value} {named(p.key)?.label ?? p.key}
                  </span>
                ))}
              </span>
            ) : null}
          </>
        );
        return (
          <li key={row.key}>
            {onPick ? (
              <button
                type="button"
                className={s.row}
                aria-pressed={picked === row.key}
                onClick={() => onPick(row.key)}
              >
                {inside}
              </button>
            ) : (
              <div className={s.row}>{inside}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
