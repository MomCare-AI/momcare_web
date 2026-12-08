import type { Printout } from "../types";

/** The hospital's own clock: Pakistan is five hours ahead of UTC all year. */
export const ZONE = "Asia/Karachi";

export const QUEUED: Printout = {
  id: "pr1",
  kind: "antenatal_card",
  pregnancy_id: "pg1",
  status: "queued",
  error: "",
  // 06:00 UTC = 11:00 on the hospital's clock.
  created_at: "2026-12-08T06:00:00Z",
  finished_at: null,
  expires_at: null,
  filename: "",
  download: null,
  language: "en",
};

export const READY: Printout = {
  ...QUEUED,
  status: "ready",
  finished_at: "2026-12-08T06:00:05Z",
  expires_at: "2026-12-08T18:00:00Z",
  filename: "antenatal-card.pdf",
  download: {
    url: "https://files.example.test/printouts/pr1?token=abc",
    expires_in: 300,
    mime_type: "application/pdf",
    filename: "antenatal-card.pdf",
  },
};

export const DISCHARGE_READY: Printout = {
  ...READY,
  id: "pr2",
  kind: "discharge_summary",
  download: {
    ...READY.download!,
    url: "https://files.example.test/printouts/pr2?token=def",
    filename: "discharge-summary.pdf",
  },
};

export const FAILED: Printout = {
  ...QUEUED,
  status: "failed",
  error: "The file could not be built.",
};

export const EXPIRED: Printout = { ...QUEUED, status: "expired" };
