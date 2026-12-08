import { VITAL_LIMITS } from "@/features/monitoring/vitalLimits";
import { ApiError } from "@/core/api/request";
import { zonedInputToIso } from "@/shared/lib/zoned";

import type {
  ChecklistAnswer,
  ContactStatus,
  Dipstick,
  Movements,
  Oedema,
  Presentation,
  Visit,
  VisitCorrection,
  VisitInput,
  WeightStatus,
} from "./types";

export const FEATURE_OFF_TEXT =
  "Antenatal visits are switched off for this hospital. Ask your platform administrator if this is not expected.";

export const isFeatureOff = (e: unknown) =>
  e instanceof ApiError && e.code === "feature_disabled";

export const NO_VALUE = "—";

export const MOVEMENTS: { value: Movements; label: string }[] = [
  { value: "not_asked", label: "Not asked" },
  { value: "felt", label: "Felt as usual" },
  { value: "reduced", label: "Reduced" },
  { value: "absent", label: "Absent" },
];

export const PRESENTATIONS: { value: Presentation; label: string }[] = [
  { value: "", label: "Not examined" },
  { value: "cephalic", label: "Head down (cephalic)" },
  { value: "breech", label: "Breech" },
  { value: "transverse", label: "Transverse" },
  { value: "unknown", label: "Unknown" },
];

/** From this week the baby's position starts to matter for the birth plan (the server enforces it). */
export const PRESENTATION_FROM_WEEK = 36;

export const OEDEMA: { value: Oedema; label: string }[] = [
  { value: "", label: "Not examined" },
  { value: "none", label: "None" },
  { value: "feet_ankles", label: "Feet and ankles" },
  { value: "legs", label: "Legs" },
  { value: "face_or_generalised", label: "Face or all over" },
];

export const DIPSTICK: { value: Dipstick; label: string }[] = [
  { value: "not_tested", label: "Not tested" },
  { value: "negative", label: "Negative" },
  { value: "trace", label: "Trace" },
  { value: "1+", label: "1+" },
  { value: "2+", label: "2+" },
  { value: "3+", label: "3+" },
  { value: "4+", label: "4+" },
];

export const GLUCOSE_CONTEXTS = [
  { value: "fasting", label: "Fasting" },
  { value: "random", label: "Random" },
  { value: "post_meal_1h", label: "1 hour after a meal" },
  { value: "post_meal_2h", label: "2 hours after a meal" },
  { value: "unknown", label: "Timing unknown" },
];

export const CHECKLIST_ANSWERS: {
  value: "" | ChecklistAnswer;
  label: string;
}[] = [
  { value: "", label: "Not recorded" },
  { value: "done", label: "Done" },
  { value: "not_done", label: "Not done" },
  { value: "declined", label: "She declined" },
  { value: "not_applicable", label: "Does not apply" },
];

export const CHECKLIST_LABEL: Record<ChecklistAnswer, string> = {
  done: "Done",
  not_done: "Not done",
  declined: "She declined",
  not_applicable: "Does not apply",
};

export const MOVEMENT_LABEL = Object.fromEntries(
  MOVEMENTS.map((m) => [m.value, m.label])
) as Record<Movements, string>;
const label = (list: { value: string; label: string }[], value: string) =>
  list.find((o) => o.value === value)?.label ?? value;
export const presentationLabel = (v: string) => label(PRESENTATIONS, v);
export const oedemaLabel = (v: string) => label(OEDEMA, v);

export const CONTACT_LABEL: Record<ContactStatus, string> = {
  done: "Done",
  upcoming: "Coming up",
  due: "Due now",
  overdue: "Overdue",
  missed: "Missed",
  not_applicable: "No longer applies",
  unknown: "No due date to work from",
};

export const CONTACT_BADGE: Record<ContactStatus, string> = {
  done: "mc-badge-stable",
  upcoming: "mc-badge-neutral",
  due: "mc-badge-info",
  overdue: "mc-badge-medium",
  missed: "mc-badge-high",
  not_applicable: "mc-badge-neutral",
  unknown: "mc-badge-neutral",
};

export const WEIGHT_LABEL: Record<WeightStatus, string> = {
  below: "Below the expected range",
  within: "Within the expected range",
  above: "Above the expected range",
  unknown: "Cannot be compared yet",
};

