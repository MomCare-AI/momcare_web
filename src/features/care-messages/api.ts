import { apiRequest, qs, type Page } from "@/core/api/request";

import type { CareMessage, InboxFilters, InboxRow, ThreadPage } from "./types";

export const careMessagesApi = {
  inbox: (f: InboxFilters) =>
    apiRequest<Page<InboxRow>>(
      `/api/care-messages/inbox/${qs({
        status: f.status,
        location: f.location || undefined,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),
  thread: (patientId: string, page: number) =>
    apiRequest<ThreadPage>(
      `/api/patients/${patientId}/messages/${qs({
        page: page > 1 ? page : undefined,
      })}`
    ),
  reply: (patientId: string, text: string) =>
    apiRequest<{ message: CareMessage; handled: number }>(
      `/api/patients/${patientId}/messages/`,
      { method: "POST", body: { text } }
    ),
  handled: (patientId: string, note: string) =>
    apiRequest<{ handled: number }>(
      `/api/patients/${patientId}/messages/handled/`,
      { method: "POST", body: note ? { note } : {} }
    ),
};
