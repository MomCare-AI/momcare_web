import { ngoListAll, ngoRequest } from "../api";
import type {
  BatchResult,
  CampScreening,
  CampSummary,
  ScreeningEntry,
  ScreeningFilters,
} from "./types";

export const screeningsRepository = {
  list: (camp: string, f: ScreeningFilters) => {
    const q = new URLSearchParams();
    if (f.level) q.set("level", f.level);
    if (f.walkIn) q.set("walk_in", f.walkIn);
    const s = q.toString();
    return ngoListAll<CampScreening>(
      `/camps/${camp}/screenings/${s ? `?${s}` : ""}`
    );
  },
  summary: (camp: string) =>
    ngoRequest<CampSummary>(`/camps/${camp}/screenings/summary/`),
  /** One woman per call: the batch endpoint takes up to 100, the portal sends one. */
  record: (camp: string, e: ScreeningEntry) => {
    const { member, ...rest } = e;
    const item = member ? { ...rest, member } : { ...rest, walk_in: true };
    return ngoRequest<BatchResult>(`/camps/${camp}/screenings/`, {
      method: "POST",
      body: { items: [item] },
    });
  },
};
