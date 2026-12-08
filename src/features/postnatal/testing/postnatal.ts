import type { BirthRecord, Newborn, PncSchedule, PncVisit } from "../types";

/** The hospital's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const LOCATION = {
  id: "loc1",
  name: "Main Branch",
  timezone: ZONE,
  is_active: true,
};

export const BABY: Newborn = {
  id: "nb1",
  order: 1,
  outcome: "live_birth",
  outcome_display: "Live birth",
  sex: "female",
  birth_weight_g: 2300,
  apgar_1: 7,
  apgar_5: 9,
  resuscitated: "no",
  breastfed_within_1h: "yes",
  birth_doses: {
    bcg: "given",
    opv0: "given",
    hepb_birth: "not_given",
    vitamin_k: "unknown",
  },
  notes: "Cried at once.",
  birth_weight_category: "low",
  preterm: true,
};

export const STILLBORN: Newborn = {
  id: "nb2",
  order: 2,
  outcome: "fresh_stillbirth",
  outcome_display: "Fresh stillbirth",
  sex: "male",
  birth_weight_g: 1800,
  apgar_1: null,
  apgar_5: null,
  resuscitated: "unknown",
  breastfed_within_1h: null,
  birth_doses: {},
  notes: "",
  birth_weight_category: "low",
  preterm: true,
};

export const BIRTH: BirthRecord = {
  id: "b1",
  pregnancy_id: "pg1",
  patient_id: "p1",
  // 05:30 UTC = 10:30 on the hospital's clock.
  delivered_at: "2026-12-05T05:30:00Z",
  gestational_age_at_birth: { weeks: 36, days: 2, display: "36w 2d" },
  postnatal_day: 3,
  place: "this_facility",
  facility_name: "",
  mode: "caesarean_emergency",
  mode_display: "Caesarean section, emergency",
  estimated_blood_loss_ml: 650,
  complications: ["pph", "other"],
  complications_other: "Placental abruption",
  attended_by: "doctor",
  notes: "Went to theatre at once.",
  newborns: [BABY],
  flags: ["blood_loss_500_ml_or_more"],
  recorded_by: { id: "u1", name: "Dr Sana Malik" },
  updated_by: null,
  created_at: "2026-12-05T06:00:00Z",
  updated_at: "2026-12-05T06:00:00Z",
  editable_until: "2099-01-01T00:00:00Z",
  is_editable: true,
  sources: {
    "WHO-PPH12":
      "WHO recommendations for the prevention and treatment of postpartum haemorrhage, 2012.",
  },
  clinical_review: "Not reviewed by an obstetrician or a paediatrician.",
};

export const BIRTH_LOCKED: BirthRecord = {
  ...BIRTH,
  is_editable: false,
  editable_until: "2026-12-08T06:00:00Z",
};

export const BIRTH_TWINS: BirthRecord = {
  ...BIRTH,
  newborns: [BABY, STILLBORN],
};

export const SCHEDULE: PncSchedule = {
  pregnancy_id: "pg1",
  pregnancy_status: "active",
  phase: "postnatal",
  delivered_at: "2026-12-05T05:30:00Z",
  contacts: [
    {
      number: 1,
      label: "Within 24 hours of the birth",
      window: {
        opens_at: "2026-12-05T05:30:00Z",
        closes_at: "2026-12-06T05:30:00Z",
        missed_from: "2026-12-07T05:30:00Z",
      },
      status: "done",
      visits: [
        {
          id: "pv0",
          visited_at: "2026-12-05T10:00:00Z",
          fp_counselling_done: false,
          fp_method_chosen: null,
        },
      ],
    },
    {
      number: 2,
      label: "48 to 72 hours after the birth",
      window: {
        opens_at: "2026-12-07T05:30:00Z",
        closes_at: "2026-12-08T05:30:00Z",
        missed_from: "2026-12-12T05:30:00Z",
      },
      status: "overdue",
      visits: [],
    },
    {
      number: 3,
      label: "Days 7 to 14 after the birth",
      window: {
        opens_at: "2026-12-12T05:30:00Z",
        closes_at: "2026-12-20T05:30:00Z",
        missed_from: "2027-01-09T05:30:00Z",
      },
      status: "upcoming",
      visits: [],
    },
    {
      number: 4,
      label: "Week 6 after the birth",
      window: {
        opens_at: "2027-01-09T05:30:00Z",
        closes_at: "2027-01-17T05:30:00Z",
        missed_from: null,
      },
      status: "upcoming",
      visits: [],
    },
  ],
  next_contact: {
    number: 2,
    label: "48 to 72 hours after the birth",
    status: "overdue",
    opens_at: "2026-12-07T05:30:00Z",
    closes_at: "2026-12-08T05:30:00Z",
    missed_from: "2026-12-12T05:30:00Z",
  },
  counts: {
    done: 1,
    upcoming: 2,
    due: 0,
    overdue: 1,
    missed: 0,
    not_applicable: 0,
  },
  rule: "Windows from WHO 2022. Our rule, not WHO's: due inside the window, overdue after it.",
  source:
    "WHO recommendations on maternal and newborn care for a positive postnatal experience, 2022.",
  clinical_review: "Not reviewed by an obstetrician.",
};

export const PNC_VISIT: PncVisit = {
  id: "pv1",
  kind: "pnc",
  pregnancy_id: "pg1",
  // 08:00 UTC = 13:00 on the hospital's clock.
  visited_at: "2026-12-07T08:00:00Z",
  postnatal: { hours_after_birth: 50, postnatal_day: 2 },
  contact_number: 2,
  location: { id: "loc1", name: "Main Branch" },
  reading_id: "r1",
  reading: {
    id: "r1",
    systolic_bp: 128,
    diastolic_bp: 82,
    heart_rate: 78,
    body_temp_f: 98.6,
    spo2: 98,
  },
  weight_kg: "61.5",
  oedema: "",
  urine_protein: "not_tested",
  urine_glucose: "not_tested",
  uterus: "well_contracted",
  lochia: "heavy",
  perineum: "",
  breasts: "engorged",
  breastfeeding: "mixed",
  mood: "concern",
  newborn_checks: [
    {
      newborn: "nb1",
      order: 1,
      weight_g: 2350,
      feeding: "well",
      cord: "red_or_discharge",
      jaundice: "present",
      danger_signs_checked: true,
      danger_signs_found: ["newborn_yellow_skin"],
    },
  ],
  fp_counselling_done: true,
  fp_method_chosen: "implant",
  notes: "Asked to return in a week.",
  flags: [],
  recorded_by: { id: "u1", name: "Dr Sana Malik" },
  updated_by: null,
  created_at: "2026-12-07T08:30:00Z",
  updated_at: "2026-12-07T08:30:00Z",
  editable_until: "2099-01-01T00:00:00Z",
  is_editable: true,
};

export const PNC_VISIT_LOCKED: PncVisit = {
  ...PNC_VISIT,
  id: "pv0",
  visited_at: "2026-12-05T10:00:00Z",
  contact_number: 1,
  postnatal: { hours_after_birth: 4, postnatal_day: 0 },
  mood: "",
  lochia: "",
  uterus: "",
  breasts: "",
  breastfeeding: "",
  weight_kg: null,
  newborn_checks: [],
  fp_counselling_done: false,
  fp_method_chosen: "",
  notes: "",
  is_editable: false,
  editable_until: "2026-12-06T08:30:00Z",
};

export const SIGNS = {
  signs: [
    {
      code: "newborn_yellow_skin",
      label_en: "Baby's skin is yellow",
      label_ur: "",
      severity: "urgent",
      source: "x",
      phases: ["newborn"],
    },
    {
      code: "newborn_not_feeding",
      label_en: "Baby is not feeding",
      label_ur: "",
      severity: "urgent",
      source: "x",
      phases: ["newborn"],
    },
  ],
};

export const STAFF_NONE = { id: "none" };

export const DISCHARGED = {
  pregnancy_id: "pg1",
  status: "delivered",
  outcome_date: "2026-12-05",
  discharged_at: "2026-12-08T06:00:00Z",
  discharge_reason: "postnatal_care_completed",
  follow_up: "See her at six weeks.",
  returned_devices: [{ id: "d1", serial_number: "BAND-1" }],
};
