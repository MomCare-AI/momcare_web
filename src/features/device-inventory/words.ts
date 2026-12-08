import { checkText } from "@/shared/lib/validation";

import type { CoverageMonth, Device, SettableStatus } from "./types";

export const REASON_MAX = 500;
export const MONTH_CHOICES = [3, 6, 12] as const;

export const STATUS_LABEL: Record<SettableStatus, string> = {
  in_stock: "Back in stock",
  returned: "Returned",
  faulty: "Faulty",
  lost: "Lost",
};

export const NGO_OWNED =
  "This band belongs to an NGO, which looks after its status. Take it off her from her page if she should stop wearing it.";

/** The statuses a hospital may give this band now; none for an NGO's band. A worn band cannot go straight back to stock. */
export function statusChoices(
  device: Pick<Device, "status" | "is_ngo_owned">
): SettableStatus[] {
  if (device.is_ngo_owned) return [];
  const all: SettableStatus[] = ["in_stock", "returned", "faulty", "lost"];
  return all.filter(
    (s) =>
      s !== device.status && !(device.status === "assigned" && s === "in_stock")
  );
}

/** What changing the status does, said before it is done. A worn band comes off her at once. */
export function statusConsequence(
  device: Pick<Device, "status" | "wearer_name">,
  next: SettableStatus
): string {
  if (device.status === "assigned") {
    const who = device.wearer_name?.trim() || "the woman wearing it";
    return `${who} will stop being monitored by this band straight away. Readings already stored stay in her record.`;
  }
  return next === "in_stock"
    ? "The band can be given to another woman."
    : "The band stays out of the stock list of bands that can be given out.";
}

export function reasonProblem(reason: string): string | null {
  return checkText(reason, "The reason", { max: REASON_MAX });
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** `2026-12` as `December 2026`; anything else as it came. */
export function monthLabel(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  const name = MONTHS[Number(m[2]) - 1];
  return name ? `${name} ${m[1]}` : month;
}

export function daysInMonth(month: string): number {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return 31;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]), 0)).getUTCDate();
}

const plural = (n: number, one: string, many: string) =>
  `${n} ${n === 1 ? one : many}`;

/** One month in words: never "0%", only what happened. */
export function coverageLine(
  row: Pick<CoverageMonth, "reading_days" | "windows">
): string {
  if (row.reading_days === 0) return "No data";
  return `${plural(row.reading_days, "day", "days")} with data, ${plural(row.windows, "window", "windows")}`;
}

/** How much of the month had data, 0 to 100, for the bar. Days beyond the month's length are capped. */
export function coveragePercent(
  row: Pick<CoverageMonth, "month" | "reading_days">
): number {
  const total = daysInMonth(row.month);
  return Math.max(
    0,
    Math.min(100, Math.round((row.reading_days / total) * 100))
  );
}
