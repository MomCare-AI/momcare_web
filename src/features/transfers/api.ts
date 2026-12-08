import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  DirectoryHospital,
  RequestInput,
  SnapshotReading,
  Transfer,
  TransferredPatient,
  TransferredPatientDetail,
  TransferStatus,
} from "./types";

export const transfersApi = {
  list: (
    direction: "incoming" | "outgoing",
    status: TransferStatus | "",
    page: number
  ) =>
    apiRequest<Page<Transfer>>(
      `/api/patient-transfers/${direction}/${qs({ status, page: page > 1 ? page : undefined })}`
    ),

  get: (id: string) => apiRequest<Transfer>(`/api/patient-transfers/${id}/`),

  request: (b: RequestInput) =>
    apiRequest<Transfer>("/api/patient-transfers/", {
      method: "POST",
      body: {
        patient: b.patient,
        to_organization: b.to_organization,
        ...(b.to_location ? { to_location: b.to_location } : {}),
        reason: b.reason,
        note: b.note.trim(),
      },
    }),

  accept: (id: string, b: { location: string; mrn: string }) =>
    apiRequest<Transfer>(`/api/patient-transfers/${id}/accept/`, {
      method: "POST",
      body: {
        ...(b.location ? { location: b.location } : {}),
        ...(b.mrn.trim() ? { mrn: b.mrn.trim() } : {}),
      },
    }),

  decline: (id: string, reason: string) =>
    apiRequest<Transfer>(`/api/patient-transfers/${id}/decline/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  cancel: (id: string, reason: string) =>
    apiRequest<Transfer>(`/api/patient-transfers/${id}/cancel/`, {
      method: "POST",
      body: reason.trim() ? { reason: reason.trim() } : {},
    }),

  hospitals: (search: string) =>
    apiRequest<Page<DirectoryHospital>>(
      `/api/hospitals/${qs({ search: search.trim(), page_size: 20 })}`
    ),

  transferred: (search: string, page: number) =>
    apiRequest<Page<TransferredPatient>>(
      `/api/transferred-patients/${qs({ search: search.trim(), page: page > 1 ? page : undefined })}`
    ),

  transferredOne: (id: string) =>
    apiRequest<TransferredPatientDetail>(`/api/transferred-patients/${id}/`),

  readings: (id: string, page: number) =>
    apiRequest<Page<SnapshotReading>>(
      `/api/transferred-patients/${id}/readings/${qs({ page: page > 1 ? page : undefined })}`
    ),
};
