/**
 * Birth dates seen so far, by record id, so a patient's character is the same
 * age everywhere: an alert row that only has her id still shows the face her
 * own record shows. Fed from whatever the app loads (see learnBorn); kept in
 * memory only, and emptied when the person signed in changes.
 */

const born = new Map<string, string>();
const listeners = new Set<() => void>();

export function rememberBorn(id: string, date: string | null | undefined) {
  if (!id || !date || born.get(id) === date) return;
  born.set(id, date);
  listeners.forEach((fn) => fn());
}

export function bornOf(id: string): string | undefined {
  return born.get(id);
}

export function subscribeBorn(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function forgetBorn() {
  born.clear();
  listeners.forEach((fn) => fn());
}

/**
 * Looks through a loaded response for records that carry both an id and a
 * date of birth (a patient, or a patient inside a lab report or a transfer)
 * and remembers them. Only a few levels deep: responses are lists of records.
 */
export function learnBorn(data: unknown, depth = 0): void {
  if (!data || typeof data !== "object" || depth > 4) return;
  if (Array.isArray(data)) {
    for (const item of data) learnBorn(item, depth + 1);
    return;
  }
  const record = data as Record<string, unknown>;
  const date = record.date_of_birth;
  if (typeof date === "string" && date) {
    const id = record.id ?? record.patient_id;
    if (typeof id === "string") rememberBorn(id, date);
  }
  for (const value of Object.values(record)) {
    if (value && typeof value === "object") learnBorn(value, depth + 1);
  }
}

/** Age in whole years on a date, from a "YYYY-MM-DD" birth date. */
export function ageOn(date: string, now = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return null;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let age = now.getFullYear() - y;
  if (
    now.getMonth() + 1 < mo ||
    (now.getMonth() + 1 === mo && now.getDate() < d)
  )
    age -= 1;
  return age >= 0 && age < 120 ? age : null;
}
