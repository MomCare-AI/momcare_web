import { canonicalLevel } from "@/features/monitoring/types";
import type { AxisBar, AxisSeries, Slice } from "@/shared/ui/charts";
import { latestRisk, monthRisk, type PatientListItem } from "./types";

/** What the Overview's main chart can lay the patients out by. */
export type ListView = "weeks" | "reading" | "call" | "time";

/** Part of the patient list, chosen on one of the Overview's charts. */
export type ListPick = {
  by: ListView | "risk" | "month";
  key: string;
} | null;

interface Band {
  key: string;
  label: string;
  /** Said in full, for the tooltip and for the label above the table. */
  title: string;
  /** The highest value still in this band. */
  to: number;
}

const HOUR = 3_600_000;
const NEVER = "never";

/** Four-week bands, the "month" the rest of the portal uses (28 days). */
const WEEKS: Band[] = [
  { key: "1", label: "0–8", title: "Weeks 0–8", to: 8 },
  { key: "2", label: "9–12", title: "Weeks 9–12", to: 12 },
  { key: "3", label: "13–16", title: "Weeks 13–16", to: 16 },
  { key: "4", label: "17–20", title: "Weeks 17–20", to: 20 },
  { key: "5", label: "21–24", title: "Weeks 21–24", to: 24 },
  { key: "6", label: "25–28", title: "Weeks 25–28", to: 28 },
  { key: "7", label: "29–32", title: "Weeks 29–32", to: 32 },
  { key: "8", label: "33–36", title: "Weeks 33–36", to: 36 },
  { key: "9", label: "37+", title: "Weeks 37 and over", to: Infinity },
];

/** How long ago, in hours. */
const since = (what: string): Band[] => [
  {
    key: "1",
    label: "24 hours",
    title: `${what} in the last 24 hours`,
    to: 24,
  },
  { key: "2", label: "2–3 days", title: `${what} 2–3 days ago`, to: 72 },
  { key: "3", label: "4–7 days", title: `${what} 4–7 days ago`, to: 168 },
  { key: "4", label: "8–14 days", title: `${what} 8–14 days ago`, to: 336 },
  { key: "5", label: "15–30 days", title: `${what} 15–30 days ago`, to: 720 },
  {
    key: "6",
    label: "Over 30 days",
    title: `${what} over 30 days ago`,
    to: Infinity,
  },
];

/** Monitoring time this month, in whole minutes. */
const MINUTES: Band[] = [
  { key: "1", label: "None", title: "No time this month", to: 0 },
  { key: "2", label: "1–9 min", title: "1–9 minutes this month", to: 9 },
  { key: "3", label: "10–19 min", title: "10–19 minutes this month", to: 19 },
  { key: "4", label: "20–39 min", title: "20–39 minutes this month", to: 39 },
  {
    key: "5",
    label: "40 min +",
    title: "40 minutes or more this month",
    to: Infinity,
  },
];

const BANDS: Record<ListView, Band[]> = {
  weeks: WEEKS,
  reading: [
    ...since("Last reading"),
    { key: NEVER, label: "Never", title: "No reading yet", to: NaN },
  ],
  call: [
    ...since("Last call"),
    { key: NEVER, label: "Never", title: "Never called", to: NaN },
  ],
  time: MINUTES,
};

export const LIST_VIEWS: {
  value: ListView;
  label: string;
  title: string;
  xLabel: string;
}[] = [
  {
    value: "weeks",
    label: "Pregnancy",
    title: "Patients by weeks of pregnancy",
    xLabel: "Weeks of pregnancy",
  },
  {
    value: "reading",
    label: "Last reading",
    title: "Patients by last reading",
    xLabel: "Time since the last reading",
  },
  {
    value: "call",
    label: "Last call",
    title: "Patients by last call",
    xLabel: "Time since the last call or visit note",
  },
  {
    value: "time",
    label: "Care time",
    title: "Patients by care time this month",
    xLabel: "Monitoring time logged this month",
  },
];

const RISKS = [
  { key: "high", label: "High", tone: "high" },
  { key: "medium", label: "Medium", tone: "medium" },
  { key: "low", label: "Low", tone: "low" },
  { key: "none", label: "Not assessed", tone: "none" },
] as const;

/** The parts of every bar, bottom to top: the ones to act on stand first. */
export const RISK_SERIES: AxisSeries[] = RISKS.map((risk) => ({ ...risk }));

const riskKey = (p: PatientListItem) => canonicalLevel(latestRisk(p)) ?? "none";
const monthKey = (p: PatientListItem) =>
  canonicalLevel(monthRisk(p) ?? null) ?? "none";

/** Whole weeks, or null when she has no current pregnancy. */
function weeksNow(p: PatientListItem): number | null {
  const match = /^\s*(\d+)\s*w/i.exec(p.gestational_age_display ?? "");
  if (!match || (p.pregnancy_status && p.pregnancy_status !== "active"))
    return null;
  return Number(match[1]);
}

