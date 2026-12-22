import { hoursSince } from "@/features/daily-work/when";
import type { AxisBar, Slice } from "@/shared/ui/charts";

import type { LabReviewRow, ReviewStatus } from "./types";
import { isReading } from "./words";

/** How the reports on the page split, for the cards above the queue. */

const WAITS = [
  { key: "4", label: "Under 4 h", title: "Waiting under 4 hours", to: 4 },
  { key: "12", label: "4–12 h", title: "Waiting 4–12 hours", to: 12 },
  { key: "24", label: "12–24 h", title: "Waiting 12–24 hours", to: 24 },
  { key: "72", label: "1–3 days", title: "Waiting 1–3 days", to: 72 },
  {
    key: "more",
    label: "Over 3 days",
    title: "Waiting over 3 days",
    to: Infinity,
  },
];

export const waitKey = (r: LabReviewRow, now?: number) => {
  const hours = hoursSince(r.created_at, now);
  return WAITS.find((w) => hours < w.to)!.key;
};

/** How long the waiting reports have waited, split by where they came from. */
export const waitBars = (rows: LabReviewRow[], now?: number): AxisBar[] =>
  WAITS.map(({ key, label, title }) => {
    const here = rows.filter((r) => waitKey(r, now) === key);
    return {
      key,
      label,
      title,
      parts: (["patient_app", "staff"] as const).map((source) => ({
        key: source,
        value: here.filter((r) => r.source === source).length,
      })),
    };
  });

export type ReadState = "read" | "reading" | "by_hand";

/** Whether the values can be checked now, or have to be typed in from the photo. */
export const readState = (r: LabReviewRow): ReadState =>
  isReading(r.extraction_status)
    ? "reading"
    : r.extraction_status === "ready"
      ? "read"
      : "by_hand";

export function readShare(rows: LabReviewRow[]): Slice[] {
  const count = (state: ReadState) =>
    rows.filter((r) => readState(r) === state).length;
  return [
    { key: "read", label: "Values read", value: count("read"), tone: "main" },
    {
      key: "by_hand",
      label: "To type by hand",
      value: count("by_hand"),
      tone: "soft",
    },
    {
      key: "reading",
      label: "Being read",
      value: count("reading"),
      tone: "none",
    },
  ];
}

export function sourceShare(rows: LabReviewRow[]): Slice[] {
  const count = (source: LabReviewRow["source"]) =>
    rows.filter((r) => r.source === source).length;
  return [
    {
      key: "patient_app",
      label: "From her app",
      value: count("patient_app"),
      tone: "main",
    },
    {
      key: "staff",
      label: "Uploaded by staff",
      value: count("staff"),
      tone: "soft",
    },
  ];
}

export function statusShare(rows: LabReviewRow[]): Slice[] {
  const count = (status: ReviewStatus) =>
    rows.filter((r) => r.status === status).length;
  return [
    {
      key: "pending",
      label: "Waiting",
      value: count("pending"),
      tone: "soft",
    },
    {
      key: "verified",
      label: "Verified",
      value: count("verified"),
      tone: "main",
    },
    {
      key: "rejected",
      label: "Rejected",
      value: count("rejected"),
      tone: "ink",
    },
  ];
}

export interface RangePlace {
  /** Where the value stands on the drawn line, 0 to 100. */
  at: number;
  /** Where the printed range starts and ends on it. */
  from: number;
  to: number;
  side: "below" | "inside" | "above";
}

/**
 * Where a value stands against the range printed on the same report. Null when
 * the report printed no full range, or the value is not a plain number: nothing
 * is assumed to be normal.
 */
export function placeInRange(
  value: string | null | undefined,
  low: string | null | undefined,
  high: string | null | undefined
): RangePlace | null {
  const number = (x: string | null | undefined) =>
    x == null || x.trim() === "" ? NaN : Number(x);
  const [v, lo, hi] = [number(value), number(low), number(high)];
  if (![v, lo, hi].every(Number.isFinite) || hi <= lo) return null;
  // The range takes the middle of the line; a far value stops at its end.
  const from = 30;
  const to = 70;
  const at = from + ((v - lo) / (hi - lo)) * (to - from);
  return {
    at: Math.min(97, Math.max(3, at)),
    from,
    to,
    side: v < lo ? "below" : v > hi ? "above" : "inside",
  };
}

/** Round steps around the measured values: 9, 10, 11, 12. The axis need not start at 0 for a line. */
export function valueTicks(values: number[]): number[] {
  const lo = Math.min(...values);
  const hi = Math.max(...values);
  const rough = (hi - lo || Math.abs(hi) * 0.2 || 1) / 3;
  const size = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * size).find((x) => x >= rough)!;
  const first = Math.floor(lo / step) - (hi === lo ? 1 : 0);
  const last = Math.ceil(hi / step) + (hi === lo ? 1 : 0);
  return Array.from({ length: last - first + 1 }, (_, i) =>
    Number(((first + i) * step).toFixed(4))
  );
}
