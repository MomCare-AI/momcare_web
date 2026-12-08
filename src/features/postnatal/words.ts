import { ApiError } from "@/core/api/request";
import {
  MEASURE_LIMITS,
  buildVitals,
  num,
  vitalsProblem,
  type VitalsFields,
} from "@/features/visits/words";
import { isoToZonedInput, zonedInputToIso } from "@/shared/lib/zoned";

import type {
  Attendant,
  BirthMode,
  BirthPlace,
  BirthRecord,
  BirthRecordInput,
  Breasts,
  Complication,
  DischargeInput,
  DischargeReason,
  DoseAnswer,
  DoseCode,
  EpisodeStatus,
  Feeding,
  FpMethod,
  Lochia,
  Mood,
  Newborn,
  NewbornCheck,
  NewbornCord,
  NewbornFeeding,
  NewbornInput,
  NewbornJaundice,
  Outcome,
  Perineum,
  PncSchedule,
  PncStatus,
  PncVisit,
  PncVisitCorrection,
  PncVisitInput,
  Sex,
  TriState,
  Uterus,
  WeightCategory,
} from "./types";

export const NO_VALUE = "—";
export const NOTES_MAX = 2000;
export const MAX_BABIES = 6;
/** Not a clinical line: the widest values the server accepts, so a typing slip never becomes a record. */
export const BIRTH_WEIGHT = { min: 300, max: 6500 } as const;
export const BABY_WEIGHT = { min: 300, max: 8000 } as const;
export const BLOOD_LOSS = { min: 0, max: 5000 } as const;
export const PNC_CONTACTS = 4;

type Option<T extends string> = { value: T; label: string };
const label = (
  list: { value: string; label: string }[],
  value: string | null | undefined
) => list.find((o) => o.value === value)?.label ?? (value || NO_VALUE);

// ── The birth ──────────────────────────────────────────────────────────────────

export const PLACES: Option<BirthPlace>[] = [
  { value: "this_facility", label: "This hospital" },
  { value: "other_facility", label: "Another facility" },
  { value: "home", label: "Home" },
  { value: "in_transit", label: "On the way to a facility" },
];

export const MODES: Option<BirthMode>[] = [
  { value: "spontaneous_vaginal", label: "Spontaneous vaginal birth" },
  {
    value: "assisted_vaginal",
    label: "Assisted vaginal birth (vacuum or forceps)",
  },
  { value: "caesarean_elective", label: "Caesarean section, planned" },
  { value: "caesarean_emergency", label: "Caesarean section, emergency" },
];

export const ATTENDANTS: Option<Attendant>[] = [
  { value: "unknown", label: "Not known" },
  { value: "doctor", label: "Doctor" },
  { value: "midwife", label: "Midwife" },
  { value: "nurse", label: "Nurse" },
  { value: "lady_health_visitor", label: "Lady health visitor" },
  {
    value: "traditional_birth_attendant",
    label: "Traditional birth attendant",
  },
  { value: "relative_or_none", label: "A relative, or nobody" },
];

export const COMPLICATIONS: Option<Complication>[] = [
  { value: "pph", label: "Postpartum haemorrhage" },
  { value: "eclampsia", label: "Eclampsia" },
  { value: "obstructed_labour", label: "Obstructed labour" },
  {
    value: "perineal_tear_3_4",
    label: "Third- or fourth-degree perineal tear",
  },
  { value: "retained_placenta", label: "Retained placenta" },
  { value: "sepsis", label: "Sepsis" },
  { value: "other", label: "Other (describe it)" },
];

export const OUTCOMES: Option<Outcome>[] = [
  { value: "live_birth", label: "Live birth" },
  { value: "fresh_stillbirth", label: "Fresh stillbirth" },
  { value: "macerated_stillbirth", label: "Macerated stillbirth" },
  {
    value: "early_neonatal_death",
    label: "Early neonatal death (born alive, died within 7 days)",
  },
];

export const SEXES: Option<Sex>[] = [
  { value: "", label: "Not recorded" },
  { value: "female", label: "Girl" },
  { value: "male", label: "Boy" },
  { value: "indeterminate", label: "Indeterminate" },
];

