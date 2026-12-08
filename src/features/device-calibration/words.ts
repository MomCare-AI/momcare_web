import { VITAL_LIMITS } from "@/features/monitoring/vitalLimits";
import { checkText, checkWholeNumber } from "@/shared/lib/validation";
import { zonedInputToIso } from "@/shared/lib/zoned";

import type {
  CalibrationCheck,
  CheckInput,
  MatchStatus,
  ReferenceMethod,
} from "./types";

export const METHODS: { value: ReferenceMethod; label: string }[] = [
  { value: "automated_cuff", label: "Automated upper-arm cuff" },
  {
    value: "auscultation",
    label: "Auscultation (manual cuff and stethoscope)",
  },
];

export const MATCH_FILTERS: { value: "" | MatchStatus; label: string }[] = [
  { value: "", label: "All" },
  { value: "matched", label: "Matched to the band" },
  { value: "no_window", label: "Waiting for the band's readings" },
];

export const MATCH_TEXT: Record<MatchStatus, { label: string; badge: string }> =
  {
    matched: { label: "Matched", badge: "mc-badge mc-badge-stable" },
    no_window: {
      label: "Waiting for the band's readings",
      badge: "mc-badge mc-badge-medium",
    },
  };

export const STANDARD_NOTE =
  "This is a screening of how a band agrees with a cuff, not a validation of the band. Only the MomCare team can approve a band model for clinical use.";

export const NOTES_MAX = 1000;
export const REFERENCE_DEVICE_MAX = 120;
export const VOID_REASON_MIN = 5;
export const VOID_REASON_MAX = 500;
/** The server lets a measurement be a few minutes ahead of its own clock, for a slow device. */
export const FUTURE_ALLOWANCE_MS = 5 * 60 * 1000;

export interface CheckForm {
  device: string;
  /** `YYYY-MM-DDTHH:mm`, read on the hospital's own clock. */
  measuredAt: string;
  method: ReferenceMethod;
  referenceDevice: string;
  systolic: string;
  diastolic: string;
  heartRate: string;
  notes: string;
}

export const emptyForm = (measuredAt: string): CheckForm => ({
  device: "",
  measuredAt,
  method: "automated_cuff",
  referenceDevice: "",
  systolic: "",
  diastolic: "",
  heartRate: "",
  notes: "",
});

const L = VITAL_LIMITS;

/** The first thing wrong with a new check, in the order of the form, or null. Mirrors the server's own rules. */
export function checkProblem(
  f: CheckForm,
  zone: string | null,
  now: number = Date.now()
): string | null {
  if (!f.device) return "Choose the band.";
  const at = zonedInputToIso(f.measuredAt, zone);
  if (!at) return "Say when the cuff measured her.";
  if (new Date(at).getTime() > now + FUTURE_ALLOWANCE_MS)
    return "A measurement cannot be in the future.";
  const device = f.referenceDevice.trim();
  if (device.length < 3)
    return "Say which cuff was used (at least 3 characters).";
  if (device.length > REFERENCE_DEVICE_MAX)
    return `The cuff's name is at most ${REFERENCE_DEVICE_MAX} characters.`;
  if (!/[\p{L}\d]/u.test(device))
    return "The cuff's name must contain letters or numbers.";

  const sys = f.systolic.trim();
  const dia = f.diastolic.trim();
  const hr = f.heartRate.trim();
  const systolic = checkWholeNumber(
    sys,
    "Systolic pressure",
    L.systolic_bp.min,
    L.systolic_bp.max
  );
  if (systolic) return systolic;
  const diastolic = checkWholeNumber(
    dia,
    "Diastolic pressure",
    L.diastolic_bp.min,
    L.diastolic_bp.max
  );
  if (diastolic) return diastolic;
  const pulse = checkWholeNumber(
    hr,
    "Pulse",
    L.heart_rate.min,
    L.heart_rate.max
  );
  if (pulse) return pulse;
  if ((sys === "") !== (dia === ""))
    return "Give the systolic and the diastolic pressure together: one cuff reading.";
  if (sys !== "" && Number(sys) <= Number(dia))
    return "The systolic pressure must be above the diastolic.";
  if (sys === "" && hr === "")
    return "Give the cuff's blood pressure, its pulse, or both.";
  return checkText(f.notes, "Notes", { max: NOTES_MAX });
}

