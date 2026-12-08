import { platformRequest, platformUpload, query, type Page } from "../api";
import type {
  ContentKeyDetail,
  ContentKeys,
  ContentKind,
  ContentPreview,
  ContentVersion,
  Payload,
  VersionStatus,
} from "./types";

const base = (type: string, key: string) =>
  `/content/${encodeURIComponent(type)}/${encodeURIComponent(key)}`;

export const contentApi = {
  kinds: () =>
    platformRequest<{ count: number; results: ContentKind[] }>("/content/"),

  keys: (type: string) =>
    platformRequest<ContentKeys>(`/content/${query({ type })}`),

  key: (type: string, key: string) =>
    platformRequest<ContentKeyDetail>(`${base(type, key)}/`),

  versions: (
    type: string,
    key: string,
    status: "" | VersionStatus,
    page: number
  ) =>
    platformRequest<Page<ContentVersion>>(
      `${base(type, key)}/versions/${query({
        status,
        page: page > 1 ? page : undefined,
      })}`
    ),

  /** `payload` carries only the fields to change; the server copies the rest from what is served now. */
  create: (type: string, key: string, payload: Payload, note: string) =>
    platformRequest<ContentVersion>(`${base(type, key)}/versions/`, {
      method: "POST",
      body: { payload, ...(note.trim() ? { note: note.trim() } : {}) },
    }),

  /** A draft only; once submitted a version never changes. */
  update: (
    type: string,
    key: string,
    id: string,
    payload: Payload,
    note: string
  ) =>
    platformRequest<ContentVersion>(`${base(type, key)}/versions/${id}/`, {
      method: "PATCH",
      body: { payload, note: note.trim() },
    }),

  preview: (
    type: string,
    key: string,
    id: string,
    language: string | undefined
  ) =>
    platformRequest<ContentPreview>(
      `${base(type, key)}/versions/${id}/preview/`,
      { method: "POST", body: language ? { language } : {} }
    ),

  step: (
    type: string,
    key: string,
    id: string,
    step: "submit" | "approve" | "publish" | "retire"
  ) =>
    platformRequest<ContentVersion>(
      `${base(type, key)}/versions/${id}/${step}/`,
      {
        method: "POST",
      }
    ),

  reject: (type: string, key: string, id: string, reason: string) =>
    platformRequest<ContentVersion>(
      `${base(type, key)}/versions/${id}/reject/`,
      { method: "POST", body: { reason: reason.trim() } }
    ),

  /** The Urdu recording of a week's content. Lands on a new draft (or on `draftId`). */
  uploadAudio: (type: string, key: string, file: File, draftId?: string) => {
    const form = new FormData();
    form.append("file", file);
    if (draftId) form.append("version", draftId);
    return platformUpload<ContentVersion>(`${base(type, key)}/audio/`, form);
  },
};
