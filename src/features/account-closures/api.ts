import { apiRequest, qs, type Page } from "@/core/api/request";

import type { ClosureFilters, ClosureRequest } from "./types";

const BASE = "/api/account-closures/";

export const accountClosuresApi = {
  list: (f: ClosureFilters) =>
    apiRequest<Page<ClosureRequest>>(
      `${BASE}${qs({ status: f.status || undefined, page: f.page > 1 ? f.page : undefined })}`
    ),

  /** Removes her sign-in and keeps her medical record. It cannot be undone. The note is optional. */
  complete: (id: string, note: string) =>
    apiRequest<ClosureRequest>(`${BASE}${id}/complete/`, {
      method: "POST",
      body: { note: note.trim() },
    }),

  /** Keeps the account open; she reads the reason in the app, so it is required. */
  reject: (id: string, reason: string) =>
    apiRequest<ClosureRequest>(`${BASE}${id}/reject/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),
};
