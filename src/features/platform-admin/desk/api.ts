import { platformRequest, query, type Page } from "../api";
import type {
  DeskFilters,
  DeskTicket,
  PlatformNotification,
  TicketStatus,
} from "./types";

export const deskApi = {
  list: (f: DeskFilters) =>
    platformRequest<Page<DeskTicket>>(
      `/support/tickets/${query({
        status: f.status,
        category: f.category,
        priority: f.priority,
        assigned_to: f.assigned_to,
        q: f.q.trim(),
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  get: (id: string) => platformRequest<DeskTicket>(`/support/tickets/${id}/`),

  /** `null` unassigns. The requester only ever sees "assigned". */
  assign: (id: string, assignedTo: string | null) =>
    platformRequest<DeskTicket>(`/support/tickets/${id}/assign/`, {
      method: "POST",
      body: { assigned_to: assignedTo },
    }),

  /** A reply the requester is told about (with an optional new status). */
  reply: (id: string, body: string, status?: TicketStatus) =>
    platformRequest<DeskTicket>(`/support/tickets/${id}/messages/`, {
      method: "POST",
      body: { body: body.trim(), ...(status ? { status } : {}) },
    }),

  /** A note only platform admins read; changes no status and tells nobody. */
  note: (id: string, body: string) =>
    platformRequest<DeskTicket>(`/support/tickets/${id}/messages/`, {
      method: "POST",
      body: { body: body.trim(), is_internal: true },
    }),

  setStatus: (id: string, status: TicketStatus, note: string) =>
    platformRequest<DeskTicket>(`/support/tickets/${id}/status/`, {
      method: "POST",
      body: { status, ...(note.trim() ? { note: note.trim() } : {}) },
    }),

  /** One message's text, or (no `messageId`) the subject. Once, and it cannot be undone. */
  redact: (id: string, reason: string, messageId?: string) =>
    platformRequest<DeskTicket>(`/support/tickets/${id}/redact/`, {
      method: "POST",
      body: {
        reason: reason.trim(),
        ...(messageId ? { message_id: messageId } : {}),
      },
    }),

  notifications: (unreadOnly: boolean, page: number) =>
    platformRequest<Page<PlatformNotification> & { unread_count: number }>(
      `/notifications/${query({
        is_read: unreadOnly ? "false" : undefined,
        page: page > 1 ? page : undefined,
      })}`
    ),

  unreadCount: () =>
    platformRequest<{ unread_count: number }>("/notifications/unread-count/"),

  markRead: (id: string) =>
    platformRequest<unknown>(`/notifications/${id}/mark-read/`, {
      method: "POST",
    }),

  markAllRead: () =>
    platformRequest<{ marked: number; unread_count: number }>(
      "/notifications/mark-all-read/",
      { method: "POST" }
    ),
};
