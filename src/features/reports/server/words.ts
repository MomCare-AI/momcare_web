import { ApiError } from "@/core/api/request";

import type {
  ExportReportKind,
  ExportStatus,
  GroupBy,
  MaybeSmall,
} from "./types";

/** An absent rate is not zero: the server sends null when there is nothing to divide by. */
export const NO_VALUE = "—";

export function percentText(value: number | null | undefined): string {
  return value === null || value === undefined ? NO_VALUE : `${value}%`;
}

/** A count that may be hidden as "<5". */
export function countText(value: MaybeSmall | null | undefined): string {
  if (value === null || value === undefined) return NO_VALUE;
  return typeof value === "number" ? value.toLocaleString("en-US") : value;
}

export function minutesText(value: number | null | undefined): string {
  if (value === null || value === undefined) return NO_VALUE;
  if (value < 1) return "under 1 min";
  if (value < 60) return `${value} min`;
  const h = Math.floor(value / 60);
  const m = Math.round(value - h * 60);
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

export function hoursText(value: number | null | undefined): string {
  if (value === null || value === undefined) return NO_VALUE;
  return `${value} h`;
}

/** "no_show" → "No show" when the server sends a code we have no wording for. */
export function humanise(code: string): string {
  const text = code.replace(/_/g, " ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const pick = (map: Record<string, string>, code: string) =>
  map[code] ?? humanise(code);

export const FEATURE_OFF_TEXT =
  "Report exports are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  typeof e === "object" &&
  e !== null &&
  (e as { code?: string }).code === "feature_disabled";

export const ALERT_SOURCES: Record<string, string> = {
  vitals: "Vitals",
  symptom: "Symptom report",
  lab: "Lab result",
  sos: "SOS",
  mental_health: "Mental-health screening",
};

export const ALERT_LEVELS: Record<string, string> = {
  medium: "Medium",
  high: "High",
};

export const RESOLUTIONS: Record<string, string> = {
  recovered: "Readings returned to range",
  handled: "Handled by a clinician",
  pregnancy_ended: "Pregnancy ended",
};

export const PREGNANCY_STATUS: Record<string, string> = {
  active: "Active",
  delivered: "Delivered",
  miscarriage: "Miscarriage",
  termination: "Termination",
  stillbirth: "Stillbirth",
  ended_other: "Ended, other",
};

export const APPOINTMENT_STATUS: Record<string, string> = {
  booked: "Booked, not yet marked",
  rescheduled: "Rescheduled",
  cancelled: "Cancelled",
  completed: "Completed",
  no_show: "No show",
};

export const BIRTH_MODES: Record<string, string> = {
  spontaneous_vaginal: "Spontaneous vaginal",
  assisted_vaginal: "Assisted vaginal",
  caesarean_elective: "Caesarean, planned",
  caesarean_emergency: "Caesarean, emergency",
};

export const BIRTH_OUTCOMES: Record<string, string> = {
  live_birth: "Live birth",
  fresh_stillbirth: "Fresh stillbirth",
  macerated_stillbirth: "Macerated stillbirth",
  early_neonatal_death: "Early neonatal death",
};

export const ROLE_NAMES: Record<string, string> = {
  provider: "Doctor",
  nurse: "Nurse",
  care_manager: "Care manager",
};

export const GROUPS: { value: GroupBy; label: string }[] = [
  { value: "clinician", label: "Who acknowledged" },
  { value: "location", label: "Branch" },
  { value: "level", label: "Alert level" },
  { value: "source", label: "Where it came from" },
];

export const REPORT_NAMES: Record<ExportReportKind, string> = {
  executive: "Executive report",
  anc_indicators: "WHO ANC indicators",
  alert_response: "Alert response times",
  patient_list: "Patient list",
  audit_log: "Access audit log",
  consent_report: "Consent report",
};

/** Only a hospital administrator may export these (they name people). */
export const ADMIN_ONLY_EXPORTS: ExportReportKind[] = [
  "patient_list",
  "audit_log",
  "consent_report",
];

/** These describe the hospital as it is now, so a date range means nothing for them. */
export const UNDATED_EXPORTS: ExportReportKind[] = [
  "patient_list",
  "consent_report",
];

/** The access log is a spreadsheet for an auditor, and covers the whole hospital. */
export const CSV_ONLY_EXPORTS: ExportReportKind[] = ["audit_log"];
export const WHOLE_HOSPITAL_EXPORTS: ExportReportKind[] = ["audit_log"];

export const EXPORT_STATUS_TEXT: Record<ExportStatus, string> = {
  queued: "Waiting to start",
  running: "Being built",
  ready: "Ready",
  failed: "Failed",
  expired: "Expired",
};

export const EXPORT_STATUS_BADGE: Record<ExportStatus, string> = {
  queued: "mc-badge-neutral",
  running: "mc-badge-info",
  ready: "mc-badge-stable",
  failed: "mc-badge-high",
  expired: "mc-badge-neutral",
};

/** The server allows at most 366 days in one report. */
export const MAX_DAYS = 366;

export function daysBetween(from: string, to: string): number | null {
  if (!from || !to) return null;
  const a = Date.parse(`${from}T00:00:00Z`);
  const b = Date.parse(`${to}T00:00:00Z`);
  if (Number.isNaN(a) || Number.isNaN(b)) return null;
  return Math.round((b - a) / 86_400_000) + 1;
}

/** A date range the server would refuse, said before asking. */
export function rangeProblem(from: string, to: string): string | null {
  if (!from && !to) return null;
  if (from && to) {
    const days = daysBetween(from, to);
    if (days !== null && days < 1)
      return "The end date is before the start date.";
    if (days !== null && days > MAX_DAYS)
      return `A report can cover at most ${MAX_DAYS} days.`;
  }
  return null;
}

export function formatBytes(n: number | null | undefined): string {
  if (n === null || n === undefined) return "";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

/** What to tell the person when a report or export request is refused. */
export function reportErrorText(e: unknown): string {
  if (e instanceof ApiError) {
    const f = e.fields;
    const first =
      f["from"]?.[0] ??
      f["to"]?.[0] ??
      f["filters.from"]?.[0] ??
      f["filters.to"]?.[0] ??
      f["filters.location"]?.[0] ??
      f["format"]?.[0] ??
      f["group_by"]?.[0];
    if (first) return first;
    if (e.status === 429)
      return "Too many export requests just now. Please wait a little and try again.";
    return e.message;
  }
  return e instanceof Error
    ? e.message
    : "Something went wrong. Please try again.";
}
