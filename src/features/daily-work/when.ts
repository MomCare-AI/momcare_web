const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const WEEKDAYS = "Sun Mon Tue Wed Thu Fri Sat".split(" ");
const pad = (n: number) => String(n).padStart(2, "0");

/** `22 Dec 2026`, in the viewer's own calendar. */
export function day(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** `09:30`, on the viewer's own clock. */
export function clock(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** `22 Dec 2026, 09:30`, on the viewer's own clock. */
export const stamp = (iso: string | null | undefined): string =>
  iso ? `${day(iso)}, ${clock(iso)}` : "";

/** Whole hours since then, never below nought. */
export const hoursSince = (iso: string, now: number = Date.now()) =>
  Math.max(0, (now - new Date(iso).getTime()) / 3_600_000);

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/** `4 min`, `3 hours`, `15 days`: how long something has lasted. */
export function lasted(iso: string, now: number = Date.now()): string {
  const minutes = Math.floor(hoursSince(iso, now) * 60);
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 48) return plural(hours, "hour");
  return plural(Math.floor(hours / 24), "day");
}

/** `just now`, `4 min ago`, `3 hours ago`, `15 days ago`. */
export function ago(iso: string, now: number = Date.now()): string {
  return hoursSince(iso, now) * 60 < 1 ? "just now" : `${lasted(iso, now)} ago`;
}

/** Days from today to a date in the viewer's own calendar: 0 today, -1 yesterday. */
export function dayOffset(iso: string, now: number = Date.now()): number {
  const dayNumber = (ms: number) => {
    const d = new Date(ms);
    return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86_400_000;
  };
  return dayNumber(new Date(iso).getTime()) - dayNumber(now);
}

/** `Today`, `Yesterday`, else `Mon 21 Dec 2026`. */
export function dayName(iso: string, now: number = Date.now()): string {
  const offset = dayOffset(iso, now);
  if (offset === 0) return "Today";
  if (offset === -1) return "Yesterday";
  return `${WEEKDAYS[new Date(iso).getDay()]} ${day(iso)}`;
}
