"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  BellRing,
  CheckCircle2,
  Clock,
  Download,
  Mail,
  Stethoscope,
  UserPlus,
  Users,
  UserX,
  Wifi,
} from "lucide-react";

import { latestRisk } from "@/features/patients/types";
import { useAlerts } from "@/features/alerts/hooks/useAlerts";
import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { StatusDonut } from "@/shared/charts/StatusDonut";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { RecentAlertsList } from "@/features/reports/components/AlertMetricsPanel";
import { CareTeamRoster } from "@/features/reports/components/CareTeamRoster";
import { EnrollmentTrendChart } from "@/features/reports/components/EnrollmentTrendChart";
import { useDashboardKpis } from "@/features/patients/hooks/usePatients";
import { useAllPatients } from "@/features/reports/hooks/useReports";
import {
  aggregateAlertMetrics,
  aggregateDeviceStatus,
  aggregateEnrollmentTrend,
  aggregatePregnancyStatus,
  aggregateStaffByRole,
} from "@/features/reports/lib/aggregate";
import { downloadCsv, toCsv, type CsvColumn } from "@/shared/lib/exportCsv";
import { formatDateTime } from "@/shared/lib/formatDateTime";
import { useLocations } from "@/features/locations/hooks/useLocations";
import {
  SERVER_TABS,
  ServerReportPane,
  type ServerTab,
} from "@/features/reports/server/components/ServerReports";
import type { BranchOption } from "@/features/reports/server/components/PeriodBar";
import { usePortal } from "../portal";
import { usePageTitle } from "@/hooks/usePageTitle";
import { TabActions, TabActionsSlot } from "@/shared/ui/TabActions";
import { todayInput } from "@/shared/lib/inputDates";

// Tinted KPI-tile backgrounds, matching the reference platform's own
// colored stat cards — light enough to keep dark text readable, distinct
// from the plain white card background around them.
const TINT_BLUE = "#eaf1fd";
const TINT_GREEN = "#e7f6ee";
const TINT_AMBER = "#fdf1e0";

/** Today's date as YYYYMMDD, for a filename that sorts and doesn't collide. */
function exportDateStamp(): string {
  return todayInput().replace(/-/g, "");
}

function ExportButton<T>({
  rows,
  columns,
  filename,
}: {
  rows: T[];
  columns: CsvColumn<T>[];
  filename: string;
}) {
  return (
    <TabActions>
      <button
        type="button"
        className="mc-btn-ghost"
        disabled={rows.length === 0}
        onClick={() =>
          downloadCsv(
            `${filename}-${exportDateStamp()}.csv`,
            toCsv(rows, columns)
          )
        }
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          marginLeft: "auto",
        }}
      >
        <Download size={15} strokeWidth={1.9} aria-hidden />
        Export CSV
      </button>
    </TabActions>
  );
}

type Tab = "clinical" | "care-team" | "alerts" | ServerTab;

/** The three tabs built in the browser from the whole roster; hospital administrators only. */
const ADMIN_TABS: { id: Tab; label: string }[] = [
  { id: "clinical", label: "Clinical Overview" },
  { id: "care-team", label: "Care Team" },
  { id: "alerts", label: "Alerts & Escalation" },
];

