/**
 * A cuff check: a clinician measures a woman's blood pressure and pulse with a reference cuff beside her band,
 * and the server pairs it with the band's own window of readings
 * (`/api/device-calibration-checks/`, `modules/pregnancy/vitals/api/calibration_*.py`). Differences are band minus cuff.
 * It is a screening of how a band agrees with a cuff, never a validation of the band.
 */
import type {
  AgreementStats,
  CalibrationReport,
} from "@/features/platform-admin/devices/types";

export type { AgreementStats };

export type MatchStatus = "matched" | "no_window";
export type ReferenceMethod = "automated_cuff" | "auscultation";

/** The decimals the server sends as strings ("125.00"); null when the band or the cuff gave none. */
type Decimal = string | null;

export interface CalibrationCheck {
  id: string;
  device: string;
  device_serial: string;
  device_model: string | null;
  device_model_name: string;
  firmware: string;
  pregnancy: string | null;
  patient: string | null;
  patient_name: string;
  measured_at: string;
  reference_method: ReferenceMethod;
  reference_device: string;
  reference_systolic: number | null;
  reference_diastolic: number | null;
  reference_heart_rate: number | null;
  notes: string;
  match_status: MatchStatus;
  window_start: string | null;
  band_systolic: Decimal;
  band_diastolic: Decimal;
  band_heart_rate: Decimal;
  band_bp_measured_at: string | null;
  /** Seconds, band minus cuff. */
  bp_gap_seconds: number | null;
  diff_systolic: Decimal;
  diff_diastolic: Decimal;
  diff_heart_rate: Decimal;
  matched_at: string | null;
  recorded_by_name: string;
  created_at: string;
  is_voided: boolean;
  voided_at: string | null;
  void_reason: string;
}

export interface CheckInput {
  device: string;
  /** An ISO instant. */
  measured_at: string;
  reference_method: ReferenceMethod;
  reference_device: string;
  reference_systolic?: number;
  reference_diastolic?: number;
  reference_heart_rate?: number;
  notes?: string;
}

export interface CheckFilters {
  match_status: "" | MatchStatus;
  include_voided: boolean;
  page: number;
}

export interface ReportFilters {
  device: string;
  firmware: string;
}

/** The hospital's own agreement of bands with cuffs: counts and statistics, from its own checks only. */
export type HospitalCalibrationReport = Omit<
  CalibrationReport,
  | "scope"
  | "device_model"
  | "firmware"
  | "firmware_pooled"
  | "firmware_seen"
  | "counts"
> & {
  scope: "hospital";
  filters: {
    model: string | null;
    firmware: string | null;
    device: string | null;
  };
  counts: Omit<CalibrationReport["counts"], "hospitals">;
};
