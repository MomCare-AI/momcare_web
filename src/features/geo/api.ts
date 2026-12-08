import { apiUrl } from "@/core/api/apiBase";

/** A province/state (level 1) or district (level 2), from the shared address reference data. */
export interface AdminArea {
  id: number;
  name: string;
  level: 1 | 2;
  country_code: string;
  parent_id: number | null;
}

export interface Country {
  code: string;
  name: string;
  has_admin_areas: boolean;
}

interface Envelope<T> {
  results: T[];
}

/** The pickers are public reference data (no sign-in), served by `/api/meta/`. */
async function metaGet<T>(path: string): Promise<T[]> {
  const res = await fetch(apiUrl(path));
  if (!res.ok) throw new Error("The list of areas could not be loaded.");
  return ((await res.json()) as Envelope<T>).results;
}

export function listCountries(): Promise<Country[]> {
  return metaGet<Country>("/api/meta/countries/");
}

/** Level 1 = provinces; level 2 needs the province id as `parent`. */
export function listAdminAreas(
  country: string,
  level: 1 | 2,
  parent?: number
): Promise<AdminArea[]> {
  const q = new URLSearchParams({ country, level: String(level) });
  if (parent !== undefined) q.set("parent", String(parent));
  return metaGet<AdminArea>(`/api/meta/admin-areas/?${q}`);
}
