import { ageOn } from "./born";
import type { Band, Look } from "./flat";
import { PATIENT_LOOKS, STAFF_MEN, STAFF_WOMEN } from "./looks";

/**
 * A number from a record's id: the same id always gives the same number, on
 * any device, so nobody's picture ever changes and nothing has to be stored.
 */
function numberFrom(id: string): number {
  let hash = 2166136261;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  // Mixed once more, so ids that differ only at the end spread out too.
  hash ^= hash >>> 15;
  return Math.imul(hash, 2246822519) >>> 0;
}

export function bandOf(age: number | null): Band | null {
  if (age === null) return null;
  if (age < 20) return "teen";
  if (age < 30) return "twenties";
  if (age < 40) return "thirties";
  return "forties";
}

const BANDS: Band[] = ["teen", "twenties", "thirties", "forties"];
const EVERYONE = BANDS.flatMap((band) => PATIENT_LOOKS[band]);

/** Which face a patient has: her age group and her place in it. */
export interface FaceKey {
  band: Band | null;
  slot: number;
}

/**
 * A patient's face: one of the six for her age group, the same one every time.
 * With no birth date recorded she can be any of the twenty-four.
 */
export function patientKey(id: string, born?: string | null): FaceKey {
  const band = bandOf(born ? ageOn(born) : null);
  const size = band ? PATIENT_LOOKS[band].length : EVERYONE.length;
  return { band, slot: numberFrom(id) % size };
}

export function lookOf(key: FaceKey): Look {
  return key.band ? PATIENT_LOOKS[key.band][key.slot] : EVERYONE[key.slot];
}

export function patientFace(id: string, born?: string | null): Look {
  return lookOf(patientKey(id, born));
}

/**
 * Faces for a list of patients in the order shown, so that two patients next
 * to each other never look the same: where a patient's own face would repeat
 * the one above, she gets the next face of her age group in this list.
 */
export function faceRun(
  people: { id: string; born?: string | null }[]
): Map<string, FaceKey> {
  const out = new Map<string, FaceKey>();
  let above: Look | null = null;
  for (const person of people) {
    const key = patientKey(person.id, person.born);
    const size = key.band ? PATIENT_LOOKS[key.band].length : EVERYONE.length;
    if (lookOf(key) === above) key.slot = (key.slot + 1) % size;
    out.set(person.id, key);
    above = lookOf(key);
  }
  return out;
}

/** A member of staff's face. Where the account says "male" or "female" it
 *  follows that; otherwise it is any of the twelve. */
export function staffFace(id: string, gender?: string | null): Look {
  const from =
    gender === "female"
      ? STAFF_WOMEN
      : gender === "male"
        ? STAFF_MEN
        : [...STAFF_WOMEN, ...STAFF_MEN];
  return from[numberFrom(id) % from.length];
}
