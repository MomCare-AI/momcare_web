/** Emergency transport as the hospital reads it (`/api/emergencies/`). */
export type CaseStatus =
  | "requested"
  | "accepted"
  | "dispatched"
  | "en_route"
  | "arrived"
  | "handed_to_hospital"
  | "closed"
  | "cancelled";

export type Severity = "urgent" | "critical";

/** Who opened the case: her SOS, this hospital, or the NGO from a field referral. */
export type CaseSource = "sos" | "clinician_request" | "ngo_field";

export interface CaseEvent {
  id: string;
  at: string;
  type: string;
  type_label: string;
  /** mother | hospital | ngo | system */
  side: string;
  from_status: string | null;
  to_status: string | null;
  note: string;
}

/** The arrival time worked out from the ambulance's latest position. Never a track, only the latest fix. */
export interface EtaBlock {
  leg: "to_her" | "to_hospital";
  /** ok | no_position | pickup_not_located | destination_not_located */
  status: string;
  eta_at: string | null;
  minutes: number | null;
  distance_km: number | null;
  provider: string | null;
  estimate: boolean | null;
  last_fix_at: string | null;
  last_fix_age_seconds: number | null;
  stale: boolean | null;
  destination: { name: string; located: boolean } | null;
  ambulance_position?: {
    latitude: number;
    longitude: number;
    accuracy_m: number | null;
    recorded_at: string;
  } | null;
}

export interface HospitalCase {
  id: string;
  source: CaseSource;
  status: CaseStatus;
  status_label: string;
  severity: Severity;
  severity_label: string;
  area: {
    country_code: string | null;
    province: string | null;
    district: string | null;
    label: string | null;
  };
  destination_hospital: { id: string; name: string } | null;
  eta_at: string | null;
  eta_minutes: number | null;
  eta_provider: string | null;
  transport_escalated_at: string | null;
  timings: Record<string, string | null>;
  response_times: {
    seconds_to_accept: number | null;
    seconds_to_dispatch: number | null;
    seconds_to_arrive: number | null;
    seconds_to_handover: number | null;
  };
  cancelled_by: string | null;
  cancel_reason: string | null;
  outcome_note: string | null;
  patient: { id: string; name: string } | null;
  alert_id: string | null;
  responder: { ngo_id: string; name: string } | null;
  ambulance: {
    id: string;
    registration_number: string;
    vehicle_type: string;
    vehicle_type_label: string;
  } | null;
  location: {
    latitude: number | null;
    longitude: number | null;
    accuracy_m: number | null;
    address: string | null;
    updated_at: string | null;
  } | null;
  callback_phone: string | null;
  location_consent: { basis: string; label: string; at: string | null };
  /** How many verified NGOs covering her district were asked. */
  offered_to_ngos: number;
  community_referral_id: string | null;
  eta: EtaBlock | null;
  events?: CaseEvent[];
}

export type CaseView = "open" | "finished" | "all";

export interface CaseFilters {
  view: CaseView;
  page: number;
}

/** What the request form sends. Coordinates and address are optional; her record's address is used when blank. */
export interface RequestInput {
  patient: string;
  severity: Severity;
  alert?: string;
  consent_confirmed: boolean;
  address?: string;
  callback_phone?: string;
  latitude?: number;
  longitude?: number;
}

export interface CoordinationNote {
  id: string;
  case_id: string | null;
  band_loan_id: string | null;
  side: "ngo" | "hospital";
  author_name: string;
  body: string;
  created_at: string;
}