export const TRI_STATES: Option<TriState>[] = [
  { value: "unknown", label: "Not known" },
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
];

export const DOSES: { code: DoseCode; label: string }[] = [
  { code: "bcg", label: "BCG" },
  { code: "opv0", label: "Oral polio vaccine, birth dose (OPV-0)" },
  { code: "hepb_birth", label: "Hepatitis B, birth dose" },
  { code: "vitamin_k", label: "Vitamin K" },
];

export const DOSE_ANSWERS: Option<DoseAnswer | "">[] = [
  { value: "", label: "Not recorded" },
  { value: "given", label: "Given" },
  { value: "not_given", label: "Not given" },
  { value: "unknown", label: "Not known" },
];

export const WEIGHT_CATEGORY_TEXT: Record<WeightCategory, string> = {
  extremely_low: "Extremely low birth weight (under 1000 g)",
  very_low: "Very low birth weight (under 1500 g)",
  low: "Low birth weight (under 2500 g)",
  normal: "Birth weight 2500 g or more",
};

export const FLAG_TEXT: Record<string, string> = {
  blood_loss_500_ml_or_more:
    "Estimated blood loss of 500 ml or more: the WHO line for postpartum haemorrhage. This is a prompt to look, not a diagnosis.",
};

export const placeLabel = (v: string) => label(PLACES, v);
export const modeLabel = (v: string) => label(MODES, v);
export const attendantLabel = (v: string) => label(ATTENDANTS, v);
export const complicationLabel = (v: string) => label(COMPLICATIONS, v);
export const outcomeLabel = (v: string) => label(OUTCOMES, v);
export const sexLabel = (v: string) => label(SEXES, v);
export const triLabel = (v: string | null) => label(TRI_STATES, v);
export const doseAnswerLabel = (v: string) => label(DOSE_ANSWERS, v);

export const bornAlive = (o: Outcome | "") =>
  o === "live_birth" || o === "early_neonatal_death";

/** "2 babies": the order is birth order. */
export const babyName = (n: Pick<Newborn, "order">, total: number) =>
  total > 1 ? `Baby ${n.order}` : "Baby";

/** 3 hours or 4 days after the birth, as a clinician would say it. */
export function afterBirth(
  p: { hours_after_birth: number; postnatal_day: number } | null
): string {
  if (!p) return "";
  if (p.hours_after_birth < 24)
    return `${p.hours_after_birth} hour${p.hours_after_birth === 1 ? "" : "s"} after the birth`;
  return `day ${p.postnatal_day} after the birth`;
}

/** 72 hours after it is saved the record is read-only; the server holds the line, this only says when. */
export const canCorrectBirth = (
  b: BirthRecord,
  canWrite: boolean,
  now: number = Date.now()
) => canWrite && b.is_editable && new Date(b.editable_until).getTime() > now;

export const canCorrectVisit = (
  v: PncVisit,
  canWrite: boolean,
  now: number = Date.now()
) => canWrite && v.is_editable && new Date(v.editable_until).getTime() > now;

// ── The birth form ─────────────────────────────────────────────────────────────

export interface BabyForm {
  order: number;
  /** A baby already on the record can be corrected but never removed. */
  saved: boolean;
  outcome: Outcome | "";
  sex: Sex;
  weight: string;
  apgar1: string;
  apgar5: string;
  resuscitated: TriState;
  breastfed: TriState | "";
  doses: Partial<Record<DoseCode, DoseAnswer | "">>;
  notes: string;
}

export interface BirthForm {
  /** datetime-local on the hospital's clock */
  deliveredAt: string;
  place: BirthPlace | "";
  facility: string;
  mode: BirthMode | "";
  bloodLoss: string;
  complications: Complication[];
  complicationsOther: string;
  attendedBy: Attendant;
  notes: string;
  babies: BabyForm[];
}

export const emptyBaby = (order: number, saved = false): BabyForm => ({
  order,
  saved,
  outcome: "",
  sex: "",
  weight: "",
  apgar1: "",
  apgar5: "",
  resuscitated: "unknown",
  breastfed: "",
  doses: {},
  notes: "",
});

