/** Where one measure's zones lie on a ruler, in percent of its width. */
export interface Zone {
  kind: "urgent" | "outside" | "normal";
  from: number;
  to: number;
}

/**
 * The ruler runs a little past the outermost line on both sides. The normal
 * range is green, the platform's urgent zones red, and what lies between them
 * amber: outside normal, not yet urgent. A side nobody checks has no zone.
 */
export function zonesOf(bound: {
  min: number | null;
  max: number | null;
  urgentBelow: number | null;
  urgentFrom: number | null;
}): Zone[] {
  const { min, max, urgentBelow, urgentFrom } = bound;
  const lines = [min, max, urgentBelow, urgentFrom].filter(
    (x): x is number => x !== null && Number.isFinite(x)
  );
  if (lines.length === 0) return [];
  const low = Math.min(...lines);
  const high = Math.max(...lines);
  const spare = (high - low || Math.abs(high) || 1) * 0.18;
  const start = low - spare;
  const end = high + spare;
  const at = (x: number) =>
    Math.min(100, Math.max(0, ((x - start) / (end - start)) * 100));

  const zones: Zone[] = [];
  const add = (kind: Zone["kind"], from: number, to: number) => {
    if (to > from) zones.push({ kind, from: at(from), to: at(to) });
  };
  if (urgentBelow !== null) add("urgent", start, urgentBelow);
  if (min !== null) add("outside", urgentBelow ?? start, min);
  add("normal", min ?? urgentBelow ?? start, max ?? urgentFrom ?? end);
  if (max !== null) add("outside", max, urgentFrom ?? end);
  if (urgentFrom !== null)
    add("urgent", Math.max(urgentFrom, max ?? urgentFrom), end);
  return zones;
}
