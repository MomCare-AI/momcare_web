"use client";

import { useState } from "react";
import {
  AlertCircle,
  BellRing,
  CheckCheck,
  Clock,
  IdCard,
  Phone,
  PhoneCall,
  Users,
} from "lucide-react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import {
  Panel,
  PanelRow,
  Tile,
  Tiles,
} from "@/features/reports/components/Panel";
import { CallsCard } from "@/features/staff-audit/components/CallsCard";
import { MonitoringTimeChart } from "@/features/staff-audit/components/MonitoringTimeChart";
import { useStaffAuditReport } from "@/features/staff-audit/hooks/useStaffAudit";
import type { AuditPeriodCode } from "@/features/staff-audit/types";
import { PersonBanner } from "@/features/staff/components/PersonBanner";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { usePageTitle } from "@/hooks/usePageTitle";
import { formatDuration } from "@/shared/lib/duration";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { PageHeader } from "@/shared/ui/PageHeader";
import { Select } from "@/shared/ui/Select";
import { usePortal } from "../portal";

const ICON = { size: 21, strokeWidth: 1.9 } as const;

const PERIODS: { value: AuditPeriodCode; label: string }[] = [
  { value: "2d", label: "Last 2 days" },
  { value: "week", label: "Last 7 days" },
  { value: "month", label: "Last 30 days" },
  { value: "3month", label: "Last 90 days" },
  { value: "6month", label: "Last 180 days" },
  { value: "year", label: "Last 365 days" },
  { value: "2year", label: "Last 730 days" },
];

/**
 * `GET /api/staff/{staff_id}/audit-report/` — per-staff activity: caseload,
 * monitoring time (with a day-by-day distribution chart), call outcomes,
 * alerts handled. Only the fields the real response actually returns are
 * shown — no RPM/CCM split, no "compliance %", no per-day averages —
 * the design doc (2026-09-25-staff-audit-report-design.md) is explicit
 * those concepts don't exist in MomCare's single-programme model, and the
 * serializer never sends them.
 */
