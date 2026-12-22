import { authFetch, authJson } from "@/core/api/authFetch";

import type {
  AISummary,
  DashboardKpis,
  Paginated,
  PatientCareActivityFilter,
  PatientDetail,
  PatientListItem,
  PatientStatusEntry,
  PatientStatusListResponse,
  PatientUpdateInput,
  PatientWorkflowFilter,
  Pregnancy,
  PregnancyUpdateInput,
  QuickLookupKpis,
  RiskFactors,
  WorklistResponse,
} from "./types";

export interface EnrolmentInput {
  /** The join request this save approves, when the woman asked to join. */
  join_request?: string;
  /** The NGO referral this save answers: her enrolment is what the NGO then reads as "Enrolled". */
  community_referral?: string;
  mrn?: string | null;
  first_name: string;
  last_name?: string;
  date_of_birth?: string | null;
  phone?: string;
  national_id?: string;
  blood_group?: string;
  emergency_contact_name?: string;
  emergency_contact_phone?: string;
  emergency_contact_relation?: string;
  emergency_contact_email?: string;
  /** All six are required by the backend when a patient is first enrolled. */
  address_line1?: string;
  address_line2?: string;
  city?: string;
  state?: string;
  postal_code?: string;
  country?: string;
  /** Optional now — consent is no longer mandatory at onboarding. */
  consent_date?: string | null;
  pregnancy?: Partial<RiskFactors> & {
    lmp?: string | null;
    edd?: string | null;
    edd_source?: string;
    gravida?: number | null;
    para?: number | null;
    provider?: string | null;
    nurse?: string | null;
    care_manager?: string | null;
    notes?: string;
  };
  /** Required by the backend (strict onboarding) whenever a pregnancy is sent. */
  first_visit_labs?: FirstVisitLabsInput;
  /** The unattached files the form was pre-filled from. Saving attaches them if she agreed to storage, else deletes them. */
  documents?: string[];
  /** She agreed to a copy of those documents being kept in her record. */
  document_storage_consent?: boolean;
}

/** The booking-visit lab values; the server stores them as her first reading. */
export interface FirstVisitLabsInput {
  hemoglobin: number;
  blood_glucose: number;
  glucose_context: GlucoseContext;
  /** ISO date-time; the server uses "now" when absent. Never in the future. */
  measured_at?: string;
}

export const GLUCOSE_CONTEXTS = [
  { value: "fasting", label: "Fasting" },
  { value: "random", label: "Random" },
  { value: "post_meal_1h", label: "1 hour after a meal" },
  { value: "post_meal_2h", label: "2 hours after a meal" },
  { value: "unknown", label: "Timing unknown" },
] as const;

export type GlucoseContext = (typeof GLUCOSE_CONTEXTS)[number]["value"];

export function listPatients(
  params: {
    search?: string;
    page?: number;
    assignedToMe?: boolean;
    /** Capped at 100 server-side (DefaultPagination.max_page_size) — used by
     *  Reports to pull the whole hospital in a handful of pages rather than
     *  the default 25/page. */
    pageSize?: number;
    /** `?workflow=`/`?care_activity=` — the same filters dashboard-kpis
     *  counts with. At most one of the two is ever meaningful at a time. */
    workflow?: PatientWorkflowFilter;
    careActivity?: PatientCareActivityFilter;
    /** `?location=` — one site's roster. Combines with the filters above,
     *  which the per-location sub-resource endpoint cannot do. */
    location?: string | null;
    /** `?is_active=` -- true for the roster, false for deactivated patients
     *  only, left out for both (searches and reports find everyone). */
    isActive?: boolean;
  } = {}
) {
  const query = new URLSearchParams();
  if (params.search) query.set("search", params.search);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  if (params.pageSize) query.set("page_size", String(params.pageSize));
  // Backed by CareTeamMembership + Pregnancy.assigned_staff on the server —
  // see core/patients/api/views.py:_scope_to_assigned. hospital_admin gets an
  // honest empty list for this param, so it's never sent for that role.
  if (params.assignedToMe) query.set("assigned_to", "me");
  if (params.workflow) query.set("workflow", params.workflow);
  if (params.careActivity) query.set("care_activity", params.careActivity);
  if (params.location) query.set("location", params.location);
  if (params.isActive !== undefined)
    query.set("is_active", params.isActive ? "true" : "false");
  const suffix = query.toString() ? `?${query}` : "";
  return authJson<Paginated<PatientListItem>>(`/api/patients/${suffix}`);
}

/**
 * Administrative/care-continuity gaps — deliberately a different question
 * from the risk-driven attention queue. See docs/worklist-feature-scope.md.
 */
export function listWorklist(assignedToMe = false) {
  const query = assignedToMe ? "?assigned_to=me" : "";
  return authJson<WorklistResponse>(`/api/patients/worklist/${query}`);
}

export function getPatient(id: string) {
  return authJson<PatientDetail>(`/api/patients/${id}/`);
}

/**
 * Counts for the Overview tiles. With a location, every number (total,
 * active, inactive, each workflow and care activity) is that site's own;
 * without one it is the whole hospital's. `assignedToMe` counts only the
 * caller's own patients, the same rows a clinician's list shows.
 */
export function getDashboardKpis(
  location?: string | null,
  assignedToMe = false
) {
  const query = new URLSearchParams();
  if (location) query.set("location", location);
  if (assignedToMe) query.set("assigned_to", "me");
  const suffix = query.size > 0 ? `?${query}` : "";
  return authJson<DashboardKpis>(`/api/patients/dashboard-kpis/${suffix}`);
}

