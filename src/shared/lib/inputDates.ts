/**
 * Today and now in the shape date inputs use, on the viewer's own clock. Used as `max`
 * on boxes for things that have already happened (a visit, a birth, a screening) and as
 * `min` where a date is still to come, so the picker never offers what the server will
 * refuse (validation audit, 10 Dec 2026). `toISOString()` would give the UTC date: in
 * Pakistan, before 5 AM it is still yesterday there.
 */
const pad = (n: number) => String(n).padStart(2, "0");

export function todayInput(at: Date = new Date()): string {
  return `${at.getFullYear()}-${pad(at.getMonth() + 1)}-${pad(at.getDate())}`;
}

export function nowInput(at: Date = new Date()): string {
  return `${todayInput(at)}T${pad(at.getHours())}:${pad(at.getMinutes())}`;
}
