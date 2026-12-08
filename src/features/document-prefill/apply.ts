import { formatDay } from "@/shared/lib/zoned";

import type { ExtractedField, PrefillPurpose } from "./types";

/** The onboarding form's own words for the risk factors; the reader names them `pregnancy.<same>`. */
const RISK_FIELDS = [
  "previous_c_section",
  "previous_preeclampsia",
  "previous_gestational_diabetes",
  "previous_preterm_birth",
  "chronic_hypertension",
  "diabetes",
  "multiple_pregnancy",
] as const;

type Where = "form" | "pregnancy" | "labs" | "risk";
interface Place {
  where: Where;
  field: string;
  label: string;
}

const RISK_LABEL: Record<(typeof RISK_FIELDS)[number], string> = {
  previous_c_section: "Previous C-section",
  previous_preeclampsia: "Previous preeclampsia",
  previous_gestational_diabetes: "Previous gestational diabetes",
  previous_preterm_birth: "Previous preterm birth",
  chronic_hypertension: "Chronic hypertension",
  diabetes: "Diabetes",
  multiple_pregnancy: "Multiple pregnancy",
};

/** Where each key the reader may send lands on the form. A key not here is ignored, never guessed at. */
const PLACES: Record<string, Place> = {
  first_name: { where: "form", field: "first_name", label: "First name" },
  last_name: { where: "form", field: "last_name", label: "Last name" },
  date_of_birth: {
    where: "form",
    field: "date_of_birth",
    label: "Date of birth",
  },
  national_id: { where: "form", field: "national_id", label: "National ID" },
  address_line1: { where: "form", field: "address_line1", label: "Address" },
  phone: { where: "form", field: "phone", label: "Phone" },
  blood_group: { where: "form", field: "blood_group", label: "Blood group" },
  "pregnancy.lmp": {
    where: "pregnancy",
    field: "lmp",
    label: "Last menstrual period",
  },
  "pregnancy.edd": {
    where: "pregnancy",
    field: "edd",
    label: "Expected delivery date",
  },
  "pregnancy.edd_source": {
    where: "pregnancy",
    field: "edd_source",
    label: "How the date was set",
  },
  "pregnancy.gravida": {
    where: "pregnancy",
    field: "gravida",
    label: "Pregnancies (gravida)",
  },
  "pregnancy.para": {
    where: "pregnancy",
    field: "para",
    label: "Births (para)",
  },
  "first_visit_labs.hemoglobin": {
    where: "labs",
    field: "hemoglobin",
    label: "Haemoglobin",
  },
  "first_visit_labs.blood_glucose": {
    where: "labs",
    field: "blood_glucose",
    label: "Blood glucose",
  },
  "first_visit_labs.glucose_context": {
    where: "labs",
    field: "glucose_context",
    label: "When the glucose was taken",
  },
  ...Object.fromEntries(
    RISK_FIELDS.map((f) => [
      `pregnancy.${f}`,
      { where: "risk" as Where, field: f, label: RISK_LABEL[f] },
    ])
  ),
};

/** Which keys belong on which page of the form, so an ID card never offers a pregnancy value and the reverse. */
const FOR_PURPOSE: Record<PrefillPurpose, (key: string) => boolean> = {
  id_document: (key) => PLACES[key]?.where === "form" && key !== "blood_group",
  pregnancy_record: (key) =>
    key in PLACES && !(PLACES[key].where === "form" && key !== "blood_group"),
};

/** The form's current values, by the same keys the reader uses. Empty string = nothing typed (risk "unknown" is nothing). */
export type CurrentValues = Record<string, string>;

export interface Suggestion {
  key: string;
  label: string;
  /** The value as the form keeps it: always text. */
  value: string;
  /** The value as a person reads it. */
  shown: string;
  needsAttention: boolean;
  confidence: number;
  note: string;
  sourceText: string;
  /** What the form holds now when it is something else; null when empty. */
  replaces: string | null;
  /** The form already holds exactly this. */
  same: boolean;
  /** Offered ticked: nothing to look at closely and nothing of hers is replaced. */
  tickedByDefault: boolean;
}

const EDD_SOURCE: Record<string, string> = {
  lmp: "Last menstrual period",
  ultrasound: "Ultrasound",
  clinical: "Clinical estimate",
};
const CONTEXT: Record<string, string> = {
  fasting: "Fasting",
  random: "Random",
  post_meal_1h: "1 hour after a meal",
  post_meal_2h: "2 hours after a meal",
  unknown: "Timing unknown",
};
const DATE_KEYS = new Set(["date_of_birth", "pregnancy.lmp", "pregnancy.edd"]);

