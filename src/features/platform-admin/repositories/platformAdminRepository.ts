import { platformRequest, query, type Page } from "../api";
import type {
  Account,
  AccountAction,
  AccountDetail,
  AccountFilters,
  ActivityEvent,
  ActivityFilters,
  ApplicationFilters,
  ApplicationRow,
  DeactivationRequest,
  DecisionResult,
  DirectoryFilters,
  DirectoryRow,
  HospitalAction,
  HospitalDetail,
  NgoAction,
  NgoDetail,
  Overview,
  PlatformSettings,
  SignedLink,
  SystemHealth,
} from "../types";

/** The server's URL words: `start_review` is posted to `start-review/`. */
const slug = (action: string) => action.replace(/_/g, "-");

/** The platform console API (`/api/platform-admin/…`). The server owns every rule. */
export const platformAdminRepository = {
  getOverview: () => platformRequest<Overview>("/overview/"),

  listApplications: (f: ApplicationFilters) =>
    platformRequest<Page<ApplicationRow>>(
      `/applications/${query({
        type: f.type === "all" ? "" : f.type,
        group: f.group === "all" ? "" : f.group,
        search: f.search.trim(),
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  /** Only the count is wanted, so one row is asked for. */
  async pendingCount(): Promise<number> {
    const out = await platformRequest<Page<ApplicationRow>>(
      `/applications/${query({ group: "pending", page_size: 1 })}`
    );
    return out.count;
  },

  getHospital: (id: string) =>
    platformRequest<HospitalDetail>(`/hospitals/${id}/`),

  decideHospital: (id: string, action: HospitalAction, note: string) =>
    platformRequest<HospitalDetail & DecisionResult>(
      `/hospitals/${id}/${slug(action)}/`,
      { method: "POST", body: { note: note.trim() } }
    ),

  licenceLink: (id: string) =>
    platformRequest<{
      uploaded: boolean;
      uploaded_at: string | null;
      link: SignedLink | null;
    }>(`/hospitals/${id}/license-image/`),

  getNgo: (id: string) => platformRequest<NgoDetail>(`/ngos/${id}/`),

  decideNgo: (id: string, action: NgoAction, note: string) =>
    platformRequest<NgoDetail & DecisionResult>(
      `/ngos/${id}/${slug(action)}/`,
      { method: "POST", body: { note: note.trim() } }
    ),

  decideNgoDocument: (
    id: string,
    documentId: string,
    decision: "verified" | "rejected",
    reason: string
  ) =>
    platformRequest<{ application: NgoDetail }>(
      `/ngos/${id}/documents/${documentId}/${decision === "verified" ? "verify" : "reject"}/`,
      {
        method: "POST",
        ...(decision === "rejected" ? { body: { reason: reason.trim() } } : {}),
      }
    ),

  ngoDocumentLink: (id: string, documentId: string) =>
    platformRequest<{ document_id: string; link: SignedLink | null }>(
      `/ngos/${id}/documents/${documentId}/file-link/`
    ),

  requestNgoInfo: (id: string, message: string) =>
    platformRequest<{ application: NgoDetail; email_sent: boolean }>(
      `/ngos/${id}/request-info/`,
      { method: "POST", body: { message: message.trim() } }
    ),

  listOrganizations: (f: DirectoryFilters) =>
    platformRequest<Page<DirectoryRow>>(
      `/organizations/${query({
        status: f.status,
        is_active: f.is_active,
        search: f.search.trim(),
        ordering: f.ordering,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  listDeactivationRequests: (
    status: "" | "pending" | "approved" | "dismissed",
    page: number
  ) =>
    platformRequest<Page<DeactivationRequest>>(
      `/deactivation-requests/${query({
        status,
        page: page > 1 ? page : undefined,
      })}`
    ),

  decideDeactivation: (
    id: string,
    decision: "approve" | "dismiss",
    note: string
  ) =>
    platformRequest<DeactivationRequest>(
      `/deactivation-requests/${id}/${decision}/`,
      { method: "POST", body: { note: note.trim() } }
    ),

  listActivity: (f: ActivityFilters) =>
    platformRequest<Page<ActivityEvent>>(
      `/activity/${query({
        action: f.action,
        target_type: f.target_type,
        search: f.search.trim(),
        since: f.since,
        until: f.until,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  listAccounts: (f: AccountFilters) =>
    platformRequest<Page<Account>>(
      `/users/${query({
        search: f.search.trim(),
        role: f.role,
        is_active: f.is_active,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  getAccount: (id: string) => platformRequest<AccountDetail>(`/users/${id}/`),

  accountAction: (id: string, action: AccountAction, reason: string) =>
    platformRequest<AccountDetail & { sessions_ended?: number }>(
      `/users/${id}/${action}/`,
      { method: "POST", body: { reason: reason.trim() } }
    ),

  getSystemHealth: () => platformRequest<SystemHealth>("/system-health/"),

  getSettings: () => platformRequest<PlatformSettings>("/settings/"),
};
