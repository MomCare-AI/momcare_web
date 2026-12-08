import { apiDownload, apiRequest, qs, type Page } from "@/core/api/request";

import type { ImportJob, ImportKind, ImportTemplates } from "./types";

const BASE = "/api/bulk-imports";

export const bulkImportApi = {
  /** The columns of each kind, the limits, and the rules that always apply. */
  templates: () => apiRequest<ImportTemplates>(`${BASE}/templates/`),

  list: (page: number) =>
    apiRequest<Page<ImportJob>>(
      `${BASE}/${qs({ page: page > 1 ? page : undefined })}`
    ),

  get: (id: string) => apiRequest<ImportJob>(`${BASE}/${id}/`),

  /** The upload is always a check first: nothing is created until a clean file is run. */
  upload: (kind: ImportKind, file: File) => {
    const form = new FormData();
    form.append("kind", kind);
    form.append("file", file);
    return apiRequest<ImportJob>(`${BASE}/`, { form });
  },

  /** Onboards the rows of a clean check, each on its own. */
  run: (id: string) =>
    apiRequest<ImportJob>(`${BASE}/${id}/run/`, { method: "POST" }),

  /** The empty CSV with the right header row. */
  downloadTemplate: (kind: ImportKind) =>
    apiDownload(`${BASE}/templates/${kind}/`, `momcare-${kind}-template.csv`),

  /** Row, status, column and message: never a value from the file. */
  downloadReport: (id: string) =>
    apiDownload(`${BASE}/${id}/report/`, `momcare-import-${id}-report.csv`),
};
