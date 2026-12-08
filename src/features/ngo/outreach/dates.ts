/** `2026-12-10T09:00` (what a datetime-local box holds) to the ISO time the API takes. */
export function localToIso(value: string): string {
  return new Date(value).toISOString();
}

const pad = (n: number) => String(n).padStart(2, "0");

/** An ISO time to the local `YYYY-MM-DDTHH:mm` a datetime-local box shows. */
export function isoToLocal(iso: string): string {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/** `YYYY-MM-DD` for a date `daysAgo` days before `from` (local time). */
export function dayString(from: Date, daysAgo = 0): string {
  const d = new Date(from);
  d.setDate(d.getDate() - daysAgo);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
