import type { ChartTone, Slice } from "@/shared/ui/charts";

import { pick } from "./words";

const TONES: Record<string, ChartTone> = {
  // Risk and alert levels keep their clinical colours.
  high: "high",
  medium: "medium",
  low: "low",
  not_assessed: "none",
  // Everything else takes the scheme's own, a different colour for each
  // part of one breakdown.
  active: "main",
  delivered: "lime",
  vitals: "main",
  symptom: "pink",
  lab: "ink",
  sos: "teal",
  mental_health: "lime",
  recovered: "lime",
  handled: "main",
  pregnancy_ended: "none",
  booked: "teal",
  rescheduled: "ink",
  cancelled: "none",
  completed: "main",
  no_show: "pink",
  spontaneous_vaginal: "main",
  assisted_vaginal: "teal",
  caesarean_elective: "lime",
  caesarean_emergency: "ink",
  live_birth: "main",
};

/** A server breakdown ({code: count}) with our words and one colour each. A code we have no colour for is grey. */
export const toSlices = (
  counts: Record<string, number>,
  names: Record<string, string>
): Slice[] =>
  Object.entries(counts).map(([code, value]) => ({
    key: code,
    label: pick(names, code),
    value,
    tone: TONES[code] ?? "none",
  }));
