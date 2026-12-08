import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  BirthRecord,
  BirthRecordInput,
  DangerSign,
  DischargeInput,
  Discharged,
  PncSchedule,
  PncVisit,
  PncVisitCorrection,
  PncVisitInput,
} from "./types";

export const postnatalApi = {
  /** The signs a clinician looks for in a newborn: the same list her app shows. */
  newbornSigns: () =>
    apiRequest<{ signs: DangerSign[] }>(
      `/api/meta/danger-signs/?phase=newborn`
    ),

  /** 404 `no_birth_record` until a birth is recorded: the panel reads that as "none yet". */
  birth: (pregnancyId: string) =>
    apiRequest<BirthRecord>(`/api/pregnancies/${pregnancyId}/birth-record/`),

  /** The same call records the birth (201) and corrects it within 72 hours (200). */
  saveBirth: (pregnancyId: string, body: BirthRecordInput) =>
    apiRequest<BirthRecord>(`/api/pregnancies/${pregnancyId}/birth-record/`, {
      method: "PUT",
      body,
    }),

  schedule: (pregnancyId: string) =>
    apiRequest<PncSchedule>(`/api/pregnancies/${pregnancyId}/pnc-schedule/`),

  visits: (pregnancyId: string, page: number) =>
    apiRequest<Page<PncVisit>>(
      `/api/pregnancies/${pregnancyId}/visits/${qs({ kind: "pnc", page: page > 1 ? page : undefined })}`
    ),

  recordVisit: (pregnancyId: string, body: PncVisitInput) =>
    apiRequest<PncVisit>(`/api/pregnancies/${pregnancyId}/visits/`, {
      method: "POST",
      body,
    }),

  correctVisit: (visitId: string, changes: PncVisitCorrection) =>
    apiRequest<PncVisit>(`/api/visits/${visitId}/`, {
      method: "PATCH",
      body: changes,
    }),

  discharge: (pregnancyId: string, body: DischargeInput) =>
    apiRequest<Discharged>(`/api/pregnancies/${pregnancyId}/discharge/`, {
      method: "POST",
      body,
    }),
};