export default function AccountInsightsPage() {
  usePageTitle("Account Insights");

  const { user, isHospitalAdmin } = usePortal();
  const staffQuery = useStaffList();
  const locationsQuery = useLocations();
  // Only the reports the server will show (review batch 43): an admin sees
  // everyone; anyone else sees their own, plus the non-admin staff of a
  // branch they manage (staff.services.can_manage_staff). The tab used to
  // open on someone else's report and fail for every nurse and provider.
  const managed = new Set(
    (locationsQuery.data?.results ?? [])
      .filter((l) => l.location_manager === user.id)
      .map((l) => l.id)
  );
  const staff = (staffQuery.data ?? []).filter(
    (m) =>
      isHospitalAdmin ||
      m.user_id === user.id ||
      (m.role_code !== "hospital_admin" &&
        m.location_ids.some((id) => managed.has(id)))
  );

  const [staffId, setStaffId] = useState<string | null>(null);
  const [period, setPeriod] = useState<AuditPeriodCode>("month");

  const own = staff.find((m) => m.user_id === user.id);
  const activeStaffId = staffId ?? own?.id ?? staff[0]?.id ?? null;
  const reportQuery = useStaffAuditReport(activeStaffId, period);
  const activeMember = staff.find((m) => m.id === activeStaffId);
  const report = reportQuery.data;

  // Real elapsed days for this report's own period.start/end — used to turn
  // the raw totals the API returns into the per-day rates below. These five
  // tiles are genuine arithmetic on real numbers (mirrors how the API's own
  // call_success_rate is already a derived ratio, not a stored column), not
  // invented data — unlike RPM/CCM patient splits or "Out of Range" time,
  // which have no MomCare concept to derive from at all (see design doc).
  const periodDays = report
    ? Math.max(
        1,
        (new Date(report.period.end).getTime() -
          new Date(report.period.start).getTime()) /
          86400000
      )
    : 1;

  return (
    <>
      <PageHeader title="Staff audit report" />

      {staffQuery.isPending && (
        <Loader kind="report" label="Loading the staff" />
      )}

      {staffQuery.isError && (
        <Panel title="The staff could not be loaded">
          <EmptyState
            icon={<AlertCircle size={20} strokeWidth={1.9} aria-hidden />}
            title="Couldn't load the staff"
            text="This is a problem reaching the server, not a count of zero."
            actions={
              <button
                type="button"
                className="mc-btn"
                onClick={() => staffQuery.refetch()}
              >
                Try again
              </button>
            }
          />
        </Panel>
      )}

      {staffQuery.isSuccess && staff.length === 0 && (
        <Panel title="Staff">
          <EmptyState
            icon={<Users size={20} strokeWidth={1.9} aria-hidden />}
            title="No staff yet"
            text="Onboard staff under System Governance to see their audit reports here."
          />
        </Panel>
      )}

      {staffQuery.isSuccess && staff.length > 0 && activeMember && (
        <>
          <PersonBanner
            id={activeMember.user_id}
            name={activeMember.full_name || activeMember.email}
            role={activeMember.role_name}
            facts={[
              {
                icon: <Phone size={15} strokeWidth={1.9} aria-hidden />,
                text: activeMember.phone || "No phone on file",
              },
              ...(activeMember.employee_id
                ? [
                    {
                      icon: <IdCard size={15} strokeWidth={1.9} aria-hidden />,
                      text: activeMember.employee_id,
                    },
                  ]
                : []),
            ]}
          >
            <Select
              value={activeStaffId ?? ""}
              onChange={(v) => setStaffId(v)}
              options={staff.map((m) => ({
                value: m.id,
                label: `${m.full_name || m.email} — ${m.role_name}`,
              }))}
              placeholder="Choose a staff member"
              aria-label="Choose a staff member"
            />
            <Select
              value={period}
              onChange={(v) => setPeriod(v as AuditPeriodCode)}
              options={PERIODS}
              placeholder="Period"
              aria-label="Report period"
            />
          </PersonBanner>

          {reportQuery.isPending && (
            <Loader kind="report" label="Building the report" />
          )}

          {reportQuery.isError && (
            <Panel title="Report">
              <EmptyState
                icon={<AlertCircle size={20} strokeWidth={1.9} aria-hidden />}
                title="Couldn't load this report"
                text={
                  reportQuery.error instanceof Error
                    ? reportQuery.error.message
                    : "This is a problem reaching the server."
                }
                actions={
                  <button
                    type="button"
                    className="mc-btn"
                    onClick={() => reportQuery.refetch()}
                  >
                    Try again
                  </button>
                }
              />
            </Panel>
          )}

          {report && (
            <>
              <Tiles>
                <Tile
                  filled
                  icon={<Users {...ICON} />}
                  label="Total patients"
                  value={report.total_patients}
                />
                <Tile
                  icon={<Clock {...ICON} />}
                  tone="soft"
                  label="Monitoring time"
                  value={formatDuration(report.monitoring_time.total_seconds)}
                />
                <Tile
                  icon={<PhoneCall {...ICON} />}
                  tone="soft"
                  label="Two-way calls"
                  value={report.call_outcomes.two_way_count}
                />
                <Tile
                  icon={<BellRing {...ICON} />}
                  tone="soft"
                  label="Alerts acknowledged"
                  value={report.alerts_handled.acknowledged_count}
                />
                <Tile
                  icon={<CheckCheck {...ICON} />}
                  tone="soft"
                  label="Alerts resolved"
                  value={report.alerts_handled.resolved_count}
                />
              </Tiles>
              <PanelRow>
                <MonitoringTimeChart report={report} periodDays={periodDays} />
                <CallsCard report={report} periodDays={periodDays} />
              </PanelRow>
            </>
          )}
        </>
      )}
    </>
  );
}
