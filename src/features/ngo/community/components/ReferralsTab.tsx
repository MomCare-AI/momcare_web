"use client";

import { Fragment, useState } from "react";

import {
  ErrorNote,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
  filterField,
} from "../../components/ui";
import {
  CANCEL_REASONS,
  CONSENT_TEXT_VERSION,
  METHOD_LABEL,
  URGENCY_LABEL,
  memberName,
} from "../constants";
import {
  useCommunityMembers,
  useReferral,
  useReferralHospitals,
  useReferralMutations,
  useReferrals,
} from "../hooks";
import type {
  Referral,
  ReferralPrefill,
  ReferralStatus,
  Urgency,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const TONE: Record<
  ReferralStatus,
  "teal" | "green" | "amber" | "slate" | "red"
> = {
  sent: "teal",
  received: "teal",
  contacted: "teal",
  enrolled: "green",
  not_enrolled: "amber",
  did_not_attend: "amber",
  closed: "slate",
  cancelled: "slate",
};
const URGENCY_TONE: Record<Urgency, "red" | "amber" | "slate"> = {
  emergency: "red",
  urgent: "amber",
  routine: "slate",
};
const STATUSES: [string, string][] = [
  ["", "Any status"],
  ["sent", "Sent"],
  ["received", "Received by the hospital"],
  ["contacted", "The hospital contacted her"],
  ["enrolled", "Enrolled"],
  ["not_enrolled", "Not enrolled"],
  ["did_not_attend", "Did not attend"],
  ["closed", "Closed by the hospital"],
  ["cancelled", "Cancelled"],
];
const CANCELLABLE: ReferralStatus[] = ["sent", "received"];

function Events({ id }: { id: string }) {
  const { data, isLoading, error } = useReferral(id);
  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (error) return <ErrorNote error={error} />;
  if (!data) return null;
  return (
    <div className="space-y-2 text-sm">
      <p className="text-slate-700">{data.outcome}</p>
      {data.note && <p className="text-slate-600">Your note: {data.note}</p>}
      <ul className="space-y-1">
        {data.events?.map((e, i) => (
          <li key={i} className="flex justify-between gap-3 text-slate-600">
            <span>
              {e.label}
              {e.reason_label ? `: ${e.reason_label}` : ""}
              {e.by ? ` (${e.by})` : ""}
            </span>
            <span className="text-slate-500">
              {new Date(e.at).toLocaleString()}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-xs text-slate-500">
        The hospital shares only a status and a reason category back. Nothing
        clinical comes back to you.
      </p>
    </div>
  );
}

export function NewReferral({
  onDone,
  prefill,
}: {
  onDone: () => void;
  /** A screening's suggestion: her, the urgency and the note are set, not typed. */
  prefill?: ReferralPrefill;
}) {
  const members = useCommunityMembers({
    search: "",
    status: "active",
    worker: "",
  });
  const [search, setSearch] = useState("");
  const hospitals = useReferralHospitals(search, true);
  const { create } = useReferralMutations();
  const [form, setForm] = useState({
    member: prefill?.member ?? "",
    hospital: "",
    location: "",
    urgency: (prefill?.urgency ?? "routine") as Urgency,
    note: prefill?.note ?? "",
    method: "verbal" as "verbal" | "signed" | "thumbprint",
    acknowledged: false,
  });
  const hospital = hospitals.data?.find((h) => h.id === form.hospital);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        member: form.member,
        ...(prefill ? { screening: prefill.screening } : {}),
        to_organization: form.hospital,
        to_location: form.location || null,
        urgency: form.urgency,
        note: form.note.trim(),
        consent: {
          acknowledged: true,
          method: form.method,
          text_version: CONSENT_TEXT_VERSION,
        },
      },
      { onSuccess: onDone }
    );
  };

  return (
    <div className="mt-6">
      <Panel title="Send a woman to a hospital">
        <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Woman
            <SelectField
              required
              disabled={Boolean(prefill)}
              value={form.member}
              onChange={(e) => setForm({ ...form, member: e.target.value })}
              className={`${field} mt-1`}
            >
              <option value="">Choose a woman</option>
              {members.data
                ?.filter((m) => !m.deidentified)
                .map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.name}
                    {m.area.village ? ` — ${m.area.village}` : ""}
                  </option>
                ))}
            </SelectField>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Find a hospital
            <input
              maxLength={100}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name or city"
              className={`${field} mt-1`}
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            Hospital
            <SelectField
              required
              value={form.hospital}
              onChange={(e) =>
                setForm({ ...form, hospital: e.target.value, location: "" })
              }
              className={`${field} mt-1`}
            >
              <option value="">Choose a hospital</option>
              {hospitals.data?.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                  {h.city ? ` (${h.city})` : ""}
                </option>
              ))}
            </SelectField>
          </label>
          {hospital && hospital.locations.length > 0 && (
            <label className="text-sm font-medium text-slate-700">
              Branch (optional)
              <SelectField
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                className={`${field} mt-1`}
              >
                <option value="">Any branch</option>
                {hospital.locations.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.name}
                  </option>
                ))}
              </SelectField>
            </label>
          )}
          <label className="text-sm font-medium text-slate-700">
            How urgent
            <SelectField
              value={form.urgency}
              onChange={(e) =>
                setForm({ ...form, urgency: e.target.value as Urgency })
              }
              className={`${field} mt-1`}
            >
              {(Object.keys(URGENCY_LABEL) as Urgency[]).map((u) => (
                <option key={u} value={u}>
                  {URGENCY_LABEL[u]}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="text-sm font-medium text-slate-700 sm:col-span-2">
            Note for the hospital (optional)
            <input
              value={form.note}
              maxLength={1000}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={`${field} mt-1`}
            />
          </label>
          <label className="text-sm font-medium text-slate-700">
            How she agreed
            <SelectField
              value={form.method}
              onChange={(e) =>
                setForm({
                  ...form,
                  method: e.target.value as typeof form.method,
                })
              }
              className={`${field} mt-1`}
            >
              {(Object.keys(METHOD_LABEL) as (keyof typeof METHOD_LABEL)[]).map(
                (m) => (
                  <option key={m} value={m}>
                    {METHOD_LABEL[m]}
                  </option>
                )
              )}
            </SelectField>
          </label>
          <label className="flex items-start gap-2 text-sm text-slate-700 sm:col-span-2">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-teal-600"
              checked={form.acknowledged}
              onChange={(e) =>
                setForm({ ...form, acknowledged: e.target.checked })
              }
            />
            She knows her name, phone, area and any screening you took will be
            sent to this hospital, and she agrees to this referral.
          </label>
          <div className="sm:col-span-2">
            <ErrorNote error={create.error} />
            <div className="mt-3 flex gap-2">
              <button
                type="submit"
                className={btnPrimary}
                disabled={create.isPending || !form.acknowledged}
              >
                {create.isPending ? "Sending…" : "Send referral"}
              </button>
              <button type="button" className={btnGhost} onClick={onDone}>
                Cancel
              </button>
            </div>
          </div>
        </form>
      </Panel>
    </div>
  );
}

export function ReferralsTab() {
  const [status, setStatus] = useState("");
  const [urgency, setUrgency] = useState("");
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<Referral | null>(null);
  const [reason, setReason] = useState("sent_in_error");
  const list = useReferrals(status, urgency);
  const { cancel } = useReferralMutations();

  return (
    <>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap gap-3">
          <SelectField
            aria-label="Filter by status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className={filterField}
          >
            {STATUSES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </SelectField>
          <SelectField
            aria-label="Filter by urgency"
            value={urgency}
            onChange={(e) => setUrgency(e.target.value)}
            className={filterField}
          >
            <option value="">Any urgency</option>
            <option value="emergency">Emergency</option>
            <option value="urgent">Urgent</option>
            <option value="routine">Routine</option>
          </SelectField>
        </div>
        {!creating && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => setCreating(true)}
          >
            New referral
          </button>
        )}
      </div>

      {creating && <NewReferral onDone={() => setCreating(false)} />}

      <ErrorNote error={list.error ?? cancel.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Woman</th>
              <th className="px-4 py-3">Hospital</th>
              <th className="px-4 py-3">Urgency</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sent</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading…
                </td>
              </tr>
            )}
            {list.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No referrals match.
                </td>
              </tr>
            )}
            {list.data?.map((r) => (
              <Fragment key={r.id}>
                <tr className="align-top">
                  <td className="px-4 py-3 font-medium text-slate-900">
                    {memberName(r.member)}
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {r.hospital.name}
                    {r.location ? ` · ${r.location.name}` : ""}
                  </td>
                  <td className="px-4 py-3">
                    <Pill tone={URGENCY_TONE[r.urgency]}>
                      {URGENCY_LABEL[r.urgency]}
                    </Pill>
                  </td>
                  <td className="px-4 py-3">
                    <Pill tone={TONE[r.status]}>{r.status_label}</Pill>
                  </td>
                  <td className="px-4 py-3 text-slate-600">
                    {new Date(r.sent_at).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        className={btnSmall}
                        aria-expanded={open === r.id}
                        onClick={() => setOpen(open === r.id ? null : r.id)}
                      >
                        {open === r.id ? "Hide" : "History"}
                      </button>
                      {CANCELLABLE.includes(r.status) &&
                        cancelling?.id !== r.id && (
                          <button
                            type="button"
                            className={btnSmallDanger}
                            onClick={() => {
                              setCancelling(r);
                              setReason("sent_in_error");
                            }}
                          >
                            Cancel
                          </button>
                        )}
                    </div>
                    {cancelling?.id === r.id && (
                      <form
                        className="mt-2 flex flex-col gap-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          cancel.mutate(
                            { id: r.id, reason },
                            { onSuccess: () => setCancelling(null) }
                          );
                        }}
                      >
                        <label className="text-xs font-medium text-slate-700">
                          Why cancel?
                          <SelectField
                            value={reason}
                            onChange={(e) => setReason(e.target.value)}
                            className={`${field} mt-1 py-1.5 text-xs`}
                          >
                            {CANCEL_REASONS.map(([v, l]) => (
                              <option key={v} value={v}>
                                {l}
                              </option>
                            ))}
                          </SelectField>
                        </label>
                        <div className="flex gap-2">
                          <button
                            type="submit"
                            className={btnSmallDanger}
                            disabled={cancel.isPending}
                          >
                            Confirm cancel
                          </button>
                          <button
                            type="button"
                            className={btnSmall}
                            onClick={() => setCancelling(null)}
                          >
                            Back
                          </button>
                        </div>
                      </form>
                    )}
                  </td>
                </tr>
                {open === r.id && (
                  <tr className="bg-slate-50">
                    <td className="px-4 py-4" colSpan={6}>
                      <Events id={r.id} />
                    </td>
                  </tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
