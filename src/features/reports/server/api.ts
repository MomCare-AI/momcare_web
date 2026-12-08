import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  AlertResponseReport,
  AncReport,
  ExecutiveReport,
  ExportRequest,
  GroupBy,
  PopulationInsight,
  ReportExportRow,
  ReportFilters,
} from "./types";

const periodQuery = (f: ReportFilters) => ({
  from: f.from || undefined,
  to: f.to || undefined,
  location: f.location || undefined,
});

export const reportsApi = {
  executive: (f: ReportFilters) =>
    apiRequest<ExecutiveReport>(`/api/reports/executive/${qs(periodQuery(f))}`),

  anc: (f: ReportFilters) =>
    apiRequest<AncReport>(`/api/reports/anc-indicators/${qs(periodQuery(f))}`),

  alertResponse: (f: ReportFilters, groupBy: GroupBy) =>
    apiRequest<AlertResponseReport>(
      `/api/reports/alert-response/${qs({ ...periodQuery(f), group_by: groupBy })}`
    ),

  exports: (page: number) =>
    apiRequest<Page<ReportExportRow>>(
      `/api/reports/exports/${qs({ page: page > 1 ? page : undefined })}`
    ),

  oneExport: (id: string) =>
    apiRequest<ReportExportRow>(`/api/reports/exports/${id}/`),

  requestExport: (body: ExportRequest) =>
    apiRequest<ReportExportRow>("/api/reports/exports/", {
      method: "POST",
      body,
    }),

  /** 200 when today's paragraph is ready, 202 while it is being written. */
  insight: () =>
    apiRequest<PopulationInsight>("/api/reports/population-insight/"),
};
