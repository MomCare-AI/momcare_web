import { ApiError } from "@/core/api/request";

import type {
  NgoScreening,
  OutcomeKind,
  ReferralStatus,
  SummaryArea,
  Urgency,
} from "./types";

export const FEATURE_OFF_TEXT =
  "Community referrals are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const NO_VALUE = "—";

export const STATUS_FILTERS: { value: string; label: string }[] = [
  { value: "open", label: "Open" },
  { value: "", label: "All" },
  { value: "enrolled", label: "Enrolled" },
  { value: "not_enrolled", label: "Not enrolled" },
  { value: "did_not_attend", label: "Did not attend" },
  { value: "closed", label: "Closed" },
  { value: "cancelled", label: "Cancelled by the NGO" },
];

export const URGENCY_FILTERS: { value: Urgency | ""; label: string }[] = [
  { value: "", label: "Any urgency" },
  { value: "emergency", label: "Emergency" },
  { value: "urgent", label: "Urgent" },
  { value: "routine", label: "Routine" },
];

export const URGENCY_LABEL: Record<Urgency, string> = {
  emergency: "Emergency",
  urgent: "Urgent",
  routine: "Routine",
};
export const URGENCY_BADGE: Record<Urgency, string> = {
  emergency: "mc-badge-high",
  urgent: "mc-badge-medium",
  routine: "mc-badge-neutral",
};

export const STATUS_BADGE: Record<ReferralStatus, string> = {
  sent: "mc-badge-info",
  received: "mc-badge-info",
  contacted: "mc-badge-info",
  enrolled: "mc-badge-stable",
  not_enrolled: "mc-badge-neutral",
  did_not_attend: "mc-badge-medium",
  closed: "mc-badge-neutral",
  cancelled: "mc-badge-neutral",
};

/** Sent, received and contacted: the ones a hospital can still work. */
export const isOpen = (s: ReferralStatus) =>
  s === "sent" || s === "received" || s === "contacted";

export const OUTCOMES: { value: OutcomeKind; label: string }[] = [
  { value: "contacted", label: "We contacted her" },
  { value: "not_enrolled", label: "She was not enrolled" },
  { value: "did_not_attend", label: "She did not attend" },
  { value: "closed", label: "Close this referral" },
];

export const REASON_LABEL: Record<string, string> = {
  declined_by_her: "She chose not to register",
  not_pregnant: "Not pregnant",
  already_registered: "Already registered with a hospital",
  outside_catchment: "Outside the hospital's area",
  could_not_reach: "The hospital could not reach her",
  did_not_come: "She did not come",
  duplicate: "A duplicate referral",
  referred_elsewhere: "Referred to another facility",
  moved_away: "She moved away",
  other: "Other",
};

export const reasonLabel = (code: string | null | undefined) =>
  code ? (REASON_LABEL[code] ?? code) : "";

/** What a hospital may still answer with: 'contacted' only before it was contacted, the rest while it is open. */
export const outcomesFor = (s: ReferralStatus) =>
  OUTCOMES.filter((o) =>
    o.value === "contacted" ? s === "sent" || s === "received" : isOpen(s)
  );

/** The reason a category needs: none for 'contacted', one of the server's list for the rest. */
export const needsReason = (choices: string[] | undefined) =>
  (choices?.length ?? 0) > 0;

export function outcomeProblem(
  outcome: string,
  reason: string,
  choices: Record<string, string[]> | undefined
): string | null {
  if (!outcome) return "Choose what happened.";
  const allowed = choices?.[outcome] ?? [];
  if (allowed.length > 0 && !reason) return "Choose the reason.";
  if (allowed.length > 0 && !allowed.includes(reason))
    return "Choose one of the listed reasons.";
  return null;
}

export function buildOutcome(
  outcome: OutcomeKind,
  reason: string,
  choices: Record<string, string[]> | undefined
) {
  const out: { outcome: OutcomeKind; reason?: string } = { outcome };
  if ((choices?.[outcome]?.length ?? 0) > 0 && reason) out.reason = reason;
  return out;
}

/** "Chak 12 GB, Faisalabad, Punjab" from the pieces the NGO knew. */
export function areaText(a: SummaryArea | null | undefined): string {
  if (!a) return "";
  return [a.village, a.admin2, a.admin1].filter(Boolean).join(", ");
}

/** "2027-02" as "Feb 2027". */
export function monthText(ym: string | null | undefined): string {
  const m = /^(\d{4})-(\d{2})$/.exec(ym ?? "");
  if (!m) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(+m[1], +m[2] - 1, 1)));
}

export const METHOD_LABEL: Record<string, string> = {
  verbal: "agreed out loud",
  signed: "signed",
  thumbprint: "gave a thumbprint",
};

/**
 * What the NGO measured, in words and units. These are the NGO's own numbers, shown as such: they are
 * never offered as a reading and the hospital measures again.
 */
export function screeningLines(s: NgoScreening): string[] {
  const v = s.values;
  const out: string[] = [];
  if (v.systolic_bp != null || v.diastolic_bp != null)
    out.push(
      `Blood pressure ${v.systolic_bp ?? NO_VALUE}/${v.diastolic_bp ?? NO_VALUE} mmHg`
    );
  if (v.heart_rate != null) out.push(`Heart rate ${v.heart_rate} bpm`);
  if (v.body_temp_f != null) out.push(`Temperature ${v.body_temp_f} °F`);
  if (v.hemoglobin != null) out.push(`Hemoglobin ${v.hemoglobin} g/dL`);
  if (v.blood_glucose != null)
    out.push(
      `Blood glucose ${v.blood_glucose} mg/dL${s.glucose_context ? ` (${s.glucose_context})` : ""}`
    );
  return out;
}
