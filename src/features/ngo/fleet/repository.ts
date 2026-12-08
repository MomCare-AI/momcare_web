import { ngoListAll, ngoRequest } from "../api";
import type { Ambulance, AmbulanceInput, CrewInput, CrewMember } from "./types";

export const fleetRepository = {
  listAmbulances: () => ngoListAll<Ambulance>("/ambulances/"),
  addAmbulance: (input: AmbulanceInput) =>
    ngoRequest<Ambulance>("/ambulances/", { method: "POST", body: input }),
  updateAmbulance: (id: string, input: Partial<AmbulanceInput>) =>
    ngoRequest<Ambulance>(`/ambulances/${id}/`, {
      method: "PATCH",
      body: input,
    }),
  deactivateAmbulance: (id: string, reason: string) =>
    ngoRequest<Ambulance>(`/ambulances/${id}/deactivate/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  listCrew: () => ngoListAll<CrewMember>("/crew/"),
  addCrew: (input: CrewInput) =>
    ngoRequest<CrewMember>("/crew/", { method: "POST", body: input }),
  updateCrew: (id: string, input: Partial<CrewInput>) =>
    ngoRequest<CrewMember>(`/crew/${id}/`, { method: "PATCH", body: input }),
  deactivateCrew: (id: string, reason: string) =>
    ngoRequest<CrewMember>(`/crew/${id}/deactivate/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),
};
