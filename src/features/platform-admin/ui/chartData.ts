import type { AxisBar, ChartTone, Slice } from "@/shared/ui/charts";

const two = (n: number) => String(n).padStart(2, "0");
const DAY = 86_400_000;

/** Up to this many days a chart shows days; a longer stretch shows months. */
const MOST_DAYS = 31;

/**
 * Rows counted over time, in the reader's own zone, with the empty days or
 * months in between kept: a gap is a zero, not a missing column.
 */
export function overTime<T>(
  rows: T[],
  dateOf: (row: T) => string | null,
  seriesOf: (row: T) => string,
  series: string[]
): { unit: "day" | "month"; bars: AxisBar[] } {
  const dated = rows
    .map((row) => ({ row, iso: dateOf(row) }))
    .filter((x): x is { row: T; iso: string } => Boolean(x.iso))
    .map((x) => ({ row: x.row, at: new Date(x.iso) }));
  if (dated.length === 0) return { unit: "day", bars: [] };

  const times = dated.map((x) => x.at.getTime());
  const first = new Date(Math.min(...times));
  const last = new Date(Math.max(...times));
  const unit =
    last.getTime() - first.getTime() > MOST_DAYS * DAY ? "month" : "day";

  const keyOf = (d: Date) =>
    unit === "day"
      ? `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
      : `${d.getFullYear()}-${two(d.getMonth() + 1)}`;
  const words = (d: Date, options: Intl.DateTimeFormatOptions) =>
    d.toLocaleDateString("en-GB", options).replace(/Sept\b/, "Sep");

  const bars: AxisBar[] = [];
  const at = new Date(
    first.getFullYear(),
    first.getMonth(),
    unit === "day" ? first.getDate() : 1
  );
  while (at <= last) {
    const key = keyOf(at);
    const here = dated.filter((x) => keyOf(x.at) === key);
    bars.push({
      key,
      label:
        unit === "day"
          ? words(at, { day: "numeric", month: "short" })
          : words(at, { month: "short" }),
      title:
        unit === "day"
          ? words(at, { day: "numeric", month: "short", year: "numeric" })
          : words(at, { month: "long", year: "numeric" }),
      parts: series.map((name) => ({
        key: name,
        value: here.filter((x) => seriesOf(x.row) === name).length,
      })),
    });
    if (unit === "day") at.setDate(at.getDate() + 1);
    else at.setMonth(at.getMonth() + 1);
  }
  return { unit, bars: thinLabels(bars) };
}

/** On a crowded axis only every few bars are named (few enough for a phone); hovering names them all. */
export function thinLabels(bars: AxisBar[], most = 7): AxisBar[] {
  const every = Math.ceil(bars.length / most);
  return every <= 1
    ? bars
    : bars.map((bar, i) => ({
        ...bar,
        title: bar.title ?? bar.label,
        label: (bars.length - 1 - i) % every === 0 ? bar.label : "",
      }));
}

/** How many rows fall under each name, in the order the names are given. */
export function shareOf<T>(
  rows: T[],
  keyOf: (row: T) => string,
  names: { key: string; label: string; tone: ChartTone }[]
): Slice[] {
  return names.map((name) => ({
    ...name,
    value: rows.filter((row) => keyOf(row) === name.key).length,
  }));
}

/** The most common values of one field, biggest first. */
export function ranked<T>(
  rows: T[],
  labelOf: (row: T) => string,
  most = 6
): { key: string; label: string; value: number }[] {
  const counts = new Map<string, number>();
  for (const row of rows) {
    const label = labelOf(row);
    if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  return [...counts]
    .map(([label, value]) => ({ key: label, label, value }))
    .sort((a, b) => b.value - a.value || a.label.localeCompare(b.label))
    .slice(0, most);
}

/** "These 25 of 57", or nothing when the page holds every row. */
export const partial = (shown: number, total: number | undefined) =>
  total !== undefined && total > shown
    ? `These ${shown} of ${total}`
    : undefined;

/** The middle wait between two moments, or null when no row has both. */
export function typicalGap<T>(
  rows: T[],
  from: (row: T) => string | null,
  to: (row: T) => string | null
): number | null {
  const gaps = rows
    .map((row) => [from(row), to(row)])
    .filter((x): x is [string, string] => Boolean(x[0] && x[1]))
    .map(([a, b]) => new Date(b).getTime() - new Date(a).getTime())
    .filter((ms) => ms >= 0)
    .sort((a, b) => a - b);
  if (gaps.length === 0) return null;
  const mid = Math.floor(gaps.length / 2);
  return gaps.length % 2 ? gaps[mid] : (gaps[mid - 1] + gaps[mid]) / 2;
}

/** "40 min", "5 h", "3 days"; "—" when there is nothing to measure. */
export function gapWords(ms: number | null): string {
  if (ms === null) return "—";
  const minutes = Math.round(ms / 60_000);
  if (minutes < 1) return "< 1 min";
  if (minutes < 90) return `${minutes} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h`;
  return `${Math.round(hours / 24)} days`;
}

/** Every day of a period ("2026-12-01"), or null when it is longer than `most`. */
export function daysBetween(
  from: string,
  to: string,
  most = 92
): string[] | null {
  const start = Date.parse(`${from}T00:00:00Z`);
  const count = Math.round((Date.parse(`${to}T00:00:00Z`) - start) / DAY) + 1;
  if (!(count > 0) || count > most) return null;
  return Array.from({ length: count }, (_, i) =>
    new Date(start + i * DAY).toISOString().slice(0, 10)
  );
}

/** "2026-12-08" as an axis names it: "8 Dec". */
export const dayLabel = (day: string) =>
  new Date(`${day}T00:00:00Z`)
    .toLocaleDateString("en-GB", {
      day: "numeric",
      month: "short",
      timeZone: "UTC",
    })
    .replace(/Sept\b/, "Sep");
