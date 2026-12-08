import { platformRequest, query, type Page } from "../api";
import type {
  CalibrationReport,
  DeviceModel,
  DeviceModelInput,
  DeviceValidation,
  ValidationInput,
} from "./types";

export type ActiveFilter = "" | "true" | "false";

export const devicesApi = {
  list: (params: { is_active: ActiveFilter; search: string; page: number }) =>
    platformRequest<Page<DeviceModel>>(
      `/device-models/${query({
        is_active: params.is_active,
        search: params.search.trim(),
        page: params.page > 1 ? params.page : undefined,
      })}`
    ),

  get: (id: string) => platformRequest<DeviceModel>(`/device-models/${id}/`),

  create: (input: DeviceModelInput) =>
    platformRequest<DeviceModel>("/device-models/", {
      method: "POST",
      body: input,
    }),

  /** Partial edit. `is_active: false` retires it (new bands cannot pick it). */
  update: (id: string, input: Partial<DeviceModelInput>) =>
    platformRequest<DeviceModel>(`/device-models/${id}/`, {
      method: "PATCH",
      body: input,
    }),

  /** Only an entry no band uses; the server answers 409 otherwise. */
  remove: (id: string) =>
    platformRequest<null>(`/device-models/${id}/`, { method: "DELETE" }),

  validations: (id: string, page: number) =>
    platformRequest<Page<DeviceValidation>>(
      `/device-models/${id}/validations/${query({
        page: page > 1 ? page : undefined,
      })}`
    ),

  validate: (id: string, input: ValidationInput) =>
    platformRequest<DeviceValidation>(`/device-models/${id}/validations/`, {
      method: "POST",
      body: input,
    }),

  revoke: (id: string, validationId: string, reason: string) =>
    platformRequest<DeviceValidation>(
      `/device-models/${id}/validations/${validationId}/revoke/`,
      { method: "POST", body: { reason: reason.trim() } }
    ),

  /** Omitting `firmware` pools every version (`firmware_pooled: true`). */
  report: (id: string, firmware: string) =>
    platformRequest<CalibrationReport>(
      `/device-models/${id}/calibration-report/${query({ firmware })}`
    ),
};
