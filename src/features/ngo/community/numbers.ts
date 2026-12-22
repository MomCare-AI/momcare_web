import type { AxisBar } from "@/shared/ui/charts";
import type { CommunityMember, HomeVisit, SurveyQuestionResult } from "./types";

const MONTH = new Intl.DateTimeFormat("en-GB", { month: "short" });
const MONTH_YEAR = new Intl.DateTimeFormat("en-GB", {
  month: "short",
  year: "numeric",
});
const DAY_MS = 86_400_000;

/** After this many days without a visit a woman is on the list to visit. */
export const VISIT_EVERY = 30;

const monthOf = (value: string) => {
  const [y, m] = value.split("-").map(Number);
  return new Date(y, m - 1, 1);
};

/** `2027-02` as `Feb 2027`. */
export const monthWord = (value: string) => MONTH_YEAR.format(monthOf(value));

export function visitedLately(
  m: CommunityMember,
  now: number = Date.now()
): boolean {
  return (
    m.last_visit_at !== null &&
    now - new Date(m.last_visit_at).getTime() < VISIT_EVERY * DAY_MS
  );
}

const active = (members: CommunityMember[]) =>
  members.filter((m) => m.status === "active" && !m.deidentified);

const split = (members: CommunityMember[], now: number) => {
  const seen = members.filter((m) => visitedLately(m, now)).length;
  return [
    { key: "seen", value: seen },
    { key: "unseen", value: members.length - seen },
  ];
};

/** Babies due in each of the next nine months, the ones already due first. */
export function dueBars(
  members: CommunityMember[],
  now: number = Date.now()
): AxisBar[] {
  const today = new Date(now);
  const first = new Date(today.getFullYear(), today.getMonth(), 1);
  const known = active(members).filter((m) => m.expected_delivery_month);
  const inMonth = (from: Date, to: Date) =>
    known.filter((m) => {
      const due = monthOf(m.expected_delivery_month!);
      return due >= from && due < to;
    });
  const past = known.filter((m) => monthOf(m.expected_delivery_month!) < first);
  const months = Array.from({ length: 9 }, (_, i) => {
    const from = new Date(first.getFullYear(), first.getMonth() + i, 1);
    const to = new Date(first.getFullYear(), first.getMonth() + i + 1, 1);
    return {
      key: String(from.getTime()),
      label: MONTH.format(from),
      title: MONTH_YEAR.format(from),
      parts: split(inMonth(from, to), now),
    };
  });
  return past.length
    ? [
        {
          key: "past",
          label: "Earlier",
          title: "Due before this month",
          parts: split(past, now),
        },
        ...months,
      ]
    : months;
}

/** How many women each worker looks after. */
export function workerBars(
  members: CommunityMember[],
  now: number = Date.now()
): AxisBar[] {
  const groups = new Map<string, { name: string; list: CommunityMember[] }>();
  for (const m of active(members)) {
    const key = m.assigned_worker?.id ?? "none";
    const group = groups.get(key) ?? {
      name: m.assigned_worker?.name ?? "Nobody yet",
      list: [],
    };
    group.list.push(m);
    groups.set(key, group);
  }
  return [...groups]
    .map(([key, g]) => ({ key, label: g.name, parts: split(g.list, now) }))
    .sort((a, b) => sum(b) - sum(a));
}

const sum = (bar: AxisBar) => bar.parts.reduce((n, p) => n + p.value, 0);

/** Active women not seen lately, the soonest baby first. */
export function toVisit(
  members: CommunityMember[],
  now: number = Date.now()
): CommunityMember[] {
  const due = (m: CommunityMember) => m.expected_delivery_month ?? "9999-99";
  return active(members)
    .filter((m) => !visitedLately(m, now))
    .sort((a, b) => due(a).localeCompare(due(b)));
}

export type Finding = "emergency" | "sign" | "none";

/** The worst thing a visit found, in the server's own severity. */
export const findingOf = (v: HomeVisit): Finding =>
  v.danger_signs.length === 0
    ? "none"
    : v.danger_severity === "emergency"
      ? "emergency"
      : "sign";

/**
 * A question's answers as numbers for a chart; null when the server hid a
 * small count ("<5"), because a chart would have to guess its height.
 */
export function resultBars(
  q: SurveyQuestionResult
): { key: string; value: number }[] | null {
  const rows = Object.entries(q.counts ?? {});
  if (!rows.length || rows.some(([, v]) => typeof v !== "number")) return null;
  return rows.map(([key, value]) => ({ key, value: value as number }));
}
