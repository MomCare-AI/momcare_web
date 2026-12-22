import { ApiError } from "@/core/api/request";
import { addDays, formatDay, todayIn } from "@/shared/lib/zoned";

import type {
  ComponentStatus,
  DayScore,
  ConditionKey,
  EntrySource,
  MealSlot,
  NutrientField,
  NutritionEntry,
  ScoreComponent,
} from "./types";
import { NUTRIENTS } from "./types";

export const OFF_TEXT =
  "The daily food log is switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const NOT_REVIEWED =
  "Estimates from food tables, not reviewed by a dietitian or an obstetrician. The score is a prompt to talk about food, never a diet plan.";

export const SLOT_ORDER: MealSlot[] = ["breakfast", "lunch", "dinner", "snack"];
export const SLOT_LABEL: Record<MealSlot, string> = {
  breakfast: "Breakfast",
  lunch: "Lunch",
  dinner: "Dinner",
  snack: "Snack",
};

export const SOURCE_LABEL: Record<EntrySource, string> = {
  search: "Picked from food search",
  typed: "Typed by her",
  photo: "From a meal photo she confirmed",
};

export const CONDITION_LABEL: Record<ConditionKey, string> = {
  anaemia: "Low haemoglobin (anaemia)",
  hypertension: "High blood pressure",
  diabetes: "Diabetes",
};

/** Days to show. The server allows 31 at most and ends the range on her own today, which may be a day off ours. */
export const RANGES = [7, 14, 30] as const;
export type RangeDays = (typeof RANGES)[number];
export const DEFAULT_RANGE: RangeDays = 7;

/** The `from` day for a range ending today in the hospital's zone; none for the server's own default of a week. */
export function fromFor(
  days: RangeDays,
  zone: string | null,
  now: number = Date.now()
): string | undefined {
  return days === DEFAULT_RANGE
    ? undefined
    : addDays(todayIn(zone, now), -(days - 1));
}

const NUTRIENT_SHORT: Record<NutrientField, { label: string; unit: string }> = {
  energy_kcal: { label: "Energy", unit: "kcal" },
  protein_g: { label: "Protein", unit: "g" },
  carbohydrate_g: { label: "Carbohydrate", unit: "g" },
  fat_g: { label: "Fat", unit: "g" },
  fibre_g: { label: "Fibre", unit: "g" },
  calcium_mg: { label: "Calcium", unit: "mg" },
  iron_mg: { label: "Iron", unit: "mg" },
  sodium_mg: { label: "Sodium", unit: "mg" },
};

const num = (n: number) =>
  Number.isInteger(n) ? String(n) : String(Math.round(n * 10) / 10);

/** The figures a food has, in a fixed order. A figure the food table did not have is left out, never shown as zero. */
export function nutrientText(e: NutritionEntry): string {
  if (!e.has_nutrients) return "No nutrient data for this food";
  return NUTRIENTS.filter((k) => e.nutrients[k] !== null)
    .map(
      (k) =>
        `${NUTRIENT_SHORT[k].label} ${num(e.nutrients[k] as number)} ${NUTRIENT_SHORT[k].unit}`
    )
    .join(", ");
}

/** "1.5 × 1 roti (40 g)", or just the serving when the count is not known. */
export function servingText(e: NutritionEntry): string {
  const serving =
    e.serving_description ||
    (e.serving_grams !== null ? `${num(e.serving_grams)} g` : "");
  if (e.servings === null) return serving;
  return serving
    ? `${num(e.servings)} × ${serving}`
    : `${num(e.servings)} serving${e.servings === 1 ? "" : "s"}`;
}

export const STATUS_TEXT: Record<ComponentStatus, string> = {
  met: "Reached",
  below: "Below the target",
  over: "Over the limit",
  above_range: "Above the advised share of energy",
  not_measurable: "Not over the limit",
};

/** The colour beside each state's words: reached is good, short is a care, over is a concern. */
export const STATUS_TONE: Record<
  ComponentStatus,
  "ok" | "medium" | "high" | "none"
> = {
  met: "ok",
  below: "medium",
  over: "high",
  above_range: "high",
  not_measurable: "none",
};

/**
 * What was counted beside the target. A food with no figure counts as nothing, so a counted amount that
 * is missing some is "at least" that much, and a limit that was not passed is never called safe.
 */
export function componentText(c: ScoreComponent): string {
  if (c.counted === null)
    return `${c.kind === "limit" ? "At most" : "Target"} ${num(c.target)} ${c.unit}`;
  const lead = c.lower_bound ? "At least " : "";
  if (c.kind === "limit")
    return `${lead}${num(c.counted)} ${c.unit} counted, limit ${num(c.target)} ${c.unit}`;
  return `${lead}${num(c.counted)} of ${num(c.target)} ${c.unit}`;
}

/** The day, as the hospital reads it: `Mon 7 Dec 2026`. */
export function dayTitle(date: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!m) return date;
  const weekday = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday: "short",
  }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
  return `${weekday} ${formatDay(date)}`;
}

export const trimesterText = (t: 1 | 2 | 3 | null) =>
  t === null
    ? ""
    : t === 1
      ? "first trimester"
      : t === 2
        ? "second trimester"
        : "third trimester";

const shortDay = (date: string) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });

/** One bar a day, oldest first: the score a logged day earned. A day with nothing logged has no bar, never a zero. */
export function scoreBars(days: DayScore[]) {
  const sorted = [...days].sort((a, b) => a.date.localeCompare(b.date));
  const step = sorted.length <= 16 ? 1 : 4;
  return sorted.map((d, i) => ({
    key: d.date,
    label: (sorted.length - 1 - i) % step ? "" : shortDay(d.date),
    title:
      d.status === "scored"
        ? d.score === null
          ? `${dayTitle(d.date)}: no score`
          : dayTitle(d.date)
        : `${dayTitle(d.date)}: nothing logged`,
    parts: [
      { key: "score", value: d.status === "scored" ? (d.score ?? 0) : 0 },
    ],
  }));
}
