import { platformRequest, query, type Page } from "../api";
import type {
  Announcement,
  AnnouncementInput,
  AnnouncementStatus,
} from "./types";

export const announcementsApi = {
  list: (status: "" | AnnouncementStatus, page: number) =>
    platformRequest<Page<Announcement>>(
      `/announcements/${query({ status, page: page > 1 ? page : undefined })}`
    ),

  get: (id: string) => platformRequest<Announcement>(`/announcements/${id}/`),

  create: (input: AnnouncementInput) =>
    platformRequest<Announcement>("/announcements/", {
      method: "POST",
      body: input,
    }),

  /** A draft only; once published, withdraw it and publish a new one (409 `not_draft`). */
  update: (id: string, input: Partial<AnnouncementInput>) =>
    platformRequest<Announcement>(`/announcements/${id}/`, {
      method: "PATCH",
      body: input,
    }),

  publish: (id: string) =>
    platformRequest<Announcement>(`/announcements/${id}/publish/`, {
      method: "POST",
    }),

  withdraw: (id: string, reason: string) =>
    platformRequest<Announcement>(`/announcements/${id}/withdraw/`, {
      method: "POST",
      body: reason.trim() ? { reason: reason.trim() } : {},
    }),
};
