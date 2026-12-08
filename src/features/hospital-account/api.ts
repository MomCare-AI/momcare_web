import { ApiError, apiRequest } from "@/core/api/request";

import type { ClosureRequest, LicenceScan } from "./types";

const ME = "/api/organization/me";

export const hospitalAccountApi = {
  /** Any hospital member may read it; asking for it makes a signed link, which the server audits. */
  licence: () => apiRequest<LicenceScan>(`${ME}/license-image/`),

  /** Hospital admin only. JPEG, PNG, WebP or PDF, checked by the server on the bytes; it replaces the scan on file. */
  uploadLicence: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return apiRequest<LicenceScan>(`${ME}/license-image/`, { form });
  },

  /** The latest request whatever its state, or null when the hospital has never asked (the server's 404). */
  closure: async (): Promise<ClosureRequest | null> => {
    try {
      return await apiRequest<ClosureRequest>(`${ME}/deactivation-request/`);
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  },

  /** Only ever creates the ask: nothing closes until a platform administrator approves it. */
  requestClosure: (reason: string) =>
    apiRequest<ClosureRequest>(`${ME}/deactivation-request/`, {
      method: "POST",
      body: { reason },
    }),
};
