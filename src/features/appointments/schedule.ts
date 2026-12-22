import { addDays, isoToZonedInput } from "@/shared/lib/zoned";
import type { AxisBar, Slice } from "@/shared/ui/charts";

import type { Appointment } from "./types";
import { TYPES } from "./words";

/** Laying visits and slots out on a day, by the clock of their own branch. */

interface Timed {
  starts_at: string;
  ends_at: string;
}

const DAY = 24 * 60;
/** A clinic day is drawn at least from 8:00 to 16:00, so one visit does not fill the card. */
const FIRST_HOUR = 8;
const LAST_HOUR = 16;

/** `YYYY-MM-DD` the item starts on, on the branch's calendar. */
export const dateOf = (iso: string, zone: string | null) =>
  isoToZonedInput(iso, zone).slice(0, 10);

/** Minutes since midnight, on the branch's clock. */
export const minutesOf = (iso: string, zone: string | null) => {
  const local = isoToZonedInput(iso, zone);
  return Number(local.slice(11, 13)) * 60 + Number(local.slice(14, 16));
};

export interface Placed<T> {
  item: T;
  start: number;
  end: number;
  /** Items at the same time stand side by side: which lane, of how many. */
  lane: number;
  lanes: number;
}

/** One day's items in order, those that overlap set side by side. */
export function placeOnDay<T extends Timed>(
  items: T[],
  zoneOf: (item: T) => string | null
): Placed<T>[] {
  const timed = items
    .map((item) => {
      const zone = zoneOf(item);
      const start = minutesOf(item.starts_at, zone);
      const over = dateOf(item.ends_at, zone) !== dateOf(item.starts_at, zone);
      return { item, start, end: over ? DAY : minutesOf(item.ends_at, zone) };
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

  const placed: Placed<T>[] = [];
  let group: Placed<T>[] = [];
  let laneEnds: number[] = [];
  const close = () => {
    for (const p of group) p.lanes = laneEnds.length;
    placed.push(...group);
    group = [];
    laneEnds = [];
  };
  for (const row of timed) {
    if (group.length > 0 && row.start >= Math.max(...laneEnds)) close();
    const free = laneEnds.findIndex((end) => end <= row.start);
    const lane = free === -1 ? laneEnds.length : free;
    laneEnds[lane] = row.end;
    group.push({ ...row, lane, lanes: 1 });
  }
  close();
  return placed;
}

/** The hours to draw: the clinic day, longer when something starts before it or ends after it. */
export function hoursFor(placed: { start: number; end: number }[]): {
  from: number;
  to: number;
} {
  return {
    from: Math.min(FIRST_HOUR, ...placed.map((p) => Math.floor(p.start / 60))),
    to: Math.max(LAST_HOUR, ...placed.map((p) => Math.ceil(p.end / 60))),
  };
}

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const WEEKDAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");

/** `Tue` and `22 Dec`, for a plain `YYYY-MM-DD`. */
export function dayWords(date: string): { weekday: string; day: string } {
  const d = new Date(`${date}T00:00:00Z`);
  return {
    weekday: WEEKDAYS[d.getUTCDay()],
    day: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`,
  };
}

/** Every date from the first to the last, at most `most` of them. */
export function datesBetween(from: string, to: string, most: number): string[] {
  const dates: string[] = [];
  for (let d = from; d <= to && dates.length < most; d = addDays(d, 1))
    dates.push(d);
  return dates;
}

export const MODE_SERIES = [
  { key: "in_person", label: "In person", tone: "main" as const },
  { key: "video", label: "Video call", tone: "soft" as const },
];

/** Visits on each date, in person and by video. */
export function visitBars(
  visits: Pick<Appointment, "starts_at" | "mode" | "location_id">[],
  dates: string[],
  zoneOf: (visit: { location_id: string }) => string | null
): AxisBar[] {
  const every = dates.length <= 8 ? 1 : dates.length <= 16 ? 2 : 5;
  return dates.map((date, i) => {
    const { weekday, day } = dayWords(date);
    const here = visits.filter((v) => dateOf(v.starts_at, zoneOf(v)) === date);
    return {
      key: date,
      label: i % every === 0 ? (dates.length <= 8 ? weekday : day) : "",
      title: `${weekday} ${day}`,
      parts: MODE_SERIES.map(({ key }) => ({
        key,
        value: here.filter((v) => v.mode === key).length,
      })),
    };
  });
}

// Blue first, then soft blue, ink and grey: no lime or green in a share.
const KIND_TONES = ["main", "soft", "ink", "none"] as const;

export const kindShare = (
  visits: Pick<Appointment, "appointment_type">[]
): Slice[] =>
  TYPES.map((kind, i) => ({
    key: kind.value,
    label: kind.label,
    value: visits.filter((v) => v.appointment_type === kind.value).length,
    tone: KIND_TONES[i],
  }));

/** Booked visits not over yet, the soonest first: who is next. */
export function nextUp<
  T extends Pick<Appointment, "status" | "starts_at" | "ends_at">,
>(visits: T[], n: number, now: number = Date.now()): T[] {
  return visits
    .filter((a) => a.status === "booked" && Date.parse(a.ends_at) > now)
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, n);
}

/** Booked visits already over that nobody has marked seen or missed, the latest first. */
export function overUnmarked<
  T extends Pick<Appointment, "status" | "starts_at" | "ends_at">,
>(visits: T[], n: number, now: number = Date.now()): T[] {
  return visits
    .filter((a) => a.status === "booked" && Date.parse(a.ends_at) <= now)
    .sort((a, b) => b.starts_at.localeCompare(a.starts_at))
    .slice(0, n);
}
