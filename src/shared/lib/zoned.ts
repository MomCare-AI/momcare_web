/**
 * Clock times in a named time zone (a hospital branch's own), independent of the zone the browser is in.
 * The server stores instants; staff think in the branch's wall-clock time.
 */

/** The browser's own zone, used only when a branch has not told us its zone. */
export const browserZone = () =>
  Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";

const safeZone = (tz: string | null | undefined) => {
  if (!tz) return browserZone();
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return tz;
  } catch {
    return browserZone();
  }
};

function parts(ms: number, tz: string) {
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const o: Record<string, number> = {};
  for (const p of f.formatToParts(new Date(ms))) {
    if (p.type !== "literal") o[p.type] = Number(p.value);
  }
  return o;
}

/** Minutes the zone is ahead of UTC at that instant. */
function offsetMinutes(ms: number, tz: string): number {
  const p = parts(ms, tz);
  const asUtc = Date.UTC(
    p.year,
    p.month - 1,
    p.day,
    p.hour,
    p.minute,
    p.second
  );
  return Math.round((asUtc - Math.floor(ms / 1000) * 1000) / 60000);
}

const pad = (n: number) => String(n).padStart(2, "0");

/** `2026-12-10T09:30` as read on a wall clock in `tz` -> the instant, as an ISO UTC string. */
export function zonedInputToIso(
  local: string,
  tz: string | null | undefined
): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local.trim());
  if (!m) return null;
  const zone = safeZone(tz);
  const guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
  let instant = guess - offsetMinutes(guess, zone) * 60000;
  // Across a clock change the offset at the first guess may differ: settle once.
  instant = guess - offsetMinutes(instant, zone) * 60000;
  return new Date(instant).toISOString();
}

/** An instant -> `YYYY-MM-DDTHH:mm` on a wall clock in `tz`, for a datetime-local input. */
export function isoToZonedInput(
  iso: string,
  tz: string | null | undefined
): string {
  const p = parts(new Date(iso).getTime(), safeZone(tz));
  return `${p.year}-${pad(p.month)}-${pad(p.day)}T${pad(p.hour)}:${pad(p.minute)}`;
}

/** Today's date (`YYYY-MM-DD`) in `tz`. */
export function todayIn(
  tz: string | null | undefined,
  now: number = Date.now()
): string {
  const p = parts(now, safeZone(tz));
  return `${p.year}-${pad(p.month)}-${pad(p.day)}`;
}

/** A calendar date plus whole days, as `YYYY-MM-DD` (no zone involved). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return `${t.getUTCFullYear()}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`;
}

/** `Thu 10 Dec, 09:30` in the zone. */
export function formatZoned(
  iso: string | null | undefined,
  tz: string | null | undefined
): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: safeZone(tz),
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** `09:30` in the zone. */
export function formatClock(
  iso: string | null | undefined,
  tz: string | null | undefined
): string {
  if (!iso) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: safeZone(tz),
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso));
}

/** A plain calendar date (`2026-12-07`) as `7 Dec 2026`, never shifted by the viewer's zone. */
export function formatDay(date: string | null | undefined): string {
  if (!date) return "";
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(date);
  if (!m) return date;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])));
}
