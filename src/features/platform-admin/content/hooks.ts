"use client";

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";

import { contentApi } from "./api";
import type { Payload, VersionStatus } from "./types";

const KEY = ["platform", "content"] as const;

export const useContentKinds = () =>
  useQuery({ queryKey: [...KEY, "kinds"], queryFn: contentApi.kinds });

export const useContentKeys = (type: string) =>
  useQuery({
    queryKey: [...KEY, "keys", type],
    queryFn: () => contentApi.keys(type),
    retry: false,
  });

export const useContentKey = (type: string, key: string) =>
  useQuery({
    queryKey: [...KEY, "key", type, key],
    queryFn: () => contentApi.key(type, key),
    retry: false,
  });

export const useContentVersions = (
  type: string,
  key: string,
  status: "" | VersionStatus,
  page: number
) =>
  useQuery({
    queryKey: [...KEY, "versions", type, key, status, page],
    queryFn: () => contentApi.versions(type, key, status, page),
    placeholderData: keepPreviousData,
  });

/** Every write changes the counts on the kinds, the keys and the key's own page. */
export function useContentActions(type: string, key: string) {
  const qc = useQueryClient();
  const refresh = () => qc.invalidateQueries({ queryKey: KEY });
  return {
    create: useMutation({
      mutationFn: (v: { payload: Payload; note: string }) =>
        contentApi.create(type, key, v.payload, v.note),
      onSuccess: refresh,
    }),
    update: useMutation({
      mutationFn: (v: { id: string; payload: Payload; note: string }) =>
        contentApi.update(type, key, v.id, v.payload, v.note),
      onSuccess: refresh,
    }),
    step: useMutation({
      mutationFn: (v: {
        id: string;
        step: "submit" | "approve" | "publish" | "retire";
      }) => contentApi.step(type, key, v.id, v.step),
      onSuccess: refresh,
    }),
    reject: useMutation({
      mutationFn: (v: { id: string; reason: string }) =>
        contentApi.reject(type, key, v.id, v.reason),
      onSuccess: refresh,
    }),
    audio: useMutation({
      mutationFn: (v: { file: File; draftId?: string }) =>
        contentApi.uploadAudio(type, key, v.file, v.draftId),
      onSuccess: refresh,
    }),
  };
}

/** Previewing changes nothing, so it is a plain call, not a cached read. */
export function usePreviewVersion(type: string, key: string) {
  return useMutation({
    mutationFn: (v: { id: string; language?: string }) =>
      contentApi.preview(type, key, v.id, v.language),
  });
}