export const emptyBirthForm = (deliveredAt: string): BirthForm => ({
  deliveredAt,
  place: "",
  facility: "",
  mode: "",
  bloodLoss: "",
  complications: [],
  complicationsOther: "",
  attendedBy: "unknown",
  notes: "",
  babies: [emptyBaby(1)],
});

const text = (n: number | null) => (n === null ? "" : String(n));

export function babyFormFrom(n: Newborn): BabyForm {
  return {
    order: n.order,
    saved: true,
    outcome: n.outcome,
    sex: n.sex,
    weight: text(n.birth_weight_g),
    apgar1: text(n.apgar_1),
    apgar5: text(n.apgar_5),
    resuscitated: n.resuscitated,
    breastfed: n.breastfed_within_1h ?? "",
    doses: { ...n.birth_doses },
    notes: n.notes,
  };
}

/** A form filled with the saved record, for correcting it. */
export function birthFormFrom(b: BirthRecord, zone: string | null): BirthForm {
  return {
    deliveredAt: isoToZonedInput(b.delivered_at, zone),
    place: b.place,
    facility: b.facility_name,
    mode: b.mode,
    bloodLoss: text(b.estimated_blood_loss_ml),
    complications: [...b.complications],
    complicationsOther: b.complications_other,
    attendedBy: b.attended_by,
    notes: b.notes,
    babies: b.newborns.map(babyFormFrom),
  };
}

const WHOLE = /^\d+$/;

function whole(
  raw: string,
  name: string,
  min: number,
  max: number
): string | null {
  const v = raw.trim();
  if (!v) return null;
  if (!WHOLE.test(v)) return `${name} must be a whole number.`;
  const n = Number(v);
  if (n < min || n > max) return `${name} must be between ${min} and ${max}.`;
  return null;
}

const SKEW_MS = 5 * 60_000;

/** The first problem with the birth form, or null. Checked before anything is sent. */
export function birthProblem(
  f: BirthForm,
  zone: string | null,
  now: number = Date.now()
): string | null {
  if (!f.deliveredAt) return "Say when the baby was born.";
  const iso = zonedInputToIso(f.deliveredAt, zone);
  if (!iso) return "Enter the time of the birth as a date and a time.";
  if (new Date(iso).getTime() > now + SKEW_MS)
    return "The birth cannot be in the future.";
  if (!f.place) return "Say where she gave birth.";
  if (!f.mode) return "Say how she gave birth.";
  const loss = whole(
    f.bloodLoss,
    "Estimated blood loss",
    BLOOD_LOSS.min,
    BLOOD_LOSS.max
  );
  if (loss) return loss;
  if (f.complications.includes("other") && !f.complicationsOther.trim())
    return "Describe the other complication.";
  if (f.notes.length > NOTES_MAX)
    return `The notes are at most ${NOTES_MAX} characters.`;
  if (f.babies.length < 1) return "Record at least one baby.";
  if (f.babies.length > MAX_BABIES) return `At most ${MAX_BABIES} babies.`;
  for (const [i, b] of f.babies.entries()) {
    const who = f.babies.length > 1 ? `Baby ${i + 1}` : "The baby";
    if (!b.outcome) return `${who}: say whether the baby was born alive.`;
    const w = whole(
      b.weight,
      `${who}'s birth weight`,
      BIRTH_WEIGHT.min,
      BIRTH_WEIGHT.max
    );
    if (w) return w;
    for (const [raw, name] of [
      [b.apgar1, "Apgar at 1 minute"],
      [b.apgar5, "Apgar at 5 minutes"],
    ] as const) {
      const a = whole(raw, `${who}: ${name}`, 0, 10);
      if (a) return a;
    }
    if (b.notes.length > NOTES_MAX)
      return `${who}: the notes are at most ${NOTES_MAX} characters.`;
  }
  return null;
}

