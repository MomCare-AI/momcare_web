import type {
  DayScore,
  NutritionEntry,
  NutritionLog,
  ScoreComponent,
} from "../types";

/** The hospital's own clock in the tests. */
export const ZONE = "Asia/Karachi";

const NONE = {
  energy_kcal: null,
  protein_g: null,
  carbohydrate_g: null,
  fat_g: null,
  fibre_g: null,
  calcium_mg: null,
  iron_mg: null,
  sodium_mg: null,
};

export const ROTI: NutritionEntry = {
  id: "e1",
  date: "2026-12-07",
  meal_slot: "breakfast",
  source: "search",
  provider: "pk_dishes",
  food_name: "Roti (chapati)",
  serving_description: "1 roti (40 g)",
  serving_grams: 40,
  servings: 2,
  note: "With tea.",
  nutrients: {
    energy_kcal: 240,
    protein_g: 7.5,
    carbohydrate_g: 46.2,
    fat_g: 3,
    fibre_g: 5.1,
    calcium_mg: 20,
    iron_mg: 2.4,
    sodium_mg: 4,
  },
  has_nutrients: true,
  photo_id: null,
  created_at: "2026-12-07T04:00:00Z",
  updated_at: "2026-12-07T04:00:00Z",
};

export const DAAL: NutritionEntry = {
  ...ROTI,
  id: "e2",
  meal_slot: "dinner",
  source: "photo",
  provider: "pk_dishes",
  food_name: "Daal",
  serving_description: "1 bowl",
  serving_grams: 200,
  servings: 1,
  note: "",
  nutrients: { ...ROTI.nutrients, energy_kcal: 180, protein_g: 12 },
  photo_id: "ph1",
};

/** A food she typed in herself: the tables had nothing for it. */
export const HOMEMADE: NutritionEntry = {
  ...ROTI,
  id: "e3",
  date: "2026-12-05",
  meal_slot: "snack",
  source: "typed",
  provider: "none",
  food_name: "Aunt's sweet",
  serving_description: "",
  serving_grams: null,
  servings: null,
  note: "",
  nutrients: NONE,
  has_nutrients: false,
  photo_id: null,
};

const component = (
  over: Partial<ScoreComponent> &
    Pick<ScoreComponent, "nutrient" | "label" | "unit" | "target">
): ScoreComponent => ({
  kind: "reach",
  weight: 1,
  sources: ["DRI_MACRO"],
  why: "",
  counted: null,
  points: null,
  status: null,
  in_score: true,
  lower_bound: false,
  ...over,
});

export const SCORED_DAY: DayScore = {
  date: "2026-12-07",
  status: "scored",
  score: 72,
  complete: true,
  entries_count: 2,
  entries_without_nutrients: 0,
  meals_logged: ["breakfast", "dinner"],
  components: [
    component({
      nutrient: "protein_g",
      label: "Protein",
      unit: "g",
      target: 71,
      counted: 19.5,
      points: 0.275,
      status: "below",
    }),
    component({
      nutrient: "iron_mg",
      label: "Iron",
      unit: "mg",
      target: 27,
      weight: 2,
      counted: 27.4,
      points: 1,
      status: "met",
      why: "Counts double: her haemoglobin is below the anaemia line.",
    }),
    component({
      nutrient: "sodium_mg",
      label: "Sodium",
      unit: "mg",
      kind: "limit",
      target: 2300,
      weight: 2,
      counted: 8,
      points: null,
      status: "not_measurable",
      in_score: false,
      why: "An upper limit with high blood pressure.",
    }),
  ],
  carbohydrate_share_of_energy: 43.9,
  explanation:
    "Score 72 out of 100: each nutrient earns up to its weight, by how close she came to the target.",
  entries: [DAAL, ROTI],
};

export const NOT_LOGGED_DAY: DayScore = {
  date: "2026-12-06",
  status: "not_logged",
  score: null,
  complete: false,
  entries_count: 0,
  entries_without_nutrients: 0,
  meals_logged: [],
  components: [],
  carbohydrate_share_of_energy: null,
  explanation: "Nothing logged for this day, so there is no score.",
  entries: [],
};

