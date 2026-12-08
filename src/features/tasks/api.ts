import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  Handover,
  HandoverChanges,
  HandoverFilters,
  HandoverInput,
  HandoverPrefill,
  HandoverSummary,
  Task,
  TaskChanges,
  TaskFilters,
  TaskInput,
} from "./types";

export const tasksApi = {
  list: (f: TaskFilters) =>
    apiRequest<Page<Task>>(
      `/api/tasks/${qs({
        assigned_to: f.assigned === "me" ? "me" : undefined,
        status: f.status,
        priority: f.priority,
        due: f.due,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),
  create: (body: TaskInput) =>
    apiRequest<Task>("/api/tasks/", { method: "POST", body }),
  update: (id: string, body: TaskChanges) =>
    apiRequest<Task>(`/api/tasks/${id}/`, { method: "PATCH", body }),
  complete: (id: string, note: string) =>
    apiRequest<Task>(`/api/tasks/${id}/complete/`, {
      method: "POST",
      body: note ? { note } : {},
    }),
  cancel: (id: string, reason: string) =>
    apiRequest<Task>(`/api/tasks/${id}/cancel/`, {
      method: "POST",
      body: { reason },
    }),

  handovers: (f: HandoverFilters) =>
    apiRequest<Page<HandoverSummary>>(
      `/api/handovers/${qs({
        mine: f.mine,
        status: f.status,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),
  handover: (id: string) => apiRequest<Handover>(`/api/handovers/${id}/`),
  prefill: (locationId: string) =>
    apiRequest<HandoverPrefill>(
      `/api/handovers/prefill/${qs({ location: locationId })}`
    ),
  createHandover: (body: HandoverInput) =>
    apiRequest<Handover>("/api/handovers/", { method: "POST", body }),
  updateHandover: (id: string, body: HandoverChanges) =>
    apiRequest<Handover>(`/api/handovers/${id}/`, { method: "PATCH", body }),
  submit: (id: string) =>
    apiRequest<Handover>(`/api/handovers/${id}/submit/`, {
      method: "POST",
      body: {},
    }),
  acknowledge: (id: string) =>
    apiRequest<Handover>(`/api/handovers/${id}/acknowledge/`, {
      method: "POST",
      body: {},
    }),
};
