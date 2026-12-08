"use client";

import { useQuery } from "@tanstack/react-query";

import { symptomsApi } from "./api";
import type { SymptomFilters } from "./types";

export const useSymptomReports = (f: SymptomFilters) =>
  useQuery({
    queryKey: ["symptom-reports", f],
    queryFn: () => symptomsApi.list(f),
    retry: false,
  });
