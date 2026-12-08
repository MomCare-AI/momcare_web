import type {
  ConsentHistoryRow,
  ConsentState,
  EmergencyContact,
} from "../types";

export const ZONE = "Asia/Karachi";

const staff = { id: "u1", name: "Sana Malik", role_code: "nurse" };

export const FAMILY: ConsentState = {
  purpose: "family_alerts",
  label: "Family alerts",
  status: "granted",
  granted: true,
  text_version: "2026-12-04",
  current_text_version: "2026-12-04",
  // 07:00 UTC = 12:00 on Tuesday 8 December in Karachi.
  changed_at: "2026-12-08T07:00:00Z",
  recorded_via: "staff",
  recorded_by: staff,
};

export const NGO_BAND: ConsentState = {
  purpose: "ngo_band_programme",
  label: "NGO band programme",
  status: "withdrawn",
  granted: false,
  text_version: "2026-12-04",
  current_text_version: "2026-12-04",
  changed_at: "2026-12-07T06:00:00Z",
  recorded_via: "patient_app",
  recorded_by: null,
};

export const LOCATION: ConsentState = {
  purpose: "emergency_location",
  label: "Emergency location",
  status: "not_recorded",
  granted: false,
  text_version: null,
  current_text_version: "2026-12-04",
  changed_at: null,
  recorded_via: null,
  recorded_by: null,
};

/** She agreed to the older wording. */
export const DOCUMENTS: ConsentState = {
  purpose: "document_storage",
  label: "Document storage",
  status: "granted",
  granted: true,
  text_version: "2026-10-01",
  current_text_version: "2026-12-04",
  changed_at: "2026-11-01T06:00:00Z",
  recorded_via: "patient_app",
  recorded_by: null,
};

export const MEALS: ConsentState = {
  purpose: "ai_meal_recognition",
  label: "Meal photo recognition",
  status: "not_recorded",
  granted: false,
  text_version: null,
  current_text_version: "2026-12-04",
  changed_at: null,
  recorded_via: null,
  recorded_by: null,
};

export const ALL_CONSENTS = [FAMILY, NGO_BAND, LOCATION, DOCUMENTS, MEALS];

export const HISTORY: ConsentHistoryRow[] = [
  {
    id: "h2",
    purpose: "family_alerts",
    status: "granted",
    previous_status: "withdrawn",
    text_version: "2026-12-04",
    recorded_via: "staff",
    recorded_by: staff,
    note: "Signed form in the booking file.",
    created_at: "2026-12-08T07:00:00Z",
  },
  {
    id: "h1",
    purpose: "ngo_band_programme",
    status: "withdrawn",
    previous_status: "",
    text_version: "2026-12-04",
    recorded_via: "patient_app",
    recorded_by: null,
    note: "",
    created_at: "2026-12-07T06:00:00Z",
  },
];

export const SISTER: EmergencyContact = {
  id: "c1",
  name: "Amna Bibi",
  relation: "Sister",
  phone: "03007654399",
  email: "amna@example.com",
  is_primary: true,
  order: 0,
  created_at: "2026-12-01T06:00:00Z",
  updated_at: "2026-12-01T06:00:00Z",
};

export const HUSBAND: EmergencyContact = {
  id: "c2",
  name: "Imran Khan",
  relation: "Husband",
  phone: "03001112223",
  email: "",
  is_primary: false,
  order: 1,
  created_at: "2026-12-01T06:00:00Z",
  updated_at: "2026-12-01T06:00:00Z",
};
