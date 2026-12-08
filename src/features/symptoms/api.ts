import { apiRequest, qs, type Page } from "@/core/api/request";

import type { SymptomFilters, SymptomReport } from "./types";

export const symptomsApi = {
  list: (f: SymptomFilters) =>
    apiRequest<Page<SymptomReport>>(
      `/api/symptom-reports/${qs({
        patient: f.patient,
        severity: f.severity,
        from: f.from,
        to: f.to,
        assigned_to: f.mine ? "me" : "",
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),
};
