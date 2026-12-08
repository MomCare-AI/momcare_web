import { ngoListAll, ngoRequest } from "../api";
import type {
  Checklist,
  ChecklistInput,
  CommunityMember,
  ConsentPurpose,
  HomeVisit,
  MemberDetail,
  MemberEdit,
  MemberFilters,
  Referral,
  ReferralHospital,
  ReferralInput,
  Survey,
  SurveyInput,
  SurveyResults,
  VisitFilters,
} from "./types";

function query(params: Record<string, string | boolean | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || v === false) continue;
    q.set(k, v === true ? "true" : v);
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}

export const communityRepository = {
  listMembers: (f: MemberFilters) =>
    ngoListAll<CommunityMember>(
      `/community-members/${query({
        search: f.search.trim(),
        status: f.status,
        assigned_worker: f.worker,
      })}`
    ),
  getMember: (id: string) =>
    ngoRequest<MemberDetail>(`/community-members/${id}/`),
  /** An edit names the copy it was made on; a stale one is refused (409 `conflict`). */
  updateMember: (id: string, edit: MemberEdit, baseUpdatedAt: string) =>
    ngoRequest<MemberDetail>(`/community-members/${id}/`, {
      method: "PATCH",
      body: { ...edit, base_updated_at: baseUpdatedAt },
    }),
  assign: (id: string, worker: string | null) =>
    ngoRequest<CommunityMember>(`/community-members/${id}/assign/`, {
      method: "POST",
      body: { worker },
    }),
  recordConsent: (
    id: string,
    change: {
      purpose: ConsentPurpose;
      status: "granted" | "withdrawn";
      method: "verbal" | "signed" | "thumbprint";
      text_version: string;
    }
  ) =>
    ngoRequest<CommunityMember>(`/community-members/${id}/consent/`, {
      method: "POST",
      body: change,
    }),

  listVisits: (f: VisitFilters) =>
    ngoListAll<HomeVisit>(
      `/home-visits/${query({
        from: f.from,
        to: f.to,
        worker: f.worker,
        danger_signs: f.dangerSigns,
        far_from_home: f.farFromHome,
      })}`
    ),

  listReferrals: (status: string, urgency: string) =>
    ngoListAll<Referral>(`/referrals/${query({ status, urgency })}`),
  getReferral: (id: string) => ngoRequest<Referral>(`/referrals/${id}/`),
  createReferral: (i: ReferralInput) =>
    ngoRequest<Referral>("/referrals/", { method: "POST", body: i }),
  cancelReferral: (id: string, reason: string) =>
    ngoRequest<Referral>(`/referrals/${id}/cancel/`, {
      method: "POST",
      body: { reason },
    }),
  /** Hospitals that accept community referrals, with their branches. */
  referralHospitals: async (search: string) =>
    (
      await ngoRequest<{ results: ReferralHospital[] }>(
        `/hospitals/?purpose=referral&search=${encodeURIComponent(search)}`
      )
    ).results,

  listChecklists: () => ngoListAll<Checklist>("/visit-checklists/"),
  createChecklist: (i: ChecklistInput) =>
    ngoRequest<Checklist>("/visit-checklists/", { method: "POST", body: i }),
  updateChecklist: (id: string, i: Partial<ChecklistInput>) =>
    ngoRequest<Checklist>(`/visit-checklists/${id}/`, {
      method: "PATCH",
      body: i,
    }),
  checklistAction: (id: string, action: "publish" | "retire") =>
    ngoRequest<Checklist>(`/visit-checklists/${id}/${action}/`, {
      method: "POST",
      body: {},
    }),

  listSurveys: () => ngoListAll<Survey>("/surveys/"),
  createSurvey: (i: SurveyInput) =>
    ngoRequest<Survey>("/surveys/", { method: "POST", body: i }),
  updateSurvey: (id: string, i: Partial<SurveyInput>) =>
    ngoRequest<Survey>(`/surveys/${id}/`, { method: "PATCH", body: i }),
  surveyAction: (id: string, action: "open" | "close") =>
    ngoRequest<Survey>(`/surveys/${id}/${action}/`, {
      method: "POST",
      body: {},
    }),
  surveyResults: (id: string) =>
    ngoRequest<SurveyResults>(`/surveys/${id}/results/`),
};