/** What is sent. Blank reference values are left out, never sent as zero. */
export function buildCheck(f: CheckForm, zone: string | null): CheckInput {
  const body: CheckInput = {
    device: f.device,
    measured_at: zonedInputToIso(f.measuredAt, zone) as string,
    reference_method: f.method,
    reference_device: f.referenceDevice.trim(),
  };
  if (f.systolic.trim()) body.reference_systolic = Number(f.systolic);
  if (f.diastolic.trim()) body.reference_diastolic = Number(f.diastolic);
  if (f.heartRate.trim()) body.reference_heart_rate = Number(f.heartRate);
  if (f.notes.trim()) body.notes = f.notes.trim();
  return body;
}

export function voidProblem(reason: string): string | null {
  const r = reason.trim();
  if (r.length < VOID_REASON_MIN)
    return `Say why in at least ${VOID_REASON_MIN} characters. The reason is kept.`;
  if (r.length > VOID_REASON_MAX)
    return `The reason is at most ${VOID_REASON_MAX} characters.`;
  return null;
}

const n = (v: string | number | null) =>
  v === null || v === "" ? null : Number(v);
const shown = (v: string | number | null) => {
  const x = n(v);
  return x === null || !Number.isFinite(x)
    ? null
    : String(Math.round(x * 10) / 10);
};
const signed = (v: string | number | null) => {
  const x = n(v);
  if (x === null || !Number.isFinite(x)) return null;
  const r = Math.round(x * 10) / 10;
  return r > 0 ? `+${r}` : String(r);
};

/** "Cuff 128/82, pulse 78" with only what the cuff gave. */
export function cuffText(
  c: Pick<
    CalibrationCheck,
    "reference_systolic" | "reference_diastolic" | "reference_heart_rate"
  >
): string {
  const parts: string[] = [];
  if (c.reference_systolic !== null && c.reference_diastolic !== null)
    parts.push(`${c.reference_systolic}/${c.reference_diastolic} mmHg`);
  if (c.reference_heart_rate !== null)
    parts.push(`pulse ${c.reference_heart_rate}`);
  return parts.join(", ");
}

/** "Band 130/84, pulse 76" with only what the band gave, or nothing when it gave nothing. */
export function bandText(
  c: Pick<
    CalibrationCheck,
    "band_systolic" | "band_diastolic" | "band_heart_rate"
  >
): string {
  const parts: string[] = [];
  const sys = shown(c.band_systolic);
  const dia = shown(c.band_diastolic);
  const hr = shown(c.band_heart_rate);
  if (sys !== null && dia !== null) parts.push(`${sys}/${dia} mmHg`);
  if (hr !== null) parts.push(`pulse ${hr}`);
  return parts.join(", ");
}

/** "+2 / +2 mmHg, pulse -2": band minus cuff, with the sign always shown. */
export function differenceText(
  c: Pick<
    CalibrationCheck,
    "diff_systolic" | "diff_diastolic" | "diff_heart_rate"
  >
): string {
  const parts: string[] = [];
  const s = signed(c.diff_systolic);
  const d = signed(c.diff_diastolic);
  const h = signed(c.diff_heart_rate);
  if (s !== null && d !== null) parts.push(`${s} / ${d} mmHg`);
  if (h !== null) parts.push(`pulse ${h}`);
  return parts.join(", ");
}

/** How far the band's own pressure was measured from the cuff's, in plain words. */
export function gapText(seconds: number | null): string {
  if (seconds === null) return "";
  const s = Math.abs(seconds);
  const span =
    s >= 120
      ? `${Math.round(s / 60)} minutes`
      : `${s} second${s === 1 ? "" : "s"}`;
  if (s === 0) return "measured at the same moment";
  return `band measured ${span} ${seconds < 0 ? "before" : "after"} the cuff`;
}
