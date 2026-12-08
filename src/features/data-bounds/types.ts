/** Where a set of normal ranges applies. A narrower level overrides a wider one. */
export type BoundScope =
  | { level: "organization" }
  | { level: "location"; id: string }
  | { level: "patient"; id: string };

export type BoundSourceLevel =
  "platform" | "organization" | "location" | "patient";

/** One safety-net metric's effective normal range, as the API reports it. */
export interface EffectiveBound {
  metric: string;
  label: string;
  unit: string;
  /** null = that side is not checked. */
  normal_min: number | null;
  normal_max: number | null;
  /** The platform's severe lines. They never change. */
  severe_low: number | null;
  severe_high: number | null;
  severe_high_operator: ">=" | ">";
  platform_normal_min: number | null;
  platform_normal_max: number | null;
  source_level: BoundSourceLevel;
  is_custom: boolean;
  updated_at: string | null;
  updated_by_name: string | null;
}

export interface EffectiveBounds {
  results: EffectiveBound[];
}

/** One saved change, newest first. A reset has `new_min`/`new_max` null. */
export interface BoundChange {
  id: string;
  level: "organization" | "location" | "patient";
  metric: string;
  location_name: string | null;
  patient_name: string | null;
  old_min: number | null;
  old_max: number | null;
  new_min: number | null;
  new_max: number | null;
  reason: string;
  changed_by_name: string | null;
  changed_at: string;
}

/** The request body item. Both null resets the metric to the inherited range. */
export interface BoundInput {
  metric: string;
  normal_min: number | null;
  normal_max: number | null;
}
