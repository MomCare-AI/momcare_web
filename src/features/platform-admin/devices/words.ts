import { VITAL_LABEL, type VitalCode } from "./types";

/** "Heart rate, Blood oxygen", or a plain note when none are listed. */
export const vitalWords = (codes: string[]) =>
  codes.length === 0
    ? "No readings listed"
    : codes.map((c) => VITAL_LABEL[c as VitalCode] ?? c).join(", ");
