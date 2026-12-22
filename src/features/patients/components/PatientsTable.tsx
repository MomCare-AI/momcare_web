"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, UserPlus, Users, X } from "lucide-react";

import { saveQueue } from "../patientQueue";
import { faceRun } from "@/shared/faces/pickFace";
import { EmptyState } from "@/shared/ui/EmptyState";
import { PatientAdvanceFilterModal } from "./PatientAdvanceFilterModal";
import { matchesRule, type FilterRule } from "../listFilters";
import { type PatientListItem } from "../types";
import { PatientWho, PregnancyCell, RiskCell, StaffName } from "./patientCells";
import { PatientStatusPills } from "./PatientStatusPills";
import { formatDuration } from "@/shared/lib/duration";
import { languageName } from "@/shared/lib/languageName";

/**
 * The dense, Neuro_RPM-inspired patient table — reuses the `mc-dtable` CSS
 * built for System Governance (Phase 4) rather than the old card-row list.
 * Owns its own search + Advanced filter state, matching how the Governance
 * tables self-contain theirs.
 *
 * Both search and Advanced filters run **client-side** over the `patients`
 * prop, which the caller fetches capped at 100 rows (`page_size=100`, same
 * technique already used for Locations/Staff/Secondary Providers) — honest
 * within that cap, but a hospital with more than 100 patients would need
 * real backend query-param filtering to search/filter its full list. The
 * free-text search box used to be a separate server-side `?search=` request;
 * moved client-side here so it and Advanced filters share one consistent
 * "what you see is the whole filterable set" model instead of two different
 * ones on the same page.
 *
 * Column-by-column honesty: care-team names, last-reading, last-contact and
 * monthly monitoring-time all come straight off `/api/patients/`
 * (`PatientListSerializer`'s enrichment fields) and render "—" only when
 * that field is genuinely null (nobody assigned, no reading yet) — never a
 * fabricated value. Risk is the patient's latest assessed level
 * and this month's (`risk_latest_level` / `risk_this_month_level`),
 * "Not assessed" when there is none yet.
 *
 * No column is sortable — `/api/patients/` has no `ordering=` param, so a
 * client-side sort would silently only reorder whatever's currently loaded.
 */
