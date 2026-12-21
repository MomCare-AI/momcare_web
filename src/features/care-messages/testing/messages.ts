/**
 * Replies shaped like the backend's `messaging/api/views.py` (InboxView rows) and `serializers.staff_payload`.
 */
import type { CareMessage, InboxRow, ThreadPage } from "../types";

/** Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

/** The clock the tests run at: 10:00 UTC on Monday 21 December 2026. */
export const NOW = new Date("2026-12-21T10:00:00Z");

export const inboxRow = (over: Partial<InboxRow> = {}): InboxRow => ({
  patient: {
    id: "p1",
    name: "Amna Bibi",
    mrn: "MRN-1",
    location: { id: "loc1", name: "Main Branch" },
  },
  open_count: 1,
  urgent_count: 0,
  overdue_count: 0,
  oldest_due_at: "2026-12-22T05:00:00Z",
  overdue: false,
  last_message_at: "2026-12-21T05:00:00Z",
  last_message: {
    id: "m1",
    text: "Is it normal to feel tired in the afternoon?",
    created_at: "2026-12-21T05:00:00Z",
    urgent: false,
    urgent_reason: null,
    danger_signs: [],
  },
  has_open_self_harm: false,
  open_danger_signs: [],
  owner: { staff_id: "s1", name: "Ayesha Khan" },
  task_id: "t1",
  ...over,
});

const SEVERE_HEADACHE = {
  code: "severe_headache",
  label: "Severe headache",
  severity: "emergency",
};
const BLURRED_VISION = {
  code: "blurred_vision",
  label: "Blurred vision",
  severity: "emergency",
};

/** Urgent: her message named a danger sign. */
export const URGENT_ROW = inboxRow({
  patient: {
    id: "p2",
    name: "Sana Parveen",
    mrn: null,
    location: { id: "loc1", name: "Main Branch" },
  },
  urgent_count: 2,
  open_count: 2,
  last_message: {
    id: "m2",
    text: "I have a very bad headache and my vision is blurry since the morning.",
    created_at: "2026-12-21T08:00:00Z",
    urgent: true,
    urgent_reason: "danger_sign",
    danger_signs: [SEVERE_HEADACHE, BLURRED_VISION],
  },
  open_danger_signs: [SEVERE_HEADACHE, BLURRED_VISION],
  oldest_due_at: "2026-12-22T07:00:00Z",
  owner: null,
  task_id: "t2",
});

/** Urgent: an open message may describe self-harm. The server ranks it with the other urgent ones. */
export const SELF_HARM_ROW = inboxRow({
  patient: {
    id: "p4",
    name: "Nazia Akhtar",
    mrn: "MRN-4",
    location: { id: "loc1", name: "Main Branch" },
  },
  urgent_count: 1,
  oldest_due_at: "2026-12-22T09:00:00Z",
  last_message: {
    id: "m4",
    text: "I do not want to be here any more.",
    created_at: "2026-12-21T09:00:00Z",
    urgent: true,
    urgent_reason: "self_harm",
    danger_signs: [],
  },
  has_open_self_harm: true,
  owner: null,
  task_id: "t4",
});

/** Past its 24-hour target by three hours. */
export const OVERDUE_ROW = inboxRow({
  patient: {
    id: "p3",
    name: "Rukhsana Kausar",
    mrn: "MRN-3",
    location: { id: "loc2", name: "City Branch" },
  },
  overdue_count: 1,
  overdue: true,
  oldest_due_at: "2026-12-21T07:00:00Z",
  last_message_at: "2026-12-20T07:00:00Z",
  owner: { staff_id: "s2", name: "Bilal Ahmed" },
  task_id: "t3",
});

const person = (name: string, role: string, role_label: string) => ({
  id: `u-${name}`,
  name,
  role,
  role_label,
});

export const message = (over: Partial<CareMessage> = {}): CareMessage => ({
  id: "m1",
  direction: "from_patient",
  author: person("Amna Bibi", "patient", "Patient"),
  text: "Is it normal to feel tired in the afternoon?",
  created_at: "2026-12-21T05:00:00Z",
  pregnancy_id: "preg1",
  urgent: false,
  urgent_reason: null,
  danger_signs: [],
  due_at: "2026-12-22T05:00:00Z",
  is_open: true,
  overdue: false,
  handled_at: null,
  handled_how: null,
  handled_by: null,
  handled_note: "",
  read_by_patient_at: null,
  task_id: "t1",
  ...over,
});

export const TEAM_REPLY = message({
  id: "m0",
  direction: "from_team",
  author: person("Ayesha Khan", "provider", "Doctor"),
  text: "Hello Amna, how are you feeling today?",
  created_at: "2026-12-20T09:00:00Z",
  due_at: null,
  is_open: false,
  read_by_patient_at: "2026-12-20T10:00:00Z",
  task_id: null,
});

export const DANGER_MESSAGE = message({
  id: "m2",
  text: "I have a very bad headache and my vision is blurry.",
  created_at: "2026-12-21T08:00:00Z",
  urgent: true,
  urgent_reason: "danger_sign",
  danger_signs: [SEVERE_HEADACHE, BLURRED_VISION],
  due_at: "2026-12-22T05:00:00Z",
});

export const SELF_HARM_MESSAGE = message({
  id: "m3",
  text: "I do not want to be here any more.",
  created_at: "2026-12-21T09:00:00Z",
  urgent: true,
  urgent_reason: "self_harm",
  danger_signs: [],
});

export const thread = (
  results: CareMessage[],
  over: Partial<ThreadPage> = {}
): ThreadPage => ({
  count: results.length,
  page: 1,
  page_size: 25,
  total_pages: 1,
  next: null,
  previous: null,
  results,
  patient: {
    id: "p1",
    name: "Amna Bibi",
    mrn: "MRN-1",
    location: { id: "loc1", name: "Main Branch" },
    phone: "+92 300 1112223",
    has_app_account: true,
  },
  open_count: results.filter((m) => m.direction === "from_patient" && m.is_open)
    .length,
  owner: { staff_id: "s1", name: "Ayesha Khan" },
  task_id: "t1",
  ...over,
});
