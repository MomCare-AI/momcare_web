"use client";

import { useState, type ReactNode } from "react";

import s from "./charts.module.css";

/**
 * The portals' small charts, drawn as plain HTML and SVG in the portal's own
 * colours (each portal sets the `--c-*` values, so the same chart is blue and
 * lime for a hospital and green for an NGO). Give them real numbers only: with
 * none, show an empty state instead of an empty chart.
 */

export type ChartTone =
  | "main"
  | "lime"
  | "green"
  | "ink"
  | "soft"
  /** Lively, for a chart of several series: these sit apart from blue. */
  | "pink"
  | "teal"
  | "violet"
  /** Clinical risk, drawn in the vivid chart tokens and always beside its word. */
  | "high"
  | "medium"
  | "low"
  | "critical"
  | "none";

export interface BarPart {
  tone: ChartTone;
  value: number;
  label: string;
}

export interface BarItem {
  key: string;
  /** Under the bar. */
  label: string;
  value: number;
  /** Splits the bar; the parts add up to `value`. */
  parts?: BarPart[];
  tone?: ChartTone;
  /** What the tooltip says; the label and value when left out. */
  detail?: ReactNode;
}

/**
 * Upright bars with round ends on a quiet track. The tallest stands out in lime
 * unless a bar says otherwise. Hover or focus a bar for its numbers.
 */
export function PillBars({
  items,
  height = 190,
  label,
  onPick,
  picked,
  showValues = true,
}: {
  items: BarItem[];
  height?: number;
  /** Names the chart for screen readers. */
  label: string;
  /** Makes each bar a button. */
  onPick?: (key: string) => void;
  picked?: string | null;
  showValues?: boolean;
}) {
  const [over, setOver] = useState<string | null>(null);
  const top = Math.max(1, ...items.map((i) => i.value));
  const tallest = items.reduce<BarItem | null>(
    (best, item) => (item.value > (best?.value ?? 0) ? item : best),
    null
  );

  return (
    <div className={s.bars} style={{ height }} role="group" aria-label={label}>
      {items.map((item, i) => {
        const tone = item.tone ?? (item.key === tallest?.key ? "lime" : "main");
        const inside = (
          <>
            <span className={s.track}>
              {item.value > 0 && (
                <span
                  className={s.bar}
                  data-tone={item.parts ? undefined : tone}
                  style={{
                    height: `${Math.max(9, (item.value / top) * 100)}%`,
                    animationDelay: `${i * 40}ms`,
                  }}
                >
                  {item.parts
                    ?.filter((part) => part.value > 0)
                    .map((part) => (
                      <span
                        key={part.label}
                        data-tone={part.tone}
                        style={{ flexGrow: part.value }}
                      />
                    ))}
                </span>
              )}
              {over === item.key && (
                <span className={s.tip} role="tooltip">
                  {item.detail ?? (
                    <>
                      <b>{item.value}</b> {item.label}
                    </>
                  )}
                </span>
              )}
            </span>
            <span className={s.barLabel}>{item.label}</span>
            {showValues && <span className={s.barValue}>{item.value}</span>}
          </>
        );
        const shared = {
          className: s.column,
          "data-dim":
            picked != null && picked !== item.key ? "true" : undefined,
          onMouseEnter: () => setOver(item.key),
          onMouseLeave: () => setOver(null),
          onFocus: () => setOver(item.key),
          onBlur: () => setOver(null),
        };
        return onPick ? (
          <button
            key={item.key}
            type="button"
            aria-pressed={picked === item.key}
            aria-label={`${item.label}: ${item.value}`}
            onClick={() => onPick(item.key)}
            {...shared}
          >
            {inside}
          </button>
        ) : (
          <div key={item.key} {...shared}>
            {inside}
          </div>
        );
      })}
    </div>
  );
}

export interface Slice {
  key: string;
  label: string;
  value: number;
  tone: ChartTone;
}

