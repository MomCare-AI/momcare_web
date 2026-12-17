import { ngoListAll, ngoRequest, type Page } from "../api";
import type {
  CaseAction,
  CaseView,
  CoordinationNote,
  HospitalChoice,
  NgoCase,
  Track,
} from "./types";

export interface ActionBody {
  reason?: string;
  note?: string;
  ambulance?: string;
  eta_minutes?: number;
  organization?: string;
}

export const emergenciesRepository = {
  /** `incoming` = offered to us and still waiting; `mine` = cases we accepted. */
  list: (view: CaseView, openOnly: boolean) =>
    ngoListAll<NgoCase>(
      `/emergencies/?view=${view}${view === "mine" && openOnly ? "&open=true" : ""}`
    ),

  incomingCount: async () =>
    (await ngoRequest<Page<NgoCase>>("/emergencies/?view=incoming&page_size=1"))
      .count,

  get: (id: string) => ngoRequest<NgoCase>(`/emergencies/${id}/`),

  act: (id: string, action: CaseAction, body: ActionBody = {}) =>
    ngoRequest<NgoCase | { detail: string }>(`/emergencies/${id}/${action}/`, {
      method: "POST",
      body,
    }),

  track: (id: string) => ngoRequest<Track>(`/emergencies/${id}/track/`),

  /** Approved hospitals (name and city only) to name as the destination. */
  hospitals: async (search: string) =>
    (
      await ngoRequest<{ results: HospitalChoice[] }>(
        `/hospitals/?search=${encodeURIComponent(search)}`
      )
    ).results,

  // Review batch 41: oldest first, 25 a page -- one page hid the newest notes
  // (the hospital's latest reply) on a long case. Every page is read.
  notes: (caseId: string) =>
    ngoListAll<CoordinationNote>(`/coordination-notes/?case=${caseId}`),

  addNote: (caseId: string, body: string) =>
    ngoRequest<CoordinationNote>("/coordination-notes/", {
      method: "POST",
      body: { case: caseId, body },
    }),
};