export const WEIGHT_BADGE: Record<WeightStatus, string> = {
  below: "mc-badge-medium",
  within: "mc-badge-stable",
  above: "mc-badge-medium",
  unknown: "mc-badge-neutral",
};

/** What the weight chart still needs, in plain words. */
export const MISSING_LABEL: Record<string, string> = {
  height_cm: "her height",
  pre_pregnancy_weight_kg: "her weight before pregnancy",
  edd: "her due date",
};

export const BMI_LABEL: Record<string, string> = {
  underweight: "Underweight",
  normal: "Normal weight",
  overweight: "Overweight",
  obese: "Obese",
};

/** 24 hours after it is saved a visit is read-only; the server holds the line, this only says when. */
export const canCorrect = (
  v: Visit,
  canWrite: boolean,
  now: number = Date.now()
) => canWrite && v.is_editable && new Date(v.editable_until).getTime() > now;

// ── The form ───────────────────────────────────────────────────────────────────

export interface VisitForm {
  visitedAt: string; // datetime-local in the branch's zone
  contact: string; // "" = chosen by the server from her gestational age
  systolic: string;
  diastolic: string;
  heartRate: string;
  temperature: string;
  spo2: string;
  respiratoryRate: string;
  hemoglobin: string;
  glucose: string;
  glucoseContext: string;
  weight: string;
  fundalHeight: string;
  fetalHeartRate: string;
  fetalHeartNotHeard: boolean;
  movements: Movements;
  presentation: Presentation;
  oedema: Oedema;
  urineProtein: Dipstick;
  urineGlucose: Dipstick;
  checklist: Record<string, "" | ChecklistAnswer>;
  notes: string;
}

export const emptyForm = (visitedAt: string): VisitForm => ({
  visitedAt,
  contact: "",
  systolic: "",
  diastolic: "",
  heartRate: "",
  temperature: "",
  spo2: "",
  respiratoryRate: "",
  hemoglobin: "",
  glucose: "",
  glucoseContext: "random",
  weight: "",
  fundalHeight: "",
  fetalHeartRate: "",
  fetalHeartNotHeard: false,
  movements: "not_asked",
  presentation: "",
  oedema: "",
  urineProtein: "not_tested",
  urineGlucose: "not_tested",
  checklist: {},
  notes: "",
});

/** A form filled with a saved visit, for correcting it. */
export function formFromVisit(v: Visit, visitedAt: string): VisitForm {
  return {
    ...emptyForm(visitedAt),
    contact: v.contact_number === null ? "" : String(v.contact_number),
    weight: v.weight_kg ?? "",
    fundalHeight: v.fundal_height_cm ?? "",
    fetalHeartRate:
      v.fetal_heart_rate_bpm === null ? "" : String(v.fetal_heart_rate_bpm),
    fetalHeartNotHeard: v.fetal_heart_not_heard,
    movements: v.fetal_movements,
    presentation: v.presentation,
    oedema: v.oedema,
    urineProtein: v.urine_protein,
    urineGlucose: v.urine_glucose,
    checklist: { ...v.checklist },
    notes: v.notes,
  };
}

// The widest values the server accepts (backend `BODY_MEASURE_LIMITS` and the reading limits). They only
// stop a typing mistake from becoming a permanent record; whether a value is acceptable is the server's call.
export const MEASURE_LIMITS = {
  weight: { min: 30, max: 200, unit: "kg", label: "Weight" },
  fundalHeight: { min: 5, max: 50, unit: "cm", label: "Fundal height" },
  fetalHeartRate: { min: 50, max: 220, unit: "bpm", label: "Fetal heart rate" },
  spo2: { min: 50, max: 100, unit: "%", label: "Oxygen level" },
  respiratoryRate: { min: 4, max: 60, unit: "/min", label: "Breathing rate" },
} as const;

const NUMBER = /^\d+(\.\d+)?$/;

function check(
  raw: string,
  name: string,
  min: number,
  max: number,
  whole = false
): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (!NUMBER.test(v) || (whole && v.includes(".")))
    return `${name} must be ${whole ? "a whole " : "a "}number.`;
  const n = Number(v);
  if (n < min || n > max) return `${name} must be between ${min} and ${max}.`;
  return null;
}

/** The vitals boxes any visit form has. */
export interface VitalsFields {
  systolic: string;
  diastolic: string;
  heartRate: string;
  temperature: string;
  spo2: string;
  respiratoryRate: string;
  hemoglobin: string;
  glucose: string;
  glucoseContext: string;
}

