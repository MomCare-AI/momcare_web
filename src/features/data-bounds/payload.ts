import type { BoundInput, EffectiveBound } from "./types";

/** What the person has typed for one metric (strings, as typed). */
export interface BoundEdit {
  min: string;
  max: string;
  /** Put the metric back to the inherited range. */
  reset?: boolean;
}

export type BoundEdits = Record<string, BoundEdit>;

export interface PayloadResult {
  bounds: BoundInput[];
  /** Problems by metric; when any exist, nothing should be sent. */
  errors: Record<string, string>;
}

const parse = (s: string): number | null | "bad" => {
  const v = s.trim();
  if (v === "") return null;
  return /^\d+(\.\d+)?$/.test(v) ? Number(v) : "bad";
};

/**
 * The request body for the edits made, and the obvious mistakes in them.
 *
 * Only metrics whose value actually changed are sent. This catches typing
 * mistakes only; the server decides whether a range is acceptable (it must sit
 * inside the platform's severe lines) and its message is shown beside the row.
 */
export function buildBoundsPayload(
  current: EffectiveBound[],
  edits: BoundEdits
): PayloadResult {
  const bounds: BoundInput[] = [];
  const errors: Record<string, string> = {};
  for (const bound of current) {
    const edit = edits[bound.metric];
    if (!edit) continue;
    if (edit.reset) {
      bounds.push({ metric: bound.metric, normal_min: null, normal_max: null });
      continue;
    }
    const min = parse(edit.min);
    const max = parse(edit.max);
    if (min === "bad" || max === "bad") {
      errors[bound.metric] = "Enter a number, or leave the side empty.";
      continue;
    }
    if (min !== null && max !== null && min >= max) {
      errors[bound.metric] = "The lower limit must be below the upper limit.";
      continue;
    }
    if (min === bound.normal_min && max === bound.normal_max) continue;
    // Both empty means "reset" to the API, so say so explicitly rather than by accident.
    bounds.push({ metric: bound.metric, normal_min: min, normal_max: max });
  }
  return { bounds, errors };
}
