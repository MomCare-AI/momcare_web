import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  NotificationFilters,
  NotificationPrefs,
  StaffNotification,
} from "./types";

export type NotificationPage = Page<StaffNotification> & {
  unread_count: number;
};

export const notificationsApi = {
  list: (f: NotificationFilters) =>
    apiRequest<NotificationPage>(
      `/api/notifications/${qs({
        is_read: f.read === "" ? "" : f.read === "read" ? "true" : "false",
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  /** The badge number alone: cheap enough to ask every minute. */
  unreadCount: () =>
    apiRequest<{ unread_count: number }>("/api/notifications/unread-count/"),

  markRead: (id: string) =>
    apiRequest<StaffNotification>(`/api/notifications/${id}/mark-read/`, {
      method: "POST",
    }),

  markAllRead: () =>
    apiRequest<{ marked: number; unread_count: number }>(
      "/api/notifications/mark-all-read/",
      {
        method: "POST",
      }
    ),

  preferences: () =>
    apiRequest<NotificationPrefs>("/api/notifications/preferences/"),

  setPreferences: (input: { email_non_critical: boolean }) =>
    apiRequest<NotificationPrefs>("/api/notifications/preferences/", {
      method: "PATCH",
      body: input,
    }),
};
