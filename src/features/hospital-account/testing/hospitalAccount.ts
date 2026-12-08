import type { ClosureRequest, LicenceScan } from "../types";

export const SCAN_ON_FILE: LicenceScan = {
  uploaded: true,
  uploaded_at: "2026-11-02T09:30:00Z",
  link: {
    url: "https://api.example.test/media/documents/a1/?token=abc",
    expires_in: 300,
    mime_type: "application/pdf",
    filename: "licence.pdf",
  },
};

export const NO_SCAN: LicenceScan = {
  uploaded: false,
  uploaded_at: null,
  link: null,
};

export const PENDING: ClosureRequest = {
  id: "c1",
  reason: "We are merging with another hospital.",
  status: "pending",
  status_display: "Pending",
  requested_by_name: "Sana Malik",
  reviewed_by_name: "",
  review_note: "",
  reviewed_at: null,
  created_at: "2026-12-01T08:00:00Z",
};

export const DISMISSED: ClosureRequest = {
  ...PENDING,
  id: "c0",
  status: "dismissed",
  status_display: "Dismissed",
  reviewed_by_name: "Omar Raza",
  review_note: "Please talk to us first.",
  reviewed_at: "2026-12-02T10:00:00Z",
};

export const APPROVED: ClosureRequest = {
  ...PENDING,
  status: "approved",
  status_display: "Approved",
  reviewed_by_name: "Omar Raza",
  reviewed_at: "2026-12-02T10:00:00Z",
};
