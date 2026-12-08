import { ngoListAll, ngoRequest } from "../api";
import type {
  Rota,
  Shift,
  ShiftInput,
  TrainingFilters,
  TrainingInput,
  TrainingRecord,
  TrainingUpdate,
} from "./types";

export const rotaRepository = {
  rota: (date: string) => ngoRequest<Rota>(`/rota/?date=${date}`),
  createShift: (i: ShiftInput) =>
    ngoRequest<Shift>("/crew-shifts/", { method: "POST", body: i }),
  updateShift: (id: string, i: Partial<ShiftInput>) =>
    ngoRequest<Shift>(`/crew-shifts/${id}/`, { method: "PATCH", body: i }),
  cancelShift: (id: string, reason: string) =>
    ngoRequest<Shift>(`/crew-shifts/${id}/cancel/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  listTraining: (f: TrainingFilters) => {
    // The server's own "expiring" list already includes what has expired.
    if (f.status === "needs_renewal")
      return ngoListAll<TrainingRecord>("/training-records/expiring/");
    const q = new URLSearchParams({ is_active: f.active });
    if (f.status) q.set("status", f.status);
    return ngoListAll<TrainingRecord>(`/training-records/?${q.toString()}`);
  },
  createTraining: (i: TrainingInput) =>
    ngoRequest<TrainingRecord>("/training-records/", {
      method: "POST",
      body: i,
    }),
  updateTraining: (id: string, i: TrainingUpdate) =>
    ngoRequest<TrainingRecord>(`/training-records/${id}/`, {
      method: "PATCH",
      body: i,
    }),
  verifyTraining: (id: string) =>
    ngoRequest<TrainingRecord>(`/training-records/${id}/verify/`, {
      method: "POST",
    }),
  withdrawTraining: (id: string, reason: string) =>
    ngoRequest<TrainingRecord>(`/training-records/${id}/withdraw/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),
};
