import { apiRequest } from "@/core/api/request";

import type { Extraction, PrefillPurpose, StartedExtraction } from "./types";

export const documentPrefillApi = {
  /** The file is held unattached for 24 hours; nothing is saved to her record until the enrolment is. */
  start: (file: File, purpose: PrefillPurpose) => {
    const form = new FormData();
    form.append("file", file);
    form.append("purpose", purpose);
    return apiRequest<StartedExtraction>("/api/document-extractions/", {
      form,
    });
  },

  get: (id: string) =>
    apiRequest<Extraction>(`/api/document-extractions/${id}/`),
};
