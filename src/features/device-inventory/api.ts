import { apiRequest, qs } from "@/core/api/request";
import type { Device } from "@/features/monitoring/types";

import type { DeviceCoverage, SettableStatus } from "./types";

export const deviceInventoryApi = {
  /** A worn band marked returned, faulty or lost comes off her at once; readings already stored stay. */
  setStatus: (id: string, status: SettableStatus, reason: string) =>
    apiRequest<Device>(`/api/devices/${id}/status/`, {
      method: "POST",
      body: { status, reason },
    }),

  /** Days per month with measured data, newest month first; 1 to 24 months. */
  coverage: (id: string, months: number) =>
    apiRequest<DeviceCoverage>(`/api/devices/${id}/coverage/${qs({ months })}`),
};
