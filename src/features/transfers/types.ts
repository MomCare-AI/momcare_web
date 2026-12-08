/** Moving a mother between hospitals: `/api/patient-transfers/…`, `/api/transferred-patients/…`, `/api/hospitals/`. */

export type TransferReason =
  | "higher_level_care"
  | "specialist_service"
  | "relocation"
  | "patient_request"
  | "capacity"
  | "other";

export type TransferStatus =
  "requested" | "accepted" | "declined" | "cancelled" | "completed";

/** All the receiving hospital sees of her before it accepts. */
export interface PatientSummary {
  first_name: string;
  last_name: string;
  date_of_birth: string | null;
  national_id_masked: string;
  city: string;
}

export interface HospitalRef {
  id: string;
  name: string;
}

export interface TransferEvent {
  id: string;
  kind: string;
  kind_display: string;
  side: "sender" | "receiver" | "system";
  detail: string;
  data: Record<string, unknown>;
  actor_name: string;
  created_at: string;
}

export interface Transfer {
  id: string;
  direction: "outgoing" | "incoming";
  status: TransferStatus;
  status_display: string;
  reason: TransferReason;
  reason_display: string;
  note: string;
  patient_summary: PatientSummary;
  /** The sender always; the receiver only once she is its patient. */
  patient_id: string | null;
  from_hospital: HospitalRef;
  to_hospital: HospitalRef;
  requested_location: HospitalRef | null;
  final_location: HospitalRef | null;
  requested_by_name: string;
  requested_at: string;
  decided_by_name: string;
  decided_at: string | null;
  decline_reason: string;
  cancelled_by_name: string;
  cancelled_at: string | null;
  cancel_reason: string;
  completed_at: string | null;
  /** After completion: rows moved by table, appointments cancelled, bands returned, alerts re-routed, snapshot id. */
  summary: Record<string, unknown>;
  can_accept: boolean;
  can_decline: boolean;
  can_cancel: boolean;
  /** The sender's frozen copy, once completed. */
  snapshot_id?: string | null;
  events?: TransferEvent[];
}

export interface DirectoryHospital {
  id: string;
  name: string;
  city: string;
  country: string;
  phone: string;
  locations: { id: string; name: string; city: string; state: string }[];
}

export interface TransferredPatient {
  id: string;
  transfer_id: string;
  patient_ref: string;
  patient_name: string;
  date_of_birth: string | null;
  mrn: string;
  from_location_name: string;
  transferred_to_name: string;
  transferred_at: string;
  reading_count: number;
  badge: "transferred_out";
  read_only: true;
}

/** The sender's frozen copy; only the parts the screen reads are typed, the rest stays opaque. */
export interface TransferredRecord {
  patient?: {
    first_name: string;
    last_name: string;
    date_of_birth: string | null;
    national_id: string;
    mrn: string;
    phone: string;
    blood_group: string;
    address?: { city?: string; state?: string; country?: string };
    location?: { name: string };
    is_active: boolean;
    enrolled_at: string;
  };
  pregnancies?: {
    id: string;
    status: string;
    lmp: string | null;
    edd: string | null;
    gravida: number | null;
    para: number | null;
    care_team?: { provider: string; nurse: string; care_manager: string };
  }[];
  risk_summary?: {
    assessment_count: number;
    by_final_level: { low: number; medium: number; high: number };
    latest: { assessed_at: string; final_risk_level: string } | null;
  };
  transfer?: {
    to_hospital: string;
    reason: string;
    note: string;
    requested_by: string;
    requested_at: string;
  };
  [section: string]: unknown;
}

export interface TransferredPatientDetail extends TransferredPatient {
  record: TransferredRecord;
  created_at: string;
}

export interface SnapshotReading {
  id: string;
  occurred_at: string;
  data: {
    recorded_at: string;
    source: string;
    systolic_bp: number | null;
    diastolic_bp: number | null;
    heart_rate: number | null;
    body_temp_f: number | string | null;
    hemoglobin: number | string | null;
    blood_glucose: number | string | null;
    spo2: number | string | null;
    risk: { final_risk_level: string; review_status: string } | null;
    [key: string]: unknown;
  };
}

export interface RequestInput {
  patient: string;
  to_organization: string;
  to_location: string;
  reason: TransferReason;
  note: string;
}
