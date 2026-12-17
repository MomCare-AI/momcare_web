import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  FieldsInput,
  LabResult,
  LabReviewDetail,
  LabReviewRow,
  ReviewFilters,
  Trend,
} from "./types";

export const labsApi = {
  reviews: (f: ReviewFilters) =>
    apiRequest<Page<LabReviewRow>>(
      `/api/lab-reviews/${qs({
        status: f.status,
        assigned_to: f.mine ? "me" : "",
        patient: f.patient,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  review: (id: string) =>
    apiRequest<LabReviewDetail>(`/api/lab-reviews/${id}/`),

  /** Staff upload for a patient: 202, the review opens while the OCR worker reads the file. */
  upload: (patient: string, file: File) => {
    const form = new FormData();
    form.set("patient", patient);
    form.set("file", file);
    return apiRequest<LabReviewDetail>("/api/lab-reviews/", { form });
  },

  /** A draft: nothing reaches her record until Verify. */
  save: (id: string, input: FieldsInput) =>
    apiRequest<LabReviewDetail>(`/api/lab-reviews/${id}/`, {
      method: "PATCH",
      body: input,
    }),

  verify: (id: string, input: FieldsInput) =>
    apiRequest<LabReviewDetail>(`/api/lab-reviews/${id}/verify/`, {
      method: "POST",
      body: input,
    }),

  reject: (id: string, reason: string, wrongPatient = false) =>
    apiRequest<LabReviewDetail>(`/api/lab-reviews/${id}/reject/`, {
      method: "POST",
      body: { reason: reason.trim(), wrong_patient: wrongPatient },
    }),

  results: (patient: string, analyte = "", page = 1) =>
    apiRequest<Page<LabResult>>(
      `/api/lab-results/${qs({ patient, analyte, page: page > 1 ? page : undefined })}`
    ),

  trend: (patient: string, analyte: string) =>
    apiRequest<Trend>(`/api/lab-results/trend/${qs({ patient, analyte })}`),
};
