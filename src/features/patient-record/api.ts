import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  ConsentChange,
  ConsentHistoryRow,
  ConsentInput,
  ConsentPurpose,
  ConsentState,
  ContactChanges,
  ContactInput,
  DeactivateInput,
  EmergencyContact,
} from "./types";

const patient = (id: string) => `/api/patients/${id}`;

export const patientRecordApi = {
  consents: (id: string) =>
    apiRequest<{ count: number; results: ConsentState[] }>(
      `${patient(id)}/consents/`
    ),

  consentHistory: (id: string, purpose: ConsentPurpose | "", page: number) =>
    apiRequest<Page<ConsentHistoryRow>>(
      `${patient(id)}/consents/history/${qs({ purpose: purpose || undefined, page: page > 1 ? page : undefined })}`
    ),

  /** 201 when her answer changed, 200 when it was already recorded this way. */
  recordConsent: (id: string, body: ConsentInput) =>
    apiRequest<ConsentChange>(`${patient(id)}/consents/`, {
      method: "POST",
      body,
    }),

  contacts: (id: string) =>
    apiRequest<{ count: number; results: EmergencyContact[] }>(
      `${patient(id)}/emergency-contacts/`
    ),

  createContact: (id: string, body: ContactInput) =>
    apiRequest<EmergencyContact>(`${patient(id)}/emergency-contacts/`, {
      method: "POST",
      body,
    }),

  updateContact: (id: string, contactId: string, body: ContactChanges) =>
    apiRequest<EmergencyContact>(
      `${patient(id)}/emergency-contacts/${contactId}/`,
      { method: "PATCH", body }
    ),

  /** Soft delete: her last contact cannot be removed, and a removed primary passes the mark on. */
  deleteContact: (id: string, contactId: string) =>
    apiRequest<void>(`${patient(id)}/emergency-contacts/${contactId}/`, {
      method: "DELETE",
    }),

  deactivate: (id: string, body: DeactivateInput) =>
    apiRequest<unknown>(`${patient(id)}/deactivate/`, { method: "POST", body }),

  reactivate: (id: string) =>
    apiRequest<unknown>(`${patient(id)}/reactivate/`, {
      method: "POST",
      body: {},
    }),
};
