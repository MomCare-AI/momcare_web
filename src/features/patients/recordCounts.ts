import type { AxisBar } from "@/shared/ui/charts";

const DAY = 24 * 60 * 60 * 1000;

const short = (at: number) =>
  new Date(at).toLocaleDateString("en-GB", { day: "numeric", month: "short" });

/** "Sun 20 Dec 2026" in the reader's own time zone. */
export function dayOf(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** "18:30" in the reader's own time zone. */
export function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** Items in the order they came, cut into days. */
export function byDay<T>(items: T[], when: (item: T) => string) {
  const days: { day: string; items: T[] }[] = [];
  for (const item of items) {
    const day = dayOf(when(item));
    const last = days[days.length - 1];
    if (last?.day === day) last.items.push(item);
    else days.push({ day, items: [item] });
  }
  return days;
}

/**
 * Readings per day for a range up to a month, per week for a longer one,
 * ending with today. `today` is any moment of the last day shown.
 */
export function readingBars(
  readings: { recorded_at: string }[],
  days: number,
  today: number
): AxisBar[] {
  const end = new Date(today).setHours(0, 0, 0, 0) + DAY;
  const step = days > 31 ? 7 : 1;
  const count = Math.ceil(days / step);
  const every = Math.ceil(count / 8);
  return Array.from({ length: count }, (_, i) => {
    const from = end - (count - i) * step * DAY;
    const to = from + step * DAY;
    const value = readings.filter((r) => {
      const at = new Date(r.recorded_at).getTime();
      return at >= from && at < to;
    }).length;
    return {
      key: String(from),
      label: (count - 1 - i) % every === 0 ? short(from) : "",
      title: step === 1 ? short(from) : `${short(from)} to ${short(to - DAY)}`,
      parts: [{ key: "readings", value }],
    };
  });
}

/** A month cut into weeks: entries with time logged, and notes without it. */
export function contactBars(
  entries: { recorded_at: string; session: unknown }[],
  year: number,
  month: number
): AxisBar[] {
  const last = new Date(year, month, 0).getDate();
  return [1, 8, 15, 22, 29]
    .filter((d) => d <= last)
    .map((first) => {
      const end = Math.min(first + 6, last);
      const inWeek = entries.filter((e) => {
        const d = new Date(e.recorded_at);
        return (
          d.getFullYear() === year &&
          d.getMonth() + 1 === month &&
          d.getDate() >= first &&
          d.getDate() <= end
        );
      });
      return {
        key: String(first),
        label: first === end ? String(first) : `${first} to ${end}`,
        title: `Days ${first} to ${end}`,
        parts: [
          { key: "session", value: inWeek.filter((e) => e.session).length },
          { key: "note", value: inWeek.filter((e) => !e.session).length },
        ],
      };
    });
}
