import type { Extraction } from "../types";

const base = {
  document_id: "doc-1",
  error_code: "",
  error: "",
};

export const READING: Extraction = {
  ...base,
  id: "x1",
  purpose: "id_document",
  status: "running",
  fields: {},
  poll_after_ms: 20,
};

export const ID_READY: Extraction = {
  ...base,
  id: "x1",
  purpose: "id_document",
  status: "ready",
  poll_after_ms: null,
  fields: {
    first_name: {
      value: "Ayesha",
      confidence: 0.95,
      needs_attention: false,
      source_text: "Name: AYESHA KHAN",
    },
    last_name: {
      value: "Khan",
      confidence: 0.95,
      needs_attention: false,
      source_text: "Name: AYESHA KHAN",
    },
    date_of_birth: {
      value: "1994-04-12",
      confidence: 0.91,
      needs_attention: false,
      source_text: "Date of Birth 12.04.1994",
    },
    national_id: {
      value: "35202-1234567-1",
      confidence: 0.6,
      needs_attention: true,
      source_text: "35202-1234567-1",
    },
    address_line1: {
      value: "House 4, Street 9, Gulshan",
      confidence: 0.7,
      needs_attention: true,
      source_text: "Address House 4 Street 9 Gulshan",
    },
    phone: {
      value: "0300 1234567",
      confidence: 0.88,
      needs_attention: false,
      source_text: "Mobile 0300 1234567",
    },
  },
};

export const RECORD_READY: Extraction = {
  ...base,
  id: "x2",
  purpose: "pregnancy_record",
  status: "ready",
  poll_after_ms: null,
  fields: {
    "pregnancy.lmp": {
      value: "2026-09-01",
      confidence: 0.9,
      needs_attention: false,
      source_text: "LMP 01/09/2026",
    },
    "pregnancy.edd": {
      value: "2027-06-08",
      confidence: 0.92,
      needs_attention: false,
      source_text: "EDD 08/06/2027",
    },
    "pregnancy.edd_source": {
      value: "ultrasound",
      confidence: 0.8,
      needs_attention: false,
      source_text: "Ultrasound report",
    },
    "pregnancy.gravida": {
      value: 3,
      confidence: 1,
      needs_attention: false,
      source_text: "G3P2",
    },
    "pregnancy.para": {
      value: 2,
      confidence: 1,
      needs_attention: false,
      source_text: "G3P2",
    },
    blood_group: {
      value: "O+",
      confidence: 0.95,
      needs_attention: false,
      source_text: "Blood group O+",
    },
    "pregnancy.previous_c_section": {
      value: "yes",
      confidence: 0.9,
      needs_attention: false,
      source_text: "Previous C-section: yes",
    },
    "pregnancy.diabetes": {
      value: "no",
      confidence: 0.9,
      needs_attention: false,
      source_text: "Diabetes: no",
    },
    "first_visit_labs.hemoglobin": {
      value: "10.8",
      unit: "g/dL",
      confidence: 0.85,
      needs_attention: false,
      source_text: "Hb 10.8 g/dL",
    },
    "first_visit_labs.blood_glucose": {
      value: "92",
      unit: "mg/dL",
      confidence: 0.8,
      needs_attention: true,
      note: "converted from mmol/L",
      source_text: "Glucose 5.1 mmol/L",
    },
    "first_visit_labs.glucose_context": {
      value: "fasting",
      confidence: 1,
      needs_attention: false,
      source_text: "Fasting glucose",
    },
  },
};

export const FAILED: Extraction = {
  ...base,
  id: "x3",
  purpose: "id_document",
  status: "failed",
  poll_after_ms: null,
  fields: {},
  error_code: "ocr_failed",
  error: "The reader could not open this file.",
};

export const EMPTY_READY: Extraction = {
  ...base,
  id: "x4",
  purpose: "id_document",
  status: "ready",
  poll_after_ms: null,
  fields: {},
};
