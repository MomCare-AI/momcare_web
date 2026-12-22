import { canonicalLevel, type RiskLevel } from "@/features/monitoring/types";

import type { Alert } from "./types";

/** What the alert charts count: only the rows the page has loaded, never a guess about the rest. */

export type AlertView = "age" | "step" | "clinician";

const HOUR = 1;
const DAY = 24;

/** Upper ends in hours; the last bar takes everything older. */
const AGES: { key: string; label: string; title: string; under: number }[] = [
  { key: "h1", label: "< 1 h", title: "Under 1 hour", under: HOUR },
  { key: "h6", label: "1–6 h", title: "1 to 6 hours", under: 6 },
  { key: "h24", label: "6–24 h", title: "6 to 24 hours", under: DAY },
  { key: "d3", label: "1–3 d", title: "1 to 3 days", under: 3 * DAY },
  { key: "d7", label: "3–7 d", title: "3 to 7 days", under: 7 * DAY },
  { key: "w4", label: "1–4 wk", title: "1 to 4 weeks", under: 28 * DAY },
  { key: "old", label: "> 4 wk", title: "Over 4 weeks", under: Infinity },
];

const STEPS: Record<number, string> = {
  1: "Clinician",
  2: "Team",
  3: "Administrator",
};

export const LEVELS = ["low", "medium", "high"] as const;
export type Level = (typeof LEVELS)[number];

export const NO_CLINICIAN = "none";

/** How long it has waited, or how long it took when it is closed. In hours. */
export function hoursOpen(alert: Alert, now: number = Date.now()): number {
  const end = alert.resolved_at ? new Date(alert.resolved_at).getTime() : now;
  return Math.max(0, (end - new Date(alert.raised_at).getTime()) / 3_600_000);
}

export const levelOf = (level: RiskLevel): Level =>
  (canonicalLevel(level) ?? "high") as Level;

/** Which bar an alert stands in. */
export function barOf(
  alert: Alert,
  view: AlertView,
  now: number = Date.now()
): string {
  if (view === "step") return String(alert.tier);
  if (view === "clinician") return alert.provider_name || NO_CLINICIAN;
  const hours = hoursOpen(alert, now);
  return (AGES.find((a) => hours < a.under) ?? AGES[AGES.length - 1]).key;
}

export interface AlertBar {
  key: string;
  label: string;
  title: string;
  parts: { key: Level; value: number }[];
}

/** The bars of one view, each split by level. */
export function alertBars(
  alerts: Alert[],
  view: AlertView,
  now: number = Date.now()
): AlertBar[] {
  const frame: { key: string; label: string; title: string }[] =
    view === "age"
      ? AGES.map(({ key, label, title }) => ({ key, label, title }))
      : view === "step"
        ? [1, 2, 3].map((tier) => ({
            key: String(tier),
            label: STEPS[tier],
            title:
              alerts.find((a) => a.tier === tier)?.tier_label ?? STEPS[tier],
          }))
        : [...new Set(alerts.map((a) => barOf(a, "clinician")))].map((key) => ({
            key,
            label: key === NO_CLINICIAN ? "Nobody" : key.replace(/^Dr\.? /, ""),
            title: key === NO_CLINICIAN ? "Nobody assigned" : key,
          }));
  const bars = frame.map((bar) => ({
    ...bar,
    parts: LEVELS.map((level) => ({
      key: level,
      value: alerts.filter(
        (a) => barOf(a, view, now) === bar.key && levelOf(a.level) === level
      ).length,
    })),
  }));
  if (view !== "clinician") return bars;
  const total = (bar: AlertBar) => bar.parts.reduce((n, p) => n + p.value, 0);
  return bars.sort((a, b) => total(b) - total(a));
}

/** How many of each level, worst first. */
export function levelCounts(alerts: Alert[]): { key: Level; value: number }[] {
  return [...LEVELS].reverse().map((level) => ({
    key: level,
    value: alerts.filter((a) => levelOf(a.level) === level).length,
  }));
}

export interface AlertPick {
  level: Level | null;
  bar: string | null;
}

export function pickAlerts(
  alerts: Alert[],
  view: AlertView,
  pick: AlertPick,
  now: number = Date.now()
): Alert[] {
  return alerts.filter(
    (a) =>
      (!pick.level || levelOf(a.level) === pick.level) &&
      (!pick.bar || barOf(a, view, now) === pick.bar)
  );
}

/** Open alerts whose next step should already have happened. */
export const pastDeadline = (alerts: Alert[], now: number = Date.now()) =>
  alerts.filter(
    (a) =>
      a.status === "open" &&
      a.next_escalation_at !== null &&
      new Date(a.next_escalation_at).getTime() < now
  ).length;

/**
 * Who has waited longest: unanswered alerts first (when there are none, the
 * answered ones still open), and on the closed tab the ones that took longest.
 */
export function longestWaiting(
  alerts: Alert[],
  n: number,
  now: number = Date.now()
): Alert[] {
  const unanswered = alerts.filter((a) => a.status === "open");
  return [...(unanswered.length ? unanswered : alerts)]
    .sort((a, b) => hoursOpen(b, now) - hoursOpen(a, now))
    .slice(0, n);
}
