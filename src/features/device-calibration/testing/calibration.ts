import type { Device } from "@/features/monitoring/types";

import type { CalibrationCheck, HospitalCalibrationReport } from "../types";

/** The hospital's own clock in the tests. */
export const ZONE = "Asia/Karachi";

const device = (over: Partial<Device>): Device => ({
  id: "d1",
  serial_number: "BAND-001",
  status: "assigned",
  status_display: "Assigned",
  acquisition: "loaned",
  acquisition_display: "Loaned by the hospital",
  assigned_pregnancy: "pg1",
  wearer_name: "Amna Bibi",
  is_assigned: true,
  assigned_at: "2026-12-01T05:00:00Z",
  notes: "",
  ...over,
});

export const BAND_1 = device({});
export const BAND_2 = device({
  id: "d2",
  serial_number: "BAND-002",
  wearer_name: "Sana Parveen",
});
export const BAND_STOCK = device({
  id: "d3",
  serial_number: "BAND-003",
  status: "in_stock",
  is_assigned: false,
  assigned_pregnancy: null,
  wearer_name: "",
});

export const MATCHED: CalibrationCheck = {
  id: "c1",
  device: "d1",
  device_serial: "BAND-001",
  device_model: "m1",
  device_model_name: "Acme Band A1",
  firmware: "2.4.1",
  pregnancy: "pg1",
  patient: "p1",
  patient_name: "Amna Bibi",
  // 08:00 UTC is 13:00 in Karachi.
  measured_at: "2026-12-07T08:00:00Z",
  reference_method: "automated_cuff",
  reference_device: "Omron M7",
  reference_systolic: 128,
  reference_diastolic: 82,
  reference_heart_rate: 78,
  notes: "Seated, left arm.",
  match_status: "matched",
  window_start: "2026-12-07T07:55:00Z",
  band_systolic: "130.00",
  band_diastolic: "80.50",
  band_heart_rate: "76.00",
  band_bp_measured_at: "2026-12-07T08:00:45Z",
  bp_gap_seconds: 45,
  diff_systolic: "2.00",
  diff_diastolic: "-1.50",
  diff_heart_rate: "-2.00",
  matched_at: "2026-12-07T08:10:00Z",
  recorded_by_name: "Dr Sana Malik",
  created_at: "2026-12-07T08:05:00Z",
  is_voided: false,
  voided_at: null,
  void_reason: "",
};

export const WAITING: CalibrationCheck = {
  ...MATCHED,
  id: "c2",
  device: "d2",
  device_serial: "BAND-002",
  patient_name: "Sana Parveen",
  measured_at: "2026-12-07T06:00:00Z",
  reference_method: "auscultation",
  reference_heart_rate: null,
  notes: "",
  match_status: "no_window",
  window_start: null,
  band_systolic: null,
  band_diastolic: null,
  band_heart_rate: null,
  band_bp_measured_at: null,
  bp_gap_seconds: null,
  diff_systolic: null,
  diff_diastolic: null,
  diff_heart_rate: null,
  matched_at: null,
  firmware: "",
  device_model_name: "",
  device_model: null,
};

export const VOIDED: CalibrationCheck = {
  ...MATCHED,
  id: "c3",
  measured_at: "2026-12-06T08:00:00Z",
  is_voided: true,
  // 09:00 UTC is 14:00 in Karachi.
  voided_at: "2026-12-06T09:00:00Z",
  void_reason: "Cuff was on the wrong arm.",
};

/** A pulse-only check: no pressure from the cuff, and the band had none in its window. */
export const PULSE_ONLY: CalibrationCheck = {
  ...MATCHED,
  id: "c4",
  measured_at: "2026-12-05T08:00:00Z",
  reference_systolic: null,
  reference_diastolic: null,
  band_systolic: null,
  band_diastolic: null,
  band_bp_measured_at: null,
  bp_gap_seconds: null,
  diff_systolic: null,
  diff_diastolic: null,
  notes: "",
};

const stats = (over: Record<string, unknown> = {}) => ({
  n: 12,
  bias: 1.2,
  sd: 4.1,
  loa_lower: -6.8,
  loa_upper: 9.2,
  mean_abs_diff: 3.4,
  within: { "5": 70, "10": 95, "15": 100 },
  ...over,
});

export const REPORT: HospitalCalibrationReport = {
  scope: "hospital",
  filters: { model: null, firmware: null, device: null },
  standard: {
    name: "ISO 81060-2:2018",
    title: "Non-invasive sphygmomanometers: clinical investigation",
    criterion:
      "Criterion 1: mean difference within +/-5 mmHg and SD at most 8 mmHg.",
    minimum_sample: "255 pairs from at least 85 women",
    statement:
      "A screening of how this hospital's bands agree with its cuffs. It is not a validation of the band.",
  },
  difference: "band minus cuff",
  counts: {
    checks: 14,
    matched: 12,
    unmatched: 2,
    voided: 1,
    bp_pairs: 11,
    bp_subjects: 9,
    heart_rate_pairs: 12,
  },
  systolic: {
    ...stats(),
    criterion_1: {
      max_abs_bias: 5,
      max_sd: 8,
      min_pairs: 255,
      min_subjects: 85,
      met: null,
      reason: "Only 11 pairs of the 255 needed.",
    },
  },
  diastolic: {
    ...stats({ bias: -0.4 }),
    criterion_1: {
      max_abs_bias: 5,
      max_sd: 8,
      min_pairs: 255,
      min_subjects: 85,
      met: null,
      reason: "Only 11 pairs of the 255 needed.",
    },
  },
  heart_rate: { ...stats({ bias: 0.3 }), criterion: null },
  bp_gap_seconds: { median: 40, max: 120 },
  screening_result: "insufficient_data",
};
