import type { CampScreening, Level } from "./types";

/** A UUID for one entry, so sending it twice stores it once (the server answers "duplicate"). */
export function newClientId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto)
    return crypto.randomUUID();
  const hex = (n: number) =>
    Array.from({ length: n }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join("");
  return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}

export const LEVEL_TEXT: Record<Level, string> = {
  low: "In range",
  medium: "Out of range: refer to a health facility",
  high: "Out of range: refer today",
};
export const LEVEL_TONE: Record<Level, "green" | "amber" | "red"> = {
  low: "green",
  medium: "amber",
  high: "red",
};

/** "BP 150/95 · Hb 9.8 g/dL" from the values a screening has. */
export function valuesText(
  s: Pick<CampScreening, "values" | "glucose_context">
) {
  const v = s.values;
  const parts: string[] = [];
  if (v.systolic_bp !== null && v.diastolic_bp !== null)
    parts.push(`BP ${v.systolic_bp}/${v.diastolic_bp} mmHg`);
  if (v.heart_rate !== null) parts.push(`Heart rate ${v.heart_rate} bpm`);
  if (v.body_temp_f !== null) parts.push(`Temperature ${v.body_temp_f} °F`);
  if (v.hemoglobin !== null) parts.push(`Hb ${v.hemoglobin} g/dL`);
  if (v.blood_glucose !== null)
    parts.push(
      `Glucose ${v.blood_glucose} mg/dL${
        s.glucose_context ? ` (${s.glucose_context.replace(/_/g, " ")})` : ""
      }`
    );
  return parts.join(" · ");
}

/** The messages in a refused entry's `errors` (field lists, nested blocks), without the machine `code`. */
export function rejectionText(errors: unknown): string {
  const out: string[] = [];
  const walk = (x: unknown, key = "") => {
    if (typeof x === "string") {
      if (key !== "code") out.push(x);
    } else if (Array.isArray(x)) x.forEach((i) => walk(i, key));
    else if (x && typeof x === "object")
      Object.entries(x).forEach(([k, v]) => walk(v, k));
  };
  walk(errors);
  return out.join(" ") || "This screening could not be saved.";
}
