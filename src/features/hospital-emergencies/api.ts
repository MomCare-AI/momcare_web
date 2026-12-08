import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  CaseFilters,
  CoordinationNote,
  HospitalCase,
  RequestInput,
} from "./types";

const BASE = "/api/emergencies/";

export const hospitalEmergenciesApi = {
  list: (f: CaseFilters) =>
    apiRequest<Page<HospitalCase>>(
      `${BASE}${qs({
        open:
          f.view === "open"
            ? "true"
            : f.view === "finished"
              ? "false"
              : undefined,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  detail: (id: string) => apiRequest<HospitalCase>(`${BASE}${id}/`),

  /** A person always presses this: a high alert only suggests it. Nothing is dispatched automatically. */
  request: (body: RequestInput) =>
    apiRequest<HospitalCase>(BASE, { method: "POST", body }),

  /** The hospital must say why. */
  cancel: (id: string, reason: string) =>
    apiRequest<HospitalCase>(`${BASE}${id}/cancel/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  /** Only once she has been handed over. The note is optional. */
  close: (id: string, note: string) =>
    apiRequest<HospitalCase>(`${BASE}${id}/close/`, {
      method: "POST",
      body: { note: note.trim() },
    }),

  notes: (caseId: string, page: number) =>
    apiRequest<Page<CoordinationNote>>(
      `/api/coordination-notes/${qs({ case: caseId, page: page > 1 ? page : undefined })}`
    ),

  /** Seen by this hospital and the NGO that owns the case, and nobody else. Never edited, never removed. */
  addNote: (caseId: string, body: string) =>
    apiRequest<CoordinationNote>("/api/coordination-notes/", {
      method: "POST",
      body: { case: caseId, body: body.trim() },
    }),
};
