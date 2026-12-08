/**
 * Replies written to match the platform console's device-model serializers
 * (backend `platform_admin` device-model views). They prove the portal's own
 * handling only, never that the live API behaves this way.
 */
import type {
  AgreementStats,
  CalibrationReport,
  DeviceModel,
  DeviceValidation,
} from "@/features/platform-admin/devices/types";

export const MODEL_APPROVED: DeviceModel = {
  id: "m1",
  manufacturer: "Aurora Wearables",
  model_name: "MamaBand 2",
  vitals_supported: ["heart_rate", "spo2", "blood_pressure"],
  clinically_validated: true,
  validated_firmware: ["2.4.1"],
  active_validations: 1,
  is_approved: true,
  notes: "Vendor confirmed 2.4.1 as the current release.",
  is_active: true,
  device_count: 12,
  created_at: "2026-11-01T08:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
};

export const MODEL_NEW: DeviceModel = {
  id: "m2",
  manufacturer: "Nile Health",
  model_name: "Pulse One",
  vitals_supported: ["heart_rate"],
  clinically_validated: false,
  validated_firmware: [],
  active_validations: 0,
  is_approved: false,
  notes: "",
  is_active: true,
  device_count: 0,
  created_at: "2026-12-03T08:00:00Z",
  updated_at: "2026-12-03T08:00:00Z",
};

export const MODEL_RETIRED: DeviceModel = {
  ...MODEL_NEW,
  id: "m3",
  manufacturer: "Old Maker",
  model_name: "Gen 1",
  is_active: false,
};

export const VALIDATION: DeviceValidation = {
  id: "v1",
  device_model: "m1",
  firmware_version: "2.4.1",
  evidence_kind: "published_study",
  evidence_reference: "Doe J, Rao A. Wrist BP in pregnancy. J Hypertens 2025.",
  evidence_summary: {},
  vitals_covered: ["blood_pressure", "heart_rate"],
  note: "The study tested this model on firmware 2.4.1 in pregnant women.",
  is_active: true,
  validated_by_email: "root@momcare.test",
  validated_at: "2026-12-02T10:00:00Z",
  revoked_at: null,
  revoked_by_email: null,
  revoke_reason: "",
};

export const VALIDATION_WITHDRAWN: DeviceValidation = {
  ...VALIDATION,
  id: "v0",
  firmware_version: "2.3.0",
  is_active: false,
  revoked_at: "2026-12-01T09:00:00Z",
  revoked_by_email: "root@momcare.test",
  revoke_reason: "Vendor recalled 2.3.0 (battery fault).",
};

const stats = (over: Partial<AgreementStats> = {}): AgreementStats => ({
  n: 300,
  bias: 1.2,
  sd: 5.4,
  loa_lower: -9.4,
  loa_upper: 11.8,
  mean_abs_diff: 4.1,
  within: { "5": 62.3, "10": 88.1, "15": 97.4 },
  criterion_1: {
    max_abs_bias: 5,
    max_sd: 8,
    min_pairs: 255,
    min_subjects: 85,
    met: true,
    reason: "",
  },
  ...over,
});

export const REPORT_PASS: CalibrationReport = {
  scope: "platform",
  device_model: { id: "m1", name: "Aurora Wearables MamaBand 2" },
  firmware: null,
  firmware_pooled: true,
  firmware_seen: [
    { firmware: "2.4.1", checks: 280 },
    { firmware: "2.3.0", checks: 40 },
  ],
  standard: {
    name: "ISO 81060-2:2018",
    title: "Non-invasive sphygmomanometers",
    criterion: "Criterion 1",
    minimum_sample: "255 pairs from 85 women",
    statement:
      "This is screening against criterion 1 only, not a formal validation.",
  },
  difference: "band minus cuff",
  counts: {
    checks: 320,
    matched: 300,
    unmatched: 15,
    voided: 5,
    bp_pairs: 300,
    bp_subjects: 90,
    heart_rate_pairs: 310,
    hospitals: 4,
  },
  systolic: stats(),
  diastolic: stats({ bias: -0.8 }),
  heart_rate: stats({ criterion_1: undefined, criterion: null }),
  bp_gap_seconds: { median: 42, max: 600 },
  screening_result: "pass",
};

export const REPORT_THIN: CalibrationReport = {
  ...REPORT_PASS,
  firmware: "2.3.0",
  firmware_pooled: false,
  counts: { ...REPORT_PASS.counts, checks: 40, bp_pairs: 30, bp_subjects: 12 },
  systolic: stats({
    n: 30,
    criterion_1: {
      max_abs_bias: 5,
      max_sd: 8,
      min_pairs: 255,
      min_subjects: 85,
      met: null,
      reason: "needs at least 255 pairs from 85 women",
    },
  }),
  diastolic: stats({ n: 30 }),
  screening_result: "insufficient_data",
};
