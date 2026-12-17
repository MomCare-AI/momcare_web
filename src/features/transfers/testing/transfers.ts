import type {
  DirectoryHospital,
  SnapshotReading,
  Transfer,
  TransferredPatient,
  TransferredPatientDetail,
} from "../types";

export const INCOMING: Transfer = {
  id: "t1",
  direction: "incoming",
  status: "requested",
  status_display: "Requested",
  reason: "relocation",
  reason_display: "Relocation",
  note: "Family moving next week. 30 weeks, BP stable.",
  patient_summary: {
    first_name: "Ayesha",
    last_name: "Bibi",
    date_of_birth: "1996-04-12",
    national_id_masked: "*********4567",
    city: "Lahore",
  },
  patient_id: null,
  from_hospital: { id: "o2", name: "City Hospital" },
  to_hospital: { id: "o1", name: "Our Hospital" },
  requested_location: { id: "l9", name: "Rawalpindi Branch" },
  final_location: null,
  requested_by_name: "Dr Sana Malik",
  requested_at: "2026-12-06T09:00:00Z",
  decided_by_name: "",
  decided_at: null,
  decline_reason: "",
  cancelled_by_name: "",
  cancelled_at: null,
  cancel_reason: "",
  completed_at: null,
  summary: {},
  can_accept: true,
  can_decline: true,
  can_cancel: false,
};

export const OUTGOING: Transfer = {
  ...INCOMING,
  id: "t2",
  direction: "outgoing",
  patient_id: "p1",
  from_hospital: { id: "o1", name: "Our Hospital" },
  to_hospital: { id: "o2", name: "City Hospital" },
  can_accept: false,
  can_decline: false,
  can_cancel: true,
};

export const COMPLETED_OUT: Transfer = {
  ...OUTGOING,
  id: "t3",
  status: "completed",
  status_display: "Completed",
  completed_at: "2026-12-07T10:00:00Z",
  final_location: { id: "l9", name: "Rawalpindi Branch" },
  can_cancel: false,
  snapshot_id: "s1",
  summary: {
    rows_moved: { readings: 40, alerts: 2 },
    appointments_cancelled: 1,
    bands_returned: [{ serial_number: "MC-2026-0500" }],
    alerts_rerouted: [],
  },
};

export const COMPLETED_IN: Transfer = {
  ...INCOMING,
  id: "t4",
  status: "completed",
  status_display: "Completed",
  patient_id: "p7",
  completed_at: "2026-12-07T10:00:00Z",
  final_location: { id: "l1", name: "Main Branch" },
  can_accept: false,
  can_decline: false,
};

export const WITH_EVENTS: Transfer = {
  ...COMPLETED_OUT,
  events: [
    {
      id: "e1",
      kind: "requested",
      kind_display: "Transfer requested",
      side: "sender",
      detail: "Asked City Hospital",
      data: {},
      actor_name: "Dr Sana Malik",
      created_at: "2026-12-06T09:00:00Z",
    },
    {
      id: "e2",
      kind: "accepted",
      kind_display: "Accepted",
      side: "receiver",
      detail: "",
      data: {},
      actor_name: "Admin Adnan",
      created_at: "2026-12-07T10:00:00Z",
    },
  ],
};

export const HOSPITALS: DirectoryHospital[] = [
  {
    id: "o1",
    name: "Our Hospital",
    city: "Karachi",
    country: "Pakistan",
    phone: "",
    locations: [],
  },
  {
    id: "o2",
    name: "City Hospital",
    city: "Lahore",
    country: "Pakistan",
    phone: "",
    locations: [
      {
        id: "l9",
        name: "Rawalpindi Branch",
        city: "Rawalpindi",
        state: "Punjab",
      },
      { id: "l8", name: "Lahore Main", city: "Lahore", state: "Punjab" },
    ],
  },
];

export const OUT_ROW: TransferredPatient = {
  id: "s1",
  transfer_id: "t3",
  patient_ref: "p1",
  patient_name: "Ayesha Bibi",
  date_of_birth: "1996-04-12",
  mrn: "MRN-100",
  from_location_name: "Main Branch",
  transferred_to_name: "City Hospital",
  transferred_at: "2026-12-07T10:00:00Z",
  reading_count: 40,
  badge: "transferred_out",
  read_only: true,
};

export const OUT_DETAIL: TransferredPatientDetail = {
  ...OUT_ROW,
  created_at: "2026-12-07T10:00:00Z",
  record: {
    patient: {
      first_name: "Ayesha",
      last_name: "Bibi",
      date_of_birth: "1996-04-12",
      national_id: "3520212345674567",
      mrn: "MRN-100",
      phone: "+923001234567",
      blood_group: "O+",
      address: { city: "Lahore", state: "Punjab", country: "Pakistan" },
      location: { name: "Main Branch" },
      is_active: true,
      enrolled_at: "2026-06-01T08:00:00Z",
    },
    pregnancies: [
      {
        id: "pg1",
        status: "active",
        lmp: "2026-05-01",
        edd: "2027-02-05",
        gravida: 2,
        para: 1,
        care_team: { provider: "Dr Sana Malik", nurse: "", care_manager: "" },
      },
    ],
    risk_summary: {
      assessment_count: 10,
      by_final_level: { low: 7, medium: 2, high: 1 },
      latest: {
        assessed_at: "2026-12-06T08:00:00Z",
        final_risk_level: "medium",
      },
    },
    alerts: [{}, {}],
    lab_results: [{}, {}, {}],
    documents: [],
    transfer: {
      to_hospital: "City Hospital",
      reason: "relocation",
      note: "Family moving.",
      requested_by: "Dr Sana Malik",
      requested_at: "2026-12-06T09:00:00Z",
    },
  },
};

export const READING: SnapshotReading = {
  id: "r1",
  occurred_at: "2026-12-05T08:00:00Z",
  data: {
    recorded_at: "2026-12-05T08:00:00Z",
    source: "device",
    systolic_bp: 150,
    diastolic_bp: 96,
    heart_rate: 88,
    body_temp_f: "98.6",
    hemoglobin: null,
    blood_glucose: null,
    spo2: 98,
    risk: { final_risk_level: "high", review_status: "pending" },
  },
};