function babyInput(b: BabyForm): NewbornInput {
  const alive = bornAlive(b.outcome);
  const out: NewbornInput = {
    order: b.order,
    outcome: b.outcome as Outcome,
    sex: b.sex,
    birth_weight_g: b.weight.trim() ? Number(b.weight) : null,
    apgar_1: b.apgar1.trim() ? Number(b.apgar1) : null,
    apgar_5: b.apgar5.trim() ? Number(b.apgar5) : null,
    resuscitated: b.resuscitated,
    notes: b.notes.trim(),
  };
  // Feeding and birth doses belong to a baby born alive: the server refuses them on a stillbirth.
  if (alive) {
    out.breastfed_within_1h = b.breastfed;
    out.birth_doses = Object.fromEntries(
      Object.entries(b.doses).filter(([, answer]) => answer)
    ) as NewbornInput["birth_doses"];
  }
  return out;
}

/**
 * The whole record, every time: the server replaces what it holds, so a correction that left a field out
 * could not clear it. A facility is named only for 'another facility' (the server refuses it otherwise).
 */
export function buildBirthInput(
  f: BirthForm,
  zone: string | null
): BirthRecordInput {
  return {
    delivered_at: zonedInputToIso(f.deliveredAt, zone) as string,
    place: f.place as BirthPlace,
    facility_name: f.place === "other_facility" ? f.facility.trim() : "",
    mode: f.mode as BirthMode,
    estimated_blood_loss_ml: f.bloodLoss.trim() ? Number(f.bloodLoss) : null,
    complications: f.complications,
    complications_other: f.complications.includes("other")
      ? f.complicationsOther.trim()
      : "",
    attended_by: f.attendedBy,
    notes: f.notes.trim(),
    newborns: f.babies.map(babyInput),
  };
}

// ── The postnatal contacts ─────────────────────────────────────────────────────

export const PNC_STATUS_LABEL: Record<PncStatus, string> = {
  done: "Done",
  upcoming: "Coming up",
  due: "Due now",
  overdue: "Overdue",
  missed: "Missed",
  not_applicable: "No longer needed",
};

export const PNC_STATUS_BADGE: Record<PncStatus, string> = {
  done: "mc-badge-stable",
  upcoming: "mc-badge-neutral",
  due: "mc-badge-info",
  overdue: "mc-badge-medium",
  missed: "mc-badge-high",
  not_applicable: "mc-badge-neutral",
};

export const nextContactText = (s: PncSchedule): string | null =>
  s.next_contact
    ? `Next: contact ${s.next_contact.number}, ${s.next_contact.label.toLowerCase()}`
    : null;

// ── The postnatal visit ───────────────────────────────────────────────────────

export const UTERUS: Option<Uterus>[] = [
  { value: "", label: "Not examined" },
  { value: "well_contracted", label: "Well contracted" },
  { value: "soft_or_tender", label: "Soft or tender" },
];
export const LOCHIA: Option<Lochia>[] = [
  { value: "", label: "Not examined" },
  { value: "normal", label: "Normal" },
  { value: "heavy", label: "Heavy" },
  { value: "foul_smelling", label: "Foul-smelling" },
];
export const PERINEUM: Option<Perineum>[] = [
  { value: "", label: "Not examined" },
  { value: "healing", label: "Healing well" },
  { value: "painful", label: "Painful" },
  { value: "infected_or_breakdown", label: "Infected or breaking down" },
  { value: "not_applicable", label: "No tear, cut or wound" },
];
export const BREASTS: Option<Breasts>[] = [
  { value: "", label: "Not examined" },
  { value: "normal", label: "Normal" },
  { value: "engorged", label: "Engorged" },
  { value: "sore_nipples", label: "Sore or cracked nipples" },
  { value: "red_tender", label: "Red and tender (possible mastitis)" },
];
export const FEEDING: Option<Feeding>[] = [
  { value: "", label: "Not asked" },
  { value: "exclusive_breastfeeding", label: "Breastfeeding only" },
  { value: "mixed", label: "Breast milk and other feeds" },
  { value: "not_breastfeeding", label: "Not breastfeeding" },
];
export const MOODS: Option<Mood>[] = [
  { value: "", label: "Not recorded" },
  { value: "no_concern", label: "No concern" },
  { value: "concern", label: "Concern: screening offered" },
  { value: "not_asked", label: "Not asked" },
];
export const FP_METHODS: Option<FpMethod>[] = [
  { value: "", label: "None recorded" },
  { value: "lam", label: "Lactational amenorrhoea method (LAM)" },
  { value: "progestin_only_pill", label: "Progestin-only pill" },
  { value: "implant", label: "Implant" },
  { value: "injectable", label: "Progestin-only injectable" },
  { value: "copper_iud", label: "Copper IUD" },
  { value: "lng_iud", label: "Levonorgestrel IUD" },
  { value: "combined_hormonal", label: "Combined hormonal method" },
  { value: "condoms", label: "Condoms" },
  { value: "female_sterilisation", label: "Female sterilisation" },
  { value: "partner_vasectomy", label: "Partner's vasectomy" },
  { value: "fertility_awareness", label: "Fertility awareness method" },
  { value: "undecided", label: "Undecided" },
  { value: "declined", label: "Declined family planning" },
];
export const NEWBORN_FEEDING: Option<NewbornFeeding>[] = [
  { value: "not_assessed", label: "Not assessed" },
  { value: "well", label: "Feeding well" },
  { value: "poorly", label: "Feeding poorly" },
  { value: "not_feeding", label: "Not feeding" },
];
export const NEWBORN_CORD: Option<NewbornCord>[] = [
  { value: "not_checked", label: "Not checked" },
  { value: "clean_dry", label: "Clean and dry" },
  { value: "red_or_discharge", label: "Red or discharging" },
];
export const NEWBORN_JAUNDICE: Option<NewbornJaundice>[] = [
  { value: "not_checked", label: "Not checked" },
  { value: "none", label: "None" },
  { value: "present", label: "Present" },
];

