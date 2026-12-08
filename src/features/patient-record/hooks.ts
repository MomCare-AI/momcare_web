"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { patientRecordApi } from "./api";
import type {
  ConsentInput,
  ConsentPurpose,
  ContactChanges,
  ContactInput,
  DeactivateInput,
} from "./types";

const KEY = ["patient-record"] as const;

export const useConsents = (patientId: string) =>
  useQuery({
    queryKey: [...KEY, patientId, "consents"],
    queryFn: () => patientRecordApi.consents(patientId),
    retry: false,
  });

export const useConsentHistory = (
  patientId: string,
  purpose: ConsentPurpose | "",
  page: number
) =>
  useQuery({
    queryKey: [...KEY, patientId, "history", purpose, page],
    queryFn: () => patientRecordApi.consentHistory(patientId, purpose, page),
    retry: false,
  });

export const useContacts = (patientId: string) =>
  useQuery({
    queryKey: [...KEY, patientId, "contacts"],
    queryFn: () => patientRecordApi.contacts(patientId),
    retry: false,
  });

/** Everything about her that this feature owns, plus her patient row (the primary contact is mirrored there). */
function useChange<V, R = unknown>(
  patientId: string,
  fn: (v: V) => Promise<R>
) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [...KEY, patientId] });
      void qc.invalidateQueries({ queryKey: ["patients"] });
    },
  });
}

export const useRecordConsent = (patientId: string) =>
  useChange(patientId, (body: ConsentInput) =>
    patientRecordApi.recordConsent(patientId, body)
  );

export const useCreateContact = (patientId: string) =>
  useChange(patientId, (body: ContactInput) =>
    patientRecordApi.createContact(patientId, body)
  );

export const useUpdateContact = (patientId: string) =>
  useChange(patientId, (v: { id: string; changes: ContactChanges }) =>
    patientRecordApi.updateContact(patientId, v.id, v.changes)
  );

export const useDeleteContact = (patientId: string) =>
  useChange(patientId, (contactId: string) =>
    patientRecordApi.deleteContact(patientId, contactId)
  );

export const useDeactivatePatient = (patientId: string) =>
  useChange(patientId, (body: DeactivateInput) =>
    patientRecordApi.deactivate(patientId, body)
  );

export const useReactivatePatient = (patientId: string) =>
  useChange(patientId, () => patientRecordApi.reactivate(patientId));