export function getQuickLookupKpis() {
  return authJson<QuickLookupKpis>(`/api/patients/quick-lookup-kpis/`);
}

/**
 * `null` means "no summary generated yet" (404 — the enrollment trigger
 * hasn't run, or this is a very new patient) -- a real, expected state,
 * not an error. Anything else that fails is a genuine error and throws,
 * same as every other read in this file.
 */
export async function getAISummary(
  patientId: string
): Promise<AISummary | null> {
  const res = await authFetch(`/api/patients/${patientId}/ai-summary/`);
  if (res.status === 404) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.detail ?? "Could not load the AI summary.");
  }
  return body as AISummary;
}

export async function listPatientStatuses(
  patientId: string
): Promise<PatientStatusEntry[]> {
  const { results } = await authJson<PatientStatusListResponse>(
    `/api/patients/${patientId}/statuses/`
  );
  return results;
}

export interface PatientStatusInput {
  name: string;
  description?: string;
  color: string;
}

export async function addPatientStatus(
  patientId: string,
  input: PatientStatusInput
): Promise<PatientStatusEntry> {
  const res = await authFetch(`/api/patients/${patientId}/statuses/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(firstError(data) ?? "Could not log this status.");
  }
  return data as PatientStatusEntry;
}

export async function removePatientStatus(statusId: string): Promise<void> {
  const res = await authFetch(`/api/patient-statuses/${statusId}/`, {
    method: "DELETE",
  });
  if (!res.ok && res.status !== 204) {
    const data = await res.json().catch(() => null);
    throw new Error(firstError(data) ?? "Could not remove this status.");
  }
}

export async function updatePatient(
  patientId: string,
  input: PatientUpdateInput
): Promise<PatientDetail> {
  const res = await authFetch(`/api/patients/${patientId}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(firstError(data) ?? "Could not save this patient.");
  }
  return data as PatientDetail;
}

export async function listPregnancies(patientId: string): Promise<Pregnancy[]> {
  const { results } = await authJson<Paginated<Pregnancy>>(
    `/api/patients/${patientId}/pregnancies/`
  );
  return results;
}

/** Open a new pregnancy on her record (`POST .../pregnancies/`). Review batch
 *  42: no screen did, so a patient enrolled without one, discharged, or back for
 *  another baby could never be monitored again. The server refuses a second
 *  active pregnancy. */
export async function createPregnancy(
  patientId: string,
  input: PregnancyUpdateInput
): Promise<Pregnancy> {
  const res = await authFetch(`/api/patients/${patientId}/pregnancies/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(firstError(data) ?? "Could not open this pregnancy.");
  }
  return data as Pregnancy;
}

/** Care team (provider/nurse/care_manager) lives directly on the pregnancy
 *  now — there is no separate care-team endpoint any more. */
export async function updatePregnancy(
  patientId: string,
  pregnancyId: string,
  input: PregnancyUpdateInput
): Promise<Pregnancy> {
  const res = await authFetch(
    `/api/patients/${patientId}/pregnancies/${pregnancyId}/`,
    {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    }
  );
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(firstError(data) ?? "Could not save this pregnancy.");
  }
  return data as Pregnancy;
}

export interface StaffOption {
  id: string;
  full_name: string;
  email: string;
  role_code: string;
  role_name: string;
  is_active: boolean;
  is_user_active: boolean;
}

/**
 * Clinicians who can lead a pregnancy at this hospital.
 *
 * Doctors first, since they most often lead — but nurses and care managers are
 * included: in a small clinic a nurse-midwife is frequently the primary carer.
 * The API scopes this to the caller's own hospital and re-validates on write,
 * so this list is convenience, never the authorization boundary.
 */
export async function listClinicians(): Promise<StaffOption[]> {
  // A role-filtered picker must never silently truncate the roster. Review
  // batch 42: one page of 100 (the server's max) did, in a hospital with more
  // than 100 staff records -- every page is read.
  const staff: StaffOption[] = [];
  for (let page = 1; page <= 50; page += 1) {
    const body = await authJson<Paginated<StaffOption>>(
      `/api/staff/?page_size=100&page=${page}`
    );
    staff.push(...body.results);
    if (!body.next || body.results.length === 0 || staff.length >= body.count)
      break;
  }
  const rank = (r: string) => (r === "provider" ? 0 : r === "nurse" ? 1 : 2);
  return staff
    .filter((s) => s.is_active && s.is_user_active)
    .sort(
      (a, b) =>
        rank(a.role_code) - rank(b.role_code) ||
        a.full_name.localeCompare(b.full_name)
    );
}

/**
 * Enrol a patient.
 *
 * Field-level validation errors come back keyed by field name, so the first
 * one is surfaced rather than a generic failure — a nurse needs to know which
 * box to fix, not that "something went wrong".
 */
export async function enrolPatient(
  input: EnrolmentInput
): Promise<PatientDetail> {
  const res = await authFetch("/api/patients/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json().catch(() => null);

  if (!res.ok) {
    throw new Error(firstError(body) ?? "Could not enrol this patient.");
  }
  return body as PatientDetail;
}

function firstError(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.detail === "string") return record.detail;

  for (const value of Object.values(record)) {
    if (typeof value === "string") return value;
    if (Array.isArray(value) && typeof value[0] === "string") return value[0];
    // Nested serializers (pregnancy, consent) report errors one level down.
    if (value && typeof value === "object") {
      const nested = firstError(value);
      if (nested) return nested;
    }
  }
  return null;
}
