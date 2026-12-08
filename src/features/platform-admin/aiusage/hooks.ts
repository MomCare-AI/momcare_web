"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { aiUsageApi } from "./api";
import type { AiUsageFilters } from "./types";

export const useAiUsage = (filters: AiUsageFilters) =>
  useQuery({
    queryKey: ["platform", "ai-usage", filters],
    queryFn: () => aiUsageApi.get(filters),
    placeholderData: keepPreviousData,
    retry: false,
  });
