import type { ClosureRequest } from "../types";

export const ZONE = "Asia/Karachi";

/** A patient with a record here, waiting. 08:00 UTC is 13:00 in Karachi. */
export const WAITING: ClosureRequest = {
  id: "c1",
  status: "pending",
  reason: "I moved to another city.",
  created_at: "2026-12-08T08:00:00Z",
  account: {
    id: "u1",
    email: "amina@example.com",
    name: "Amina Khan",
    phone: "+923001234567",
    is_active: true,
  },
  patient: { id: "p1", name: "Amina Khan", mrn: "MRN-0042" },
  decided_by: null,
  decided_at: null,
  decision_note: "",
  summary: null,
};

/** A woman the hospital has no record for, with no phone and no reason given. */
export const BARE: ClosureRequest = {
  ...WAITING,
  id: "c2",
  reason: "",
  account: {
    id: "u2",
    email: "sara@example.com",
    name: "",
    phone: "",
    is_active: true,
  },
  patient: null,
};

/** Completed: the account is minimised, the record stays. 09:00 UTC is 14:00 in Karachi. */
export const COMPLETED: ClosureRequest = {
  ...WAITING,
  id: "c3",
  status: "completed",
  account: {
    id: "u3",
    email: "closed-u3@closed.momcare.invalid",
    name: "",
    phone: "",
    is_active: false,
  },
  patient: { id: "p3", name: "Hina Ali", mrn: "" },
  decided_by: { id: "s1", name: "Dr Noor" },
  decided_at: "2026-12-08T09:00:00Z",
  decision_note: "Confirmed with her by phone.",
  summary: {
    sessions_ended: 2,
    // As privacy/closure.py sends it: the cleared fields, by name.
    account_fields_cleared: [
      "first_name",
      "last_name",
      "phone",
      "date_of_birth",
      "address_line1",
      "address_line2",
      "city",
      "country",
      "email_replaced",
    ],
    profile_cleared: true,
    join_requests_withdrawn: 0,
    account_contacts_deactivated: 1,
    clinical_record: "retained",
  },
};

export const REJECTED: ClosureRequest = {
  ...WAITING,
  id: "c4",
  status: "rejected",
  account: {
    id: "u4",
    email: "zainab@example.com",
    name: "Zainab Rauf",
    phone: "+923007654321",
    is_active: true,
  },
  patient: { id: "p4", name: "Zainab Rauf", mrn: "MRN-0077" },
  decided_by: { id: "s1", name: "Dr Noor" },
  decided_at: "2026-12-08T09:00:00Z",
  decision_note: "She is mid-treatment; please speak to us first.",
};
