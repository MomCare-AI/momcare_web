"use client";

import { useState } from "react";
import { PencilLine, ShieldCheck } from "lucide-react";

import { Card, Dot, Facts } from "../../components/blocks";
import { ErrorNote, InfoNote, btnPrimary, field } from "../../components/ui";
import { useUpdateProfile } from "../hooks";
import type { NgoProfile } from "../types";

const or = (v: string | null) => v || "Not given";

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
    <div className="ngo-split" data-even="true">
      <Card
        title={
          <>
            <Dot icon={ShieldCheck} tone="main" size={18} />
            Verified details
          </>
        }
      >
        <Facts
          items={[
            { label: "Name", value: profile.name },
            {
              label: "Registration number",
              value: or(profile.registration_number),
            },
            { label: "Status", value: profile.status_label },
            { label: "Badge", value: or(profile.badge) },
            { label: "Province", value: or(profile.province) },
            { label: "District", value: or(profile.district) },
          ]}
        />
        <p className="ngo-hint ngo-gaptop">
          These were checked by MomCare. To change them, contact the MomCare
          team.
        </p>
      </Card>

      <Card
        title={
          <>
            <Dot icon={PencilLine} tone="lime" size={18} />
            Contact details
          </>
        }
      >
        {editable ? (
          <form onSubmit={submit} className="ngo-form">
            {(
              [
                ["email", "Email", "email"],
                ["phone", "Phone", "tel"],
                ["website", "Website", "url"],
                ["address", "Address", "text"],
              ] as const
            ).map(([key, label, type]) => (
              <label key={key} className="ngo-field">
                {label}
                <input
                  id={`profile-${key}`}
                  type={type}
                  value={form[key]}
                  onChange={(e) => {
                    setSaved(false);
                    setForm({ ...form, [key]: e.target.value });
                  }}
                  className={field}
                />
              </label>
            ))}
            <div className="ngo-wide ngo-stackgap">
              <ErrorNote error={update.error} />
              {saved && <InfoNote>Contact details saved.</InfoNote>}
              <div className="ngo-actions">
                <button
                  type="submit"
                  disabled={changed.length === 0 || update.isPending}
                  className={btnPrimary}
                >
                  {update.isPending ? "Saving…" : "Save changes"}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <>
            <Facts
              items={[
                { label: "Email", value: or(profile.email) },
                { label: "Phone", value: or(profile.phone) },
                { label: "Website", value: or(profile.website) },
                { label: "Address", value: or(profile.address) },
              ]}
            />
            <p className="ngo-hint ngo-gaptop">
              Only an NGO administrator can change these.
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
