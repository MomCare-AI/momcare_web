import type { CoordinationNote, HospitalCase } from "../types";

export const ZONE = "Asia/Karachi";

const nobody = {
  requested_at: "2026-12-08T08:00:00Z",
  accepted_at: null,
  dispatched_at: null,
  en_route_at: null,
  arrived_at: null,
  handed_over_at: null,
  closed_at: null,
  cancelled_at: null,
};

/** A request this hospital just made, with no NGO yet. 08:00 UTC is 13:00 in Karachi. */
export const REQUESTED: HospitalCase = {
  id: "e1",
  source: "clinician_request",
  status: "requested",
  status_label: "Requested",
  severity: "critical",
  severity_label: "Critical",
  area: {
    country_code: "PK",
    province: "Punjab",
    district: "Lahore",
    label: "Lahore, Punjab",
  },
  destination_hospital: { id: "h1", name: "City Hospital" },
  eta_at: null,
  eta_minutes: null,
  eta_provider: null,
  transport_escalated_at: null,
  timings: nobody,
  response_times: {
    seconds_to_accept: null,
    seconds_to_dispatch: null,
    seconds_to_arrive: null,
    seconds_to_handover: null,
  },
  cancelled_by: null,
  cancel_reason: null,
  outcome_note: null,
  patient: { id: "p1", name: "Amina Khan" },
  alert_id: null,
  responder: null,
  ambulance: null,
  location: {
    latitude: 31.5204,
    longitude: 74.3587,
    accuracy_m: 20,
    address: "House 4, Gulberg, Lahore",
    updated_at: "2026-12-08T08:00:00Z",
  },
  callback_phone: "+923001234567",
  location_consent: {
    basis: "standing",
    label: "Her standing consent",
    at: "2026-12-08T08:00:00Z",
  },
  offered_to_ngos: 3,
  community_referral_id: null,
  eta: null,
  events: [
    {
      id: "ev1",
      at: "2026-12-08T08:00:00Z",
      type: "requested",
      type_label: "Request sent",
      side: "hospital",
      from_status: null,
      to_status: "requested",
      note: "",
    },
  ],
};

/** No NGO accepted in time: the hospital is told to arrange transport. */
export const UNANSWERED: HospitalCase = {
  ...REQUESTED,
  id: "e2",
  severity: "urgent",
  severity_label: "Urgent",
  patient: { id: "p2", name: "Hina Ali" },
  transport_escalated_at: "2026-12-08T08:10:00Z",
  offered_to_ngos: 1,
};

/** An ambulance is on its way, with a worked-out arrival time. */
export const EN_ROUTE: HospitalCase = {
  ...REQUESTED,
  id: "e3",
  status: "en_route",
  status_label: "En route",
  patient: { id: "p3", name: "Zainab Rauf" },
  responder: { ngo_id: "n1", name: "Edhi Foundation" },
  ambulance: {
    id: "a1",
    registration_number: "LEB-1234",
    vehicle_type: "bls",
    vehicle_type_label: "Basic life support",
  },
  eta_minutes: 12,
  eta: {
    leg: "to_her",
    status: "ok",
    eta_at: "2026-12-08T08:20:00Z",
    minutes: 12,
    distance_km: 6.34,
    provider: "straight_line",
    estimate: true,
    last_fix_at: "2026-12-08T08:08:30Z",
    last_fix_age_seconds: 90,
    stale: false,
    destination: null,
    ambulance_position: {
      latitude: 31.5,
      longitude: 74.3,
      accuracy_m: 10,
      recorded_at: "2026-12-08T08:08:30Z",
    },
  },
  response_times: {
    seconds_to_accept: 240,
    seconds_to_dispatch: 420,
    seconds_to_arrive: null,
    seconds_to_handover: null,
  },
  events: [
    {
      id: "ev1",
      at: "2026-12-08T08:00:00Z",
      type: "requested",
      type_label: "Request sent",
      side: "hospital",
      from_status: null,
      to_status: "requested",
      note: "",
    },
    {
      id: "ev2",
      at: "2026-12-08T08:04:00Z",
      type: "accepted",
      type_label: "Accepted by the ambulance service",
      side: "ngo",
      from_status: "requested",
      to_status: "accepted",
      note: "Crew of two",
    },
  ],
};

/** She has been handed over: the hospital may close it. */
export const HANDED: HospitalCase = {
  ...EN_ROUTE,
  id: "e4",
  status: "handed_to_hospital",
  status_label: "Handed to hospital",
  patient: { id: "p4", name: "Sana Malik" },
  eta: null,
  eta_minutes: null,
};

export const CLOSED: HospitalCase = {
  ...HANDED,
  id: "e5",
  status: "closed",
  status_label: "Closed",
  patient: { id: "p5", name: "Mehwish Noor" },
  outcome_note: "Admitted to the labour ward.",
};

export const CANCELLED: HospitalCase = {
  ...REQUESTED,
  id: "e6",
  status: "cancelled",
  status_label: "Cancelled",
  patient: { id: "p6", name: "Rubina Shah" },
  cancelled_by: "hospital",
  cancel_reason: "Family brought her in.",
};

/** An NGO's own case: no patient of this hospital. */
export const NO_PATIENT: HospitalCase = {
  ...REQUESTED,
  id: "e7",
  source: "ngo_field",
  patient: null,
};

export const NOTE_FROM_NGO: CoordinationNote = {
  id: "n1",
  case_id: "e3",
  band_loan_id: null,
  side: "ngo",
  author_name: "Bilal Ahmed",
  body: "We are at the main gate.",
  created_at: "2026-12-08T08:15:00Z",
};

export const NOTE_FROM_HOSPITAL: CoordinationNote = {
  id: "n2",
  case_id: "e3",
  band_loan_id: null,
  side: "hospital",
  author_name: "Dr Noor",
  body: "Use the emergency entrance.",
  created_at: "2026-12-08T08:16:00Z",
};
