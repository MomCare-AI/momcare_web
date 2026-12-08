import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  OutcomeInput,
  ReferralDetail,
  ReferralFilters,
  ReferralRow,
} from "./types";

export const communityReferralsApi = {
  list: (f: ReferralFilters) =>
    apiRequest<Page<ReferralRow>>(
      `/api/community-referrals/${qs({
        status: f.status || undefined,
        urgency: f.urgency || undefined,
        page: f.page && f.page > 1 ? f.page : undefined,
      })}`
    ),

  /** Reading does not change the status: only acknowledging does. */
  detail: (id: string) =>
    apiRequest<ReferralDetail>(`/api/community-referrals/${id}/`),

  acknowledge: (id: string) =>
    apiRequest<ReferralDetail>(`/api/community-referrals/${id}/acknowledge/`, {
      method: "POST",
    }),

  outcome: (id: string, body: OutcomeInput) =>
    apiRequest<ReferralDetail>(`/api/community-referrals/${id}/outcome/`, {
      method: "POST",
      body,
    }),
};
