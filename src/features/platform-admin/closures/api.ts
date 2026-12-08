import { platformRequest, query, type Page } from "../api";
import type { ClosureRequest, ClosureStatus } from "./types";

export const closuresApi = {
  list: (status: "" | ClosureStatus, page: number) =>
    platformRequest<Page<ClosureRequest>>(
      `/account-closures/${query({ status, page: page > 1 ? page : undefined })}`
    ),

  /** Removes her sign-in and keeps her medical record. Cannot be undone. */
  complete: (id: string, note: string) =>
    platformRequest<ClosureRequest>(`/account-closures/${id}/complete/`, {
      method: "POST",
      body: { note: note.trim() },
    }),

  /** Keeps the account open; she reads the reason in the app. */
  reject: (id: string, reason: string) =>
    platformRequest<ClosureRequest>(`/account-closures/${id}/reject/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),
};