/** A ring split by share, with the total (or anything else) in the middle. */
export function Ring({
  slices,
  size = 168,
  thickness = 22,
  label,
  children,
}: {
  slices: Slice[];
  size?: number;
  thickness?: number;
  label: string;
  children?: ReactNode;
}) {
  const total = slices.reduce((sum, x) => sum + x.value, 0);
  const r = 50 - thickness / (size / 50);
  const around = 2 * Math.PI * r;
  const shown = slices.filter((x) => x.value > 0);
  // The round ends need a little room between neighbours.
  const gap = shown.length > 1 ? 7.5 : 0;
  const starts = shown.map((_, i) =>
    shown.slice(0, i).reduce((sum, x) => sum + (x.value / total) * around, 0)
  );

  return (
    <div
      className={s.ring}
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${label}: ${slices.map((x) => `${x.label} ${x.value}`).join(", ")}`}
    >
      <svg viewBox="0 0 100 100" aria-hidden>
        <circle className={s.ringTrack} cx="50" cy="50" r={r} />
        {shown.map((x, i) => {
          const length = Math.max(0.5, (x.value / total) * around - gap);
          return (
            <circle
              key={x.key}
              className={s.arc}
              data-tone={x.tone}
              cx="50"
              cy="50"
              r={r}
              strokeDasharray={`${length} ${around}`}
              strokeDashoffset={-(starts[i] + gap / 2)}
              style={{ animationDelay: `${120 + i * 90}ms` }}
            />
          );
        })}
      </svg>
      <div className={s.ringMiddle}>{children}</div>
    </div>
  );
}

/** The words and counts that go with a chart's colours. */
export function ChartKey({
  slices,
  picked,
  onPick,
}: {
  slices: Slice[];
  picked?: string | null;
  /** Makes each row a button. */
  onPick?: (key: string) => void;
}) {
  return (
    <ul className={s.key}>
      {slices.map((x) => {
        const inside = (
          <>
            <span className={s.dot} data-tone={x.tone} aria-hidden />
            <span>{x.label}</span>
            <b>{x.value}</b>
          </>
        );
        return (
          <li key={x.key}>
            {onPick ? (
              <button
                type="button"
                className={s.keyRow}
                aria-pressed={picked === x.key}
                onClick={() => onPick(x.key)}
              >
                {inside}
              </button>
            ) : (
              <span className={s.keyRow}>{inside}</span>
            )}
          </li>
        );
      })}
    </ul>
  );
}

/** A ranked list of flat bars: names on the left, numbers on the right. */
export function RankBars({
  items,
  format = String,
}: {
  items: { key: string; label: ReactNode; value: number; tone?: ChartTone }[];
  format?: (value: number) => string;
}) {
  const top = Math.max(1, ...items.map((i) => i.value));
  return (
    <ul className={s.rank}>
      {items.map((item, i) => (
        <li key={item.key}>
          <span className={s.rankLabel}>{item.label}</span>
          <span className={s.rankValue}>{format(item.value)}</span>
          <span className={s.rankTrack}>
            <span
              data-tone={item.tone ?? (i === 0 ? "lime" : "main")}
              style={{
                width: `${(item.value / top) * 100}%`,
                animationDelay: `${i * 60}ms`,
              }}
            />
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface AxisBar {
  key: string;
  /** Under the bar. Leave some empty on a dense axis (every day of a month). */
  label: string;
  /** The tooltip's heading; the label when left out. */
  title?: string;
  /** Bottom to top. */
  parts: { key: string; value: number }[];
}

export interface AxisSeries {
  key: string;
  label: string;
  tone: ChartTone;
}

/** Whole-number steps that end just above the tallest bar: 0, 5, 10, 15. */
/** 12,480 rather than 12480, the same way on every chart. */
const num = (n: number) => n.toLocaleString("en-GB");

export function axisTicks(top: number): number[] {
  if (top <= 0) return [0, 1];
  const raw = top / 4;
  const size = 10 ** Math.floor(Math.log10(raw));
  const step = Math.max(
    1,
    [1, 2, 5, 10].map((m) => m * size).find((s) => s >= raw) ?? raw
  );
  const ticks: number[] = [];
  for (let v = 0; v < top + step; v += step) ticks.push(Math.round(v));
  return ticks;
}

/**
 * Bars on a real axis: how many, of what, over what. Rounded tops on a quiet
 * baseline; stacked when there is more than one series (2px gaps between the
 * parts), with a legend above and the exact numbers on hover or keyboard
 * focus. Give `onPick` to let a bar filter the page.
 *
 * One bar stands out with its number in a dark tag above it: the picked bar,
 * else `highlight`, else (when there is one series) the tallest, unless two
 * tie. A highlighted bar drawn in plain brand blue turns lime, unless lime
 * already means a series of this chart.
 *
 * A card around it may set `--chart-bar-width`, `--chart-bar-max`,
 * `--chart-bar-gap`, `--chart-grid`, `--chart-plot-min`, `--chart-head-size`,
 * `--chart-key-dot` and `--chart-axis-size` to draw it wider or taller.
 */
export function AxisBars({
  bars,
  series,
  yLabel,
  xLabel,
  height = 260,
  label,
  picked,
  onPick,
  legend = true,
  highlight,
}: {
  bars: AxisBar[];
  series: AxisSeries[];
  /** What is counted ("Patients"), above the axis. */
  yLabel: string;
  /** What the bars stand for ("Weeks of pregnancy"), under them. */
  xLabel?: string;
  height?: number;
  /** Names the chart for screen readers. */
  label: string;
  picked?: string | null;
  onPick?: (key: string) => void;
  legend?: boolean;
  /** The bar to stand out; `null` for none. Left out, the tallest of a one-series chart. */
  highlight?: string | null;
}) {
  const [over, setOver] = useState<string | null>(null);
  const total = (bar: AxisBar) => bar.parts.reduce((n, p) => n + p.value, 0);
  const ticks = axisTicks(Math.max(0, ...bars.map(total)));
  const top = ticks[ticks.length - 1];
  const named = (key: string) => series.find((x) => x.key === key);
  const tallest = bars.reduce<AxisBar | null>(
    (best, bar) => (total(bar) > (best ? total(best) : 0) ? bar : best),
    null
  );
  // Two equally tall bars have no tallest: neither is singled out.
  const tied =
    tallest !== null &&
    bars.filter((bar) => total(bar) === total(tallest)).length > 1;
  const marked =
    picked ??
    (highlight !== undefined
      ? highlight
      : series.length === 1 && !tied
        ? (tallest?.key ?? null)
        : null);
  const hasTag = marked != null && bars.some((bar) => bar.key === marked);
  const limeIsFree = !series.some((x) => x.tone === "lime");

  return (
    <figure className={s.plot} aria-label={label}>
      <div className={s.plotHead}>
        <span className={s.axisName}>{yLabel}</span>
        {legend && series.length > 1 && (
          <ul className={s.legend}>
            {series.map((x) => (
              <li key={x.key}>
                <span className={s.dot} data-tone={x.tone} aria-hidden />
                {x.label}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div
        className={s.plotBody}
        style={{ height }}
        data-tag={hasTag ? "true" : undefined}
      >
        <div className={s.yAxis} aria-hidden>
          {ticks.map((tick) => (
            <span key={tick} style={{ bottom: `${(tick / top) * 100}%` }}>
              {num(tick)}
            </span>
          ))}
        </div>
        <div className={s.plotArea}>
          {ticks.map((tick) => (
            <span
              key={tick}
              className={s.gridline}
              data-base={tick === 0 ? "true" : undefined}
              style={{ bottom: `${(tick / top) * 100}%` }}
              aria-hidden
            />
          ))}
          <div className={s.axisBars} data-dense={bars.length > 16}>
            {bars.map((bar, i) => {
              const sum = total(bar);
              const title = bar.title ?? bar.label;
              const said = `${title}: ${num(sum)}${series.length > 1 ? ` (${bar.parts.map((p) => `${named(p.key)?.label} ${num(p.value)}`).join(", ")})` : ""}`;
              const parts = bar.parts
                .filter((part) => part.value > 0)
                .map((part) => ({ ...part, tone: named(part.key)?.tone }));
              const isMarked = hasTag && marked === bar.key;
              const lime =
                limeIsFree &&
                isMarked &&
                parts.length === 1 &&
                parts[0].tone === "main";
              const inside = (
                <>
                  {sum > 0 && (
                    <span
                      className={s.stack}
                      style={{
                        height: `${(sum / top) * 100}%`,
                        animationDelay: `${Math.min(i * 18, 360)}ms`,
                      }}
                    >
                      {parts.map((part) => (
                        <span
                          key={part.key}
                          data-tone={lime ? "lime" : part.tone}
                          style={{ flexGrow: part.value }}
                        />
                      ))}
                    </span>
                  )}
                  {isMarked && (
                    <span
                      className={s.barTag}
                      style={{
                        bottom: `${(sum / top) * 100}%`,
                        animationDelay: `${Math.min(i * 18, 360) + 280}ms`,
                      }}
                      aria-hidden
                    >
                      {num(sum)}
                    </span>
                  )}
                  {over === bar.key && (
                    <span
                      className={s.axisTip}
                      data-side={
                        i < bars.length / 4
                          ? "start"
                          : i >= bars.length * 0.75
                            ? "end"
                            : undefined
                      }
                      style={{ bottom: `calc(${(sum / top) * 100}% + 10px)` }}
                      role="tooltip"
                    >
                      <b>{title}</b>
                      {bar.parts.map((part) => (
                        <span key={part.key}>
                          <i data-tone={named(part.key)?.tone} />
                          {named(part.key)?.label}
                          <em>{num(part.value)}</em>
                        </span>
                      ))}
                      {bar.parts.length > 1 && (
                        <span>
                          Total<em>{num(sum)}</em>
                        </span>
                      )}
                    </span>
                  )}
                </>
              );
              const shared = {
                className: s.axisBar,
                "data-dim":
                  picked != null && picked !== bar.key ? "true" : undefined,
                onMouseEnter: () => setOver(bar.key),
                onMouseLeave: () => setOver(null),
                onFocus: () => setOver(bar.key),
                onBlur: () => setOver(null),
                "aria-label": said,
              };
              return onPick ? (
                <button
                  key={bar.key}
                  type="button"
                  aria-pressed={picked === bar.key}
                  onClick={() => onPick(bar.key)}
                  {...shared}
                >
                  {inside}
                </button>
              ) : (
                <div key={bar.key} role="img" {...shared}>
                  {inside}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div
        className={s.xAxis}
        data-dense={bars.length > 16}
        data-words={bars.every((bar) => bar.label !== "")}
        aria-hidden
      >
        {bars.map((bar) => (
          <span
            key={bar.key}
            data-picked={picked === bar.key ? "true" : undefined}
          >
            {bar.label}
          </span>
        ))}
      </div>
      {xLabel && <figcaption className={s.xName}>{xLabel}</figcaption>}
    </figure>
  );
}

/** One bar split by share, with each part's count and percentage under it. */
export function ShareRows({
  slices,
  picked,
  onPick,
  label,
}: {
  slices: Slice[];
  picked?: string | null;
  onPick?: (key: string) => void;
  label: string;
}) {
  const total = slices.reduce((sum, x) => sum + x.value, 0);
  const percent = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  return (
    <div className={s.share} role="group" aria-label={label}>
      <div className={s.shareBar} aria-hidden>
        {slices
          .filter((x) => x.value > 0)
          .map((x) => (
            <span
              key={x.key}
              data-tone={x.tone}
              data-dim={picked != null && picked !== x.key ? "true" : undefined}
              style={{ flexGrow: x.value }}
            />
          ))}
      </div>
      <ul className={s.shareRows}>
        {slices.map((x) => {
          const inside = (
            <>
              <span className={s.dot} data-tone={x.tone} aria-hidden />
              <span className={s.shareName}>{x.label}</span>
              <b>{num(x.value)}</b>
              <span className={s.sharePercent}>{percent(x.value)}%</span>
            </>
          );
          return (
            <li key={x.key}>
              {onPick ? (
                <button
                  type="button"
                  className={s.shareRow}
                  aria-pressed={picked === x.key}
                  onClick={() => onPick(x.key)}
                >
                  {inside}
                </button>
              ) : (
                <span className={s.shareRow}>{inside}</span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
