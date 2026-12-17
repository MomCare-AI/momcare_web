"use client";

import { useQuery } from "@tanstack/react-query";

import { getStaffAuditReport } from "../api";
import type { AuditPeriodCode } from "../types";

export function useStaffAuditReport(
  staffId: string | null,
  period: AuditPeriodCode
) {
  return useQuery({
    queryKey: ["staff-audit-report", staffId, period],
    queryFn: () => getStaffAuditReport(staffId as string, period),
    enabled: Boolean(staffId),
    // A refusal (403) is an answer, not a blip: retrying it only kept the
    // skeleton up for seconds before the same error.
    retry: false,
  });
}
