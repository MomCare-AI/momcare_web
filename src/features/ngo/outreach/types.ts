export interface ProgrammeProgress {
  beneficiaries_active: number;
  beneficiaries_ever: number;
  bands_held: number;
  camps_held: number;
  camps_scheduled: number;
}

export interface Programme {
  id: string;
  name: string;
  description: string;
  funder: string;
  starts_on: string;
  ends_on: string | null;
  targets: {
    beneficiaries: number | null;
    bands: number | null;
    camps: number | null;
  };
  status: "active" | "closed";
  status_label: string;
  closed_at: string | null;
  progress?: ProgrammeProgress;
}

export interface ProgrammeInput {
  name: string;
  description: string;
  funder: string;
  starts_on: string;
  ends_on: string | null;
  target_beneficiaries: number | null;
  target_bands: number | null;
  target_camps: number | null;
}

export type Eligibility = string;

/**
 * A mother in a programme. Her name, area and band are present only while she
 * agrees to share them with the NGO (`consent_active`); nothing clinical.
 */
export interface Beneficiary {
  id: string;
  programme: { id: string; name: string };
  band_application_id: string;
  consent_active: boolean;
  name: string | null;
  area: { label: string | null } | null;
  eligibility: Eligibility;
  eligibility_label: string;
  eligibility_notes: string;
  band_serial: string | null;
  enrolled_at: string;
  is_active: boolean;
  exited_at: string | null;
  exit_reason: string;
}

export interface EnrolInput {
  programme: string;
  band_application: string;
  eligibility: Eligibility;
  eligibility_notes: string;
}

export type CampStatus = "scheduled" | "completed" | "cancelled";

export interface CampResource {
  item: string;
  quantity: number | null;
}

export interface Camp {
  id: string;
  title: string;
  description: string;
  services: string[];
  starts_at: string;
  ends_at: string;
  area: {
    country_code: string;
    admin1: number | null;
    admin2: number | null;
    label: string | null;
  };
  address: string;
  latitude: number | null;
  longitude: number | null;
  resources: CampResource[];
  expected_attendance: number;
  actual_attendance: number | null;
  status: CampStatus;
  status_label: string;
  status_note: string;
  programme_id: string | null;
  coordinators?: { id: string; name: string }[];
}

export interface CampInput {
  title: string;
  description: string;
  services: string[];
  starts_at: string;
  ends_at: string;
  country_code: string;
  admin1: number;
  admin2: number | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  resources: CampResource[];
  expected_attendance: number;
  coordinators: string[];
  programme: string | null;
}

/** The report tree is nested counts; it is shown as sent, with "<5" kept as text. */
export type ReportValue =
  | string
  | number
  | boolean
  | null
  | ReportValue[]
  | { [key: string]: ReportValue };

export interface Report {
  period: { from: string; to: string };
  suppression?: string;
  [section: string]: ReportValue | undefined;
}

export interface ReportRange {
  from: string;
  to: string;
  programme?: string;
}
