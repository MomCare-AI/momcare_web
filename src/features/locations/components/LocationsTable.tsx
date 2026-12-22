"use client";

import { useMemo, useState } from "react";
import { MapPin, Plus } from "lucide-react";

import { usePortal } from "@/app/(portal)/dashboard/portal";
import { SearchBox } from "@/features/governance/components/SearchBox";
import m from "@/features/governance/components/manage.module.css";
import { Panel } from "@/features/reports/components/Panel";
import type { StaffMember } from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import { formatDate } from "@/shared/lib/formatDateTime";
import { EmptyState } from "@/shared/ui/EmptyState";
import { SelectField } from "@/shared/ui/SelectField";
import { Switch } from "@/shared/ui/Switch";
import { LocationActionMenu } from "./LocationActionMenu";
import type { Location } from "../types";

const STATUS_OPTIONS = [
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
  { value: "all", label: "All" },
];

type SortKey = "name" | "patients" | "newest" | "oldest";
const SORTS: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name, A to Z" },
  { value: "patients", label: "Most patients" },
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
];

interface Props {
  locations: Location[];
  /** The hospital's staff, for the count at each place; undefined until known. */
  staff?: StaffMember[];
  canAddLocation: boolean;
  onAddLocation: () => void;
}

export function LocationsTable({
  locations,
  staff,
  canAddLocation,
  onAddLocation,
}: Props) {
  const { isHospitalAdmin, user } = usePortal();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("active");
  const [sort, setSort] = useState<SortKey>("name");

  const rows = useMemo(() => {
    const byStatus =
      statusFilter === "all"
        ? locations
        : locations.filter((l) =>
            statusFilter === "active" ? l.is_active : !l.is_active
          );

    const q = search.trim().toLowerCase();
    const filtered = q
      ? byStatus.filter((l) =>
          [l.name, l.address_line1, l.city, l.country]
            .filter(Boolean)
            .join(" ")
            .toLowerCase()
            .includes(q)
        )
      : byStatus;

    return [...filtered].sort((a, b) =>
      sort === "patients"
        ? b.active_patient_count - a.active_patient_count
        : sort === "newest" || sort === "oldest"
          ? (new Date(a.created_at).getTime() -
              new Date(b.created_at).getTime()) *
            (sort === "newest" ? -1 : 1)
          : a.name.localeCompare(b.name)
    );
  }, [locations, search, statusFilter, sort]);

  return (
    <Panel
      title="Locations"
      note={`${rows.length} of ${locations.length} shown`}
      className={m.bare}
      controls={
        <>
          <SearchBox
            value={search}
            onChange={setSearch}
            placeholder="Search by name or address…"
            label="Search locations"
          />
          <Switch
            label="Filter by status"
            value={statusFilter}
            options={STATUS_OPTIONS}
            onChange={setStatusFilter}
          />
          <SelectField
            className={`mc-input ${m.pick}`}
            aria-label="Sort by"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortKey)}
          >
            {SORTS.map((x) => (
              <option key={x.value} value={x.value}>
                {x.label}
              </option>
            ))}
          </SelectField>
          {canAddLocation && (
            <button type="button" className="mc-btn" onClick={onAddLocation}>
              <Plus size={17} strokeWidth={1.9} aria-hidden />
              Add location
            </button>
          )}
        </>
      }
    >
      {rows.length === 0 ? (
        <EmptyState
          icon={<MapPin size={20} strokeWidth={1.9} aria-hidden />}
          title={
            locations.length === 0
              ? "No locations recorded"
              : "No locations match"
          }
          text={
            locations.length === 0
              ? "Sites will appear here once they're added."
              : "Try a different search term or status filter."
          }
        />
      ) : (
        <ul className={m.places} style={{ listStyle: "none", padding: 0 }}>
          {rows.map((location) => (
            <li key={location.id} style={{ display: "grid" }}>
              <LocationCard
                location={location}
                staffCount={
                  staff?.filter(
                    (x) => x.is_active && x.location_ids.includes(location.id)
                  ).length
                }
                canManage={
                  isHospitalAdmin || location.location_manager === user.id
                }
                isHospitalAdmin={isHospitalAdmin}
              />
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function LocationCard({
  location,
  staffCount,
  canManage,
  isHospitalAdmin,
}: {
  location: Location;
  /** Undefined while the staff list is not known: said, never shown as 0. */
  staffCount?: number;
  canManage: boolean;
  isHospitalAdmin: boolean;
}) {
  return (
    <article
      className={m.place}
      aria-label={location.name}
      data-closed={location.is_active ? undefined : "true"}
    >
      <div className={m.placeHead}>
        <span className="mc-dot" data-tone="soft" aria-hidden>
          <MapPin size={21} strokeWidth={1.9} />
        </span>
        <div>
          <h3>{location.name}</h3>
          <p>
            {[
              location.address_line1,
              location.city,
              location.state,
              location.country,
            ]
              .filter(Boolean)
              .join(", ") || "No address on file"}
          </p>
        </div>
        {canManage && (
          <LocationActionMenu
            location={location}
            isHospitalAdmin={isHospitalAdmin}
          />
        )}
      </div>
      <dl className={m.counts}>
        <div>
          <dt>Patients</dt>
          <dd>{location.active_patient_count}</dd>
        </div>
        <div>
          <dt>Staff</dt>
          <dd>{staffCount ?? "—"}</dd>
        </div>
      </dl>
      <div className={m.placeFoot}>
        {location.location_manager && (
          <Face kind="staff" id={location.location_manager} size={42} />
        )}
        <div>
          <b>{location.location_manager_name || "No manager"}</b>
          <small>Manager</small>
        </div>
        <span>
          {location.is_active ? (
            <span className="mc-badge mc-badge-info">Active</span>
          ) : (
            // Grey, not red: a closed site is an admin state,
            // and red is kept for clinical risk.
            <span className="mc-badge mc-badge-neutral">Deactivated</span>
          )}
          <br />
          Since {formatDate(location.created_at)}
        </span>
      </div>
    </article>
  );
}
