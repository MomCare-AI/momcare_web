import type { ReferralDetail, ReferralRow } from "../types";

/** The hospital's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const row = (over: Partial<ReferralRow> = {}): ReferralRow => ({
  id: "r1",
  ngo: { name: "Hope Health Trust", phone: "+92 300 1234567" },
  location: { id: "loc1", name: "Main Branch" },
  urgency: "emergency",
  reasons: [
    { kind: "danger_sign", code: "severe_headache", label: "Severe headache" },
  ],
  status: "sent",
  status_label: "Sent",
  outcome_reason: null,
  name: "Amna Bibi",
  area: {
    country_code: "PK",
    admin1: "Punjab",
    admin2: "Faisalabad",
    village: "Chak 12 GB",
  },
  expected_delivery_month: "2027-02",
  has_ngo_screening: true,
  // 06:00 UTC = 11:00 on Monday 7 December in Karachi.
  sent_at: "2026-12-07T06:00:00Z",
  received_at: null,
  contacted_at: null,
  outcome_at: null,
  cancelled_at: null,
  patient_id: null,
  ...over,
});

/** An emergency one, not yet read. */
export const SENT = row();

/** An urgent one the hospital has already marked as received. */
export const RECEIVED = row({
  id: "r2",
  urgency: "urgent",
  reasons: [
    { kind: "danger_sign", code: "swelling", label: "Swollen face or hands" },
  ],
  status: "received",
  status_label: "Received",
  name: "Sana Parveen",
  location: null,
  has_ngo_screening: false,
  expected_delivery_month: null,
  received_at: "2026-12-07T07:00:00Z",
});

/** Enrolled: the patient she became is named. */
export const ENROLLED = row({
  id: "r3",
  urgency: "routine",
  reasons: [],
  status: "enrolled",
  status_label: "Enrolled",
  name: "Rukhsana Kausar",
  has_ngo_screening: false,
  patient_id: "p9",
  outcome_at: "2026-12-06T09:00:00Z",
});

/** Closed with a reason the NGO reads as a category only. */
export const NOT_ENROLLED = row({
  id: "r4",
  urgency: "routine",
  reasons: [],
  status: "not_enrolled",
  status_label: "Not enrolled",
  outcome_reason: "not_pregnant",
  name: "Nazia Akhtar",
  has_ngo_screening: false,
});

export const CHOICES = {
  contacted: [],
  not_enrolled: [
    "declined_by_her",
    "not_pregnant",
    "already_registered",
    "outside_catchment",
  ],
  did_not_attend: ["could_not_reach", "did_not_come"],
  closed: ["duplicate", "referred_elsewhere", "moved_away", "other"],
};

export const detail = (over: Partial<ReferralDetail> = {}): ReferralDetail => ({
  ...SENT,
  summary: {
    name: "Amna Bibi",
    phone: "+92 301 7654321",
    age_years: 24,
    date_of_birth: "2002-03-04",
    area: {
      country_code: "PK",
      admin1: "Punjab",
      admin2: "Faisalabad",
      village: "Chak 12 GB",
    },
    expected_delivery_month: "2027-02",
    danger_signs: [
      {
        code: "severe_headache",
        label: "Severe headache",
        severity: "emergency",
      },
    ],
    ngo: {
      name: "Hope Health Trust",
      phone: "+92 300 1234567",
      badge: "Verified by MomCare",
    },
    screening: {
      label:
        "Measured by Hope Health Trust on 6 Dec 2026. Not a hospital reading: please measure again.",
      measured_by: "Hope Health Trust",
      measured_at: "2026-12-06T08:00:00Z",
      values: {
        systolic_bp: 152,
        diastolic_bp: 98,
        heart_rate: 88,
        body_temp_f: null,
        hemoglobin: 9.4,
        blood_glucose: null,
      },
      glucose_context: null,
      level: "High",
      rules_crossed: [
        {
          label: "Systolic BP",
          value: 152,
          unit: "mmHg",
          rule: "150 mmHg or more",
          source: "WHO",
        },
      ],
    },
  },
  note: "Headache for two days, she has not eaten well.",
  sent_by: "Fatima Noor",
  consent: {
    acknowledged_at: "2026-12-07T05:50:00Z",
    text_version: "2026-12-04",
    method: "verbal",
  },
  prefill: {
    first_name: "Amna",
    last_name: "Bibi",
    phone: "+92 301 7654321",
    date_of_birth: "2002-03-04",
    community_referral: "r1",
  },
  outcome_choices: CHOICES,
  events: [
    {
      type: "sent",
      label: "Sent by the NGO",
      side: "ngo",
      reason: null,
      reason_label: null,
      by: "Fatima Noor",
      at: "2026-12-07T06:00:00Z",
    },
  ],
  ...over,
});
