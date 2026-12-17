/** A patient's request to close her app account, as the hospital administrator reads it (`/api/account-closures/`). */
export type ClosureStatus = "pending" | "completed" | "rejected";

export interface ClosureRequest {
  id: string;
  status: ClosureStatus;
  /** Her own words. */
  reason: string;
  created_at: string;
  /** After completion the e-mail is the replaced one and the rest is empty. */
  account: {
    id: string;
    email: string;
    name: string;
    phone: string;
    is_active: boolean;
  };
  /** Her record at this hospital, if she has one. It is kept whatever is decided. */
  patient: { id: string; name: string; mrn: string } | null;
  decided_by: { id: string; name: string } | null;
  decided_at: string | null;
  decision_note: string;
  /** After completion: what was done to the account. */
  summary: {
    sessions_ended?: number;
    /** The server lists the fields it cleared (closure.py), not a count. */
    account_fields_cleared?: string[] | number;
    profile_cleared?: boolean;
    join_requests_withdrawn?: number;
    account_contacts_deactivated?: number;
    clinical_record?: string;
  } | null;
}

export type ClosureDecision = "complete" | "reject";

export interface ClosureFilters {
  status: "" | ClosureStatus;
  page: number;
}
