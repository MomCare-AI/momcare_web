/** Account closure requests from women no hospital ever had (`/api/platform-admin/account-closures/`). */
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
  /** Always null here: a hospital's patients are decided by that hospital. */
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
