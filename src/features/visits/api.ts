import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  AncSchedule,
  Visit,
  VisitCorrection,
  VisitInput,
  WeightGain,
} from "./types";

export const visitsApi = {
  list: (pregnancyId: string, page: number) =>
    apiRequest<Page<Visit>>(
      `/api/pregnancies/${pregnancyId}/visits/${qs({
        kind: "anc",
        page: page > 1 ? page : undefined,
      })}`
    ),

  record: (pregnancyId: string, body: VisitInput) =>
    apiRequest<Visit>(`/api/pregnancies/${pregnancyId}/visits/`, {
      method: "POST",
      body,
    }),

  correct: (visitId: string, changes: VisitCorrection) =>
    apiRequest<Visit>(`/api/visits/${visitId}/`, {
      method: "PATCH",
      body: changes,
    }),

  schedule: (pregnancyId: string) =>
    apiRequest<AncSchedule>(`/api/pregnancies/${pregnancyId}/anc-schedule/`),

  weightGain: (pregnancyId: string) =>
    apiRequest<WeightGain>(`/api/pregnancies/${pregnancyId}/weight-gain/`),
};
