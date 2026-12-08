import { apiRequest } from "@/core/api/request";

import type {
  ActionInput,
  Reminder,
  ReminderTaskInput,
  Reminders,
} from "./types";

export const remindersApi = {
  list: (pregnancyId: string) =>
    apiRequest<Reminders>(`/api/pregnancies/${pregnancyId}/reminders/`),

  /** Answers with the reminder as it now stands. */
  record: (pregnancyId: string, code: string, body: ActionInput) =>
    apiRequest<Reminder>(
      `/api/pregnancies/${pregnancyId}/reminders/${code}/actions/`,
      { method: "POST", body }
    ),

  makeTask: (pregnancyId: string, code: string, body: ReminderTaskInput) =>
    apiRequest<unknown>(
      `/api/pregnancies/${pregnancyId}/reminders/${code}/task/`,
      { method: "POST", body }
    ),
};
