import type {
  Handover,
  HandoverPrefill,
  HandoverSummary,
  Task,
} from "../types";

/** The branch's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const LOCATION = {
  id: "loc1",
  name: "Main Branch",
  timezone: ZONE,
  is_active: true,
};

/** What the staff list sends, trimmed to what the task forms read. */
export const STAFF = [
  {
    id: "st1",
    user_id: "u1",
    full_name: "Dr Sana Malik",
    role_name: "Provider",
    is_active: true,
    is_user_active: true,
  },
  {
    id: "st2",
    user_id: "u2",
    full_name: "Nurse Huma",
    role_name: "Nurse",
    is_active: true,
    is_user_active: true,
  },
  {
    id: "st3",
    user_id: "u3",
    full_name: "Former Fatima",
    role_name: "Nurse",
    is_active: false,
    is_user_active: true,
  },
];

const PATIENT = {
  id: "p1",
  name: "Ayesha Bibi",
  mrn: "MRN-100",
  on_this_record: true,
};

export const TASK: Task = {
  id: "t1",
  title: "Repeat her blood pressure",
  detail: "After the walk, seated.",
  priority: "urgent",
  status: "open",
  // 04:30 UTC = 09:30 on the branch's clock.
  due_at: "2099-01-05T04:30:00Z",
  is_overdue: false,
  location: { id: "loc1", name: "Main Branch" },
  patient: PATIENT,
  pregnancy_id: "pg1",
  assigned_to: { staff_id: "st2", user_id: "u2", name: "Nurse Huma" },
  created_by: { id: "u1", name: "Dr Sana Malik" },
  source: "manual",
  source_id: null,
  source_code: null,
  completed_at: null,
  completed_by: null,
  completion_note: "",
  cancelled_at: null,
  cancelled_by: null,
  cancel_reason: "",
  created_at: "2026-12-01T08:00:00Z",
  updated_at: "2026-12-01T08:00:00Z",
};

/** A reminder's task whose due time has passed, about a patient who has since moved hospital. */
export const TASK_OVERDUE: Task = {
  ...TASK,
  id: "t2",
  title: "Gestational diabetes screen (24-28 weeks)",
  detail: "",
  priority: "routine",
  due_at: "2026-11-30T04:30:00Z",
  is_overdue: true,
  assigned_to: null,
  source: "reminder",
  source_code: "gdm_screen",
  patient: { id: "p9", name: "Zainab Khan", mrn: null, on_this_record: false },
};

export const TASK_DONE: Task = {
  ...TASK,
  id: "t3",
  title: "Call her about the scan",
  status: "done",
  completed_at: "2026-12-02T06:00:00Z",
  completed_by: { id: "u2", name: "Nurse Huma" },
  completion_note: "She will come on Monday.",
};

export const TASK_CANCELLED: Task = {
  ...TASK,
  id: "t4",
  title: "Book a scan",
  status: "cancelled",
  cancelled_at: "2026-12-02T06:00:00Z",
  cancelled_by: { id: "u1", name: "Dr Sana Malik" },
  cancel_reason: "Booked by her family.",
};

const ME = { staff_id: "st1", user_id: "u1", name: "Dr Sana Malik" };
const HUMA = { staff_id: "st2", user_id: "u2", name: "Nurse Huma" };

export const SUMMARY_DRAFT: HandoverSummary = {
  id: "h1",
  status: "draft",
  location: { id: "loc1", name: "Main Branch" },
  from_staff: ME,
  to_staff: HUMA,
  // 02:00 UTC = 07:00 on the branch's clock, to 10:00.
  shift_start: "2026-12-07T02:00:00Z",
  shift_end: "2026-12-07T05:00:00Z",
  note: "A quiet morning.",
  submitted_at: null,
  acknowledged_by: null,
  acknowledged_at: null,
  created_at: "2026-12-07T05:05:00Z",
  updated_at: "2026-12-07T05:05:00Z",
  item_count: 1,
};

export const HANDOVER_DRAFT: Handover = {
  ...SUMMARY_DRAFT,
  items: [
    {
      id: "i1",
      patient: PATIENT,
      situation: "Live High vitals alert since 08:12.",
      background: "28w 5d gestation.",
      assessment: "Current risk High.",
      recommendation: "Repeat blood pressure.",
      tasks: [
        {
          id: "t1",
          title: "Repeat her blood pressure",
          status: "open",
          priority: "urgent",
          due_at: "2099-01-05T04:30:00Z",
        },
      ],
      task_ids: ["t1"],
    },
  ],
};

/** Written by Nurse Huma for Dr Malik, and not yet read. */
export const HANDOVER_RECEIVED: Handover = {
  ...HANDOVER_DRAFT,
  id: "h2",
  status: "submitted",
  from_staff: HUMA,
  to_staff: ME,
  submitted_at: "2026-12-07T05:10:00Z",
};

export const PREFILL: HandoverPrefill = {
  location: { id: "loc1", name: "Main Branch" },
  generated_at: "2026-12-07T05:00:00Z",
  truncated: false,
  rule: "Patients of this branch with an active pregnancy and a live alert, a High current risk, an open task or an overdue WHO contact. Pre-written from the record (not AI); edit before submitting.",
  items: [
    {
      patient: { id: "p1", name: "Ayesha Bibi", mrn: "MRN-100" },
      pregnancy_id: "pg1",
      why: ["live_alert", "open_task"],
      situation:
        "Live High vitals alert (open, tier 1) since 07 Dec 08:12: blood pressure 150/95.",
      background: "28w 5d gestation. G2 P1.",
      assessment: "Current risk High (assessed 07 Dec 08:12).",
      recommendation: "Open tasks: Repeat her blood pressure (urgent).",
      task_ids: ["t1"],
      live_alerts: [
        { id: "a1", level: "high", source: "vitals", tier: 1, status: "open" },
      ],
      current_risk_level: "high",
    },
    {
      patient: { id: "p2", name: "Mariam Noor", mrn: null },
      pregnancy_id: "pg2",
      why: ["overdue_contact"],
      situation: "WHO contact 3 (around 26 weeks) is overdue.",
      background: "27w 0d gestation.",
      assessment: "No risk assessment yet.",
      recommendation: "",
      task_ids: [],
      live_alerts: [],
      current_risk_level: null,
    },
  ],
};
