import { ngoDownload, ngoListAll, ngoRequest } from "../api";
import type {
  Beneficiary,
  Camp,
  CampInput,
  EnrolInput,
  Programme,
  ProgrammeInput,
  Report,
  ReportRange,
} from "./types";

function rangeQuery(r: ReportRange): string {
  const q = new URLSearchParams({ from: r.from, to: r.to });
  if (r.programme) q.set("programme", r.programme);
  return q.toString();
}

export const outreachRepository = {
  listProgrammes: () => ngoListAll<Programme>("/programmes/"),
  createProgramme: (i: ProgrammeInput) =>
    ngoRequest<Programme>("/programmes/", { method: "POST", body: i }),
  updateProgramme: (id: string, i: Partial<ProgrammeInput>) =>
    ngoRequest<Programme>(`/programmes/${id}/`, { method: "PATCH", body: i }),
  closeProgramme: (id: string) =>
    ngoRequest<Programme>(`/programmes/${id}/close/`, {
      method: "POST",
      body: {},
    }),

  listBeneficiaries: (programme: string, activeOnly: boolean) => {
    const q = new URLSearchParams();
    if (programme) q.set("programme", programme);
    if (activeOnly) q.set("is_active", "true");
    const s = q.toString();
    return ngoListAll<Beneficiary>(`/beneficiaries/${s ? `?${s}` : ""}`);
  },
  enrol: (i: EnrolInput) =>
    ngoRequest<Beneficiary>("/beneficiaries/", { method: "POST", body: i }),
  exitBeneficiary: (id: string, reason: string) =>
    ngoRequest<Beneficiary>(`/beneficiaries/${id}/exit/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  listCamps: () => ngoListAll<Camp>("/camps/"),
  getCamp: (id: string) => ngoRequest<Camp>(`/camps/${id}/`),
  createCamp: (i: CampInput) =>
    ngoRequest<Camp>("/camps/", { method: "POST", body: i }),
  updateCamp: (id: string, i: Partial<CampInput>) =>
    ngoRequest<Camp>(`/camps/${id}/`, { method: "PATCH", body: i }),
  completeCamp: (id: string, attendance: number, note: string) =>
    ngoRequest<Camp>(`/camps/${id}/complete/`, {
      method: "POST",
      body: { actual_attendance: attendance, note: note.trim() },
    }),
  cancelCamp: (id: string, reason: string) =>
    ngoRequest<Camp>(`/camps/${id}/cancel/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  report: (r: ReportRange) => ngoRequest<Report>(`/reports/?${rangeQuery(r)}`),
  impact: (r: ReportRange) =>
    ngoRequest<Report>(`/reports/impact/?${rangeQuery(r)}`),
  downloadReport: (r: ReportRange) =>
    ngoDownload(`/reports/export/?${rangeQuery(r)}`, "momcare-ngo-report.csv"),
  downloadImpact: (r: ReportRange, format: "pdf" | "csv") =>
    ngoDownload(
      `/reports/impact/export/?format=${format}&${rangeQuery(r)}`,
      `momcare-impact.${format}`
    ),
};
