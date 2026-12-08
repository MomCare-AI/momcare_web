import { apiRequest, qs } from "@/core/api/request";

import type { NutritionLog } from "./types";

export const nutritionApi = {
  /** `from` alone: the server ends the range on her own today, at most 31 days. */
  log: (pregnancyId: string, from: string | undefined) =>
    apiRequest<NutritionLog>(
      `/api/pregnancies/${pregnancyId}/nutrition-log/${qs({ from })}`
    ),
};
