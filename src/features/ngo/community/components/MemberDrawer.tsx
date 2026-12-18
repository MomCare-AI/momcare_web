"use client";

import { useState } from "react";

import { AdminAreaPicker } from "@/features/geo/components/AdminAreaPicker";
import { useNgoMembers } from "../../account/hooks";
import { Drawer } from "../../components/Drawer";
import {
  ErrorNote,
  InfoNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "../../components/ui";
import {
  CONSENT_TEXT_VERSION,
  METHOD_LABEL,
  PURPOSE_LABEL,
  memberName,
} from "../constants";
import { useCommunityMember, useMemberMutations } from "../hooks";
import type {
  ConsentPurpose,
  ConsentStatus,
  MemberDetail,
  MemberEdit,
} from "../types";
import { todayInput } from "@/shared/lib/inputDates";
import { SelectField } from "@/shared/ui/SelectField";

const CONSENT_TONE: Record<ConsentStatus, "green" | "red" | "slate"> = {
  granted: "green",
  withdrawn: "red",
  not_asked: "slate",
};
const CONSENT_TEXT: Record<ConsentStatus, string> = {
  granted: "Agreed",
  withdrawn: "Withdrawn",
  not_asked: "Not asked",
};

interface Form {
  name: string;
  phone: string;
  village: string;
  age_years: string;
  date_of_birth: string;
  expected_delivery_month: string;
  admin1: number | null;
  admin2: number | null;
}

function toForm(m: MemberDetail): Form {
  return {
    name: m.name,
    phone: m.phone,
    village: m.area.village,
    age_years: m.age_years?.toString() ?? "",
    date_of_birth: m.date_of_birth ?? "",
    expected_delivery_month: m.expected_delivery_month ?? "",
    admin1: m.area.admin1?.id ?? null,
    admin2: m.area.admin2?.id ?? null,
  };
}

function toEdit(f: Form, country: string): MemberEdit {
  return {
    name: f.name.trim(),
    phone: f.phone.trim(),
    village: f.village.trim(),
    age_years: f.age_years.trim() ? Number(f.age_years) : null,
    date_of_birth: f.date_of_birth || null,
    expected_delivery_month: f.expected_delivery_month || null,
    country_code: country,
    admin1: f.admin1,
    admin2: f.admin2,
  };
}

function Detail({ member }: { member: MemberDetail }) {
  const team = useNgoMembers();
  const { update, assign, consent } = useMemberMutations();
  const [form, setForm] = useState<Form | null>(null);
  const [change, setChange] = useState<{
    purpose: ConsentPurpose;
    status: "granted" | "withdrawn";
    method: "verbal" | "signed" | "thumbprint";
    confirmed: boolean;
  } | null>(null);
  const gone = member.deidentified;

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    update.mutate(
      {
        id: member.id,
        edit: toEdit(form, member.area.country_code),
        base: member.updated_at,
      },
      { onSuccess: () => setForm(null) }
    );
  };

  const saveConsent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!change) return;
    consent.mutate(
      {
        id: member.id,
        purpose: change.purpose,
        status: change.status,
        method: change.method,
        text_version: CONSENT_TEXT_VERSION,
      },
      { onSuccess: () => setChange(null) }
    );
  };

  const wipes =
    change?.purpose === "community_outreach" && change.status === "withdrawn";

  return (
    <div className="space-y-6 px-5 pb-8">
      {gone && (
        <InfoNote>
          She withdrew her consent, so her details were removed. Only counts are
          kept.
        </InfoNote>
      )}

      <section>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Details
          </h3>
          {!gone && form === null && (
            <button
              type="button"
              className={btnSmall}
              onClick={() => setForm(toForm(member))}
            >
              Edit details
            </button>
          )}
        </div>
        {/* Never once she is de-identified (review batch 46): the drawer is keyed
            by her id, so the edit form outlived the reload and its inputs still
            held her old name and phone. */}
        {form && !gone ? (
          <form onSubmit={saveEdit} className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Name
              <input
                maxLength={60}
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Phone
              <input
                maxLength={20}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Village or street
              <input
                maxLength={80}
                value={form.village}
                onChange={(e) => setForm({ ...form, village: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Age
              <input
                type="number"
                min={0}
                value={form.age_years}
                onChange={(e) =>
                  setForm({ ...form, age_years: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Date of birth
              <input
                type="date"
                value={form.date_of_birth}
                max={todayInput()}
                onChange={(e) =>
                  setForm({ ...form, date_of_birth: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Month the baby is due
              <input
                type="month"
                value={form.expected_delivery_month}
                onChange={(e) =>
                  setForm({
                    ...form,
                    expected_delivery_month: e.target.value,
                  })
                }
                className={`${field} mt-1`}
              />
            </label>
            <div className="sm:col-span-2">
              <AdminAreaPicker
                country={member.area.country_code}
                idPrefix="member"
                value={{ admin1: form.admin1, admin2: form.admin2 }}
                onChange={(a) =>
                  setForm({ ...form, admin1: a.admin1, admin2: a.admin2 })
                }
              />
            </div>
            <div className="sm:col-span-2">
              <ErrorNote error={update.error} />
              <div className="mt-3 flex gap-2">
                <button
                  type="submit"
                  className={btnPrimary}
                  disabled={update.isPending}
                >
                  {update.isPending ? "Saving…" : "Save"}
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setForm(null)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </form>
        ) : (
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            {(
              [
                ["Phone", member.phone || "—"],
                [
                  "Area",
                  [
                    member.area.village,
                    member.area.admin2?.name,
                    member.area.admin1?.name,
                  ]
                    .filter(Boolean)
                    .join(", ") || "—",
                ],
                ["Age", member.age_years ?? "—"],
                ["Date of birth", member.date_of_birth ?? "—"],
                ["Baby due", member.expected_delivery_month ?? "—"],
                [
                  "Home location",
                  member.home_location
                    ? `${member.home_location.latitude}, ${member.home_location.longitude}`
                    : "Not kept",
                ],
                ["Her app", member.app_linked ? "Linked" : "Not linked"],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3">
                <dt className="text-slate-500">{k}</dt>
                <dd className="text-right font-medium text-slate-900">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Looked after by
        </h3>
        <SelectField
          aria-label="Assigned to"
          disabled={gone || assign.isPending}
          value={member.assigned_worker?.id ?? ""}
          onChange={(e) =>
            assign.mutate({ id: member.id, worker: e.target.value || null })
          }
          className={`${field} mt-2`}
        >
          <option value="">Nobody yet</option>
          {team.data
            ?.filter((t) => t.is_active)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {`${t.first_name} ${t.last_name}`.trim() || t.email}
              </option>
            ))}
        </SelectField>
        <ErrorNote error={assign.error} />
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Her consent
        </h3>
        <ul className="mt-2 space-y-2">
          {(Object.keys(PURPOSE_LABEL) as ConsentPurpose[]).map((p) => {
            const s = member.consents[p];
            return (
              <li
                key={p}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <span>{PURPOSE_LABEL[p]}</span>
                <span className="flex items-center gap-2">
                  <Pill tone={CONSENT_TONE[s.status]}>
                    {CONSENT_TEXT[s.status]}
                  </Pill>
                  {s.changed_at && (
                    <span className="text-xs text-slate-500">
                      {new Date(s.changed_at).toLocaleDateString()}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        {!gone && change === null && (
          <button
            type="button"
            className={`${btnSmall} mt-3`}
            onClick={() =>
              setChange({
                purpose: "community_outreach",
                status: "granted",
                method: "verbal",
                confirmed: false,
              })
            }
          >
            Record a change she told you about
          </button>
        )}
        {change && (
          <form
            onSubmit={saveConsent}
            className="mt-3 space-y-3 rounded-xl border border-slate-200 p-3"
          >
            <label className="block text-sm font-medium text-slate-700">
              About
              <SelectField
                value={change.purpose}
                onChange={(e) =>
                  setChange({
                    ...change,
                    purpose: e.target.value as ConsentPurpose,
                    confirmed: false,
                  })
                }
                className={`${field} mt-1`}
              >
                {(Object.keys(PURPOSE_LABEL) as ConsentPurpose[]).map((p) => (
                  <option key={p} value={p}>
                    {PURPOSE_LABEL[p]}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              She now
              <SelectField
                value={change.status}
                onChange={(e) =>
                  setChange({
                    ...change,
                    status: e.target.value as "granted" | "withdrawn",
                    confirmed: false,
                  })
                }
                className={`${field} mt-1`}
              >
                <option value="granted">Agrees</option>
                <option value="withdrawn">Withdraws</option>
              </SelectField>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              How she told you
              <SelectField
                value={change.method}
                onChange={(e) =>
                  setChange({
                    ...change,
                    method: e.target.value as "verbal",
                  })
                }
                className={`${field} mt-1`}
              >
                {(
                  Object.keys(METHOD_LABEL) as (keyof typeof METHOD_LABEL)[]
                ).map((m) => (
                  <option key={m} value={m}>
                    {METHOD_LABEL[m]}
                  </option>
                ))}
              </SelectField>
            </label>
            {wipes && (
              <label className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-800">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 accent-red-600"
                  checked={change.confirmed}
                  onChange={(e) =>
                    setChange({ ...change, confirmed: e.target.checked })
                  }
                />
                I understand this removes her name, phone, village, home
                location and visit notes at once, and cannot be undone.
              </label>
            )}
            <ErrorNote error={consent.error} />
            <div className="flex gap-2">
              <button
                type="submit"
                className={btnPrimary}
                disabled={consent.isPending || (wipes && !change.confirmed)}
              >
                {consent.isPending ? "Saving…" : "Record"}
              </button>
              <button
                type="button"
                className={btnGhost}
                onClick={() => setChange(null)}
              >
                Cancel
              </button>
            </div>
          </form>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Recent home visits
        </h3>
        {member.visits.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">No visits yet.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {member.visits.map((v) => (
              <li
                key={v.id}
                className="rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium">
                    {new Date(v.visited_at).toLocaleDateString()} ·{" "}
                    {v.worker.name}
                  </span>
                  {v.danger_signs.length > 0 && (
                    <Pill
                      tone={v.danger_severity === "emergency" ? "red" : "amber"}
                    >
                      {v.danger_signs.length} danger sign
                      {v.danger_signs.length === 1 ? "" : "s"}
                    </Pill>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Referrals to hospitals
        </h3>
        {member.referrals.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">None sent.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {member.referrals.map((r) => (
              <li
                key={r.id}
                className="rounded-xl bg-slate-50 px-3 py-2 text-sm"
              >
                <p className="font-medium">{r.hospital.name}</p>
                <p className="text-slate-600">{r.outcome}</p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

export function MemberDrawer({
  id,
  onClose,
}: {
  id: string;
  onClose: () => void;
}) {
  const { data, isLoading, error } = useCommunityMember(id);
  return (
    <Drawer
      label="Community member"
      title={data ? memberName(data) : "Community member"}
      badges={
        data && (
          <Pill tone={data.status === "active" ? "green" : "slate"}>
            {data.status === "active"
              ? "Active"
              : data.status === "withdrawn"
                ? "Consent withdrawn"
                : "Closed"}
          </Pill>
        )
      }
      onClose={onClose}
    >
      {isLoading && (
        <p className="px-5 pb-5 text-sm text-slate-500">Loading…</p>
      )}
      <div className="px-5">
        <ErrorNote error={error} />
      </div>
      {/* Keyed by id, not updated_at: a reload after a conflict must keep the
          coordinator's typed edit, now made on the newer copy. */}
      {data && <Detail key={data.id} member={data} />}
    </Drawer>
  );
}
