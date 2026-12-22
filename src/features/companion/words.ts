import { checkText } from "@/shared/lib/validation";
import { formatZoned } from "@/shared/lib/zoned";

import type { BirthPlan, ContractionSession, MovementLog } from "./types";

export type CompanionFeature =
  "birth_plan" | "fetal_movements" | "contraction_timer";

/** The server's own code when a hospital has switched one of these off. */
export const isFeatureOff = (e: unknown) =>
  typeof e === "object" &&
  e !== null &&
  (e as { code?: string }).code === "feature_disabled";

export const OFF: Record<CompanionFeature, { title: string; text: string }> = {
  birth_plan: {
    title: "Birth plans are switched off",
    text: "Birth plans are switched off for this hospital. Ask your platform administrator if this is not expected.",
  },
  fetal_movements: {
    title: "The baby-movement log is switched off",
    text: "The baby-movement log is switched off for this hospital. Ask your platform administrator if this is not expected.",
  },
  contraction_timer: {
    title: "The contraction timer is switched off",
    text: "The contraction timer is switched off for this hospital. Ask your platform administrator if this is not expected.",
  },
};

export const NOTE_MAX = 1000;

/** "45 s", "5 min", "1 min 35 s", "1 h 2 min": whole seconds as a person says them. */
export function secondsText(seconds: number | null): string | null {
  if (seconds === null) return null;
  const s = Math.max(0, Math.round(seconds));
  if (s < 60) return `${s} s`;
  if (s < 3600) {
    const m = Math.floor(s / 60);
    const r = s % 60;
    return r ? `${m} min ${r} s` : `${m} min`;
  }
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return m ? `${h} h ${m} min` : `${h} h`;
}

/** What one session says, in numbers only: how many, how long, how far apart. */
export function contractionLine(n: ContractionSession["numbers"]): string {
  if (n.count === 0) return "No contractions were timed.";
  const length = secondsText(n.average_duration_seconds);
  if (n.count === 1) return `1 contraction${length ? `, ${length} long` : ""}.`;
  const apart = secondsText(n.average_interval_seconds);
  const span =
    n.session_minutes !== null ? ` over ${n.session_minutes} minutes` : "";
  return `${n.count} contractions${span}${length ? `, on average ${length} long` : ""}${apart ? `, starting every ${apart}` : ""}.`;
}

/** The log in one line: how the movements were, over how long, and her own count. */
export function movementLine(
  log: Pick<
    MovementLog,
    "pattern_display" | "duration_minutes" | "movements_counted"
  >
): string {
  const parts = [log.pattern_display];
  if (log.duration_minutes !== null)
    parts.push(`watched for ${log.duration_minutes} minutes`);
  if (log.movements_counted !== null)
    parts.push(
      `${log.movements_counted} movement${log.movements_counted === 1 ? "" : "s"} counted`
    );
  return parts.join(" · ");
}

export function ambulanceText(cover: BirthPlan["ambulance_cover"]): string {
  if (cover === true)
    return "An ambulance from a verified NGO covers her area.";
  if (cover === false)
    return "No verified NGO ambulance is known to cover her area.";
  return "Not known: her area is not on file.";
}

export function moneyText(v: BirthPlan["money_set_aside"]): string {
  switch (v) {
    case "yes":
      return "Yes";
    case "partly":
      return "Partly";
    case "no":
      return "No";
    default:
      return "Not said";
  }
}

/** "Sana, 0300 1234567", whichever of the two she gave, or null when she gave neither. */
export function personText(name: string, phone: string): string | null {
  const parts = [name.trim(), phone.trim()].filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

/** The place she plans to give birth, with the facility's name when she gave one. */
export function placeText(
  plan: Pick<BirthPlan, "planned_place_display" | "planned_facility_name">
): string {
  return plan.planned_facility_name.trim()
    ? `${plan.planned_place_display}, ${plan.planned_facility_name.trim()}`
    : plan.planned_place_display;
}

/** Whether the care team has looked at the plan, and whether she has changed it since. */
export function reviewText(
  plan: Pick<BirthPlan, "reviewed" | "reviewed_at" | "reviewed_by">,
  zone: string | null
): string {
  if (!plan.reviewed || !plan.reviewed_at) return "Not reviewed yet.";
  return `Reviewed ${formatZoned(plan.reviewed_at, zone)}${plan.reviewed_by ? ` by ${plan.reviewed_by.name}` : ""}.`;
}

export const CHANGED_AFTER_REVIEW =
  "She changed her plan after the last review.";

export function reviewProblem(note: string): string | null {
  return checkText(note, "The note", { max: NOTE_MAX });
}

/** The note is sent only when there is one. */
export function buildReview(note: string): { note?: string } {
  const n = note.trim();
  return n ? { note: n } : {};
}

/** The day a moment falls on, on the hospital's clock: `2026-12-07`. */
export function dayOn(iso: string, zone: string | null): string {
  return new Date(iso).toLocaleDateString("en-CA", {
    timeZone: zone ?? undefined,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}

const dayName = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });

export const PATTERNS: MovementLog["pattern"][] = [
  "as_usual",
  "less_than_usual",
  "none",
];

/** One bar for each day from her first log to her last, oldest first: how many logs said each pattern. */
export function movementBars(logs: MovementLog[], zone: string | null) {
  const days = new Map<string, MovementLog[]>();
  for (const l of logs) {
    const day = dayOn(l.started_at, zone);
    days.set(day, [...(days.get(day) ?? []), l]);
  }
  const keys = [...days.keys()].sort();
  if (keys.length === 0) return [];
  // Every day from the first log to the last, so a day she logged nothing keeps its place, empty.
  const out = [];
  const end = new Date(`${keys[keys.length - 1]}T00:00:00Z`).getTime();
  for (
    let t = new Date(`${keys[0]}T00:00:00Z`).getTime();
    t <= end;
    t += 86_400_000
  ) {
    const day = new Date(t).toISOString().slice(0, 10);
    const list = days.get(day) ?? [];
    out.push({
      key: day,
      label: dayName(day),
      parts: PATTERNS.map((p) => ({
        key: p,
        value: list.filter((l) => l.pattern === p).length,
      })),
    });
  }
  return out;
}

/** One bar for each gap in a session: minutes from the start of one contraction to the start of the next. */
export function intervalBars(n: ContractionSession["numbers"]) {
  return n.intervals_seconds.map((seconds, i) => ({
    key: String(i),
    label: `${i + 1} to ${i + 2}`,
    title: secondsText(seconds) ?? undefined,
    parts: [{ key: "gap", value: Math.round((seconds / 60) * 10) / 10 }],
  }));
}