export function PatientsTable({
  patients,
  initialSearch = "",
  canEnrol = false,
  openTab,
  picked,
  onClearPick,
}: {
  patients: PatientListItem[];
  initialSearch?: string;
  /** Shows "Enrol patient" beside Advanced filters. Passed only for roles
   *  that may enrol; the server still decides on submit. */
  canEnrol?: boolean;
  /** Opens each patient's page on this tab (e.g. "careplan"). */
  openTab?: string;
  /** What was picked on a chart above ("High risk"), when the rows are only
   *  that part of the list, and how to undo it. */
  picked?: string | null;
  onClearPick?: () => void;
}) {
  const patientHref = (id: string) =>
    `/dashboard/patients/${id}${openTab ? `?tab=${openTab}` : ""}`;
  const router = useRouter();
  const [search, setSearch] = useState(initialSearch);
  const [filters, setFilters] = useState<FilterRule[]>([]);
  const [showFilterModal, setShowFilterModal] = useState(false);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      const matchesSearch =
        !q ||
        [p.full_name, p.mrn, p.phone, p.national_id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      const matchesFilters = filters.every((rule) => matchesRule(p, rule));
      return matchesSearch && matchesFilters;
    });
  }, [patients, search, filters]);
  const faces = useMemo(
    () => faceRun(rows.map((p) => ({ id: p.id, born: p.date_of_birth }))),
    [rows]
  );

  return (
    <>
      <div className="mc-table-toolbar">
        <h2 className="mc-toolbar-title">
          Patients <span>{rows.length}</span>
        </h2>
        {picked && (
          <button type="button" className="mc-picked" onClick={onClearPick}>
            {picked}
            <X size={15} strokeWidth={2.2} aria-hidden />
            <span className="sr-only">Show everyone again</span>
          </button>
        )}
        <div className="mc-table-toolbar-search">
          <Search
            size={17}
            strokeWidth={1.9}
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[var(--c-faint)]"
          />
          <input
            maxLength={100}
            className="mc-input"
            style={{ paddingLeft: 44 }}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, CNIC or MRN"
            aria-label="Search patients"
          />
        </div>
        <div className="mc-actions">
          <button
            type="button"
            className="mc-btn-ghost mc-btn-sm"
            onClick={() => setShowFilterModal(true)}
          >
            <SlidersHorizontal size={16} strokeWidth={1.9} aria-hidden />
            Advanced filters
            {filters.length > 0 && (
              <span className="mc-tab-count">{filters.length}</span>
            )}
          </button>
          {canEnrol && (
            <Link href="/dashboard/patients/new" className="mc-btn mc-btn-sm">
              <UserPlus size={16} strokeWidth={1.9} aria-hidden />
              Enrol patient
            </Link>
          )}
        </div>
      </div>

      {rows.length === 0 ? (
        <EmptyState
          icon={<Users size={20} strokeWidth={1.9} aria-hidden />}
          title="No matching patients"
          text="Try a different search term or adjust your filters."
        />
      ) : (
        <div className="mc-dtable-wrap" style={{ marginTop: 14 }}>
          <table className="mc-dtable mc-ptable">
            <thead>
              <tr>
                <th>Patient</th>
                <th>Risk</th>
                <th>Statuses</th>
                <th>Gestational age</th>
                <th>Care manager</th>
                <th>Provider</th>
                <th>Nurse</th>
                <th>Language</th>
                <th>Last reading</th>
                <th>Last call</th>
                <th>Monitoring time</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((patient) => {
                return (
                  <tr
                    key={patient.id}
                    className="mc-dtable-row"
                    style={{ cursor: "pointer" }}
                    onClick={(e) => {
                      // Let the name cell's own <a> handle its click
                      // natively (new-tab/middle-click/copy-link all keep
                      // working) — the row-wide handler only covers every
                      // other cell, which has nothing clickable of its own.
                      if ((e.target as HTMLElement).closest("a, button"))
                        return;
                      saveQueue(rows.map((r) => r.id));
                      router.push(patientHref(patient.id));
                    }}
                  >
                    <td>
                      <PatientWho
                        patient={patient}
                        href={patientHref(patient.id)}
                        onOpen={() => saveQueue(rows.map((r) => r.id))}
                        faceKey={faces.get(patient.id)}
                      />
                    </td>
                    <td>
                      <RiskCell patient={patient} />
                    </td>
                    <td>
                      <PatientStatusPills
                        statuses={patient.statuses}
                        layout="stack"
                      />
                      {patient.statuses.length === 0 && "—"}
                    </td>
                    <td>
                      <PregnancyCell patient={patient} />
                    </td>
                    <td className="mc-dtable-sub">
                      <StaffName name={patient.care_manager_name} role="care" />
                    </td>
                    <td className="mc-dtable-sub">
                      <StaffName name={patient.provider_name} role="provider" />
                    </td>
                    <td className="mc-dtable-sub">
                      <StaffName name={patient.nurse_name} role="nurse" />
                    </td>
                    <td className="mc-dtable-sub">
                      {languageName(patient.language) || "—"}
                    </td>
                    <td className="mc-dtable-sub">
                      {patient.last_reading_display || "—"}
                    </td>
                    <td className="mc-dtable-sub">
                      {patient.last_monitoring_contact_display || "—"}
                    </td>
                    <td className="mc-ptable-time">
                      {formatDuration(patient.monitoring_seconds_this_month)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <PatientAdvanceFilterModal
        patients={patients}
        open={showFilterModal}
        onClose={() => setShowFilterModal(false)}
        activeFilters={filters}
        onApply={setFilters}
      />
    </>
  );
}
