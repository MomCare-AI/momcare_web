import type { ReferralPrefill } from "../community/types";

/** Shapes the camp-screening endpoints send (checked against `community/camps.py`). */

export type Level = "low" | "medium" | "high";

export interface ScreeningReason {
  metric: string;
  label: string;
  value: number;
  unit: string;
  level: Level;
  rule: string;
  source: string;
}

export interface CampScreening {
  id: string;
  camp_id: string | null;
  measured_at: string;
  values: {
    systolic_bp: number | null;
    diastolic_bp: number | null;
    heart_rate: number | null;
    body_temp_f: number | null;
    hemoglobin: number | null;
    blood_glucose: number | null;
  };
  glucose_context: string | null;
  level: Level | null;
  reasons: ScreeningReason[];
  suggested_referral: {
    urgency: ReferralPrefill["urgency"];
    text: string;
  } | null;
  corrects: string | null;
  created_at: string;
  /** A woman of the register; null for an anonymous walk-in. */
  member: { id: string; name: string } | null;
  walk_in: boolean;
  measured_by: string;
  referral: { id: string; status: string; urgency: string } | null;
}

export type Count = number | string; // "<5" stays text

export interface CampSummary {
  camp: { id: string; title: string; status: string; starts_at: string };
  screened: Count;
  registered_women: Count;
  walk_ins: Count;
  out_of_range: Count;
  refer_today: Count;
  referred: Count;
  enrolled: Count;
  evaluated_with: string;
}

export interface ScreeningFilters {
  level: "" | Level;
  /** "" = everyone, "true" = walk-ins only, "false" = named women only. */
  walkIn: "" | "true" | "false";
}

/** One woman's measurements. Empty values are left out of the request. */
export interface ScreeningEntry {
  client_id: string;
  /** Her register id, or none for a walk-in. */
  member: string | null;
  measured_at: string;
  systolic_bp?: number;
  diastolic_bp?: number;
  heart_rate?: number;
  body_temp_f?: number;
  hemoglobin?: number;
  blood_glucose?: number;
  glucose_context?: string;
}

export interface ScreeningOutcome {
  client_id: string;
  status: "created" | "duplicate" | "rejected" | "conflict";
  id?: string;
  errors?: unknown;
  data?: {
    level: Level | null;
    reasons: ScreeningReason[];
    suggested_referral: { urgency: string; text: string } | null;
    walk_in: boolean;
    referral_prefill: ReferralPrefill | null;
    advice: string | null;
  };
}

export interface BatchResult {
  results: ScreeningOutcome[];
  counts: Record<string, number>;
}

export const GLUCOSE_CONTEXTS: { value: string; label: string }[] = [
  { value: "fasting", label: "Fasting" },
  { value: "random", label: "Random" },
  { value: "post_meal_1h", label: "1 hour after a meal" },
  { value: "post_meal_2h", label: "2 hours after a meal" },
  { value: "unknown", label: "Not known" },
];
