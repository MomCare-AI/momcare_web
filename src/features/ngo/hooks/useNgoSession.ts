"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchNgoSession } from "../services/ngoAuth";
import type { NgoSession } from "../types";

/**
 * The NGO session check, with its failure kept apart from "signed out".
 *
 * `session`: `undefined` = still checking (or the check failed -- see `error`),
 * `null` = signed out (or not an NGO account). A failed check is never `null`:
 * a slow server or a rate-limited network says nothing about whether this
 * person is signed in, and treating it as signed out sent them to the sign-in
 * page over a blip.
 */
export function useNgoSessionState(): {
  session: NgoSession | null | undefined;
  error: Error | null;
  retry: () => void;
} {
  const query = useQuery({
    queryKey: ["ngo", "session"],
    queryFn: fetchNgoSession,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  const session =
    query.isPending || query.isError ? undefined : (query.data ?? null);
  return {
    session,
    error: query.isError ? query.error : null,
    retry: () => void query.refetch(),
  };
}

/** `undefined` = still checking, `null` = signed out (or not an NGO account). */
export function useNgoSession(): NgoSession | null | undefined {
  return useNgoSessionState().session;
}
