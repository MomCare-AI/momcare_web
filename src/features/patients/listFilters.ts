import { riskLabel } from "@/features/monitoring/types";
import {
  latestRisk,
  monthRisk,
  type PatientListItem,
  type PregnancyStatus,
} from "./types";

/** The Advanced filters: what each field reads from a row of the list. */
export type FilterField =
  | "full_name"
  | "risk_level"
  | "risk_month"
  | "status_label"
  | "care_manager"
  | "provider"
  | "nurse"
  | "language"
  | "weeks"
  | "reading_days"
  | "call_days"
  | "care_minutes"
  | "pregnancy_status"
  | "patient_status";

export type FilterCondition =
  "contains" | "not_contains" | "is" | "is_not" | "over" | "under";

export interface FilterRule {
  id: string;
  field: FilterField;
  condition: FilterCondition;
  value: string;
}

type Kind = "text" | "choice" | "number";

const PREGNANCY: Record<PregnancyStatus, string> = {
  active: "Active",
  delivered: "Delivered",
  miscarriage: "Miscarriage",
  termination: "Termination",
  stillbirth: "Stillbirth",
  ended_other: "Ended (other)",
};
const NOBODY = "Not assigned";

const daysSince = (at: string | null, now: number) =>
  at === null
    ? null
    : Math.max(0, Math.floor((now - new Date(at).getTime()) / 86_400_000));

const weeksOf = (p: PatientListItem) => {
  const match = /^\s*(\d+)\s*w/i.exec(p.gestational_age_display ?? "");
  return match ? Number(match[1]) : null;
};

/** Every field: how it is asked, and its value(s) on one patient. A number
 *  that is not known is null, and never counts as over or under anything. */
export const FILTER_FIELDS: Record<
  FilterField,
  {
    label: string;
    kind: Kind;
    unit?: string;
    read: (p: PatientListItem, now: number) => string[] | number | null;
  }
> = {
  full_name: { label: "Name", kind: "text", read: (p) => [p.full_name] },
  risk_level: {
    label: "Latest risk",
    kind: "choice",
    read: (p) => [riskLabel(latestRisk(p))],
  },
  risk_month: {
    label: "Risk this month",
    kind: "choice",
    read: (p) => [riskLabel(monthRisk(p) ?? null)],
  },
  status_label: {
    label: "Status",
    kind: "choice",
    read: (p) =>
      p.statuses.length ? p.statuses.map((x) => x.name) : ["No status"],
  },
  care_manager: {
    label: "Care manager",
    kind: "choice",
    read: (p) => [p.care_manager_name || NOBODY],
  },
  provider: {
    label: "Provider",
    kind: "choice",
    read: (p) => [p.provider_name || NOBODY],
  },
  nurse: {
    label: "Nurse",
    kind: "choice",
    read: (p) => [p.nurse_name || NOBODY],
  },
  language: {
    label: "Language",
    kind: "choice",
    read: (p) => [p.language || "Not recorded"],
  },
  weeks: {
    label: "Weeks of pregnancy",
    kind: "number",
    unit: "weeks",
    read: weeksOf,
  },
  reading_days: {
    label: "Days since last reading",
    kind: "number",
    unit: "days",
    read: (p, now) => daysSince(p.last_reading_at, now),
  },
  call_days: {
    label: "Days since last call",
    kind: "number",
    unit: "days",
    read: (p, now) => daysSince(p.last_monitoring_contact_at, now),
  },
  care_minutes: {
    label: "Care time this month",
    kind: "number",
    unit: "minutes",
    read: (p) => Math.floor((p.monitoring_seconds_this_month ?? 0) / 60),
  },
  pregnancy_status: {
    label: "Pregnancy",
    kind: "choice",
    read: (p) => [
      p.pregnancy_status
        ? PREGNANCY[p.pregnancy_status]
        : "No pregnancy recorded",
    ],
  },
  patient_status: {
    label: "Record",
    kind: "choice",
    read: (p) => [p.is_active ? "Active" : "Inactive"],
  },
};

export const CONDITIONS: Record<
  Kind,
  { value: FilterCondition; label: string }[]
> = {
  text: [
    { value: "contains", label: "contains" },
    { value: "not_contains", label: "does not contain" },
  ],
  choice: [
    { value: "is", label: "is" },
    { value: "is_not", label: "is not" },
  ],
  number: [
    { value: "over", label: "is over" },
    { value: "under", label: "is under" },
    { value: "is", label: "is exactly" },
  ],
};

/** The values this field really has in the list, for its picker. */
export function choicesOf(
  field: FilterField,
  patients: PatientListItem[]
): string[] {
  const found = new Set<string>();
  for (const p of patients) {
    const value = FILTER_FIELDS[field].read(p, 0);
    if (Array.isArray(value)) value.forEach((v) => found.add(v));
  }
  return [...found].sort((a, b) => a.localeCompare(b));
}

export function matchesRule(
  patient: PatientListItem,
  rule: FilterRule,
  now = Date.now()
): boolean {
  const actual = FILTER_FIELDS[rule.field].read(patient, now);
  if (!Array.isArray(actual)) {
    if (actual === null) return false;
    const asked = Number(rule.value);
    return rule.condition === "over"
      ? actual > asked
      : rule.condition === "under"
        ? actual < asked
        : actual === asked;
  }
  const typed = rule.value.trim().toLowerCase();
  const values = actual.map((v) => v.toLowerCase());
  switch (rule.condition) {
    case "contains":
      return values.some((v) => v.includes(typed));
    case "not_contains":
      return !values.some((v) => v.includes(typed));
    case "is_not":
      return !values.includes(typed);
    default:
      return values.includes(typed);
  }
}

export function describeRule(rule: FilterRule): string {
  const { label, kind, unit } = FILTER_FIELDS[rule.field];
  const condition = CONDITIONS[kind].find((c) => c.value === rule.condition);
  return `${label} ${condition?.label ?? ""} ${rule.value}${unit ? ` ${unit}` : ""}`;
}
