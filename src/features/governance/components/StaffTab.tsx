"use client";

import { Fragment, useEffect, useMemo, useState } from "react";
import {
  checkEmail,
  checkPersonName,
  checkPhone,
  keepName,
  keepPhone,
  useFieldChecks,
} from "@/shared/lib/validation";
import { AnimatePresence, motion } from "motion/react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ClipboardList,
  HeartPulse,
  ShieldCheck,
  Stethoscope,
  UserPlus,
  UserRound,
} from "lucide-react";
import { usePortal } from "@/app/(portal)/dashboard/portal";
import { SessionExpiredError } from "@/core/api/authFetch";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { SortableHeader, type SortDirection } from "@/shared/ui/SortableHeader";
import {
  useCreateStaff,
  useStaffList,
  type CreateStaffInput,
  type StaffMember,
} from "@/features/staff/hooks/useStaff";
import { StaffCredentialsPanel } from "@/features/staff/components/StaffCredentialsPanel";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { Panel } from "@/features/reports/components/Panel";
import { Face } from "@/shared/faces/Face";
import { SearchBox } from "./SearchBox";
import { StaffActionMenu } from "./StaffActionMenu";
import { SelectField } from "@/shared/ui/SelectField";
import s from "./manage.module.css";

const ROLES = [
  { code: "provider", label: "Doctor / Provider" },
  { code: "nurse", label: "Nurse" },
  { code: "care_manager", label: "Care manager" },
  { code: "hospital_admin", label: "Hospital admin" },
];

const EMPTY_FORM: CreateStaffInput = {
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  role_code: "provider",
  locations: [],
};

interface Props {
  /** Set once, from the URL a citation link arrives with (`?staff=<id>`) —
   *  expands that person's row and scrolls it into view on first load. */
  initialHighlightId?: string | null;
}

