export type CaseStatus =
  | "requested"
  | "accepted"
  | "dispatched"
  | "en_route"
  | "arrived"
  | "handed_to_hospital"
  | "closed"
  | "cancelled";

export interface CaseArea {
  label: string | null;
  province: string | null;
  district: string | null;
}

export interface CaseEvent {
  id: string;
  at: string;
  type: string;
  type_label: string;
  side: string;
  note: string;
}

export interface EtaBlock {
  leg: "to_her" | "to_hospital";
  status: string;
  eta_at: string | null;
  minutes: number | null;
  distance_km: number | null;
  provider: string | null;
  estimate: boolean | null;
  stale: boolean | null;
  last_fix_age_seconds: number | null;
  destination: { name: string; located: boolean } | null;
}

/**
 * One emergency, as the NGO API sends it. It never carries her name or any
 * patient, pregnancy or alert id; her location and phone are present only
 * while the access grant is live (`access.active`).
 */
export interface NgoCase {
  id: string;
  source: string;
  status: CaseStatus;
  status_label: string;
  severity: "urgent" | "critical";
  severity_label: string;
  area: CaseArea;
  destination_hospital: { id: string; name: string } | null;
  eta_at: string | null;
  eta_minutes: number | null;
  timings: { requested_at: string | null };
  is_owner: boolean;
  ambulance: {
    id: string;
    registration_number: string;
    vehicle_type_label: string;
  } | null;
  access: { active: boolean; expires_at: string | null };
  location: {
    latitude: number | null;
    longitude: number | null;
    accuracy_m: number | null;
    address: string | null;
    updated_at: string | null;
  } | null;
  callback_phone: string | null;
  eta: EtaBlock | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  outcome_note: string | null;
  events?: CaseEvent[];
}

export type CaseView = "incoming" | "mine";

/** The step buttons, by the URL slug the API uses. */
export type CaseAction =
  | "accept"
  | "decline"
  | "dispatch"
  | "en-route"
  | "arrive"
  | "hand-over"
  | "eta"
  | "destination"
  | "close"
  | "cancel";

export interface CoordinationNote {
  id: string;
  side: "ngo" | "hospital";
  author_name: string;
  body: string;
  created_at: string;
}

export interface HospitalChoice {
  id: string;
  name: string;
  city: string;
}

export interface Track {
  access: { active: boolean; expires_at: string | null };
  positions: unknown[];
  latest: {
    recorded_at: string;
    accuracy_m: number | null;
  } | null;
  eta: EtaBlock | null;
  limit: number;
}
