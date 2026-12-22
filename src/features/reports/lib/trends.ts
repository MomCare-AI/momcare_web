/**
 * The reports' charts, counted from the lists the page already has. No request
 * and no React here, so every number can be checked on its own
 * (see trends.test.ts).
 */
import { canonicalLevel } from "@/features/monitoring/types";
import { latestRisk, type PatientListItem } from "@/features/patients/types";
import type { StaffMember } from "@/features/staff/hooks/useStaff";
import type { AxisBar, AxisSeries } from "@/shared/ui/charts";

export type EnrolmentSplit = "risk" | "status";

export const ENROLMENT_SERIES: Record<EnrolmentSplit, AxisSeries[]> = {
  risk: [
    { key: "high", label: "High", tone: "high" },
    { key: "medium", label: "Medium", tone: "medium" },
    { key: "low", label: "Low", tone: "low" },
    { key: "none", label: "Not assessed", tone: "none" },
  ],
  status: [
    { key: "active", label: "Active", tone: "main" },
    { key: "inactive", label: "Inactive", tone: "ink" },
  ],
};

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

const partOf = (split: EnrolmentSplit, p: PatientListItem) =>
  split === "risk"
    ? (canonicalLevel(latestRisk(p)) ?? "none")
    : p.is_active
      ? "active"
      : "inactive";

/** Patients enrolled in each of the last `months` months, oldest first. */
export function enrolmentBars(
  patients: PatientListItem[],
  months: number,
  split: EnrolmentSplit,
  now: Date = new Date()
): AxisBar[] {
  return Array.from({ length: months }, (_, i) => {
    const start = new Date(
      now.getFullYear(),
      now.getMonth() - (months - 1 - i),
      1
    );
    const key = monthKey(start);
    const here = patients.filter((p) => enrolledIn(p, key));
    return {
      key,
      label: monthName(key).slice(0, 3),
      title: monthName(key),
      parts: ENROLMENT_SERIES[split].map((x) => ({
        key: x.key,
        value: here.filter((p) => partOf(split, p) === x.key).length,
      })),
    };
  });
}

/** Whether she was enrolled in that calendar month ("2026-12"). */
export const enrolledIn = (p: PatientListItem, month: string) =>
  monthKey(new Date(p.created_at)) === month;

/** "December 2026" for "2026-12"; anything else as it came. */
export function monthName(month: string): string {
  const m = /^(\d{4})-(\d{2})$/.exec(month);
  if (!m) return month;
  return new Date(Number(m[1]), Number(m[2]) - 1, 1).toLocaleDateString(
    "en-GB",
    { month: "long", year: "numeric" }
  );
}

export const barTotal = (bar: AxisBar) =>
  bar.parts.reduce((sum, p) => sum + p.value, 0);

/** The total, the average and the busiest bar of a chart over time. */
export function overTime(bars: AxisBar[]) {
  const total = bars.reduce((sum, b) => sum + barTotal(b), 0);
  const busiest = bars.reduce<AxisBar | null>(
    (best, bar) => (barTotal(bar) > (best ? barTotal(best) : 0) ? bar : best),
    null
  );
  return {
    total,
    average: bars.length ? Math.round((total / bars.length) * 10) / 10 : 0,
    busiest,
  };
}

/** Newest first. */
export const newestFirst = (patients: PatientListItem[]) =>
  [...patients].sort((a, b) => b.created_at.localeCompare(a.created_at));

const ROLES: { code: string; label: string }[] = [
  { code: "provider", label: "Doctors" },
  { code: "nurse", label: "Nurses" },
  { code: "care_manager", label: "Care managers" },
  { code: "hospital_admin", label: "Administrators" },
];

export const STAFF_SERIES: AxisSeries[] = [
  { key: "active", label: "Active", tone: "main" },
  { key: "pending", label: "Not activated yet", tone: "pink" },
  { key: "inactive", label: "Inactive", tone: "ink" },
];

/** What a member of staff counts as: one state each, so a bar adds up. */
export function staffState(
  m: Pick<StaffMember, "is_active" | "is_user_active" | "has_activated">
): "active" | "pending" | "inactive" {
  if (!m.is_active) return "inactive";
  if (!m.has_activated) return "pending";
  return m.is_user_active ? "active" : "inactive";
}

/** The team by role, each bar split by state. A role we have no name for keeps the server's. */
export function staffBars(staff: StaffMember[]): AxisBar[] {
  const known = ROLES.map((r) => r.code);
  const others = [
    ...new Map(
      staff
        .filter((m) => !known.includes(m.role_code))
        .map((m) => [m.role_code, m.role_name || m.role_code])
    ),
  ].map(([code, label]) => ({ code, label }));
  return [...ROLES, ...others].map(({ code, label }) => {
    const here = staff.filter((m) => m.role_code === code);
    return {
      key: code,
      label,
      parts: STAFF_SERIES.map((x) => ({
        key: x.key,
        value: here.filter((m) => staffState(m) === x.key).length,
      })),
    };
  });
}

const EXPERIENCE: { key: string; label: string; title: string; to: number }[] =
  [
    { key: "e0", label: "0–2", title: "0 to 2 years", to: 2 },
    { key: "e1", label: "3–5", title: "3 to 5 years", to: 5 },
    { key: "e2", label: "6–10", title: "6 to 10 years", to: 10 },
    { key: "e3", label: "11–20", title: "11 to 20 years", to: 20 },
    { key: "e4", label: "Over 20", title: "Over 20 years", to: Infinity },
  ];

/** The team by years of experience; nobody without a start date is guessed at. */
export function experienceBars(
  staff: Pick<StaffMember, "years_of_experience">[]
): AxisBar[] {
  const of = (years: number) => EXPERIENCE.find((x) => years <= x.to)?.key;
  const known = EXPERIENCE.map(({ key, label, title }) => ({
    key,
    label,
    title,
    parts: [
      {
        key: "known",
        value: staff.filter(
          (m) =>
            m.years_of_experience !== null && of(m.years_of_experience) === key
        ).length,
      },
    ],
  }));
  return [
    ...known,
    {
      key: "none",
      label: "Not given",
      title: "No start date on file",
      parts: [
        {
          key: "none",
          value: staff.filter((m) => m.years_of_experience === null).length,
        },
      ],
    },
  ];
}