function formatMinutes(minutes: number | null): string {
  if (minutes === null) return "—";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h ${rest}m` : `${hours}h`;
}

export default function ReportsPage() {
  usePageTitle("Executive Dashboard");
  const { isHospitalAdmin, user } = usePortal();
  const router = useRouter();
  const locations = useLocations();
  const [tab, setTab] = useState<Tab | null>(null);
  const [actionsSlot, setActionsSlot] = useState<HTMLDivElement | null>(null);

  // A hospital administrator reads the whole hospital. A location manager
  // reads only the branches they manage (the server decides; this only
  // decides what is worth showing). Anyone else who reaches this page by
  // typing the address is sent back to the dashboard.
  const every = locations.data?.results ?? [];
  const managed = every.filter(
    (l) => l.is_active && l.location_manager === user.id
  );
  const isManager = managed.length > 0;
  const allowed = isHospitalAdmin || isManager;
  const deciding = !isHospitalAdmin && locations.isPending;

  useEffect(() => {
    if (!deciding && !allowed) router.replace("/dashboard");
  }, [deciding, allowed, router]);

  if (deciding) return <RowSkeleton count={3} />;
  if (!allowed) return null;

  const branches: BranchOption[] = (isHospitalAdmin ? every : managed).map(
    (l) => ({ id: l.id, name: l.is_active ? l.name : `${l.name} (inactive)` })
  );
  const tabs: { id: Tab; label: string }[] = isHospitalAdmin
    ? [...ADMIN_TABS, ...SERVER_TABS]
    : SERVER_TABS;
  const current: Tab = tab ?? tabs[0].id;
  const serverTab = SERVER_TABS.some((t) => t.id === current)
    ? (current as ServerTab)
    : null;

  return (
    <TabActionsSlot.Provider value={actionsSlot}>
      <div className="mc-tabs-bar">
        <div className="mc-tabs" role="tablist" aria-label="Report section">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={current === t.id}
              aria-current={current === t.id ? "page" : undefined}
              className="mc-tab"
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="mc-tabs-actions" ref={setActionsSlot} />
      </div>

      {current === "clinical" && <ClinicalOverviewTab />}
      {current === "care-team" && (
        <CareTeamTab isHospitalAdmin={isHospitalAdmin} />
      )}
      {current === "alerts" && <AlertsTab />}
      {serverTab && (
        <ServerReportPane
          tab={serverTab}
          branches={branches}
          isHospitalAdmin={isHospitalAdmin}
        />
      )}
    </TabActionsSlot.Provider>
  );
}

function ClinicalOverviewTab() {
  // The headline counts come from the dashboard KPI endpoint — one small
  // request, right even for a hospital with thousands of patients — so the
  // tiles show at once. Only the pieces that need a row per patient (new this
  // month, the trend, the status donut, the export) wait for the full list.
  const kpisQuery = useDashboardKpis(null);
  const patientsQuery = useAllPatients();
  const devicesQuery = useDevices();

  const patients = useMemo(
    () => patientsQuery.data ?? [],
    [patientsQuery.data]
  );
  const rowsReady = patientsQuery.isSuccess;
  const now = new Date();
  const newThisMonth = patients.filter((p) => {
    const d = new Date(p.created_at);
    return (
      d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    );
  }).length;
  const kpis = kpisQuery.data;
  const total = kpis?.total_patients ?? (rowsReady ? patients.length : null);
  const active =
    kpis?.active_patients ??
    (rowsReady ? patients.filter((p) => p.is_active).length : null);
  const inactive =
    kpis?.inactive_patients ??
    (rowsReady && active !== null ? patients.length - active : null);
  const devices = useMemo(() => devicesQuery.data ?? [], [devicesQuery.data]);
  const connectedDevices = devicesQuery.isError
    ? "—"
    : devices.filter((d) => d.is_assigned).length;

  const trend = useMemo(() => aggregateEnrollmentTrend(patients), [patients]);
  const statusSlices = useMemo(
    () => aggregatePregnancyStatus(patients),
    [patients]
  );
  const deviceSlices = useMemo(() => aggregateDeviceStatus(devices), [devices]);
  return (
    <>
      <ExportButton
        rows={patients}
        filename="clinical-overview"
        columns={[
          { header: "MRN", value: (p) => p.mrn ?? "" },
          { header: "Full name", value: (p) => p.full_name },
          { header: "Enrolled", value: (p) => formatDateTime(p.created_at) },
          { header: "Active", value: (p) => (p.is_active ? "yes" : "no") },
          {
            header: "Pregnancy status",
            value: (p) => p.pregnancy_status ?? "",
          },
          { header: "Risk level", value: (p) => latestRisk(p) ?? "" },
        ]}
      />

      <Card style={{ marginBottom: 24 }}>
        <CardHeader>
          <div className="mc-card-title">Patient Enrollment</div>
        </CardHeader>
        <CardBody>
          <section className="mc-kpis">
            <div
              className="mc-kpi"
              style={{ background: TINT_BLUE, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">Total enrolled</span>
                <span className="mc-kpi-icon mc-kpi-icon-brand">
                  <Users size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">{total ?? "—"}</span>
            </div>
            <div
              className="mc-kpi"
              style={{ background: TINT_GREEN, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">Active</span>
                <span className="mc-kpi-icon mc-kpi-icon-stable">
                  <Users size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">{active ?? "—"}</span>
            </div>
            <div
              className="mc-kpi"
              style={{ background: TINT_AMBER, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">Inactive</span>
                <span className="mc-kpi-icon mc-kpi-icon-neutral">
                  <UserX size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">{inactive ?? "—"}</span>
            </div>
            <div
              className="mc-kpi"
              style={{ background: TINT_BLUE, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">New this month</span>
                <span className="mc-kpi-icon mc-kpi-icon-info">
                  <UserPlus size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">
                {rowsReady ? newThisMonth : "—"}
              </span>
            </div>
            <div
              className="mc-kpi"
              style={{ background: TINT_BLUE, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">Connected devices</span>
                <span className="mc-kpi-icon mc-kpi-icon-stable">
                  <Wifi size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">{connectedDevices}</span>
            </div>
          </section>

          {patientsQuery.isPending ? (
            <div className="mc-rows">
              <RowSkeleton count={4} variant="plain" />
            </div>
          ) : patientsQuery.isError ? (
            <EmptyState
              icon={<Users size={20} strokeWidth={1.9} aria-hidden />}
              title="Couldn't load the patient breakdown"
              text="This is a problem reaching the server, not an empty hospital."
              actions={
                <button
                  className="mc-btn"
                  onClick={() => patientsQuery.refetch()}
                >
                  Try again
                </button>
              }
            />
          ) : (
            <div className="mc-grid-even">
              <Card>
                <CardHeader>
                  <div className="mc-card-title">Enrollment trend</div>
                  <div className="mc-card-sub">Last 6 months</div>
                </CardHeader>
                <CardBody>
                  {patients.length === 0 ? (
                    <p className="mc-hint">No patients enrolled yet.</p>
                  ) : (
                    <EnrollmentTrendChart data={trend} />
                  )}
                </CardBody>
              </Card>

              <Card>
                <CardHeader>
                  <div className="mc-card-title">Pregnancy status</div>
                  <div className="mc-card-sub">
                    Every enrolled patient, by outcome
                  </div>
                </CardHeader>
                <CardBody>
                  <StatusDonut
                    slices={statusSlices}
                    centerLabel="patients"
                    emptyText="No patients enrolled yet."
                  />
                </CardBody>
              </Card>
            </div>
          )}
        </CardBody>
      </Card>

      <Card style={{ marginBottom: 24 }}>
        <CardHeader>
          <div className="mc-card-title">Patient Overview</div>
        </CardHeader>
        <CardBody>
          <section className="mc-kpis">
            <div
              className="mc-kpi"
              style={{ background: TINT_BLUE, borderLeftColor: "transparent" }}
            >
              <div className="mc-kpi-top">
                <span className="mc-kpi-label">Total connected devices</span>
                <span className="mc-kpi-icon mc-kpi-icon-stable">
                  <Wifi size={17} strokeWidth={1.9} aria-hidden />
                </span>
              </div>
              <span className="mc-kpi-value">{connectedDevices}</span>
            </div>
          </section>

          <div className="mc-grid-even">
            <Card>
              <CardHeader>
                <div className="mc-card-title">Device distribution</div>
                <div className="mc-card-sub">
                  Every device this hospital owns
                </div>
              </CardHeader>
              <CardBody>
                <StatusDonut
                  slices={deviceSlices}
                  centerLabel="devices"
                  emptyText="No devices registered yet."
                />
              </CardBody>
            </Card>
          </div>
        </CardBody>
      </Card>
    </>
  );
}

function CareTeamTab({ isHospitalAdmin }: { isHospitalAdmin: boolean }) {
  const staffQuery = useStaffList();

  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const activeStaff = staff.filter(
    (m) => m.is_active && m.is_user_active
  ).length;
  // "Invited" no longer exists as its own state — an account is created
  // directly and just hasn't set a password yet.
  const pendingActivation = staff.filter(
    (m) => m.is_active && !m.has_activated
  ).length;

  const roleSlices = useMemo(() => aggregateStaffByRole(staff), [staff]);

  // A failed load is not a team of nobody (11 Dec 2026).
  if (staffQuery.isError) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="The care team could not be loaded"
            text="This is a problem reaching the server, not a count of zero. Refresh to try again."
          />
        </CardBody>
      </Card>
    );
  }

  if (staffQuery.isPending) {
    return (
      <Card>
        <div className="mc-rows">
          <RowSkeleton count={4} variant="plain" />
        </div>
      </Card>
    );
  }

  return (
    <>
      <ExportButton
        rows={staff}
        filename="care-team"
        columns={[
          { header: "Employee ID", value: (m) => m.employee_id },
          { header: "Full name", value: (m) => m.full_name },
          { header: "Role", value: (m) => m.role_name },
          { header: "Specialty", value: (m) => m.specialty },
          {
            header: "Years of experience",
            value: (m) => m.years_of_experience ?? "",
          },
          {
            header: "Active",
            value: (m) => (m.is_active && m.is_user_active ? "yes" : "no"),
          },
        ]}
      />
      <section className="mc-kpis">
        <div className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Total staff</span>
            <span className="mc-kpi-icon mc-kpi-icon-brand">
              <Stethoscope size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">{staff.length}</span>
          <span className="mc-kpi-foot">On the clinical team</span>
        </div>
        <div className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Active</span>
            <span className="mc-kpi-icon mc-kpi-icon-stable">
              <Stethoscope size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">{activeStaff}</span>
          <span className="mc-kpi-foot">
            {staff.length - activeStaff} inactive
          </span>
        </div>
        {isHospitalAdmin && (
          <div className="mc-kpi">
            <div className="mc-kpi-top">
              <span className="mc-kpi-label">Pending activation</span>
              <span className="mc-kpi-icon mc-kpi-icon-info">
                <Mail size={17} strokeWidth={1.9} aria-hidden />
              </span>
            </div>
            <span className="mc-kpi-value">{pendingActivation}</span>
            <span className="mc-kpi-foot">
              Haven&rsquo;t set a password yet
            </span>
          </div>
        )}
      </section>

      <div className="mc-fullstack">
        <Card>
          <CardHeader>
            <div className="mc-card-title">Staff by role</div>
          </CardHeader>
          <CardBody>
            <StatusDonut
              slices={roleSlices}
              centerLabel="staff"
              emptyText="No staff added yet."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="mc-card-title">Roster</div>
            <div className="mc-card-sub">
              Per-staff patient counts aren&rsquo;t shown — the care team
              relationship has no hospital-wide endpoint yet, only
              per-pregnancy.
            </div>
          </CardHeader>
          {staff.length === 0 ? (
            <EmptyState
              icon={<Stethoscope size={20} strokeWidth={1.9} aria-hidden />}
              title="No staff yet"
              text="Invite doctors, nurses and care managers from System Governance."
            />
          ) : (
            <CareTeamRoster staff={staff} />
          )}
        </Card>
      </div>
    </>
  );
}

function AlertsTab() {
  const liveQuery = useAlerts("live", false);
  const resolvedQuery = useAlerts("resolved", false);

  const live = useMemo(() => liveQuery.data?.results ?? [], [liveQuery.data]);
  const resolved = useMemo(
    () => resolvedQuery.data?.results ?? [],
    [resolvedQuery.data]
  );
  const unacknowledged = liveQuery.data?.unacknowledged ?? 0;

  const metrics = useMemo(
    () => aggregateAlertMetrics(live, resolved, unacknowledged),
    [live, resolved, unacknowledged]
  );

  // A failed load is not "0 live, 0 unacknowledged" (11 Dec 2026).
  if (liveQuery.isError || resolvedQuery.isError) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            title="Alerts could not be loaded"
            text="This is a problem reaching the server, not a count of zero. Refresh to try again."
          />
        </CardBody>
      </Card>
    );
  }

  if (liveQuery.isPending) {
    return (
      <Card>
        <div className="mc-rows">
          <RowSkeleton count={4} variant="plain" />
        </div>
      </Card>
    );
  }

  return (
    <>
      <ExportButton
        rows={live}
        filename="live-alerts"
        columns={[
          { header: "Patient", value: (a) => a.patient_name },
          { header: "MRN", value: (a) => a.mrn },
          { header: "Level", value: (a) => a.level },
          { header: "Tier", value: (a) => a.tier_label },
          { header: "Status", value: (a) => a.status_display },
          { header: "Raised", value: (a) => formatDateTime(a.raised_at) },
          {
            header: "Acknowledged",
            value: (a) => formatDateTime(a.acknowledged_at),
          },
          {
            header: "Assigned staff",
            value: (a) => a.assigned_staff_name,
          },
        ]}
      />
      <section className="mc-kpis">
        <div className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Live alerts</span>
            <span className="mc-kpi-icon mc-kpi-icon-brand">
              <BellRing size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">{metrics.liveCount}</span>
          <span className="mc-kpi-foot">Open or acknowledged right now</span>
        </div>
        <div
          className={`mc-kpi ${metrics.unacknowledged ? "mc-kpi-fill-alert" : ""}`}
        >
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Unacknowledged</span>
            <span className="mc-kpi-icon mc-kpi-icon-attn mc-kpi-icon-alert">
              <AlertTriangle size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">{metrics.unacknowledged}</span>
          <span className="mc-kpi-foot">Nobody has answered yet</span>
        </div>
        <div className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Avg. time to acknowledge</span>
            <span className="mc-kpi-icon mc-kpi-icon-info">
              <Clock size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">
            {formatMinutes(metrics.avgMinutesToAcknowledge)}
          </span>
          <span className="mc-kpi-foot">Across live and resolved alerts</span>
        </div>
        <div className="mc-kpi">
          <div className="mc-kpi-top">
            <span className="mc-kpi-label">Avg. time to resolve</span>
            <span className="mc-kpi-icon mc-kpi-icon-neutral">
              <CheckCircle2 size={17} strokeWidth={1.9} aria-hidden />
            </span>
          </div>
          <span className="mc-kpi-value">
            {formatMinutes(metrics.avgMinutesToResolve)}
          </span>
          <span className="mc-kpi-foot">{metrics.resolvedCount} resolved</span>
        </div>
      </section>

      <div className="mc-fullstack">
        <Card>
          <CardHeader>
            <div className="mc-card-title">Alerts by escalation tier</div>
            <div className="mc-card-sub">
              How far up the ladder live alerts have climbed
            </div>
          </CardHeader>
          <CardBody>
            <StatusDonut
              slices={metrics.byTier}
              centerLabel="live alerts"
              emptyText="No live alerts right now."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="mc-card-title">Resolution breakdown</div>
            <div className="mc-card-sub">How resolved alerts were closed</div>
          </CardHeader>
          <CardBody>
            <StatusDonut
              slices={metrics.byResolution}
              centerLabel="resolved"
              emptyText="Nothing resolved yet."
            />
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <div className="mc-card-title">Recent live alerts</div>
          </CardHeader>
          {live.length === 0 ? (
            <EmptyState
              icon={<BellRing size={20} strokeWidth={1.9} aria-hidden />}
              title="No live alerts"
              text="Nothing needs escalation right now."
            />
          ) : (
            <RecentAlertsList alerts={live} />
          )}
        </Card>
      </div>
    </>
  );
}
