import { ngoRequest } from "../api";

export interface NgoNotification {
  id: string;
  notification_type: string;
  notification_type_display: string;
  message: string;
  /** Where the notice points, when it points anywhere. */
  target: { kind: string; id: string } | null;
  is_read: boolean;
  created_at: string;
}

export interface NotificationPage {
  count: number;
  next: string | null;
  unread_count: number;
  results: NgoNotification[];
}

export const notificationsRepository = {
  list: (unreadOnly: boolean, page: number) =>
    ngoRequest<NotificationPage>(
      `/notifications/?page=${page}&page_size=25${unreadOnly ? "&is_read=false" : ""}`
    ),
  unreadCount: () =>
    ngoRequest<{ unread_count: number }>("/notifications/unread-count/"),
  markRead: (id: string) =>
    ngoRequest<NgoNotification>(`/notifications/${id}/mark-read/`, {
      method: "POST",
      body: {},
    }),
  markAllRead: () =>
    ngoRequest<{ marked: number }>("/notifications/mark-all-read/", {
      method: "POST",
      body: {},
    }),
};
