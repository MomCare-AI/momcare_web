"use client";

import { useState } from "react";
import {
  checkPersonName,
  checkPhone,
  keepName,
  keepPhone,
  useFieldChecks,
} from "@/shared/lib/validation";
import Image from "next/image";
import { AlertTriangle } from "lucide-react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import {
  useUpdateStaff,
  type StaffMember,
  type StaffUpdateInput,
} from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import s from "./manage.module.css";
import { Modal } from "@/shared/ui/Modal";
import { Select } from "@/shared/ui/Select";

const ROLES = [
  { code: "provider", label: "Doctor / Provider" },
  { code: "nurse", label: "Nurse" },
  { code: "care_manager", label: "Care manager" },
  { code: "hospital_admin", label: "Hospital admin" },
];

interface Props {
  open: boolean;
  onClose: () => void;
  member: StaffMember;
}

function splitName(fullName: string): { first: string; last: string } {
  const parts = fullName.trim().split(/\s+/);
  return { first: parts[0] ?? "", last: parts.slice(1).join(" ") };
}

/**
 * Identity/role/capacity — the admin-managed counterpart to
 * `StaffCredentialsPanel`'s self-reported qualifications, which stays a
 * separate edit surface (row-click to expand), not folded in here.
 *
 * "Patient Maximum Limit" is shown but disabled: `Staff.max_patients` exists
 * on the backend model (it already backs a real capacity check server-side)
 * but `StaffUpdateSerializer` doesn't accept it and no serializer returns
 * it — a concrete backend gap, not a fabricated field. Username is
 * deliberately absent: the backend `CLAUDE.md` states plainly that MomCare
 * collects no username by design ("a handle a rural mother never chose is a
 * worse identifier than the number she has had for years"), so this isn't
 * an oversight to "match the reference" on.
 */
export function EditStaffModal({ open, onClose, member }: Props) {
  const { first, last } = splitName(member.full_name);
  const [firstName, setFirstName] = useState(first);
  const [lastName, setLastName] = useState(last);
  const [phone, setPhone] = useState(member.phone ?? "");
  const [roleCode, setRoleCode] = useState(member.role_code);
  const [locations, setLocations] = useState<string[]>(member.location_ids);
  const [error, setError] = useState<string | null>(null);

  const checks = useFieldChecks(() => ({
    first: checkPersonName(firstName, "First name"),
    last: checkPersonName(lastName, "Last name", { required: false }),
    phone: checkPhone(phone),
  }));

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const split = splitName(member.full_name);
      setFirstName(split.first);
      setLastName(split.last);
      setPhone(member.phone ?? "");
      setRoleCode(member.role_code);
      setLocations(member.location_ids);
      setError(null);
      checks.reset();
    }
  }

  const locationsQuery = useLocations();
  const allLocations = locationsQuery.data?.results ?? [];
  const updateStaff = useUpdateStaff();
  const needsLocations = roleCode !== "hospital_admin";

  const toggleLocation = (id: string) => {
    setLocations((ls) =>
      ls.includes(id) ? ls.filter((l) => l !== id) : [...ls, id]
    );
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const problem = checks.validateAll();
    if (problem) {
      setError(problem);
      return;
    }

    const input: StaffUpdateInput = {
      first_name: firstName.trim() || undefined,
      last_name: lastName.trim(),
      phone: phone.trim(),
      role_code: roleCode,
      locations: needsLocations ? locations : [],
    };

    try {
      await updateStaff.mutateAsync({ staffId: member.id, input });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save this.");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit staff member"
      subtitle="Update staff details and permissions"
    >
      <form onSubmit={submit}>
        <div className={s.person}>
          {member.photo ? (
            <Image
              src={member.photo}
              alt=""
              width={72}
              height={72}
              style={{ borderRadius: "50%", objectFit: "cover" }}
            />
          ) : (
            <Face kind="staff" id={member.user_id} size={72} />
          )}
          <div>
            <b>{member.full_name || member.email}</b>
            <span>{member.role_name}</span>
          </div>
        </div>

        <h3 className={s.section}>Personal information</h3>
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="edit-staff-first">
              First name <span className="mc-req">*</span>
            </label>
            <input
              maxLength={60}
              id="edit-staff-first"
              className="mc-input"
              required
              value={firstName}
              onChange={(e) => setFirstName(keepName(e.target.value))}
              onBlur={() => checks.touch("first")}
            />
            {checks.error("first") && (
              <span className="mc-field-error" role="alert">
                {checks.error("first")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-staff-last">
              Last name
            </label>
            <input
              maxLength={60}
              id="edit-staff-last"
              className="mc-input"
              value={lastName}
              onChange={(e) => setLastName(keepName(e.target.value))}
              onBlur={() => checks.touch("last")}
            />
            {checks.error("last") && (
              <span className="mc-field-error" role="alert">
                {checks.error("last")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-staff-phone">
              Phone
            </label>
            <input
              maxLength={20}
              id="edit-staff-phone"
              className="mc-input"
              value={phone}
              onChange={(e) => setPhone(keepPhone(e.target.value))}
              placeholder="Optional"
              onBlur={() => checks.touch("phone")}
            />
            {checks.error("phone") && (
              <span className="mc-field-error" role="alert">
                {checks.error("phone")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-staff-email">
              Email (read-only)
            </label>
            <input
              id="edit-staff-email"
              className="mc-input"
              value={member.email}
              disabled
            />
          </div>
        </div>

        <h3 className={s.section}>Role and capacity</h3>
        <div className="mc-formgrid">
          <div>
            <label className="mc-label" htmlFor="edit-staff-role">
              Role <span className="mc-req">*</span>
            </label>
            <Select
              id="edit-staff-role"
              aria-label="Role"
              value={roleCode}
              onChange={setRoleCode}
              placeholder="Select role"
              options={ROLES.map((r) => ({ value: r.code, label: r.label }))}
            />
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-staff-capacity">
              Patient maximum limit
            </label>
            <input
              id="edit-staff-capacity"
              className="mc-input"
              value=""
              placeholder="Not yet available"
              disabled
            />
          </div>
        </div>
        <p className="mc-hint" style={{ marginTop: 6 }}>
          A limit for each person cannot be set here yet.
        </p>

        {needsLocations && (
          <div style={{ marginTop: 16 }}>
            <div className="mc-label">
              Locations <span className="mc-req">*</span>
            </div>
            {allLocations.length === 0 ? (
              <p className="mc-hint">No locations recorded yet.</p>
            ) : (
              <div className={s.checks}>
                {allLocations.map((loc) => (
                  <label key={loc.id}>
                    <input
                      type="checkbox"
                      checked={locations.includes(loc.id)}
                      onChange={() => toggleLocation(loc.id)}
                    />
                    {loc.name}
                  </label>
                ))}
              </div>
            )}
          </div>
        )}

        {error && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 16 }}>
            <AlertTriangle size={14} strokeWidth={2} aria-hidden />
            {error}
          </p>
        )}

        <div className="mc-modal-foot">
          <button
            type="button"
            className="mc-btn-ghost"
            onClick={onClose}
            disabled={updateStaff.isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="mc-btn"
            disabled={updateStaff.isPending}
          >
            {updateStaff.isPending ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
