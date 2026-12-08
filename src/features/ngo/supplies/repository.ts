import { ngoListAll, ngoRequest } from "../api";
import type {
  Movement,
  MovementInput,
  SupplyFilters,
  SupplyInput,
  SupplyItem,
} from "./types";

export const suppliesRepository = {
  list: (f: SupplyFilters) => {
    const q = new URLSearchParams({ is_active: f.active });
    if (f.category) q.set("category", f.category);
    if (f.lowOnly) q.set("low_stock", "true");
    return ngoListAll<SupplyItem>(`/supplies/?${q.toString()}`);
  },
  create: (i: SupplyInput) =>
    ngoRequest<SupplyItem>("/supplies/", { method: "POST", body: i }),
  update: (id: string, i: Partial<SupplyInput>) =>
    ngoRequest<SupplyItem>(`/supplies/${id}/`, { method: "PATCH", body: i }),
  retire: (id: string, reason: string) =>
    ngoRequest<SupplyItem>(`/supplies/${id}/retire/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),
  movements: (id: string) => ngoListAll<Movement>(`/supplies/${id}/movements/`),
  /** Going below zero is refused by the server (409 `insufficient_stock`). */
  record: (id: string, m: MovementInput) =>
    ngoRequest<{ movement: Movement; item: SupplyItem }>(
      `/supplies/${id}/movements/`,
      { method: "POST", body: m }
    ),
};
