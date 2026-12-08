/**
 * What the staff read of a woman's daily food log (`/api/pregnancies/{id}/nutrition-log|nutrition-score/`),
 * as `modules/pregnancy/nutrition/api/views.py` sends it. Staff never write her log. Every nutrient is an
 * estimate looked up from a food table; nothing here has been reviewed by a dietitian or an obstetrician.
 */
export type MealSlot = "breakfast" | "lunch" | "dinner" | "snack";
export type EntrySource = "search" | "typed" | "photo";

export const NUTRIENTS = [
  "energy_kcal",
  "protein_g",
  "carbohydrate_g",
  "fat_g",
  "fibre_g",
  "calcium_mg",
  "iron_mg",
  "sodium_mg",
] as const;
export type NutrientField = (typeof NUTRIENTS)[number];

/** Each is null when the food table had no figure: a missing amount is never a zero. */
export type Nutrients = Record<NutrientField, number | null>;

export interface NutritionEntry {
  id: string;
  /** The day she logged it for, YYYY-MM-DD. */
  date: string;
  meal_slot: MealSlot;
  source: EntrySource;
  provider: string;
  food_name: string;
  serving_description: string;
  serving_grams: number | null;
  servings: number | null;
  note: string;
  nutrients: Nutrients;
  has_nutrients: boolean;
  photo_id: string | null;
  created_at: string;
  updated_at: string;
}

export type ComponentStatus =
  "met" | "below" | "over" | "above_range" | "not_measurable";

export interface ScoreComponent {
  nutrient: NutrientField;
  label: string;
  unit: string;
  /** "reach": at least the target. "limit": at most it. */
  kind: "reach" | "limit";
  target: number;
  weight: number;
  sources: string[];
  /** Why this one counts as it does for her (a condition doubling it, say). */
  why: string;
  counted: number | null;
  points: number | null;
  status: ComponentStatus | null;
  in_score: boolean;
  /** Some food had no figure for it, so `counted` is at least that much. */
  lower_bound: boolean;
}

export type DayStatus = "not_logged" | "scored";

export interface DayScore {
  date: string;
  status: DayStatus;
  /** Null when nothing was logged: no score, never zero. */
  score: number | null;
  complete: boolean;
  entries_count: number;
  entries_without_nutrients: number;
  meals_logged: MealSlot[];
  components: ScoreComponent[];
  carbohydrate_share_of_energy: number | null;
  explanation: string;
  entries: NutritionEntry[];
}

export type ConditionKey = "anaemia" | "hypertension" | "diabetes";

export interface ConditionEvidence {
  rule: string;
  value: number | string | null;
  recorded_at?: string;
}

export interface NutritionLog {
  pregnancy_id: string;
  from: string;
  to: string;
  /** e.g. "28w 3d"; null without an estimated due date. */
  gestational_age: string | null;
  trimester: 1 | 2 | 3 | null;
  conditions: ConditionKey[];
  condition_evidence: Partial<Record<ConditionKey, ConditionEvidence>>;
  days_logged: number;
  average_score: number | null;
  reviewed_by_clinician: false;
  /** Newest day first. */
  days: DayScore[];
}