export const uterusLabel = (v: string) => label(UTERUS, v);
export const lochiaLabel = (v: string) => label(LOCHIA, v);
export const perineumLabel = (v: string) => label(PERINEUM, v);
export const breastsLabel = (v: string) => label(BREASTS, v);
export const feedingLabel = (v: string) => label(FEEDING, v);
export const moodLabel = (v: string) => label(MOODS, v);
export const fpLabel = (v: string) => label(FP_METHODS, v);
export const newbornFeedingLabel = (v: string) => label(NEWBORN_FEEDING, v);
export const newbornCordLabel = (v: string) => label(NEWBORN_CORD, v);
export const newbornJaundiceLabel = (v: string) => label(NEWBORN_JAUNDICE, v);

export interface CheckForm {
  /** Only a baby examined at this visit has a check. */
  included: boolean;
  weight: string;
  feeding: NewbornFeeding;
  cord: NewbornCord;
  jaundice: NewbornJaundice;
  signsChecked: boolean;
  signsFound: string[];
}

export interface PncForm extends VitalsFields {
  visitedAt: string;
  /** "" = the server picks the contact from how long after the birth she is seen */
  contact: string;
  weight: string;
  uterus: Uterus;
  lochia: Lochia;
  perineum: Perineum;
  breasts: Breasts;
  breastfeeding: Feeding;
  mood: Mood;
  checks: Record<string, CheckForm>;
  fpDone: boolean;
  fpMethod: FpMethod;
  notes: string;
}

export const emptyCheck = (): CheckForm => ({
  included: false,
  weight: "",
  feeding: "not_assessed",
  cord: "not_checked",
  jaundice: "not_checked",
  signsChecked: false,
  signsFound: [],
});

export const emptyPncForm = (visitedAt: string): PncForm => ({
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
  uterus: "",
  lochia: "",
  perineum: "",
  breasts: "",
  breastfeeding: "",
  mood: "",
  checks: {},
  fpDone: false,
  fpMethod: "",
  notes: "",
});

const checkFormFrom = (c: NewbornCheck): CheckForm => ({
  included: true,
  weight: text(c.weight_g),
  feeding: c.feeding,
  cord: c.cord,
  jaundice: c.jaundice,
  signsChecked: c.danger_signs_checked,
  signsFound: [...c.danger_signs_found],
});

