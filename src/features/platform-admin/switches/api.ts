import { platformRequest } from "../api";
import type { FeatureDef, HospitalFeature, HospitalFeatures } from "./types";

export const switchesApi = {
  catalogue: () =>
    platformRequest<{ count: number; results: FeatureDef[] }>("/features/"),

  forHospital: (id: string) =>
    platformRequest<HospitalFeatures>(`/hospitals/${id}/features/`),

  /** Off needs a reason (the hospital reads it); on takes an optional one. */
  set: (id: string, key: string, enabled: boolean, reason: string) =>
    platformRequest<HospitalFeature & { organization_id: string }>(
      `/hospitals/${id}/features/${key}/`,
      { method: "PUT", body: { enabled, reason: reason.trim() } }
    ),
};
