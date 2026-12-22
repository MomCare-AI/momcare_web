import type { CrewRole } from "../fleet/types";

/** Shapes the NGO rota and training endpoints send (checked against `emergencies/rota.py`). */

export interface Shift {
  id: string;
  crew_member: { id: string; name: string; role: CrewRole };
  ambulance: { id: string; registration_number: string } | null;
  role: CrewRole;
  role_label: string;
  starts_at: string;
  ends_at: string;
  status: "scheduled" | "cancelled";
  /** Worked out by the server from the clock; never stored. */
  on_duty_now: boolean;
  note: string;
  cancelled_at: string | null;
  cancel_reason: string | null;
  created_at: string;
}

export interface RotaVehicle {
  ambulance: {
    id: string;
    registration_number: string;
    status: "available" | "busy" | "off";
  };
  shifts: Shift[];
  /** Null on every day that is not today by the server's own clock. */
  on_duty_now: string[] | null;
  uncovered_now: boolean | null;
}

export interface Rota {
  date: string;
  generated_at: string;
  ambulances: RotaVehicle[];
  /** Shifts that name no ambulance. */
  on_call: Shift[];
  note: string;
}

export interface ShiftInput {
  crew_member: string;
  ambulance: string | null;
  /** Left out when empty: the server uses the person's own role. */
  role?: CrewRole;
  starts_at: string;
  ends_at: string;
  note: string;
}

export type TrainingStatus = "valid" | "expiring" | "expired" | "no_expiry";

export interface TrainingRecord {
  id: string;
  holder: { kind: "crew_member" | "user"; id: string; name: string };
  course: string;
  provider: string;
  certificate_number: string;
  completed_on: string;
  expires_on: string | null;
  status: TrainingStatus;
  days_to_expiry: number | null;
  verified: boolean;
  verified_by: { id: string; name: string } | null;
  verified_at: string | null;
  note: string;
  is_active: boolean;
  withdrawn_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface TrainingInput {
  /** Exactly one holder: a crew member or one of the NGO's accounts. */
  crew_member: string | null;
  user: string | null;
  course: string;
  provider: string;
  certificate_number: string;
  completed_on: string;
  expires_on: string | null;
  note: string;
}

export type TrainingUpdate = Partial<
  Omit<TrainingInput, "crew_member" | "user">
>;

export interface TrainingFilters {
  /** "" = every status, "needs_renewal" = the server's expiring list (expired included). */
  status: "" | TrainingStatus | "needs_renewal";
  /** "true" = in use, "false" = withdrawn. */
  active: "true" | "false";
}