export function StaffTab({ initialHighlightId = null }: Props) {
  const { isHospitalAdmin, user, refresh } = usePortal();
  const router = useRouter();

  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<CreateStaffInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [inviteWarning, setInviteWarning] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(
    initialHighlightId
  );
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [sort, setSort] = useState<{
    key: "name" | "role";
    dir: SortDirection;
  }>({ key: "name", dir: "asc" });

  const staffQuery = useStaffList();
  const locationsQuery = useLocations();
  const createStaff = useCreateStaff();

  const staff = useMemo(() => staffQuery.data ?? [], [staffQuery.data]);
  const locations = locationsQuery.data?.results ?? [];
  const submitting = createStaff.isPending;
  const needsLocations = form.role_code !== "hospital_admin";

  const roleOptions = useMemo(
    () =>
      Array.from(new Set(staff.map((m) => m.role_name)))
        .filter(Boolean)
        .sort(),
    [staff]
  );

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    let filtered = staff;
    if (roleFilter)
      filtered = filtered.filter((m) => m.role_name === roleFilter);
    if (q) {
      filtered = filtered.filter((m) =>
        [m.full_name, m.email, m.phone, m.employee_id]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q)
      );
    }
    const dir = sort.dir === "desc" ? -1 : 1;
    return [...filtered].sort((a, b) => {
      if (sort.key === "role") {
        return a.role_name.localeCompare(b.role_name) * dir;
      }
      return (
        (a.full_name || a.email).localeCompare(b.full_name || b.email) * dir
      );
    });
  }, [staff, search, roleFilter, sort]);

  const toggleSort = (key: "name" | "role") => {
    setSort((s) =>
      s.key !== key
        ? { key, dir: "asc" }
        : { key, dir: s.dir === "asc" ? "desc" : "asc" }
    );
  };

  // A failed request must not render as "no staff yet" — an empty team and a
  // broken server look identical to the user otherwise, which is a bad failure
  // mode in clinical software.
  const loadFailed = staffQuery.isError;
  const error =
    staffQuery.error && !(staffQuery.error instanceof SessionExpiredError)
      ? staffQuery.error instanceof Error
        ? staffQuery.error.message
        : "Could not load your team."
      : null;

  useEffect(() => {
    if (staffQuery.error instanceof SessionExpiredError)
      router.replace("/login?expired=1");
  }, [staffQuery.error, router]);

  // The shell shows the staff count, so it refetches once the team is known.
  useEffect(() => {
    if (!staffQuery.isPending) refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [staff.length]);

  // Scroll a citation-linked row into view once the table has actually
  // rendered — nothing to scroll to while the skeleton is still showing.
  useEffect(() => {
    if (!initialHighlightId || staffQuery.isPending) return;
    document
      .getElementById(`staff-row-${initialHighlightId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
    // Only on the row becoming available — not on every re-render.
  }, [initialHighlightId, staffQuery.isPending]);

  /** The names of the places somebody works at; an administrator covers them all. */
  const placesOf = (m: StaffMember) =>
    m.location_ids
      .map((id) => locations.find((l) => l.id === id)?.name)
      .filter(Boolean)
      .join(", ") ||
    (m.role_code === "hospital_admin" ? "Whole hospital" : "—");

  const toggleLocation = (id: string) => {
    setForm((f) => ({
      ...f,
      locations: f.locations.includes(id)
        ? f.locations.filter((l) => l !== id)
        : [...f.locations, id],
    }));
  };

  const checks = useFieldChecks(() => ({
    email: checkEmail(form.email, "Email address"),
    first_name: checkPersonName(form.first_name ?? "", "First name", {
      required: false,
    }),
    last_name: checkPersonName(form.last_name ?? "", "Last name", {
      required: false,
    }),
    phone: checkPhone(form.phone ?? ""),
  }));

  const submitCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const problem = checks.validateAll();
    if (problem) {
      setFormError(problem);
      return;
    }
    try {
      const created = await createStaff.mutateAsync({
        ...form,
        locations: needsLocations ? form.locations : [],
      });
      setInviteWarning(
        created.email_sent === false
          ? `${created.full_name || created.email} was added, but the invitation email could not be sent. Use "Resend invitation" in their row's menu.`
          : null
      );
      setForm(EMPTY_FORM);
      checks.reset();
      setShowForm(false);
    } catch (err) {
      if (err instanceof SessionExpiredError) {
        router.replace("/login?expired=1");
        return;
      }
      setFormError(
        err instanceof Error ? err.message : "Could not reach the server."
      );
    }
  };

  if (staffQuery.isPending) return <Loader label="Loading the team" />;

  return (
    <>
      {error && (
        <p className="mc-alert mc-alert-error">
          <AlertCircle size={16} strokeWidth={1.9} aria-hidden />
          {error}
        </p>
      )}
      {inviteWarning && (
        <p role="alert" className="mc-alert mc-alert-notice">
          <AlertCircle size={16} strokeWidth={1.9} aria-hidden />
          {inviteWarning}
        </p>
      )}

      {isHospitalAdmin && (
        <Modal
          open={showForm}
          onClose={() => setShowForm(false)}
          title="Onboard staff"
          subtitle="Their account is created right away — a one-time link to set their own password is emailed to them"
          icon={<UserPlus size={17} strokeWidth={2} aria-hidden />}
          tinted
        >
          <form onSubmit={submitCreate}>
            <div className="mc-formgrid" style={{ gap: 12, marginBottom: 0 }}>
              <div>
                <label className="mc-label" htmlFor="staff-email">
                  Email address <span className="mc-req">*</span>
                </label>
                <input
                  id="staff-email"
                  className="mc-input"
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      email: e.target.value.replace(/\s/g, ""),
                    })
                  }
                  placeholder="doctor@yourhospital.pk"
                  onBlur={() => checks.touch("email")}
                />
                {checks.error("email") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("email")}
                  </span>
                )}
              </div>
              <div>
                <label className="mc-label" htmlFor="staff-role">
                  Role <span className="mc-req">*</span>
                </label>
                <SelectField
                  id="staff-role"
                  className="mc-input"
                  value={form.role_code}
                  onChange={(e) =>
                    setForm({ ...form, role_code: e.target.value })
                  }
                >
                  {ROLES.map((r) => (
                    <option key={r.code} value={r.code}>
                      {r.label}
                    </option>
                  ))}
                </SelectField>
              </div>
              <div>
                <label className="mc-label" htmlFor="staff-first">
                  First name
                </label>
                <input
                  maxLength={60}
                  id="staff-first"
                  className="mc-input"
                  value={form.first_name}
                  onChange={(e) =>
                    setForm({ ...form, first_name: keepName(e.target.value) })
                  }
                  placeholder="Optional"
                  onBlur={() => checks.touch("first_name")}
                />
                {checks.error("first_name") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("first_name")}
                  </span>
                )}
              </div>
              <div>
                <label className="mc-label" htmlFor="staff-last">
                  Last name
                </label>
                <input
                  maxLength={60}
                  id="staff-last"
                  className="mc-input"
                  value={form.last_name}
                  onChange={(e) =>
                    setForm({ ...form, last_name: keepName(e.target.value) })
                  }
                  placeholder="Optional"
                  onBlur={() => checks.touch("last_name")}
                />
                {checks.error("last_name") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("last_name")}
                  </span>
                )}
              </div>
              <div>
                <label className="mc-label" htmlFor="staff-phone">
                  Phone
                </label>
                <input
                  maxLength={20}
                  id="staff-phone"
                  className="mc-input"
                  value={form.phone}
                  onChange={(e) =>
                    setForm({ ...form, phone: keepPhone(e.target.value) })
                  }
                  placeholder="Optional"
                  onBlur={() => checks.touch("phone")}
                />
                {checks.error("phone") && (
                  <span className="mc-field-error" role="alert">
                    {checks.error("phone")}
                  </span>
                )}
              </div>
            </div>

            {needsLocations && (
              <div style={{ marginTop: 14 }}>
                <div className="mc-label">
                  Locations <span className="mc-req">*</span>
                </div>
                {locations.length === 0 ? (
                  <p className="mc-hint">
                    No locations recorded yet — add one under System Governance
                    &rarr; Locations first.
                  </p>
                ) : (
                  <div className={s.checks}>
                    {locations.map((loc) => (
                      <label key={loc.id}>
                        <input
                          type="checkbox"
                          checked={form.locations.includes(loc.id)}
                          onChange={() => toggleLocation(loc.id)}
                        />
                        {loc.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            )}

            {formError && (
              <p className="mc-alert mc-alert-error" style={{ marginTop: 12 }}>
                <AlertCircle size={16} strokeWidth={1.9} aria-hidden />
                {formError}
              </p>
            )}

            <div className="mc-modal-foot">
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => setShowForm(false)}
                disabled={submitting}
              >
                Cancel
              </button>
              <button type="submit" className="mc-btn" disabled={submitting}>
                <UserPlus size={16} strokeWidth={1.9} aria-hidden />
                {submitting ? "Onboarding…" : "Onboard staff"}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {loadFailed ? (
        <Panel title="Staff">
          <EmptyState
            icon={<AlertCircle size={20} strokeWidth={1.9} aria-hidden />}
            title="Couldn't load your team"
            text="This is a problem reaching the server, not an empty team — your staff records are unaffected."
            actions={
              <button className="mc-btn" onClick={() => staffQuery.refetch()}>
                Try again
              </button>
            }
          />
        </Panel>
      ) : staff.length === 0 ? (
        <Panel title="Staff">
          <EmptyState
            icon={<Stethoscope size={20} strokeWidth={1.9} aria-hidden />}
            title="No doctors yet"
            text={
              isHospitalAdmin
                ? "Your clinical team hasn't been added yet. Add doctors and staff to start managing your hospital."
                : "No team members have been added yet."
            }
            actions={
              isHospitalAdmin && (
                <button className="mc-btn" onClick={() => setShowForm(true)}>
                  <UserPlus size={16} strokeWidth={1.9} aria-hidden />
                  Onboard staff
                </button>
              )
            }
          />
        </Panel>
      ) : (
        <Panel
          title="Staff"
          note={`${rows.length} of ${staff.length} shown. Open a person for their credentials.`}
          flush
          controls={
            <>
              <SearchBox
                value={search}
                onChange={setSearch}
                placeholder="Name, email or phone…"
                label="Search staff"
              />
              <SelectField
                className={`mc-input ${s.pick}`}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                aria-label="Filter by role"
              >
                <option value="">All Roles</option>
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </SelectField>
              {isHospitalAdmin && (
                <button className="mc-btn" onClick={() => setShowForm(true)}>
                  <UserPlus size={16} strokeWidth={1.9} aria-hidden />
                  Onboard staff
                </button>
              )}
            </>
          }
        >
          {rows.length === 0 ? (
            <EmptyState
              icon={<Stethoscope size={20} strokeWidth={1.9} aria-hidden />}
              title="Nobody matches"
              text="Try a different search term or role."
            />
          ) : (
            <div className="mc-dtable-wrap">
              <table className={`mc-dtable ${s.staffTable}`} aria-label="Staff">
                <thead>
                  <tr>
                    <SortableHeader
                      label="Staff Member"
                      direction={sort.key === "name" ? sort.dir : null}
                      onClick={() => toggleSort("name")}
                    />
                    <SortableHeader
                      label="Role"
                      direction={sort.key === "role" ? sort.dir : null}
                      onClick={() => toggleSort("role")}
                    />
                    <th>Contact</th>
                    <th>Works at</th>
                    <th>Status</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <StaffRow
                      key={m.id}
                      member={m}
                      places={placesOf(m)}
                      isSelf={m.id === user.staff_id}
                      isHospitalAdmin={isHospitalAdmin}
                      expanded={expandedId === m.id}
                      onToggleExpand={() =>
                        setExpandedId(expandedId === m.id ? null : m.id)
                      }
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
    </>
  );
}

const ROLE_ICONS: Record<string, typeof Stethoscope> = {
  provider: Stethoscope,
  nurse: HeartPulse,
  care_manager: ClipboardList,
  hospital_admin: ShieldCheck,
};

function StaffRow({
  member: m,
  places,
  isSelf,
  isHospitalAdmin,
  expanded,
  onToggleExpand,
}: {
  member: StaffMember;
  /** Where they work, in words. */
  places: string;
  isSelf: boolean;
  isHospitalAdmin: boolean;
  expanded: boolean;
  onToggleExpand: () => void;
}) {
  const RoleIcon = ROLE_ICONS[m.role_code] ?? UserRound;
  return (
    <Fragment>
      <tr
        id={`staff-row-${m.id}`}
        className="mc-dtable-row"
        aria-expanded={expanded}
        tabIndex={0}
        onClick={onToggleExpand}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggleExpand();
          }
        }}
      >
        <td>
          <div className="mc-who">
            <Face kind="staff" id={m.user_id} size={46} />
            <div className="mc-who-text">
              <span className="mc-dtable-primary">
                {m.full_name || m.email}
                {isSelf && (
                  <span
                    className="mc-badge mc-badge-info"
                    style={{ marginLeft: 8 }}
                  >
                    You
                  </span>
                )}
              </span>
              <span className="mc-who-sub">
                {m.employee_id}
                {m.specialty && ` · ${m.specialty}`}
              </span>
            </div>
          </div>
        </td>
        <td>
          <span className={s.role}>
            <RoleIcon size={17} strokeWidth={1.9} aria-hidden />
            {m.role_name}
          </span>
        </td>
        <td>
          <span className={s.contact}>
            <span>{m.email}</span>
            <span>{m.phone || "No phone on file"}</span>
          </span>
        </td>
        <td>{places}</td>
        <td>
          {!m.is_active ? (
            <span className="mc-badge mc-badge-neutral">Deactivated</span>
          ) : !m.has_activated ? (
            <span className="mc-badge mc-badge-neutral">
              Pending activation
            </span>
          ) : (
            <span className="mc-badge mc-badge-info">Active</span>
          )}
        </td>
        <td>
          <StaffActionMenu member={m} />
        </td>
      </tr>
      <AnimatePresence initial={false}>
        {expanded && (
          <tr className="mc-dtable-detail">
            <td colSpan={6}>
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className={s.detail}
              >
                <div className="mc-dtable-detail-inner">
                  <StaffCredentialsPanel
                    member={m}
                    canEdit={isHospitalAdmin || isSelf}
                  />
                </div>
              </motion.div>
            </td>
          </tr>
        )}
      </AnimatePresence>
    </Fragment>
  );
}
