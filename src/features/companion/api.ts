import { apiRequest, qs, type Page } from "@/core/api/request";

import type { BirthPlan, ContractionSession, MovementLog } from "./types";

const P = (id: string) => `/api/pregnancies/${id}`;

export const companionApi = {
  movements: (pregnancyId: string, page: number) =>
    apiRequest<Page<MovementLog>>(
      `${P(pregnancyId)}/fetal-movements/${qs({ page: page > 1 ? page : undefined })}`
    ),

  contractions: (pregnancyId: string, page: number) =>
    apiRequest<Page<ContractionSession>>(
      `${P(pregnancyId)}/contraction-sessions/${qs({ page: page > 1 ? page : undefined })}`
    ),

  /** 404 `no_birth_plan` until she has written one: the panel reads that as "none yet". */
  plan: (pregnancyId: string) =>
    apiRequest<BirthPlan>(`${P(pregnancyId)}/birth-plan/`),

  /** Clinicians only. The plan comes back with its new review. */
  review: (pregnancyId: string, body: { note?: string }) =>
    apiRequest<BirthPlan>(`${P(pregnancyId)}/birth-plan/review/`, {
      method: "POST",
      body,
    }),
};
