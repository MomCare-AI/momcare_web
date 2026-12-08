import { platformRequest, query } from "../api";
import type {
  ActivityExport,
  ActivityExportFilters,
  ConsentCounts,
  Retention,
  RetentionRow,
} from "./types";

export const complianceApi = {
  consents: (organization: string) =>
    platformRequest<ConsentCounts>(
      `/compliance/consents/${query({ organization })}`
    ),

  retention: () => platformRequest<Retention>("/retention/"),

  /** `value: null` goes back to the environment's period. A reason is always required. */
  setRetention: (key: string, value: number | null, reason: string) =>
    platformRequest<RetentionRow>(`/retention/${key}/`, {
      method: "PUT",
      body: { value, reason: reason.trim() },
    }),

  /** Makes the file now and audits it. */
  exportActivity: (f: ActivityExportFilters) =>
    platformRequest<ActivityExport>(
      `/activity/export/${query({
        action: f.action,
        target_type: f.target_type,
        search: f.search,
        since: f.since,
        until: f.until,
      })}`
    ),
};