/** A form filled with a saved visit, for correcting it. */
export function pncFormFrom(v: PncVisit, visitedAt: string): PncForm {
  return {
    ...emptyPncForm(visitedAt),
    contact: v.contact_number === null ? "" : String(v.contact_number),
    weight: v.weight_kg ?? "",
    uterus: v.uterus,
    lochia: v.lochia,
    perineum: v.perineum,
    breasts: v.breasts,
    breastfeeding: v.breastfeeding,
    mood: v.mood,
    checks: Object.fromEntries(
      v.newborn_checks.map((c) => [c.newborn, checkFormFrom(c)])
    ),
    fpDone: v.fp_counselling_done,
    fpMethod: v.fp_method_chosen,
    notes: v.notes,
  };
}

/** The first problem with a postnatal visit form, or null. A correction never touches the vitals. */
export function pncProblem(
  f: PncForm,
  opts: { correcting: boolean }
): string | null {
  if (!opts.correcting) {
    const p = vitalsProblem(f);
    if (p) return p;
  }
  const w = MEASURE_LIMITS.weight;
  const weight = f.weight.trim();
  if (weight) {
    if (!/^\d+(\.\d+)?$/.test(weight)) return `${w.label} must be a number.`;
    if (Number(weight) < w.min || Number(weight) > w.max)
      return `${w.label} must be between ${w.min} and ${w.max}.`;
  }
  if (f.contact.trim()) {
    const n = Number(f.contact);
    if (!Number.isInteger(n) || n < 1 || n > PNC_CONTACTS)
      return `The contact number is 1 to ${PNC_CONTACTS}.`;
  }
  if (f.fpMethod && !f.fpDone)
    return "Record the method she chose together with the counselling.";
  for (const c of Object.values(f.checks)) {
    if (!c.included) continue;
    const g = whole(
      c.weight,
      "The baby's weight",
      BABY_WEIGHT.min,
      BABY_WEIGHT.max
    );
    if (g) return g;
    if (c.signsFound.length > 0 && !c.signsChecked)
      return "A sign was found, so the signs were checked.";
  }
  if (f.notes.length > NOTES_MAX)
    return `The notes are at most ${NOTES_MAX} characters.`;
  return null;
}

function checksOf(f: PncForm): NewbornCheck[] {
  return Object.entries(f.checks)
    .filter(([, c]) => c.included)
    .map(([newborn, c]) => ({
      newborn,
      weight_g: c.weight.trim() ? Number(c.weight) : null,
      feeding: c.feeding,
      cord: c.cord,
      jaundice: c.jaundice,
      danger_signs_checked: c.signsChecked,
      danger_signs_found: c.signsFound,
    }));
}

/** What to send for a new postnatal visit. A finding left blank is left out: never read as normal. */
export function buildPncInput(f: PncForm, zone: string | null): PncVisitInput {
  const out: PncVisitInput = { kind: "pnc" };
  const at = zonedInputToIso(f.visitedAt, zone);
  if (at) out.visited_at = at;
  if (f.contact.trim()) out.contact_number = Number(f.contact);
  const vitals = buildVitals(f);
  if (vitals) out.vitals = vitals;
  if (num(f.weight) !== undefined) out.weight_kg = num(f.weight);
  if (f.uterus) out.uterus = f.uterus;
  if (f.lochia) out.lochia = f.lochia;
  if (f.perineum) out.perineum = f.perineum;
  if (f.breasts) out.breasts = f.breasts;
  if (f.breastfeeding) out.breastfeeding = f.breastfeeding;
  if (f.mood) out.mood = f.mood;
  const checks = checksOf(f);
  if (checks.length > 0) out.newborn_checks = checks;
  if (f.fpDone) out.fp_counselling_done = true;
  if (f.fpDone && f.fpMethod) out.fp_method_chosen = f.fpMethod;
  if (f.notes.trim()) out.notes = f.notes.trim();
  return out;
}

