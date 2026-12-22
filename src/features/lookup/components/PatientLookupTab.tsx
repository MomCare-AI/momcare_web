"use client";

import { useState, type ReactNode } from "react";
import { Search } from "lucide-react";

import { Panel } from "@/features/daily-work/parts";
import {
  usePatientList,
  useQuickLookupKpis,
} from "@/features/patients/hooks/usePatients";
import { type PatientListItem } from "@/features/patients/types";
import {
  PatientWho,
  PregnancyCell,
  RiskCell,
  StaffName,
} from "@/features/patients/components/patientCells";
import { faceRun } from "@/shared/faces/pickFace";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { useDebouncedValue } from "../useDebouncedValue";
import { LookupHero } from "./LookupHero";
import s from "./lookup.module.css";

/** Rows shown before anything is typed. */
const NEWEST = 8;

export function PatientLookupTab({ areas }: { areas?: ReactNode }) {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search, 350);

  // Organization-wide and uncapped — quick-lookup-kpis aggregates every
  // patient server-side, never undercounting past a fetched page's size.
  const kpisQuery = useQuickLookupKpis();
  const searchQuery = usePatientList(debouncedSearch.trim(), 1, false, 50);
  const counts = kpisQuery.data?.patients;

  const found = searchQuery.data?.results ?? [];
  const searching = debouncedSearch.trim().length > 0;
  const rows = searching ? found : found.slice(0, NEWEST);
  const total = searchQuery.data?.count ?? found.length;

  return (
    <>
      <LookupHero
        areas={areas}
        title="Find a patient"
        hint="Search by name, MRN, or phone."
        label="Search patients"
        placeholder="e.g. Ayesha Bibi, MRN-10234, 0300…"
        value={search}
        onChange={setSearch}
        numbers={[
          { label: "All patients", value: counts?.total ?? "—" },
          { label: "Active", value: counts?.active ?? "—" },
          { label: "Inactive", value: counts?.inactive ?? "—" },
        ]}
      />

      {searchQuery.isError ? (
        <Panel>
          <EmptyState
            title={
              searching ? "Couldn't search patients" : "Couldn't load patients"
            }
            text="This is a problem reaching the server, not an empty result. Try again."
          />
        </Panel>
      ) : searchQuery.isPending ? (
        <Panel flush title={searching ? "Searching" : "Newest patients"}>
          <RowSkeleton count={5} variant="plain" />
        </Panel>
      ) : found.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Search size={22} strokeWidth={1.9} aria-hidden />}
            title={searching ? "No patients match" : "No patients yet"}
            text={
              searching
                ? "Try a different name, MRN, or phone number."
                : "A patient appears here once she is enrolled."
            }
          />
        </Panel>
      ) : (
        <Panel
          className="mc-listcard"
          flush
          title={searching ? "Results" : "Newest patients"}
          count={searching ? total : undefined}
        >
          <PatientTable rows={rows} />
          {!searching && found.length > NEWEST && (
            <p className={s.more}>
              Type a name above to search all {counts?.total ?? "the patients"}.
            </p>
          )}
          {searching && total > found.length && (
            <p className={s.more}>
              The first {found.length} are listed. Type more of the name to
              narrow it down.
            </p>
          )}
        </Panel>
      )}
    </>
  );
}

/** The same rows as the Overview's list, with the columns a lookup needs. */
function PatientTable({ rows }: { rows: PatientListItem[] }) {
  // Neighbours never share a face.
  const faces = faceRun(rows.map((p) => ({ id: p.id, born: p.date_of_birth })));
  return (
    <div className={`mc-dtable-wrap ${s.table}`}>
      <table className="mc-dtable mc-ptable">
        <thead>
          <tr>
            <th>Patient</th>
            <th>Risk</th>
            <th>Pregnancy</th>
            <th>Doctor</th>
            <th>Phone</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p.id} className={s.link}>
              <td>
                <PatientWho
                  patient={p}
                  href={`/dashboard/patients/${p.id}`}
                  faceKey={faces.get(p.id)}
                />
              </td>
              <td>
                <RiskCell patient={p} />
              </td>
              <td>
                <PregnancyCell patient={p} />
              </td>
              <td>
                <StaffName name={p.provider_name} role="provider" />
              </td>
              <td className="mc-dtable-sub">{p.phone || "—"}</td>
              <td>
                {p.is_active ? (
                  <span className="mc-badge mc-badge-stable">Active</span>
                ) : (
                  <span className="mc-badge mc-badge-neutral">Inactive</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