const hoursSince = (at: string | null, now: number) =>
  at ? Math.max(0, (now - new Date(at).getTime()) / HOUR) : null;

/** Which band of a view a patient stands in, or null when in none. */
export function bandOf(
  view: ListView,
  p: PatientListItem,
  now = Date.now()
): string | null {
  const value =
    view === "weeks"
      ? weeksNow(p)
      : view === "reading"
        ? hoursSince(p.last_reading_at, now)
        : view === "call"
          ? hoursSince(p.last_monitoring_contact_at, now)
          : Math.floor((p.monitoring_seconds_this_month ?? 0) / 60);
  if (value === null) return view === "weeks" ? null : NEVER;
  return BANDS[view].find((band) => value <= band.to)?.key ?? null;
}

/** The listed patients laid out by one thing, each bar split by latest risk. */
export function viewBars(
  view: ListView,
  patients: PatientListItem[],
  now = Date.now()
): AxisBar[] {
  return BANDS[view].map(({ key, label, title }) => {
    const here = patients.filter((p) => bandOf(view, p, now) === key);
    return {
      key,
      label,
      title,
      parts: RISKS.map((risk) => ({
        key: risk.key,
        value: here.filter((p) => riskKey(p) === risk.key).length,
      })),
    };
  });
}

/** The three numbers that sum up a view. */
export function viewFigures(
  view: ListView,
  patients: PatientListItem[],
  now = Date.now()
): { value: string; label: string }[] {
  const count = (test: (p: PatientListItem) => boolean) =>
    String(patients.filter(test).length);

  if (view === "weeks")
    return [
      { value: count((p) => weeksNow(p) !== null), label: "pregnant now" },
      {
        value: count((p) => (weeksNow(p) ?? 0) >= 28),
        label: "in the third trimester",
      },
      {
        value: count((p) => (weeksNow(p) ?? 0) >= 36),
        label: "due within a month",
      },
    ];

  if (view === "time") {
    const minutes = patients.map((p) =>
      Math.floor((p.monitoring_seconds_this_month ?? 0) / 60)
    );
    const all = minutes.reduce((sum, m) => sum + m, 0);
    return [
      { value: duration(all), label: "logged this month" },
      {
        value: duration(
          patients.length ? Math.round(all / patients.length) : 0
        ),
        label: "per patient, on average",
      },
      {
        value: String(minutes.filter((m) => m === 0).length),
        label: "with no time yet",
      },
    ];
  }

  const at = (p: PatientListItem) =>
    hoursSince(
      view === "reading" ? p.last_reading_at : p.last_monitoring_contact_at,
      now
    );
  return view === "reading"
    ? [
        {
          value: count((p) => (at(p) ?? 999) <= 24),
          label: "read in 24 hours",
        },
        {
          value: count((p) => (at(p) ?? 0) > 168),
          label: "silent over a week",
        },
        { value: count((p) => at(p) === null), label: "no reading yet" },
      ]
    : [
        {
          value: count((p) => (at(p) ?? 999) <= 168),
          label: "called this week",
        },
        { value: count((p) => (at(p) ?? 0) > 720), label: "not for 30 days" },
        { value: count((p) => at(p) === null), label: "never called" },
      ];
}

/** "2h 15m", "45m". */
export function duration(minutes: number): string {
  if (minutes < 60) return `${minutes}m`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)}h${rest ? ` ${rest}m` : ""}`;
}

/** How the list splits by risk: the latest result, or this month's most common
 *  one. "Not assessed" is a part of its own: leaving it out would read as
 *  "everyone has been checked". */
export function riskSlices(
  patients: PatientListItem[],
  by: "risk" | "month" = "risk"
): Slice[] {
  const keyOf = by === "risk" ? riskKey : monthKey;
  return RISKS.map((risk) => ({
    ...risk,
    value: patients.filter((p) => keyOf(p) === risk.key).length,
  }));
}

export function pickPatients(
  patients: PatientListItem[],
  pick: ListPick,
  now = Date.now()
): PatientListItem[] {
  if (!pick) return patients;
  const { by, key } = pick;
  return patients.filter((p) =>
    by === "risk"
      ? riskKey(p) === key
      : by === "month"
        ? monthKey(p) === key
        : bandOf(by, p, now) === key
  );
}

/** What was picked, in words, for the label above the table. */
export function pickLabel(pick: ListPick): string | null {
  if (!pick) return null;
  if (pick.by !== "risk" && pick.by !== "month")
    return BANDS[pick.by].find((b) => b.key === pick.key)?.title ?? null;
  const risk = RISKS.find((r) => r.key === pick.key);
  if (!risk) return null;
  const words = risk.key === "none" ? risk.label : `${risk.label} risk`;
  return pick.by === "month" ? `${words} this month` : words;
}