const sameJson = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/** A correction sends only what changed, so a field nobody touched is never rewritten. */
export function buildPncCorrection(
  f: PncForm,
  v: PncVisit
): PncVisitCorrection {
  const out: PncVisitCorrection = {};
  const contact = f.contact.trim() ? Number(f.contact) : null;
  if (contact !== v.contact_number) out.contact_number = contact;
  const weight = f.weight.trim() ? Number(f.weight) : null;
  if (
    weight !==
    (v.weight_kg === null || v.weight_kg === "" ? null : Number(v.weight_kg))
  )
    out.weight_kg = weight;
  if (f.uterus !== v.uterus) out.uterus = f.uterus;
  if (f.lochia !== v.lochia) out.lochia = f.lochia;
  if (f.perineum !== v.perineum) out.perineum = f.perineum;
  if (f.breasts !== v.breasts) out.breasts = f.breasts;
  if (f.breastfeeding !== v.breastfeeding) out.breastfeeding = f.breastfeeding;
  if (f.mood !== v.mood) out.mood = f.mood;
  const now = checksOf(f);
  const before = v.newborn_checks.map((c) => ({
    newborn: c.newborn,
    weight_g: c.weight_g,
    feeding: c.feeding,
    cord: c.cord,
    jaundice: c.jaundice,
    danger_signs_checked: c.danger_signs_checked,
    danger_signs_found: c.danger_signs_found,
  }));
  if (!sameJson(now, before)) out.newborn_checks = now;
  if (f.fpDone !== v.fp_counselling_done) out.fp_counselling_done = f.fpDone;
  const method = f.fpDone ? f.fpMethod : "";
  if (method !== v.fp_method_chosen) out.fp_method_chosen = method;
  if (f.notes.trim() !== v.notes.trim()) out.notes = f.notes.trim();
  return out;
}

// ── The end of the episode ─────────────────────────────────────────────────────

export const EPISODE_STATUSES: Option<EpisodeStatus>[] = [
  { value: "delivered", label: "Delivered" },
  { value: "stillbirth", label: "Stillbirth" },
  { value: "miscarriage", label: "Miscarriage" },
  { value: "termination", label: "Termination" },
  { value: "ended_other", label: "Ended for another reason" },
];

/** With a birth on record the episode can only end as one of these two (the server enforces it). */
export const BIRTH_STATUSES: EpisodeStatus[] = ["delivered", "stillbirth"];

export const DISCHARGE_REASONS: Option<DischargeReason>[] = [
  { value: "postnatal_care_completed", label: "Postnatal care completed" },
  { value: "care_moved_elsewhere", label: "Care moved off the platform" },
  { value: "lost_to_follow_up", label: "Lost to follow-up" },
  { value: "pregnancy_loss", label: "Pregnancy loss" },
  { value: "maternal_death", label: "Maternal death" },
  { value: "other", label: "Other" },
];

export const dischargeReasonLabel = (v: string) => label(DISCHARGE_REASONS, v);
export const statusLabel = (v: string) => label(EPISODE_STATUSES, v);

export interface DischargeForm {
  status: EpisodeStatus | "";
  reason: DischargeReason | "";
  /** YYYY-MM-DD; only when no birth is recorded (a birth sets its own date) */
  outcomeDate: string;
  followUp: string;
}

export const emptyDischarge = (hasBirth: boolean): DischargeForm => ({
  status: hasBirth ? "delivered" : "",
  reason: "",
  outcomeDate: "",
  followUp: "",
});

export function dischargeProblem(
  f: DischargeForm,
  hasBirth: boolean,
  today: string
): string | null {
  if (!f.reason) return "Choose why her care is ending.";
  if (!f.status) return "Say how the pregnancy ended.";
  if (hasBirth && !BIRTH_STATUSES.includes(f.status))
    return "A birth is recorded, so the pregnancy ended as delivered or stillbirth.";
  if (!hasBirth && f.outcomeDate && f.outcomeDate > today)
    return "The outcome date cannot be in the future.";
  if (f.followUp.length > NOTES_MAX)
    return `The follow-up plan is at most ${NOTES_MAX} characters.`;
  return null;
}

export function buildDischargeInput(
  f: DischargeForm,
  hasBirth: boolean
): DischargeInput {
  const out: DischargeInput = {
    status: f.status as EpisodeStatus,
    reason: f.reason as DischargeReason,
  };
  if (!hasBirth && f.outcomeDate) out.outcome_date = f.outcomeDate;
  if (f.followUp.trim()) out.follow_up = f.followUp.trim();
  return out;
}

/** The server's refusal while she has live alerts: the alerts are named by id only, so the page sends them to the alert list. */
export const isLiveAlertsRefusal = (e: unknown) =>
  e instanceof ApiError && e.code === "live_alerts";
