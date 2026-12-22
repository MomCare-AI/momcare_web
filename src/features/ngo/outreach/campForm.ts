import { isoToLocal, localToIso } from "./dates";
import type { Camp, CampInput } from "./types";

/** What the camp form holds: text as typed, turned into the API's types on save. */
export interface CampFormValues {
  title: string;
  description: string;
  services: string;
  starts_at: string;
  ends_at: string;
  admin1: number | null;
  admin2: number | null;
  address: string;
  latitude: string;
  longitude: string;
  resources: { item: string; quantity: string }[];
  expected_attendance: string;
  coordinators: string[];
  programme: string;
}

export const BLANK_CAMP: CampFormValues = {
  title: "",
  description: "",
  services: "",
  starts_at: "",
  ends_at: "",
  admin1: null,
  admin2: null,
  address: "",
  latitude: "",
  longitude: "",
  resources: [],
  expected_attendance: "0",
  coordinators: [],
  programme: "",
};

export function campToForm(c: Camp): CampFormValues {
  return {
    title: c.title,
    description: c.description,
    services: c.services.join(", "),
    starts_at: isoToLocal(c.starts_at),
    ends_at: isoToLocal(c.ends_at),
    admin1: c.area.admin1,
    admin2: c.area.admin2,
    address: c.address,
    latitude: c.latitude?.toString() ?? "",
    longitude: c.longitude?.toString() ?? "",
    resources: c.resources.map((r) => ({
      item: r.item,
      quantity: r.quantity?.toString() ?? "",
    })),
    expected_attendance: String(c.expected_attendance),
    coordinators: c.coordinators?.map((m) => m.id) ?? [],
    programme: c.programme_id ?? "",
  };
}

function sixPlaces(value: string): number {
  return Math.round(Number(value) * 1e6) / 1e6;
}

export function formToCamp(f: CampFormValues, country: string): CampInput {
  return {
    title: f.title.trim(),
    description: f.description.trim(),
    services: f.services
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    starts_at: localToIso(f.starts_at),
    ends_at: localToIso(f.ends_at),
    country_code: country,
    admin1: f.admin1 as number,
    admin2: f.admin2,
    address: f.address.trim(),
    // The server keeps 6 decimal places (~10 cm) and refuses more; a map
    // app's pasted coordinates carry 14 (review batch 43).
    latitude: f.latitude.trim() ? sixPlaces(f.latitude) : null,
    longitude: f.longitude.trim() ? sixPlaces(f.longitude) : null,
    resources: f.resources
      .filter((r) => r.item.trim())
      .map((r) => ({
        item: r.item.trim(),
        quantity: r.quantity.trim() ? Number(r.quantity) : null,
      })),
    expected_attendance: Number(f.expected_attendance) || 0,
    coordinators: f.coordinators,
    programme: f.programme || null,
  };
}
