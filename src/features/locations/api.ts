import { authFetch, authJson } from "@/core/api/authFetch";
import { apiRequest } from "@/core/api/request";
import type { Paginated, PatientListItem } from "@/features/patients/types";
import type {
  Location,
  LocationAssignmentStatus,
  LocationCreateInput,
  LocationUpdateInput,
} from "./types";

/** Every branch: the pickers that use it must not lose any. Review batch 41:
 *  one default page (25) dropped branches past the 25th. */
export async function listLocations(): Promise<Paginated<Location>> {
  const results: Location[] = [];
  let count = 0;
  for (let page = 1; page <= 50; page += 1) {
    const body = await authJson<Paginated<Location> & { next?: string | null }>(
      `/api/locations/?page_size=100&page=${page}`
    );
    count = body.count;
    results.push(...body.results);
    if (!body.next || body.results.length === 0 || results.length >= count)
      break;
  }
  return {
    count,
    page: 1,
    page_size: results.length,
    total_pages: 1,
    next: null,
    previous: null,
    results,
  };
}

/** Every patient at one specific site — `LocationPatientsView`, a
 *  sub-resource of the location, not the hospital-wide `/api/patients/`.
 *  Same lean list shape, but no `?search=` support server-side (only
 *  `?is_active=` + pagination) — the location switcher's own patient list
 *  filters by name/MRN/phone client-side over whatever page this returns,
 *  same honest-cap tradeoff already used elsewhere in this app. */
export function listLocationPatients(locationId: string, page = 1) {
  return authJson<Paginated<PatientListItem>>(
    `/api/locations/${locationId}/patients/?page=${page}&page_size=100`
  );
}

/** Any other field's first message, named, e.g. "Timezone: A valid timezone is required." Before,
 *  a refusal on a field not listed above read only "Could not add this location." */
function firstFieldProblem(body: unknown): string | null {
  if (!body || typeof body !== "object") return null;
  for (const [field, value] of Object.entries(
    body as Record<string, unknown>
  )) {
    const message = Array.isArray(value) ? value[0] : value;
    if (typeof message !== "string") continue;
    if (field === "non_field_errors") return message;
    const name = field.replace(/_/g, " ");
    return `${name.charAt(0).toUpperCase()}${name.slice(1)}: ${message}`;
  }
  return null;
}

export async function createLocation(
  input: LocationCreateInput
): Promise<Location> {
  const res = await authFetch("/api/locations/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      body?.name?.[0] ??
        body?.location_manager?.[0] ??
        body?.detail ??
        firstFieldProblem(body) ??
        "Could not add this location."
    );
  }
  return body as Location;
}

export async function updateLocation(
  locationId: string,
  input: LocationUpdateInput
): Promise<Location> {
  const res = await authFetch(`/api/locations/${locationId}/`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(
      body?.name?.[0] ??
        body?.detail ??
        firstFieldProblem(body) ??
        "Could not save this location."
    );
  }
  return body as Location;
}

export function getLocationAssignmentStatus(locationId: string) {
  return authJson<LocationAssignmentStatus>(
    `/api/locations/${locationId}/assignment-status/`
  );
}

export async function deactivateLocation(
  locationId: string,
  reason?: string
): Promise<Location> {
  const res = await authFetch(`/api/locations/${locationId}/deactivate/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason: reason ?? "" }),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.detail ?? "Could not deactivate this location.");
  }
  return body as Location;
}

export async function reactivateLocation(
  locationId: string
): Promise<Location> {
  const res = await authFetch(`/api/locations/${locationId}/reactivate/`, {
    method: "POST",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.detail ?? "Could not reactivate this location.");
  }
  return body as Location;
}

/** "Move all" only — a location being cleared out this way is being closed
 *  entirely, so a partial per-patient move doesn't serve the real use case. */
export async function moveLocationPatients(
  sourceLocationId: string,
  targetLocationId: string
): Promise<string> {
  const res = await authFetch(
    `/api/locations/${sourceLocationId}/move-patients/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        target_location_id: targetLocationId,
        move_all: true,
      }),
    }
  );
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new Error(body?.detail ?? "Could not move these patients.");
  }
  return body.detail as string;
}

/**
 * Where the site is, so an ambulance bringing a woman here gets an arrival estimate. Hospital admin only.
 * Both or neither: `null, null` clears the position.
 */
export async function setLocationCoordinates(
  locationId: string,
  input: { latitude: string | null; longitude: string | null }
): Promise<Location> {
  return apiRequest<Location>(`/api/locations/${locationId}/coordinates/`, {
    method: "PUT",
    body: input,
  });
}
