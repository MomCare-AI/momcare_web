"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { accountRepository as repo } from "./repository";
import type { MemberInvite, ProfileEdit } from "./types";

export const useNgoSettings = () =>
  useQuery({ queryKey: ["ngo", "settings"], queryFn: repo.getSettings });

export const useNgoMembers = () =>
  useQuery({ queryKey: ["ngo", "members"], queryFn: repo.listMembers });

export const useServiceAreas = () =>
  useQuery({
    queryKey: ["ngo", "service-areas"],
    queryFn: repo.listServiceAreas,
  });

function useRefresh(...keys: string[]) {
  const qc = useQueryClient();
  return () =>
    Promise.all(
      keys.map((k) => qc.invalidateQueries({ queryKey: ["ngo", k] }))
    );
}

export function useUpdateProfile() {
  const refresh = useRefresh("settings", "session");
  return useMutation({
    mutationFn: (edit: ProfileEdit) => repo.updateProfile(edit),
    onSuccess: refresh,
  });
}

export function useInviteMember() {
  const refresh = useRefresh("members", "settings", "dashboard");
  return useMutation({
    mutationFn: (invite: MemberInvite) => repo.inviteMember(invite),
    onSuccess: refresh,
  });
}

export type MemberAction = "resend" | "deactivate" | "reactivate";

export function useMemberAction() {
  const refresh = useRefresh("members", "settings", "dashboard");
  return useMutation({
    mutationFn: async ({
      id,
      action,
    }: {
      id: string;
      action: MemberAction;
    }): Promise<{ detail: string | null }> => {
      if (action === "resend") {
        return { detail: (await repo.resendInvite(id)).detail };
      }
      if (action === "deactivate") await repo.deactivateMember(id);
      else await repo.reactivateMember(id);
      return { detail: null };
    },
    onSuccess: refresh,
  });
}

export function useAddServiceArea() {
  const refresh = useRefresh("service-areas");
  return useMutation({
    mutationFn: repo.addServiceArea,
    onSuccess: refresh,
  });
}

export function useRemoveServiceArea() {
  const refresh = useRefresh("service-areas");
  return useMutation({
    mutationFn: (id: string) => repo.removeServiceArea(id),
    onSuccess: refresh,
  });
}

export function useSavePreferences() {
  const refresh = useRefresh("settings");
  return useMutation({
    mutationFn: (muted: string[]) => repo.savePreferences(muted),
    onSuccess: refresh,
  });
}
