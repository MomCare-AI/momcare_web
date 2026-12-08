import { apiRequest, qs, type Page } from "@/core/api/request";

import type { Instruction, InstructionCategory } from "./types";

export const instructionsApi = {
  list: (pregnancyId: string, page: number) =>
    apiRequest<Page<Instruction>>(
      `/api/pregnancies/${pregnancyId}/instructions/${qs({ page: page > 1 ? page : undefined })}`
    ),

  create: (
    pregnancyId: string,
    body: { category: InstructionCategory; text: string }
  ) =>
    apiRequest<Instruction>(`/api/pregnancies/${pregnancyId}/instructions/`, {
      method: "POST",
      body: { category: body.category, text: body.text.trim() },
    }),

  /** Withdrawn from her app, never deleted: the record keeps who wrote it and when it was withdrawn. */
  withdraw: (pregnancyId: string, id: string, reason: string) =>
    apiRequest<null>(`/api/pregnancies/${pregnancyId}/instructions/${id}/`, {
      method: "DELETE",
      body: { reason: reason.trim() },
    }),
};