/** The first problem with the typed vitals, or null. Shared by the antenatal and the postnatal visit forms. */
export function vitalsProblem(f: VitalsFields): string | null {
  const bp = f.systolic.trim() || f.diastolic.trim();
  if (bp && (!f.systolic.trim() || !f.diastolic.trim()))
    return "Blood pressure needs both the top and the bottom number.";
  const own: [string, string, number, number, boolean?][] = [
    [
      f.systolic,
      "Systolic pressure",
      VITAL_LIMITS.systolic_bp.min,
      VITAL_LIMITS.systolic_bp.max,
      true,
    ],
    [
      f.diastolic,
      "Diastolic pressure",
      VITAL_LIMITS.diastolic_bp.min,
      VITAL_LIMITS.diastolic_bp.max,
      true,
    ],
    [
      f.heartRate,
      "Heart rate",
      VITAL_LIMITS.heart_rate.min,
      VITAL_LIMITS.heart_rate.max,
      true,
    ],
    [
      f.temperature,
      "Temperature",
      VITAL_LIMITS.body_temp_f.min,
      VITAL_LIMITS.body_temp_f.max,
    ],
    [
      f.spo2,
      MEASURE_LIMITS.spo2.label,
      MEASURE_LIMITS.spo2.min,
      MEASURE_LIMITS.spo2.max,
      true,
    ],
    [
      f.respiratoryRate,
      MEASURE_LIMITS.respiratoryRate.label,
      MEASURE_LIMITS.respiratoryRate.min,
      MEASURE_LIMITS.respiratoryRate.max,
      true,
    ],
    [
      f.hemoglobin,
      "Haemoglobin",
      VITAL_LIMITS.hemoglobin.min,
      VITAL_LIMITS.hemoglobin.max,
    ],
    [
      f.glucose,
      "Blood sugar",
      VITAL_LIMITS.blood_glucose.min,
      VITAL_LIMITS.blood_glucose.max,
    ],
  ];
  for (const [raw, name, min, max, whole] of own) {
    const p = check(raw, name, min, max, whole);
    if (p) return p;
  }
  if (
    f.systolic.trim() &&
    f.diastolic.trim() &&
    Number(f.diastolic) >= Number(f.systolic)
  )
    return "The bottom blood-pressure number must be lower than the top one.";
  return null;
}

/** The first problem with the typed values, or null. Checked before anything is sent. */
export function formProblem(
  f: VisitForm,
  opts: { correcting: boolean }
): string | null {
  if (!opts.correcting) {
    const p = vitalsProblem(f);
    if (p) return p;
  }
  const w = MEASURE_LIMITS;
  for (const [raw, m, whole] of [
    [f.weight, w.weight, false],
    [f.fundalHeight, w.fundalHeight, false],
    [f.fetalHeartRate, w.fetalHeartRate, true],
  ] as const) {
    const p = check(raw, m.label, m.min, m.max, whole);
    if (p) return p;
  }
  if (f.fetalHeartRate.trim() && f.fetalHeartNotHeard)
    return "A fetal heart rate was entered, so it cannot also be 'not heard'.";
  if (f.contact.trim()) {
    const n = Number(f.contact);
    if (!Number.isInteger(n) || n < 1 || n > 8)
      return "The contact number is 1 to 8.";
  }
  return null;
}

export const num = (s: string) => (s.trim() ? Number(s) : undefined);

/** What to send for a new visit. Empty boxes are left out, never sent as 0. */
export function buildVisitInput(f: VisitForm, zone: string | null): VisitInput {
  const out: VisitInput = {};
  const at = zonedInputToIso(f.visitedAt, zone);
  if (at) out.visited_at = at;
  if (f.contact.trim()) out.contact_number = Number(f.contact);
  const vitals = buildVitals(f);
  if (vitals) out.vitals = vitals;
  Object.assign(out, measurements(f));
  const checklist = answered(f.checklist);
  if (Object.keys(checklist).length > 0) out.checklist = checklist;
  if (f.notes.trim()) out.notes = f.notes.trim();
  return out;
}

