import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  CalibrationCheck,
  CheckFilters,
  CheckInput,
  HospitalCalibrationReport,
  ReportFilters,
} from "./types";

const BASE = "/api/device-calibration-checks";

export const calibrationApi = {
  list: (f: CheckFilters) =>
    apiRequest<Page<CalibrationCheck>>(
      `${BASE}/${qs({
        match_status: f.match_status || undefined,
        include_voided: f.include_voided ? "true" : undefined,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  /** 201. The server pairs it with the band's window now; when none covers the time it is kept as `no_window`. */
  record: (body: CheckInput) =>
    apiRequest<CalibrationCheck>(`${BASE}/`, { method: "POST", body }),

  /** Look for the band's window again, after a late upload. A matched or voided check answers as it is. */
  rematch: (id: string) =>
    apiRequest<CalibrationCheck>(`${BASE}/${id}/match/`, {
      method: "POST",
      body: {},
    }),

  /** A wrong check is voided with a reason and drops out of every report; it is never edited or deleted. */
  void: (id: string, reason: string) =>
    apiRequest<CalibrationCheck>(`${BASE}/${id}/void/`, {
      method: "POST",
      body: { reason },
    }),

  /** `firmware` is sent only when typed: an empty one would mean "bands that reported no firmware". */
  report: (f: ReportFilters) =>
    apiRequest<HospitalCalibrationReport>(
      `${BASE}/report/${qs({ device: f.device || undefined, firmware: f.firmware.trim() || undefined })}`
    ),
};
