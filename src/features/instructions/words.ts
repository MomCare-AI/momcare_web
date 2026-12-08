import type { InstructionCategory } from "./types";

export const CATEGORIES: { value: InstructionCategory; label: string }[] = [
  { value: "care_advice", label: "Care advice" },
  { value: "medicine_reminder", label: "Medicine reminder" },
  { value: "diet_note", label: "Diet note" },
  { value: "other", label: "Other" },
];

export const TEXT_MIN = 3;
export const TEXT_MAX = 2000;
