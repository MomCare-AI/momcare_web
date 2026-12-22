"use client";

import { useMemo, useState } from "react";
import { MailWarning, Stethoscope, UserCheck, X } from "lucide-react";

import {
  useStaffList,
  type StaffMember,
} from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { SelectField } from "@/shared/ui/SelectField";

import {
  STAFF_SERIES,
  experienceBars,
  staffBars,
  staffState,
} from "../lib/trends";
import { CountRows } from "./CountRows";
import { ExportCsv } from "./ExportCsv";
import { NoFigures, Panel, PanelRow, Tile, Tiles } from "./Panel";
import s from "./reports.module.css";

const ICON = { size: 21, strokeWidth: 1.9 } as const;

const STATE: Record<
  ReturnType<typeof staffState>,
  { label: string; badge: string }
> = {
  active: { label: "Active", badge: "mc-badge-stable" },
  pending: { label: "Not activated yet", badge: "mc-badge-info" },
  inactive: { label: "Inactive", badge: "mc-badge-neutral" },
};

/** The team in numbers: roles, who can sign in, experience, and everybody by name. */
export function CareTeamReport({
  isHospitalAdmin,
  branches,
}: {
  isHospitalAdmin: boolean;
  branches: { id: string; name: string }[];
}) {
  const staffQuery = useStaffList();
  const [branch, setBranch] = useState("");
  const [role, setRole] = useState<string | null>(null);

  const everyone = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const staff = useMemo(
    () =>
      branch
        ? everyone.filter((m) => m.location_ids?.includes(branch))
        : everyone,
    [everyone, branch]
  );
  const activeStaff = staff.filter(
    (m) => m.is_active && m.is_user_active
  ).length;
  // "Invited" no longer exists as its own state — an account is created
  // directly and just hasn't set a password yet.
  const pendingActivation = staff.filter(
    (m) => m.is_active && !m.has_activated
  ).length;
  const bars = useMemo(() => staffBars(staff), [staff]);
  const roster = role ? staff.filter((m) => m.role_code === role) : staff;
  const roleName = bars.find((b) => b.key === role)?.label;

  // A failed load is not a team of nobody (11 Dec 2026).
  if (staffQuery.isError) {
    return (
      <Panel title="Care team">
        <EmptyState
          title="The care team could not be loaded"
          text="This is a problem reaching the server, not a count of zero. Refresh to try again."
        />
      </Panel>
    );
  }

  if (staffQuery.isPending) {
    return (
      <Panel title="Care team">
        <Loader kind="report" label="Counting the care team" />
      </Panel>
    );
  }

  return (
    <>
      <ExportCsv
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
      <Tiles>
        <Tile
          filled
          icon={<Stethoscope {...ICON} />}
          label="Total staff"
          note="On the clinical team"
          value={staff.length}
        />
        <Tile
          icon={<UserCheck {...ICON} />}
          tone="green"
          label="Active"
          note={`${staff.length - activeStaff} inactive`}
          value={activeStaff}
        />
        {isHospitalAdmin && (
          <Tile
            icon={<MailWarning {...ICON} />}
            tone="lime"
            label="Pending activation"
            note="Haven’t set a password yet"
            value={pendingActivation}
          />
        )}
      </Tiles>

      <PanelRow>
        <Panel
          title="Staff by role"
          controls={
            branches.length > 1 && (
              <SelectField
                className={`mc-input ${s.pick}`}
                aria-label="Branch"
                value={branch}
                onChange={(e) => {
                  setBranch(e.target.value);
                  setRole(null);
                }}
              >
                <option value="">All branches</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </SelectField>
            )
          }
        >
          {staff.length === 0 ? (
            <NoFigures>
              {branch
                ? "Nobody works at this branch yet."
                : "No staff added yet."}
            </NoFigures>
          ) : (
            <CountRows
              label="Staff by role"
              rows={bars}
              series={STAFF_SERIES}
              picked={role}
              onPick={(key) => setRole(key === role ? null : key)}
            />
          )}
        </Panel>
        <Panel title="Years of experience" note="Years in practice">
          {staff.length === 0 ? (
            <NoFigures>Nobody to count.</NoFigures>
          ) : (
            <CountRows
              label="Staff by years of experience"
              rows={experienceBars(staff)}
              series={[{ key: "known", label: "People", tone: "main" }]}
            />
          )}
        </Panel>
      </PanelRow>

      <Panel
        title="Roster"
        note="Patients per person are not shown: the server only knows a care team one pregnancy at a time."
        flush
        controls={
          role && (
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setRole(null)}
            >
              {roleName} only
              <X size={15} strokeWidth={2} aria-hidden />
            </button>
          )
        }
      >
        {roster.length === 0 ? (
          <EmptyState
            icon={<Stethoscope size={20} strokeWidth={1.9} aria-hidden />}
            title={role || branch ? "Nobody here" : "No staff yet"}
            text={
              role || branch
                ? "Nobody matches this role and branch."
                : "Invite doctors, nurses and care managers from System Governance."
            }
          />
        ) : (
          <Roster staff={roster} />
        )}
      </Panel>
    </>
  );
}

function Roster({ staff }: { staff: StaffMember[] }) {
  return (
    <div className="mc-dtable-wrap">
      <table className="mc-dtable" aria-label="Care team">
        <thead>
          <tr>
            <th>Name</th>
            <th>Role</th>
            <th>Specialty</th>
            <th>Experience</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {staff.map((m) => {
            const state = STATE[staffState(m)];
            return (
              <tr key={m.id}>
                <td>
                  <div className="mc-who">
                    <Face kind="staff" id={m.user_id} size={42} />
                    <div className="mc-who-text">
                      <span className="mc-dtable-primary">
                        {m.full_name || m.email}
                      </span>
                      <span className="mc-who-sub">{m.employee_id}</span>
                    </div>
                  </div>
                </td>
                <td>{m.role_name}</td>
                <td>{m.specialty || "—"}</td>
                <td>
                  {m.years_of_experience !== null
                    ? `${m.years_of_experience} yr${m.years_of_experience === 1 ? "" : "s"}`
                    : "Not given"}
                </td>
                <td>
                  <span className={`mc-badge ${state.badge}`}>
                    {state.label}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
