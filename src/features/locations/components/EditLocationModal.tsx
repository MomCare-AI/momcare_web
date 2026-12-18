"use client";

import { useState } from "react";
import {
  checkAddressLine,
  checkEmail,
  checkOrgName,
  checkPhone,
  checkPlace,
  checkPostalCode,
  keepPhone,
  keepPlace,
  useFieldChecks,
} from "@/shared/lib/validation";
import { AlertCircle, MapPin, Save } from "lucide-react";

import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Modal } from "@/shared/ui/Modal";
import { TimeZoneSelect } from "@/shared/ui/TimeZoneSelect";
import { useUpdateLocation } from "../hooks/useLocations";
import type { Location, LocationUpdateInput } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

// Any hospital-side clinical role may be named location_manager — matches
// the backend's own _MANAGER_ROLE_CODES in core/locations/api/serializers.py.
const MANAGER_ROLE_CODES = new Set([
  "hospital_admin",
  "provider",
  "nurse",
  "care_manager",
]);

interface Props {
  open: boolean;
  onClose: () => void;
  location: Location;
}

/** Same field set as `CreateLocationModal`, pre-filled — a popup, matching
 *  the reference platform's own "Edit Location" and the pattern already
 *  used for Staff/Clinical Tags, not the old row-expand form. */
