import type { SymptomReport } from "../types";

export const REPORT: SymptomReport = {
  id: "sr1",
  patient_id: "p1",
  pregnancy_id: "pg1",
  patient_name: "Ayesha Bibi",
  signs: [
    {
      code: "vaginal_bleeding",
      label_en: "Vaginal bleeding",
      label_ur: "اندام نہانی سے خون آنا",
      severity: "emergency",
      source: "PCPNC",
      phases: ["antenatal"],
    },
    {
      code: "severe_headache_blurred_vision",
      label_en: "Severe headache with blurred vision",
      label_ur: "",
      severity: "emergency",
      source: "PCPNC",
      phases: ["antenatal"],
    },
  ],
  note: "It started this morning",
  severity: "emergency",
  severity_display: "Go to hospital now",
  vitals_snapshot: {
    reading_id: "rd1",
    recorded_at: "2026-12-07T08:00:00Z",
    source: "device",
    values: {
      systolic_bp: 152,
      diastolic_bp: 98,
      heart_rate: 88,
      body_temp_f: "99.1",
    },
    final_risk_level: "High",
  },
  alert_id: "al1",
  alert_status: "active",
  alert_level: "High",
  reported_at: "2026-12-07T10:00:00Z",
};

export const NO_READING: SymptomReport = {
  ...REPORT,
  id: "sr2",
  signs: [],
  note: "Feeling dizzy",
  severity: "none",
  severity_display: "No danger sign",
  vitals_snapshot: null,
  alert_id: null,
  alert_status: null,
  alert_level: null,
};
