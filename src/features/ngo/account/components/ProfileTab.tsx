"use client";

import { useState } from "react";

import {
  ErrorNote,
  InfoNote,
  Panel,
  btnPrimary,
  field,
} from "../../components/ui";
import { useUpdateProfile } from "../hooks";
import type { NgoProfile } from "../types";

function Row({ k, v }: { k: string; v: string | null }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {k}
      </dt>
      <dd className="mt-1 text-sm text-slate-900">{v || "—"}</dd>
    </div>
  );
}

/**
 * The NGO's card. Name, registration and status were checked by MomCare, so
 * they are shown but not editable; an admin may change the contact details.
 */
export function ProfileTab({
  profile,
  editable,
}: {
  profile: NgoProfile;
  editable: boolean;
}) {
  const update = useUpdateProfile();
  const [form, setForm] = useState({
    email: profile.email,
    phone: profile.phone,
    website: profile.website,
    address: profile.address,
  });
  const [saved, setSaved] = useState(false);

  const changed = (Object.keys(form) as (keyof typeof form)[]).filter(
    (k) => form[k].trim() !== (profile[k] ?? "")
  );

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    // Only what changed goes up, so an untouched field is never rewritten.
    const edit = Object.fromEntries(changed.map((k) => [k, form[k].trim()]));
    update.mutate(edit, { onSuccess: () => setSaved(true) });
  };

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <Panel title="Verified details">
        <dl className="grid grid-cols-2 gap-4">
          <Row k="Name" v={profile.name} />
          <Row k="Registration number" v={profile.registration_number} />
          <Row k="Status" v={profile.status_label} />
          <Row k="Badge" v={profile.badge} />
          <Row k="Province" v={profile.province} />
          <Row k="District" v={profile.district} />
        </dl>
        <p className="mt-4 text-xs text-slate-500">
          These were checked by MomCare. To change them, contact the MomCare
          team.
        </p>
      </Panel>

      <Panel title="Contact details">
        {editable ? (
          <form onSubmit={submit} className="space-y-3">
            {(
              [
                ["email", "Email", "email"],
                ["phone", "Phone", "tel"],
                ["website", "Website", "url"],
                ["address", "Address", "text"],
              ] as const
            ).map(([key, label, type]) => (
              <div key={key}>
                <label
                  htmlFor={`profile-${key}`}
                  className="text-sm font-medium text-slate-700"
                >
                  {label}
                </label>
                <input
                  id={`profile-${key}`}
                  type={type}
                  value={form[key]}
                  onChange={(e) => {
                    setSaved(false);
                    setForm({ ...form, [key]: e.target.value });
                  }}
                  className={`${field} mt-1`}
                />
              </div>
            ))}
            <ErrorNote error={update.error} />
            {saved && <InfoNote>Contact details saved.</InfoNote>}
            <button
              type="submit"
              disabled={changed.length === 0 || update.isPending}
              className={btnPrimary}
            >
              {update.isPending ? "Saving…" : "Save changes"}
            </button>
          </form>
        ) : (
          <dl className="grid grid-cols-2 gap-4">
            <Row k="Email" v={profile.email} />
            <Row k="Phone" v={profile.phone} />
            <Row k="Website" v={profile.website} />
            <Row k="Address" v={profile.address} />
          </dl>
        )}
        {!editable && (
          <p className="mt-4 text-xs text-slate-500">
            Only an NGO administrator can change these.
          </p>
        )}
      </Panel>
    </div>
  );
}
