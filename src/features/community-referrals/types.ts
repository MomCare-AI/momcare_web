export type ReferralStatus =
  | "sent"
  | "received"
  | "contacted"
  | "enrolled"
  | "not_enrolled"
  | "did_not_attend"
  | "closed"
  | "cancelled";

export type Urgency = "emergency" | "urgent" | "routine";

export type OutcomeKind =
  "contacted" | "not_enrolled" | "did_not_attend" | "closed";

export interface Reason {
  kind: string;
  code: string;
  label: string;
}

export interface ReferralRow {
  id: string;
  ngo: { name: string; phone: string | null };
  location: { id: string; name: string } | null;
  urgency: Urgency;
  reasons: Reason[];
  status: ReferralStatus;
  status_label: string;
  outcome_reason: string | null;
  name: string | null;
  area: SummaryArea | null;
  expected_delivery_month: string | null;
  has_ngo_screening: boolean;
  sent_at: string;
  received_at: string | null;
  contacted_at: string | null;
  outcome_at: string | null;
  cancelled_at: string | null;
  /** The patient she became, once she is enrolled. */
  patient_id: string | null;
}

export interface SummaryArea {
  country_code: string | null;
  admin1: string | null;
  admin2: string | null;
  village: string | null;
}

export interface SummarySign {
  code: string;
  label: string;
  severity: string;
}

export interface NgoScreening {
  /** "Measured by <NGO> on <date>. Not a hospital reading: please measure again." */
  label: string;
  measured_by: string;
  measured_at: string;
  values: Record<string, number | null>;
  glucose_context: string | null;
  level: string | null;
  rules_crossed: {
    label: string;
    value: number | string | null;
    unit: string | null;
    rule: string;
    source: string;
  }[];
}

export interface Summary {
  name: string | null;
  phone: string | null;
  age_years: number | null;
  date_of_birth: string | null;
  area: SummaryArea;
  expected_delivery_month: string | null;
  danger_signs: SummarySign[];
  ngo: { name: string; phone: string | null; badge: string | null };
  screening: NgoScreening | null;
}

export interface ReferralEvent {
  type: string;
  label: string;
  side: "ngo" | "hospital";
  reason: string | null;
  reason_label: string | null;
  /** A name only for her own side's events: the other side's never crosses. */
  by: string | null;
  at: string;
}

export interface ReferralDetail extends ReferralRow {
  summary: Summary;
  note: string;
  sent_by: string | null;
  consent: {
    acknowledged_at: string | null;
    text_version: string;
    method: string;
  };
  /** The onboarding form's pre-fill: identity only, never the NGO's screening as a reading. */
  prefill: {
    first_name: string | null;
    last_name: string | null;
    phone: string | null;
    date_of_birth: string | null;
    community_referral: string;
  };
  /** The fixed list of reasons per outcome: no free text travels back to the NGO. */
  outcome_choices: Record<OutcomeKind, string[]>;
  events: ReferralEvent[];
}

export interface OutcomeInput {
  outcome: OutcomeKind;
  reason?: string;
}

export interface ReferralFilters {
  /** "open" = sent, received or contacted; or one status */
  status?: string;
  urgency?: Urgency | "";
  page?: number;
}