/** A value as a person reads it: dates in words, yes and no capitalised, units after the lab numbers. */
export function shownValue(key: string, value: string, unit?: string): string {
  if (DATE_KEYS.has(key)) return formatDay(value) || value;
  if (key === "pregnancy.edd_source") return EDD_SOURCE[value] ?? value;
  if (key === "first_visit_labs.glucose_context")
    return CONTEXT[value] ?? value;
  if (PLACES[key]?.where === "risk")
    return value === "yes" ? "Yes" : value === "no" ? "No" : value;
  if (key.startsWith("first_visit_labs.") && unit) return `${value} ${unit}`;
  return value;
}

/**
 * What the reader found that this part of the form can take, in a fixed order. Each is ticked only when it
 * needs no close look and would not replace something already typed or read: the person decides the rest.
 */
export function suggestionsFrom(
  purpose: PrefillPurpose,
  fields: Record<string, ExtractedField>,
  current: CurrentValues
): Suggestion[] {
  const wanted = FOR_PURPOSE[purpose];
  return Object.keys(PLACES)
    .filter((key) => key in fields && wanted(key))
    .map((key) => {
      const f = fields[key];
      const value = String(f.value ?? "").trim();
      const now = (current[key] ?? "").trim();
      const same = now !== "" && now === value;
      const replaces = now !== "" && !same ? shownValue(key, now) : null;
      const needsAttention = Boolean(f.needs_attention);
      return {
        key,
        label: PLACES[key].label,
        value,
        shown: shownValue(key, value, f.unit),
        needsAttention,
        confidence: f.confidence,
        note: f.note ?? "",
        sourceText: f.source_text ?? "",
        replaces,
        same,
        tickedByDefault:
          value !== "" && !same && !needsAttention && replaces === null,
      };
    })
    .filter((s) => s.value !== "" && fits(s.key, s.value));
}

const BLOOD_GROUPS = new Set([
  "A+",
  "A-",
  "B+",
  "B-",
  "AB+",
  "AB-",
  "O+",
  "O-",
]);
const EDD_SOURCES = new Set(["lmp", "ultrasound", "clinical"]);
const CONTEXTS = new Set([
  "fasting",
  "random",
  "post_meal_1h",
  "post_meal_2h",
  "unknown",
]);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Whether the form can hold this value: the reader is a guess, and the form has fixed choices and shapes. */
function fits(key: string, value: string): boolean {
  if (DATE_KEYS.has(key)) return ISO_DATE.test(value);
  if (key === "blood_group") return BLOOD_GROUPS.has(value);
  if (key === "pregnancy.edd_source") return EDD_SOURCES.has(value);
  if (key === "first_visit_labs.glucose_context") return CONTEXTS.has(value);
  if (key === "pregnancy.gravida" || key === "pregnancy.para")
    return /^\d{1,2}$/.test(value);
  if (
    key === "first_visit_labs.hemoglobin" ||
    key === "first_visit_labs.blood_glucose"
  )
    return /^\d{1,3}(\.\d{1,2})?$/.test(value);
  return true;
}

export interface PrefillPatch {
  form: Record<string, string>;
  pregnancy: Record<string, string>;
  labs: Record<string, string>;
  risk: Record<string, "yes" | "no">;
}

/** The values to put on the form for the suggestions the person ticked. A risk answer is only ever yes or no. */
export function patchFor(
  chosen: Pick<Suggestion, "key" | "value">[]
): PrefillPatch {
  const patch: PrefillPatch = { form: {}, pregnancy: {}, labs: {}, risk: {} };
  for (const { key, value } of chosen) {
    const place = PLACES[key];
    if (!place || value === "" || !fits(key, value)) continue;
    if (place.where === "risk") {
      if (value === "yes" || value === "no") patch.risk[place.field] = value;
    } else {
      patch[place.where][place.field] = value;
    }
  }
  return patch;
}

export function patchSize(patch: PrefillPatch): number {
  return (
    Object.keys(patch.form).length +
    Object.keys(patch.pregnancy).length +
    Object.keys(patch.labs).length +
    Object.keys(patch.risk).length
  );
}

/** The form's values by the reader's own keys, for the "replaces" check. */
export function currentValuesOf(parts: {
  form: Record<string, string>;
  pregnancy: Record<string, string>;
  labs: Record<string, string>;
  risk: Record<string, string>;
}): CurrentValues {
  const out: CurrentValues = {};
  for (const [key, place] of Object.entries(PLACES)) {
    const v = parts[place.where][place.field] ?? "";
    // "unknown" is the answer nobody gave; "random" is the form's starting glucose context, not something typed.
    if (place.where === "risk" && v === "unknown") continue;
    if (
      key === "first_visit_labs.glucose_context" ||
      key === "pregnancy.edd_source"
    )
      continue;
    out[key] = v;
  }
  return out;
}
