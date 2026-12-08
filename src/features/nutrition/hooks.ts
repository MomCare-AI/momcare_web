"use client";

import { useQuery } from "@tanstack/react-query";

import { nutritionApi } from "./api";

export const useNutritionLog = (
  pregnancyId: string,
  from: string | undefined
) =>
  useQuery({
    queryKey: ["nutrition", pregnancyId, from ?? "default"],
    queryFn: () => nutritionApi.log(pregnancyId, from),
    retry: false,
  });
