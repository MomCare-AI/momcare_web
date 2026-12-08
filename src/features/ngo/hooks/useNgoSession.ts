"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchNgoSession } from "../services/ngoAuth";
import type { NgoSession } from "../types";

/** `undefined` = still checking, `null` = signed out (or not an NGO account). */
export function useNgoSession(): NgoSession | null | undefined {
  const query = useQuery({
    queryKey: ["ngo", "session"],
    queryFn: fetchNgoSession,
    retry: false,
    staleTime: 5 * 60 * 1000,
  });
  if (query.isPending) return undefined;
  return query.data ?? null;
}