export const PARTIAL_DAY: DayScore = {
  date: "2026-12-05",
  status: "scored",
  score: 0,
  complete: false,
  entries_count: 1,
  entries_without_nutrients: 1,
  meals_logged: ["snack"],
  components: [
    component({
      nutrient: "protein_g",
      label: "Protein",
      unit: "g",
      target: 71,
      counted: 0,
      points: 0,
      status: "below",
      lower_bound: true,
    }),
    component({
      nutrient: "sodium_mg",
      label: "Sodium",
      unit: "mg",
      kind: "limit",
      target: 2300,
      counted: 3100,
      points: 0.35,
      status: "over",
      lower_bound: true,
    }),
  ],
  carbohydrate_share_of_energy: null,
  explanation:
    "Score 0 out of 100: each nutrient earns up to its weight. 1 food(s) had no nutrient data and count as nothing, so the real day may be better than this.",
  entries: [HOMEMADE],
};

export const LOG: NutritionLog = {
  pregnancy_id: "pg1",
  from: "2026-12-01",
  to: "2026-12-07",
  gestational_age: "28w 3d",
  trimester: 3,
  conditions: ["anaemia", "hypertension"],
  condition_evidence: {
    anaemia: {
      rule: "latest haemoglobin below 11 g/dL (WHO 2024, by trimester)",
      value: 9.8,
      recorded_at: "2026-12-01T05:00:00Z",
    },
    hypertension: {
      rule: "latest blood pressure above 140/90 mmHg",
      value: "150/95",
      recorded_at: "2026-12-04T05:00:00Z",
    },
  },
  days_logged: 2,
  average_score: 36,
  reviewed_by_clinician: false,
  days: [SCORED_DAY, NOT_LOGGED_DAY, PARTIAL_DAY],
};

export const EMPTY_LOG: NutritionLog = {
  ...LOG,
  conditions: [],
  condition_evidence: {},
  days_logged: 0,
  average_score: null,
  days: [{ ...NOT_LOGGED_DAY, date: "2026-12-07" }],
};

/** A day with food in every meal, logged in the wrong order on purpose. */
export const ALL_MEALS_DAY: DayScore = {
  ...SCORED_DAY,
  entries: [
    { ...ROTI, id: "s1", meal_slot: "snack", food_name: "Dates" },
    { ...ROTI, id: "s2", meal_slot: "dinner", food_name: "Daal chawal" },
    { ...ROTI, id: "s3", meal_slot: "lunch", food_name: "Sabzi" },
    { ...ROTI, id: "s4", meal_slot: "breakfast", food_name: "Paratha" },
  ],
};

/** Figures and amounts that do not come out round. */
export const PRECISE_DAY: DayScore = {
  ...SCORED_DAY,
  entries: [
    {
      ...ROTI,
      id: "p1",
      food_name: "Kheer",
      serving_description: "",
      serving_grams: null,
      servings: 2.25,
      nutrients: {
        ...ROTI.nutrients,
        energy_kcal: 123.456,
        protein_g: 12.34,
        carbohydrate_g: 40,
        fat_g: 0.04,
      },
    },
  ],
};

/** One nutrient in each state the server can name, and one the server did not judge. */
export const STATUS_DAY: DayScore = {
  ...SCORED_DAY,
  carbohydrate_share_of_energy: 0,
  components: [
    component({
      nutrient: "iron_mg",
      label: "Iron",
      unit: "mg",
      target: 27,
      counted: 30,
      status: "met",
    }),
    component({
      nutrient: "protein_g",
      label: "Protein",
      unit: "g",
      target: 71,
      counted: 20,
      status: "below",
    }),
    component({
      nutrient: "sodium_mg",
      label: "Sodium",
      unit: "mg",
      kind: "limit",
      target: 2300,
      counted: 3000,
      status: "over",
    }),
    component({
      nutrient: "carbohydrate_g",
      label: "Carbohydrate",
      unit: "g",
      target: 175,
      counted: 300,
      status: "above_range",
    }),
    component({
      nutrient: "fibre_g",
      label: "Fibre",
      unit: "g",
      kind: "limit",
      target: 28,
      counted: 4,
      status: "not_measurable",
    }),
    component({
      nutrient: "calcium_mg",
      label: "Calcium",
      unit: "mg",
      target: 1000,
      counted: null,
      status: null,
    }),
  ],
};
