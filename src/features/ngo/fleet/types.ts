export type VehicleType = "bls" | "als" | "patient_transport" | "other";
export type AmbulanceStatus = "available" | "busy" | "off";
export type CrewRole =
  "driver" | "paramedic" | "emt" | "nurse" | "midwife" | "other";

export const VEHICLE_TYPES: { value: VehicleType; label: string }[] = [
  { value: "bls", label: "Basic life support" },
  { value: "als", label: "Advanced life support" },
  { value: "patient_transport", label: "Patient transport vehicle" },
  { value: "other", label: "Other vehicle" },
];

export const CREW_ROLES: { value: CrewRole; label: string }[] = [
  { value: "driver", label: "Driver" },
  { value: "paramedic", label: "Paramedic" },
  { value: "emt", label: "Emergency medical technician" },
  { value: "nurse", label: "Nurse" },
  { value: "midwife", label: "Midwife" },
  { value: "other", label: "Other" },
];

export interface CrewMember {
  id: string;
  name: string;
  role: CrewRole;
  role_label: string;
  phone: string;
  ambulance_id: string | null;
  user: { id: string; name: string } | null;
  is_active: boolean;
}

export interface Ambulance {
  id: string;
  registration_number: string;
  vehicle_type: VehicleType;
  vehicle_type_label: string;
  capacity: number;
  /** Busy is worked out from open cases; it is never stored. */
  status: AmbulanceStatus;
  base_area: {
    country_code: string;
    admin1: number | null;
    province: string | null;
    admin2: number | null;
    district: string | null;
  };
  base_address: string;
  remarks: string;
  is_active: boolean;
  crew: CrewMember[];
}

export interface AmbulanceInput {
  registration_number: string;
  vehicle_type: VehicleType;
  capacity: number;
  status: "available" | "off";
  country_code: string;
  base_admin1: number | null;
  base_admin2: number | null;
  base_address: string;
  remarks: string;
}

export interface CrewInput {
  name: string;
  role: CrewRole;
  phone: string;
  ambulance: string | null;
  user: string | null;
}