/** The vitals that were typed, as the server takes them. Empty boxes are left out, never sent as 0. */
export function buildVitals(f: VitalsFields): VisitInput["vitals"] | undefined {
  const vitals: NonNullable<VisitInput["vitals"]> = {};
  const set = <K extends keyof NonNullable<VisitInput["vitals"]>>(
    k: K,
    v: number | undefined
  ) => {
    if (v !== undefined) vitals[k] = v as never;
  };
  set("systolic_bp", num(f.systolic));
  set("diastolic_bp", num(f.diastolic));
  set("heart_rate", num(f.heartRate));
  set("body_temp_f", num(f.temperature));
  set("spo2", num(f.spo2));
  set("respiratory_rate", num(f.respiratoryRate));
  set("hemoglobin", num(f.hemoglobin));
  set("blood_glucose", num(f.glucose));
  if (num(f.glucose) !== undefined) vitals.glucose_context = f.glucoseContext;
  return Object.keys(vitals).length > 0 ? vitals : undefined;
}

function measurements(f: VisitForm): VisitCorrection {
  const out: VisitCorrection = {};
  if (num(f.weight) !== undefined) out.weight_kg = num(f.weight);
  if (num(f.fundalHeight) !== undefined)
    out.fundal_height_cm = num(f.fundalHeight);
  if (num(f.fetalHeartRate) !== undefined)
    out.fetal_heart_rate_bpm = num(f.fetalHeartRate);
  if (f.fetalHeartNotHeard) out.fetal_heart_not_heard = true;
  if (f.movements !== "not_asked") out.fetal_movements = f.movements;
  if (f.presentation) out.presentation = f.presentation;
  if (f.oedema) out.oedema = f.oedema;
  if (f.urineProtein !== "not_tested") out.urine_protein = f.urineProtein;
  if (f.urineGlucose !== "not_tested") out.urine_glucose = f.urineGlucose;
  return out;
}

function answered(c: VisitForm["checklist"]): Record<string, ChecklistAnswer> {
  const out: Record<string, ChecklistAnswer> = {};
  for (const [code, a] of Object.entries(c)) if (a) out[code] = a;
  return out;
}

/** A correction sends only what changed, so a field nobody touched is never rewritten. */
export function buildCorrection(f: VisitForm, v: Visit): VisitCorrection {
  const out: VisitCorrection = {};
  const same = <T>(a: T, b: T) => a === b;
  const contact = f.contact.trim() ? Number(f.contact) : null;
  if (!same(contact, v.contact_number)) out.contact_number = contact;
  const numberField = (
    raw: string,
    current: string | number | null,
    key: keyof VisitCorrection
  ) => {
    const now = raw.trim() ? Number(raw) : null;
    const before = current === null || current === "" ? null : Number(current);
    if (now !== before) (out as Record<string, unknown>)[key] = now;
  };
  numberField(f.weight, v.weight_kg, "weight_kg");
  numberField(f.fundalHeight, v.fundal_height_cm, "fundal_height_cm");
  numberField(f.fetalHeartRate, v.fetal_heart_rate_bpm, "fetal_heart_rate_bpm");
  if (f.fetalHeartNotHeard !== v.fetal_heart_not_heard)
    out.fetal_heart_not_heard = f.fetalHeartNotHeard;
  if (f.movements !== v.fetal_movements) out.fetal_movements = f.movements;
  if (f.presentation !== v.presentation) out.presentation = f.presentation;
  if (f.oedema !== v.oedema) out.oedema = f.oedema;
  if (f.urineProtein !== v.urine_protein) out.urine_protein = f.urineProtein;
  if (f.urineGlucose !== v.urine_glucose) out.urine_glucose = f.urineGlucose;
  const now = answered(f.checklist);
  if (JSON.stringify(sortKeys(now)) !== JSON.stringify(sortKeys(v.checklist)))
    out.checklist = now;
  if (f.notes.trim() !== v.notes.trim()) out.notes = f.notes.trim();
  return out;
}

function sortKeys(o: Record<string, unknown>) {
  return Object.fromEntries(
    Object.entries(o).sort(([a], [b]) => a.localeCompare(b))
  );
}

/** Whole weeks of pregnancy shown in the form header, null when she has no due date. */
export function weeksOf(
  ga: { weeks: number | null } | null | undefined
): number | null {
  return ga?.weeks ?? null;
}

export function decimalText(
  v: string | number | null | undefined,
  unit = ""
): string {
  if (v === null || v === undefined || v === "") return NO_VALUE;
  const n = Number(v);
  return `${Number.isNaN(n) ? v : n}${unit ? ` ${unit}` : ""}`;
}
