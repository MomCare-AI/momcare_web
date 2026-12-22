"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  Watch,
} from "lucide-react";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import { riskLabel } from "@/features/monitoring/types";
import { useDashboardKpis } from "@/features/patients/hooks/usePatients";
import { latestRisk } from "@/features/patients/types";
import { Face } from "@/shared/faces/Face";
import { formatDate, formatDateTime } from "@/shared/lib/formatDateTime";
import { ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";

import { useAllPatients } from "../hooks/useReports";
import {
  aggregateDeviceStatus,
  aggregatePregnancyStatus,
  toSlices,
} from "../lib/aggregate";
import { enrolledIn, monthName, newestFirst } from "../lib/trends";
import { EnrollmentTrendChart } from "./EnrollmentTrendChart";
import { ExportCsv } from "./ExportCsv";
import { NoFigures, Panel, PanelRow, Tile, Tiles } from "./Panel";

const ICON = { size: 21, strokeWidth: 1.9 } as const;
/** How many people the list beside the charts shows. */
const SHOWN = 6;

/** Who is enrolled, how that grows, how pregnancies ended, and where the bands are. */
export function ClinicalOverview() {
  // The headline counts come from the dashboard KPI endpoint — one small
  // request, right even for a hospital with thousands of patients — so the
  // tiles show at once. Only the pieces that need a row per patient (new this
  // month, the trend, the status split, the export) wait for the full list.
  const kpisQuery = useDashboardKpis(null);
  const patientsQuery = useAllPatients();
  const devicesQuery = useDevices();
  const [month, setMonth] = useState<string | null>(null);

  const patients = useMemo(
    () => patientsQuery.data ?? [],
    [patientsQuery.data]
  );
  const rowsReady = patientsQuery.isSuccess;
  const now = new Date();
  const thisMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const newThisMonth = patients.filter((p) => enrolledIn(p, thisMonth)).length;
  const kpis = kpisQuery.data;
  const total = kpis?.total_patients ?? (rowsReady ? patients.length : null);
  const active =
    kpis?.active_patients ??
    (rowsReady ? patients.filter((p) => p.is_active).length : null);
  const inactive =
    kpis?.inactive_patients ??
    (rowsReady && active !== null ? patients.length - active : null);
  const devices = useMemo(() => devicesQuery.data ?? [], [devicesQuery.data]);
  const connectedDevices = devicesQuery.isSuccess
    ? devices.filter((d) => d.is_assigned).length
    : "—";

  const statusSlices = useMemo(
    () => toSlices(aggregatePregnancyStatus(patients)),
    [patients]
  );
  const deviceSlices = useMemo(
    () => toSlices(aggregateDeviceStatus(devices)),
    [devices]
  );
  const people = newestFirst(
    month ? patients.filter((p) => enrolledIn(p, month)) : patients
  );

  return (
    <>
      <ExportCsv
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

      <Tiles>
        <Tile
          filled
          icon={<Users {...ICON} />}
          label="Total enrolled"
          value={total ?? "—"}
        />
        <Tile
          icon={<UserCheck {...ICON} />}
          tone="green"
          label="Active"
          value={active ?? "—"}
        />
        <Tile
          icon={<UserX {...ICON} />}
          tone="ink"
          label="Inactive"
          value={inactive ?? "—"}
        />
        <Tile
          icon={<UserPlus {...ICON} />}
          tone="lime"
          label="New this month"
          value={rowsReady ? newThisMonth : "—"}
        />
        <Tile
          icon={<Watch {...ICON} />}
          tone="soft"
          label="Connected devices"
          value={connectedDevices}
        />
      </Tiles>

      {patientsQuery.isPending ? (
        <Panel title="Patients enrolled">
          <Loader kind="report" label="Counting every patient" />
        </Panel>
      ) : patientsQuery.isError ? (
        <Panel title="Patients enrolled">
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
        </Panel>
      ) : (
        <PanelRow>
          <EnrollmentTrendChart
            patients={patients}
            picked={month}
            onPick={setMonth}
          />
          <Panel
            title={
              month ? `Enrolled in ${monthName(month)}` : "Newest patients"
            }
            controls={
              <>
                {month && (
                  <button
                    type="button"
                    className="mc-btn-ghost mc-btn-sm"
                    onClick={() => setMonth(null)}
                  >
                    Show the newest
                  </button>
                )}
                <Link
                  href="/dashboard"
                  className="mc-chart-open"
                  aria-label="See all patients"
                >
                  <ArrowUpRight size={19} strokeWidth={1.9} aria-hidden />
                </Link>
              </>
            }
          >
            {people.length === 0 ? (
              <NoFigures>
                {month
                  ? "Nobody was enrolled in this month."
                  : "No patients enrolled yet."}
              </NoFigures>
            ) : (
              <ul className="mc-feed">
                {people.slice(0, SHOWN).map((p) => (
                  <li key={p.id}>
                    <Link
                      href={`/dashboard/patients/${p.id}`}
                      className="mc-feed-row"
                    >
                      <Face id={p.id} size={42} />
                      <span className="mc-feed-text">
                        <b>{p.full_name}</b>
                        <span>
                          {[p.mrn, p.gestational_age_display, p.provider_name]
                            .filter(Boolean)
                            .join(" · ") || "No details yet"}
                        </span>
                      </span>
                      <span className="mc-feed-end">
                        <span
                          className="mc-level"
                          data-level={latestRisk(p) ?? undefined}
                        >
                          {riskLabel(latestRisk(p))}
                        </span>
                        <span>Enrolled {formatDate(p.created_at)}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            {people.length > SHOWN && (
              <p className="mc-chart-note">
                The {SHOWN} newest of {people.length}.
              </p>
            )}
          </Panel>
        </PanelRow>
      )}

      <PanelRow even>
        <Panel
          title="Pregnancy status"
          note="Every enrolled patient, by outcome"
        >
          {!rowsReady ? (
            <NoFigures>
              {patientsQuery.isError
                ? "The patients could not be loaded."
                : "Loading the patients…"}
            </NoFigures>
          ) : patients.length === 0 ? (
            <NoFigures>No patients enrolled yet.</NoFigures>
          ) : (
            <ShareRows label="Pregnancy status" slices={statusSlices} />
          )}
        </Panel>
        <Panel
          title="Device distribution"
          note={
            devices.length > 0
              ? `${devices.length} device${devices.length === 1 ? "" : "s"} in all`
              : undefined
          }
          controls={
            <Link
              href="/dashboard/devices"
              className="mc-chart-open"
              aria-label="See the bands"
            >
              <ArrowUpRight size={19} strokeWidth={1.9} aria-hidden />
            </Link>
          }
        >
          {devicesQuery.isPending ? (
            <Loader kind="band" size="sm" label="Loading the bands" />
          ) : devicesQuery.isError ? (
            <NoFigures>
              The devices could not be loaded. This is not a count of zero.
            </NoFigures>
          ) : devices.length === 0 ? (
            <NoFigures>No devices registered yet.</NoFigures>
          ) : (
            <ShareRows label="Device distribution" slices={deviceSlices} />
          )}
        </Panel>
      </PanelRow>
    </>
  );
}
