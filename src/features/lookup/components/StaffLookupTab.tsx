"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Search, X } from "lucide-react";

import { Panel, Side, Split } from "@/features/daily-work/parts";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useQuickLookupKpis } from "@/features/patients/hooks/usePatients";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import { RankBars, ShareRows } from "@/shared/ui/charts";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";
import { placeCounts, roleShare } from "../shares";
import { useDebouncedValue } from "../useDebouncedValue";
import { LookupHero } from "./LookupHero";
import s from "./lookup.module.css";

export function StaffLookupTab({ areas }: { areas?: ReactNode }) {
  const staffQuery = useStaffList();
  const locationsQuery = useLocations();
  // Organization-wide and uncapped, unlike counting useStaffList's own
  // page_size=100 fetch (see that hook's own comment on why it isn't real
  // pagination yet) — the same quick-lookup-kpis endpoint the Patients tab
  // uses, so one hospital over 100 staff still sees a correct count here.
  const kpisQuery = useQuickLookupKpis();
  const counts = kpisQuery.data?.staff;
  const [search, setSearch] = useState("");
  const [role, setRole] = useState<string | null>(null);
  const debouncedSearch = useDebouncedValue(search, 350);

  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const locationNames = useMemo(() => {
    const map = new Map<string, string>();
    for (const loc of locationsQuery.data?.results ?? []) {
      map.set(loc.id, loc.name);
    }
    return map;
  }, [locationsQuery.data]);

  const searching = debouncedSearch.trim().length > 0;
  const found = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return staff;
    return staff.filter((person) =>
      [
        person.full_name,
        person.role_name,
        person.email,
        ...person.location_ids.map((id) => locationNames.get(id) ?? ""),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [staff, debouncedSearch, locationNames]);
  const rows = role ? found.filter((x) => x.role_code === role) : found;

  return (
    <>
      <LookupHero
        areas={areas}
        title="Find a staff member"
        hint="Search by name, role, or location."
        label="Search staff"
        placeholder="e.g. Sana, Provider, Islamabad G8 Complex…"
        value={search}
        onChange={(value) => {
          setSearch(value);
          setRole(null);
        }}
        numbers={[
          { label: "All staff", value: counts?.total ?? "—" },
          { label: "Active", value: counts?.active ?? "—" },
          { label: "Inactive", value: counts?.inactive ?? "—" },
        ]}
      />

      {staffQuery.isError ? (
        <Panel>
          <EmptyState
            title={searching ? "Couldn't search staff" : "Couldn't load staff"}
            text="This is a problem reaching the server, not an empty result. Try again."
          />
        </Panel>
      ) : staffQuery.isPending ? (
        <Panel flush title="Staff">
          <RowSkeleton count={5} variant="plain" />
        </Panel>
      ) : found.length === 0 ? (
        <Panel>
          <EmptyState
            icon={<Search size={22} strokeWidth={1.9} aria-hidden />}
            title={searching ? "No staff match" : "No staff yet"}
            text={
              searching
                ? "Try a different name, role, or location."
                : "People appear here once an administrator invites them."
            }
          />
        </Panel>
      ) : (
        <Split wide="table">
          <Panel
            flush
            title={searching ? "Results" : "Everyone"}
            count={found.length}
            aside={
              role ? (
                <button
                  type="button"
                  className="mc-picked"
                  onClick={() => setRole(null)}
                >
                  Showing {rows.length} of {found.length}
                  <X size={16} strokeWidth={1.9} aria-hidden />
                  <span className="sr-only">Show everyone</span>
                </button>
              ) : undefined
            }
          >
            <div className={`mc-dtable-wrap ${s.table}`}>
              <table className="mc-dtable">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Role</th>
                    <th>Location</th>
                    <th>Phone</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((x) => (
                    <tr key={x.id}>
                      <td>
                        <div className="mc-who">
                          <Face kind="staff" id={x.user_id} size={46} />
                          <div className="mc-who-text">
                            <span className={s.name}>
                              {x.full_name || x.email}
                            </span>
                            <span className="mc-who-sub">{x.email}</span>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span className="mc-badge mc-badge-info">
                          {x.role_name}
                        </span>
                      </td>
                      <td>
                        {x.location_ids
                          .map((id) => locationNames.get(id))
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </td>
                      <td>{x.phone || "—"}</td>
                      <td>
                        {x.is_active ? (
                          <span className="mc-badge mc-badge-stable">
                            Active
                          </span>
                        ) : (
                          <span className="mc-badge mc-badge-neutral">
                            Inactive
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
          <Side>
            <Panel
              title="By role"
              note={searching ? "Of the staff found" : "Of all staff"}
            >
              <ShareRows
                label="Staff by role"
                slices={roleShare(found)}
                picked={role}
                onPick={(key) => setRole(role === key ? null : key)}
              />
            </Panel>
            <Panel title="By location">
              <RankBars
                items={placeCounts(rows, (id) => locationNames.get(id) ?? null)}
              />
            </Panel>
          </Side>
        </Split>
      )}
    </>
  );
}
