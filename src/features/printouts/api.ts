import { apiRequest } from "@/core/api/request";

import type { Printout, PrintoutKind } from "./types";

export const printoutsApi = {
  /** 202: the file is built in the background. */
  request: (pregnancyId: string, kind: PrintoutKind) =>
    apiRequest<Printout>(`/api/pregnancies/${pregnancyId}/printouts/`, {
      method: "POST",
      body: { kind },
    }),

  /** Reading it again mints a fresh download link while the file exists. */
  get: (id: string) => apiRequest<Printout>(`/api/printouts/${id}/`),
};
