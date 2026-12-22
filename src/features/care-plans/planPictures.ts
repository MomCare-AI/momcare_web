import type { MealName, MoveName } from "@/shared/faces/Motion";
import type { PlanItem } from "./types";

const MOVES: [RegExp, MoveName][] = [
  [/swim|pool|aqua|water/i, "swim"],
  [/walk|stroll/i, "walk"],
  [/squat|sit to stand/i, "squat"],
  [/pelvic|cat.?cow|all fours|kegel/i, "tilt"],
  [/breath|relax|meditat/i, "breathe"],
  [/stretch|yoga|arm raise/i, "stretch"],
];

/** The moving picture that shows this activity, or null when there is none:
 *  a plan must never show a different exercise from the one it asks for. */
export function moveFor(text: string): MoveName | null {
  return MOVES.find(([word]) => word.test(text))?.[1] ?? null;
}

const MEALS: MealName[] = ["breakfast", "lunch", "dinner", "snack"];
export function mealFor(slot: string | undefined): MealName | null {
  return MEALS.find((meal) => meal === slot?.toLowerCase()) ?? null;
}

/** Minutes a week for each activity that says how long and how often. */
export function weeklyMinutes(
  activities: PlanItem[]
): { text: string; minutes: number }[] {
  return activities.flatMap((a) =>
    a.duration_minutes && a.frequency_per_week
      ? [{ text: a.text, minutes: a.duration_minutes * a.frequency_per_week }]
      : []
  );
}
