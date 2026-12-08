import type { Location } from "./types";

export type CoordinatesCheck =
  | { ok: true; latitude: string | null; longitude: string | null }
  | { ok: false; problem: string };

/** At most 6 decimal places: the server stores 9 digits, 6 of them after the point. */
const NUMBER = /^-?\d{1,3}(\.\d{1,6})?$/;

function one(
  text: string,
  label: string,
  limit: number
): { problem: string } | { value: string } {
  const v = text.trim().replace(/,/g, ".");
  if (!NUMBER.test(v))
    return {
      problem: `${label} must be a number with up to 6 decimal places, such as 24.8607.`,
    };
  const n = Number(v);
  if (Math.abs(n) > limit)
    return { problem: `${label} must be between -${limit} and ${limit}.` };
  return { value: normalise(v) };
}

/** "024.80" is kept as "24.80" and "-0.0" as "0.0": the number is the same, the writing is tidy. */
function normalise(v: string): string {
  const negative = v.startsWith("-");
  const [whole, decimals] = v.replace("-", "").split(".");
  const w = String(Number(whole));
  const out = decimals ? `${w}.${decimals}` : w;
  return negative && Number(out) !== 0 ? `-${out}` : out;
}

/**
 * What the person typed, checked the way the server will: both numbers or neither (which clears the
 * position), latitude within 90 and longitude within 180, six decimal places at most.
 */
export function checkCoordinates(
  latitude: string,
  longitude: string
): CoordinatesCheck {
  const lat = latitude.trim();
  const lon = longitude.trim();
  if (!lat && !lon) return { ok: true, latitude: null, longitude: null };
  if (!lat || !lon)
    return {
      ok: false,
      problem: "Give both the latitude and the longitude, or leave both empty.",
    };
  const a = one(lat, "Latitude", 90);
  if ("problem" in a) return { ok: false, problem: a.problem };
  const b = one(lon, "Longitude", 180);
  if ("problem" in b) return { ok: false, problem: b.problem };
  return { ok: true, latitude: a.value, longitude: b.value };
}

/** The value for a field: the stored number, or nothing. */
export function coordinateField(
  value: string | number | null | undefined
): string {
  return value === null || value === undefined ? "" : String(value);
}

export function hasCoordinates(
  location: Pick<Location, "latitude" | "longitude">
): boolean {
  return location.latitude !== null && location.longitude !== null;
}

export const COORDINATES_WHY =
  "Without a position, an ambulance bringing a woman here cannot give an arrival estimate. The position steers emergency routing for every NGO bringing women to this site, so check it before you save.";
