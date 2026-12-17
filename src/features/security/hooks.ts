import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { securityApi, sessionsApi, type CodeProof } from "./api";
import type { MfaSetup } from "./types";

const KEY = ["security", "mfa"] as const;

export const useMfaStatus = () =>
  useQuery({ queryKey: KEY, queryFn: securityApi.status, retry: false });

/** Every change re-reads the status, so the screen never shows a stale "on". */
function useChange<TVars, TOut>(fn: (v: TVars) => Promise<TOut>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSettled: () => qc.invalidateQueries({ queryKey: KEY }),
  });
}

export const useStartMfa = () =>
  useChange<void, MfaSetup>(() => securityApi.start());
export const useConfirmMfa = () =>
  useChange((v: { code: string; password: string }) =>
    securityApi.confirm(v.code, v.password)
  );
export const useNewRecoveryCodes = () =>
  useChange((code: string) => securityApi.newRecoveryCodes(code));
export const useDisableMfa = () =>
  useChange((v: { password: string; proof: CodeProof }) =>
    securityApi.disable(v.password, v.proof)
  );

const SESSIONS = ["security", "sessions"] as const;

export const useSessions = (includeRevoked: boolean, page: number) =>
  useQuery({
    queryKey: [...SESSIONS, includeRevoked, page],
    queryFn: () => sessionsApi.list({ includeRevoked, page }),
    retry: false,
  });

export function useRevokeSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => sessionsApi.revoke(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: SESSIONS }),
  });
}

export function useRevokeAllSessions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (keepCurrent: boolean) => sessionsApi.revokeAll(keepCurrent),
    onSuccess: (_d, keepCurrent) => {
      if (keepCurrent) qc.invalidateQueries({ queryKey: SESSIONS });
    },
  });
}
