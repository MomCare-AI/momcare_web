import { apiRequest, qs } from "@/core/api/request";

import type { ExerciseLogs, Schedule, ScheduleInput, Timeline } from "./types";

const scheduleUrl = (planId: string, medicationId: string) =>
  `/api/care-plans/${planId}/medications/${medicationId}/schedule/`;

export const adherenceApi = {
  /** No dates = the server's own last 14 days ending today on her clock. */
  timeline: (pregnancyId: string, from?: string, to?: string) =>
    apiRequest<Timeline>(
      `/api/pregnancies/${pregnancyId}/medication-adherence/${qs({ from, to })}`
    ),

  exercise: (pregnancyId: string, from?: string, to?: string) =>
    apiRequest<ExerciseLogs>(
      `/api/pregnancies/${pregnancyId}/exercise-logs/${qs({ from, to })}`
    ),

  /** Provider only: the times she is reminded, for one medicine of the care plan. */
  saveSchedule: (planId: string, medicationId: string, input: ScheduleInput) =>
    apiRequest<Schedule>(scheduleUrl(planId, medicationId), {
      method: "PUT",
      body: input,
    }),

  stopSchedule: (planId: string, medicationId: string, reason: string) =>
    apiRequest<null>(scheduleUrl(planId, medicationId), {
      method: "DELETE",
      body: { reason: reason.trim() },
    }),
};
