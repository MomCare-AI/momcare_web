"use client";

import { useState } from "react";

import { useNgoMembers } from "../../account/hooks";
import {
  ErrorNote,
  InfoNote,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { useCrew } from "../../fleet/hooks";
import { dayString } from "../../outreach/dates";
import { useNgoSession } from "../../hooks/useNgoSession";
import { formatDay } from "@/shared/lib/zoned";
import { useTraining, useTrainingMutations } from "../hooks";
import type { TrainingFilters, TrainingRecord, TrainingStatus } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

interface RecordForm {
  /** `crew:<id>` or `user:<id>`; empty until chosen. */
  holder: string;
  course: string;
  provider: string;
  certificate_number: string;
  completed_on: string;
  expires_on: string;
  note: string;
}

const BLANK: RecordForm = {
  holder: "",
  course: "",
  provider: "",
  certificate_number: "",
  completed_on: "",
  expires_on: "",
  note: "",
};

const STATUS_LABEL: Record<TrainingStatus, string> = {
  valid: "Valid",
  expiring: "Expiring soon",
  expired: "Expired",
  no_expiry: "No expiry",
};
const STATUS_TONE: Record<TrainingStatus, "green" | "amber" | "red" | "slate"> =
  {
    valid: "green",
    expiring: "amber",
    expired: "red",
    no_expiry: "slate",
  };

const STATUS_FILTERS: { value: TrainingFilters["status"]; label: string }[] = [
  { value: "", label: "Every status" },
  { value: "needs_renewal", label: "Needs renewing (expired or expiring)" },
  { value: "valid", label: "Valid" },
  { value: "expiring", label: "Expiring soon" },
  { value: "expired", label: "Expired" },
  { value: "no_expiry", label: "No expiry" },
];

function expiryText(r: TrainingRecord) {
  if (!r.expires_on) return "Does not expire";
  const on = formatDay(r.expires_on);
  if (r.days_to_expiry === null) return on;
  if (r.days_to_expiry < 0) return `${on} (${-r.days_to_expiry} days ago)`;
  if (r.days_to_expiry === 0) return `${on} (today)`;
  return `${on} (in ${r.days_to_expiry} days)`;
}

export function TrainingTab() {
  const [filters, setFilters] = useState<TrainingFilters>({
    status: "",
    active: "true",
  });
  const list = useTraining(filters);
  const crew = useCrew();
  const members = useNgoMembers();
  const session = useNgoSession();
  const { create, update, verify, withdraw } = useTrainingMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<RecordForm>(BLANK);
  const [withdrawing, setWithdrawing] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const today = dayString(new Date());

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (r: TrainingRecord) => {
    setForm({
      holder: `${r.holder.kind === "user" ? "user" : "crew"}:${r.holder.id}`,
      course: r.course,
      provider: r.provider,
      certificate_number: r.certificate_number,
      completed_on: r.completed_on,
      expires_on: r.expires_on ?? "",
      note: r.note,
    });
    setEditing(r.id);
  };
  const saving = create.isPending || update.isPending;

  // The person who holds a certificate never verifies it (the server refuses).
  const holderUserId = (r: TrainingRecord) =>
    r.holder.kind === "user"
      ? r.holder.id
      : (crew.data?.find((c) => c.id === r.holder.id)?.user?.id ?? null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const what = {
      course: form.course.trim(),
      provider: form.provider.trim(),
      certificate_number: form.certificate_number.trim(),
      completed_on: form.completed_on,
      expires_on: form.expires_on || null,
      note: form.note.trim(),
    };
    if (editing === "new") {
      const [kind, id] = form.holder.split(":");
      create.mutate(
        {
          crew_member: kind === "crew" ? id : null,
          user: kind === "user" ? id : null,
          ...what,
        },
        { onSuccess: close }
      );
    } else if (editing) {
      update.mutate({ id: editing, input: what }, { onSuccess: close });
    }
  };

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <label className="text-sm font-medium text-slate-700">
            Show
            <SelectField
              aria-label="Filter by status"
              value={filters.status}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  status: e.target.value as TrainingFilters["status"],
                })
              }
              className={`${field} mt-1`}
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="text-sm font-medium text-slate-700">
            Records
            <SelectField
              aria-label="Filter by state"
              disabled={filters.status === "needs_renewal"}
              value={filters.active}
              onChange={(e) =>
                setFilters({
                  ...filters,
                  active: e.target.value as TrainingFilters["active"],
                })
              }
              className={`${field} mt-1`}
            >
              <option value="true">In use</option>
              <option value="false">Withdrawn</option>
            </SelectField>
          </label>
        </div>
        {editing === null && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(BLANK);
              setEditing("new");
            }}
          >
            Add a record
          </button>
        )}
      </div>

      {editing !== null && (
        <Panel
          title={editing === "new" ? "Add a training record" : "Edit record"}
        >
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Who holds it
              <SelectField
                required
                disabled={editing !== "new"}
                value={form.holder}
                onChange={(e) => setForm({ ...form, holder: e.target.value })}
                className={`${field} mt-1`}
              >
                <option value="">Choose…</option>
                <optgroup label="Crew members">
                  {crew.data
                    ?.filter(
                      (m) => m.is_active || `crew:${m.id}` === form.holder
                    )
                    .map((m) => (
                      <option key={m.id} value={`crew:${m.id}`}>
                        {m.name}
                      </option>
                    ))}
                </optgroup>
                <optgroup label="Team accounts">
                  {members.data
                    ?.filter(
                      (m) => m.is_active || `user:${m.id}` === form.holder
                    )
                    .map((m) => (
                      <option key={m.id} value={`user:${m.id}`}>
                        {`${m.first_name} ${m.last_name}`.trim() || m.email}
                      </option>
                    ))}
                </optgroup>
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Course
              <input
                required
                maxLength={150}
                value={form.course}
                onChange={(e) => setForm({ ...form, course: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Given by (optional)
              <input
                maxLength={150}
                value={form.provider}
                onChange={(e) => setForm({ ...form, provider: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Certificate number (optional)
              <input
                maxLength={60}
                value={form.certificate_number}
                onChange={(e) =>
                  setForm({ ...form, certificate_number: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Completed on
              <input
                required
                type="date"
                max={today}
                value={form.completed_on}
                onChange={(e) =>
                  setForm({ ...form, completed_on: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Expires on (leave empty if it does not expire)
              <input
                type="date"
                min={form.completed_on || undefined}
                value={form.expires_on}
                onChange={(e) =>
                  setForm({ ...form, expires_on: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Note (optional)
              <input
                maxLength={500}
                value={form.note}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            {editing !== "new" && (
              <p className="text-xs text-slate-500 sm:col-span-2">
                Changing the course, dates or certificate number clears the
                verification, so someone checks the new details.
              </p>
            )}
            <div className="sm:col-span-2">
              <ErrorNote error={create.error ?? update.error} />
              <div className="mt-3 flex gap-2">
                <button type="submit" className={btnPrimary} disabled={saving}>
                  {saving ? "Saving…" : "Save"}
                </button>
                <button type="button" className={btnGhost} onClick={close}>
                  Cancel
                </button>
              </div>
            </div>
          </form>
        </Panel>
      )}

      <ErrorNote error={list.error ?? verify.error} />
      {filters.status === "needs_renewal" && (
        <InfoNote>
          Certificates already expired are listed with those expiring soon,
          because they need renewing most.
        </InfoNote>
      )}

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Holder</th>
              <th className="px-4 py-3">Course</th>
              <th className="px-4 py-3">Completed</th>
              <th className="px-4 py-3">Expires</th>
              <th className="px-4 py-3">Checked</th>
              <th className="px-4 py-3">Actions</th>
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
                  No records match.
                </td>
              </tr>
            )}
            {list.data?.map((r) => (
              <tr key={r.id} className="align-top">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {r.holder.name}
                </td>
                <td className="px-4 py-3 text-slate-700">
                  {r.course}
                  <p className="text-xs text-slate-500">
                    {[r.provider, r.certificate_number]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatDay(r.completed_on)}
                </td>
                <td className="px-4 py-3">
                  <Pill tone={STATUS_TONE[r.status]}>
                    {STATUS_LABEL[r.status]}
                  </Pill>
                  <p className="mt-1 text-xs text-slate-500">{expiryText(r)}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {r.verified ? (
                    <span>
                      Checked by {r.verified_by?.name ?? "a colleague"}
                    </span>
                  ) : (
                    <span className="text-slate-500">Not checked yet</span>
                  )}
                </td>
                <td className="px-4 py-3">
                  {!r.is_active ? (
                    <span className="text-xs text-slate-500">
                      Withdrawn
                      {r.withdrawn_reason ? `: ${r.withdrawn_reason}` : ""}
                    </span>
                  ) : withdrawing === r.id ? (
                    <form
                      className="flex flex-col gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        withdraw.mutate(
                          { id: r.id, reason },
                          {
                            onSuccess: () => {
                              setWithdrawing(null);
                              setReason("");
                            },
                          }
                        );
                      }}
                    >
                      <label className="text-xs font-medium text-slate-700">
                        Why is it withdrawn?
                        <input
                          maxLength={500}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className={`${field} mt-1 py-1.5 text-xs`}
                        />
                      </label>
                      <ErrorNote error={withdraw.error} />
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className={btnSmallDanger}
                          disabled={!reason.trim() || withdraw.isPending}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className={btnSmall}
                          onClick={() => setWithdrawing(null)}
                        >
                          Back
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {!r.verified &&
                        session &&
                        (holderUserId(r) === session.userId ? (
                          <span className="text-xs text-slate-500">
                            A colleague checks your certificate
                          </span>
                        ) : (
                          <button
                            type="button"
                            className={btnSmall}
                            aria-label={`Mark ${r.course} of ${r.holder.name} as checked`}
                            disabled={verify.isPending}
                            onClick={() => verify.mutate(r.id)}
                          >
                            Mark as checked
                          </button>
                        ))}
                      <button
                        type="button"
                        className={btnSmall}
                        aria-label={`Edit ${r.course} of ${r.holder.name}`}
                        onClick={() => edit(r)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={btnSmallDanger}
                        aria-label={`Withdraw ${r.course} of ${r.holder.name}`}
                        onClick={() => {
                          setWithdrawing(r.id);
                          setReason("");
                        }}
                      >
                        Withdraw
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