export function EditLocationModal({ open, onClose, location }: Props) {
  const staffQuery = useStaffList();
  const updateLocation = useUpdateLocation();
  const managers = (staffQuery.data ?? []).filter((m) =>
    MANAGER_ROLE_CODES.has(m.role_code)
  );

  const toForm = (): LocationUpdateInput => ({
    name: location.name,
    location_manager: location.location_manager ?? "",
    phone: location.phone,
    email: location.email,
    address_line1: location.address_line1,
    address_line2: location.address_line2,
    city: location.city,
    state: location.state,
    postal_code: location.postal_code,
    country: location.country,
    timezone: location.timezone,
  });

  const [form, setForm] = useState<LocationUpdateInput>(toForm());
  const [error, setError] = useState<string | null>(null);

  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      setForm(toForm());
      setError(null);
    }
  }

  const checks = useFieldChecks(() => ({
    name: checkOrgName(form.name ?? "", "Location name"),
    addr1: checkAddressLine(form.address_line1 ?? "", "Address line 1", {
      required: false,
    }),
    addr2: checkAddressLine(form.address_line2 ?? "", "Address line 2", {
      required: false,
    }),
    phone: checkPhone(form.phone ?? ""),
    email: checkEmail(form.email ?? "", "Email", { required: false }),
    country: checkPlace(form.country ?? "", "Country", { required: false }),
    state: checkPlace(form.state ?? "", "State / province", {
      required: false,
    }),
    city: checkPlace(form.city ?? "", "City", { required: false }),
    postal: form.postal_code ? checkPostalCode(form.postal_code) : null,
  }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const problem = checks.validateAll();
    if (problem) {
      setError(problem);
      return;
    }
    // location_manager rejects "" outright ("This field may not be null.")
    // — it must be omitted to leave the existing manager alone, never sent
    // as an empty string. Only include it when an actual person is selected.
    const { location_manager, ...rest } = form;
    const input = location_manager ? { ...rest, location_manager } : rest;
    try {
      await updateLocation.mutateAsync({ locationId: location.id, input });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save this location."
      );
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Edit Location"
      subtitle="Update this location's details"
      icon={<MapPin size={17} strokeWidth={2} aria-hidden />}
      tinted
    >
      <form onSubmit={submit}>
        <div className="mc-formgrid" style={{ gap: 12, marginBottom: 0 }}>
          <div>
            <label className="mc-label" htmlFor="edit-loc-name">
              Location name <span className="mc-req">*</span>
            </label>
            <input
              maxLength={120}
              id="edit-loc-name"
              className="mc-input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              onBlur={() => checks.touch("name")}
            />
            {checks.error("name") && (
              <span className="mc-field-error" role="alert">
                {checks.error("name")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-manager">
              Location manager <span className="mc-req">*</span>
            </label>
            <SelectField
              id="edit-loc-manager"
              className="mc-input"
              value={form.location_manager}
              onChange={(e) =>
                setForm({ ...form, location_manager: e.target.value })
              }
            >
              <option value="">Not assigned</option>
              {managers.map((m) => (
                <option key={m.id} value={m.user_id}>
                  {m.full_name || m.email} · {m.role_name}
                </option>
              ))}
            </SelectField>
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-addr1">
              Address line 1
            </label>
            <input
              maxLength={255}
              id="edit-loc-addr1"
              className="mc-input"
              value={form.address_line1}
              onChange={(e) =>
                setForm({ ...form, address_line1: e.target.value })
              }
              onBlur={() => checks.touch("addr1")}
            />
            {checks.error("addr1") && (
              <span className="mc-field-error" role="alert">
                {checks.error("addr1")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-addr2">
              Address line 2
            </label>
            <input
              maxLength={255}
              id="edit-loc-addr2"
              className="mc-input"
              value={form.address_line2}
              onChange={(e) =>
                setForm({ ...form, address_line2: e.target.value })
              }
              onBlur={() => checks.touch("addr2")}
            />
            {checks.error("addr2") && (
              <span className="mc-field-error" role="alert">
                {checks.error("addr2")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-phone">
              Phone
            </label>
            <input
              maxLength={20}
              id="edit-loc-phone"
              className="mc-input"
              value={form.phone}
              onChange={(e) =>
                setForm({ ...form, phone: keepPhone(e.target.value) })
              }
              onBlur={() => checks.touch("phone")}
            />
            {checks.error("phone") && (
              <span className="mc-field-error" role="alert">
                {checks.error("phone")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-email">
              Email
            </label>
            <input
              id="edit-loc-email"
              className="mc-input"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              onBlur={() => checks.touch("email")}
            />
            {checks.error("email") && (
              <span className="mc-field-error" role="alert">
                {checks.error("email")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-country">
              Country
            </label>
            <input
              maxLength={100}
              id="edit-loc-country"
              className="mc-input"
              value={form.country}
              onChange={(e) =>
                setForm({ ...form, country: keepPlace(e.target.value) })
              }
              onBlur={() => checks.touch("country")}
            />
            {checks.error("country") && (
              <span className="mc-field-error" role="alert">
                {checks.error("country")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-state">
              State / province
            </label>
            <input
              maxLength={120}
              id="edit-loc-state"
              className="mc-input"
              value={form.state}
              onChange={(e) =>
                setForm({ ...form, state: keepPlace(e.target.value) })
              }
              onBlur={() => checks.touch("state")}
            />
            {checks.error("state") && (
              <span className="mc-field-error" role="alert">
                {checks.error("state")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-city">
              City
            </label>
            <input
              maxLength={120}
              id="edit-loc-city"
              className="mc-input"
              value={form.city}
              onChange={(e) =>
                setForm({ ...form, city: keepPlace(e.target.value) })
              }
              onBlur={() => checks.touch("city")}
            />
            {checks.error("city") && (
              <span className="mc-field-error" role="alert">
                {checks.error("city")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-postal">
              Postal code
            </label>
            <input
              maxLength={20}
              id="edit-loc-postal"
              className="mc-input"
              value={form.postal_code}
              onChange={(e) =>
                setForm({ ...form, postal_code: e.target.value })
              }
              onBlur={() => checks.touch("postal")}
            />
            {checks.error("postal") && (
              <span className="mc-field-error" role="alert">
                {checks.error("postal")}
              </span>
            )}
          </div>
          <div>
            <label className="mc-label" htmlFor="edit-loc-timezone">
              Timezone
            </label>
            <TimeZoneSelect
              id="edit-loc-timezone"
              value={form.timezone ?? ""}
              onChange={(zone) => setForm({ ...form, timezone: zone })}
            />
          </div>
        </div>

        {error && (
          <p className="mc-alert mc-alert-error" style={{ marginTop: 16 }}>
            <AlertCircle size={15} strokeWidth={2} aria-hidden />
            {error}
          </p>
        )}

        <div
          className="mc-modal-actions"
          style={{
            background: "var(--c-ground)",
            margin: "20px -20px -20px",
            padding: "14px 20px",
            borderTop: "1px solid var(--c-border-soft)",
            alignItems: "center",
          }}
        >
          <button
            type="button"
            className="mc-btn-ghost"
            style={{ marginLeft: "auto" }}
            onClick={onClose}
            disabled={updateLocation.isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="mc-btn"
            disabled={updateLocation.isPending}
          >
            <Save size={15} strokeWidth={2} aria-hidden />
            {updateLocation.isPending ? "Saving…" : "Save Changes"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
