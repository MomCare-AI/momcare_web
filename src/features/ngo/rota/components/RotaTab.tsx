"use client";

import { useState } from "react";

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
import { useAmbulances, useCrew } from "../../fleet/hooks";
import { CREW_ROLES, type CrewRole } from "../../fleet/types";
import { dayString, isoToLocal, localToIso } from "../../outreach/dates";
import { useRota, useShiftMutations } from "../hooks";
import type { Shift } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

interface ShiftForm {
  crew_member: string;
  ambulance: string;
  role: "" | CrewRole;
  starts_at: string;
  ends_at: string;
  note: string;
}

const BLANK: ShiftForm = {
  crew_member: "",
  ambulance: "",
  role: "",
  starts_at: "",
  ends_at: "",
  note: "",
};

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

function ShiftRow({
  shift,
  onEdit,
  onCancel,
}: {
  shift: Shift;
  onEdit: (s: Shift) => void;
  onCancel: (s: Shift) => void;
}) {
  // A shift that has ended is part of the record; the server refuses to edit it.
  const editable =
    shift.status === "scheduled" && new Date(shift.ends_at) > new Date();
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-sm">
      <div>
        <p className="font-medium text-slate-900">
          {shift.crew_member.name}{" "}
          <span className="font-normal text-slate-500">
            · {shift.role_label}
          </span>
        </p>
        <p className="text-xs text-slate-600">
          {time(shift.starts_at)} to {time(shift.ends_at)}
          {shift.note ? ` · ${shift.note}` : ""}
        </p>
      </div>
      <div className="flex items-center gap-2">
        {shift.on_duty_now && <Pill tone="green">On duty now</Pill>}
        {editable && (
          <>
            <button
              type="button"
              className={btnSmall}
              aria-label={`Edit shift of ${shift.crew_member.name}`}
              onClick={() => onEdit(shift)}
            >
              Edit
            </button>
            <button
              type="button"
              className={btnSmallDanger}
              aria-label={`Cancel shift of ${shift.crew_member.name}`}
              onClick={() => onCancel(shift)}
            >
              Cancel
            </button>
          </>
        )}
      </div>
    </li>
  );
}

export function RotaTab() {
  const today = dayString(new Date());
  const [day, setDay] = useState(today);
  const rota = useRota(day);
  const crew = useCrew();
  const ambulances = useAmbulances();
  const { create, update, cancel } = useShiftMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<ShiftForm>(BLANK);
  const [cancelling, setCancelling] = useState<Shift | null>(null);
  const [reason, setReason] = useState("");

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (s: Shift) => {
    setForm({
      crew_member: s.crew_member.id,
      // Only an ambulance still in service (review batch 43, as on the crew form).
      ambulance: ambulances.data?.some((a) => a.id === s.ambulance?.id)
        ? (s.ambulance?.id ?? "")
        : "",
      role: s.role,
      starts_at: isoToLocal(s.starts_at),
      ends_at: isoToLocal(s.ends_at),
      note: s.note,
    });
    setEditing(s.id);
  };
  const saving = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const base = {
      ambulance: form.ambulance || null,
      starts_at: localToIso(form.starts_at),
      ends_at: localToIso(form.ends_at),
      note: form.note.trim(),
      ...(form.role ? { role: form.role } : {}),
    };
    if (editing === "new")
      create.mutate(
        { crew_member: form.crew_member, ...base },
        { onSuccess: close }
      );
    else if (editing)
      // The person on a shift cannot be changed; cancel it and add another.
      update.mutate({ id: editing, input: base }, { onSuccess: close });
  };

  const isToday = day === today;
  const activeCrew = crew.data?.filter((m) => m.is_active) ?? [];

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-2">
          <label className="text-sm font-medium text-slate-700">
            Day
            <input
              type="date"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className={`${field} mt-1`}
            />
          </label>
          {!isToday && (
            <button
              type="button"
              className={btnGhost}
              onClick={() => setDay(today)}
            >
              Today
            </button>
          )}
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
            Add a shift
          </button>
        )}
      </div>

      {editing !== null && (
        <Panel title={editing === "new" ? "Add a shift" : "Edit shift"}>
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Crew member
              <SelectField
                required
                disabled={editing !== "new"}
                value={form.crew_member}
                onChange={(e) =>
                  setForm({ ...form, crew_member: e.target.value })
                }
                className={`${field} mt-1`}
              >
                <option value="">Choose…</option>
                {(editing === "new" ? activeCrew : (crew.data ?? [])).map(
                  (m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}
                    </option>
                  )
                )}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Ambulance
              <SelectField
                value={form.ambulance}
                onChange={(e) =>
                  setForm({ ...form, ambulance: e.target.value })
                }
                className={`${field} mt-1`}
              >
                <option value="">On call, no ambulance</option>
                {ambulances.data
                  ?.filter((a) => a.is_active)
                  .map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.registration_number}
                    </option>
                  ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Starts
              <input
                required
                type="datetime-local"
                value={form.starts_at}
                onChange={(e) =>
                  setForm({ ...form, starts_at: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Ends
              <input
                required
                type="datetime-local"
                value={form.ends_at}
                onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Role on this shift
              <SelectField
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value as ShiftForm["role"],
                  })
                }
                className={`${field} mt-1`}
              >
                <option value="">Their usual role</option>
                {CREW_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Note (optional)
              <input
                value={form.note}
                maxLength={300}
                onChange={(e) => setForm({ ...form, note: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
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

      {cancelling && (
        <Panel title={`Cancel ${cancelling.crew_member.name}'s shift`}>
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              cancel.mutate(
                { id: cancelling.id, reason },
                {
                  onSuccess: () => {
                    setCancelling(null);
                    setReason("");
                  },
                }
              );
            }}
          >
            <label className="block text-sm font-medium text-slate-700">
              Why is the shift cancelled?
              <input
                maxLength={500}
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className={`${field} mt-1`}
              />
            </label>
            <ErrorNote error={cancel.error} />
            <div className="flex gap-2">
              <button
                type="submit"
                className={btnSmallDanger}
                disabled={!reason.trim() || cancel.isPending}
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
        </Panel>
      )}

      <ErrorNote error={rota.error} />
      {rota.isLoading && <p className="text-sm text-slate-500">Loading…</p>}

      {rota.data && (
        <>
          <InfoNote>
            {rota.data.note} Cancelled shifts are kept on record but not shown
            here.
          </InfoNote>
          <div className="grid gap-4 lg:grid-cols-2">
            {rota.data.ambulances.length === 0 && (
              <p className="text-sm text-slate-500">
                No ambulances in the fleet yet.
              </p>
            )}
            {rota.data.ambulances.map((v) => (
              <Panel key={v.ambulance.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-slate-900">
                    {v.ambulance.registration_number}
                  </h3>
                  {isToday &&
                    (v.uncovered_now ? (
                      <Pill tone="amber">No one on duty now</Pill>
                    ) : (
                      <Pill tone="green">
                        On duty: {v.on_duty_now.join(", ")}
                      </Pill>
                    ))}
                </div>
                {v.shifts.length === 0 ? (
                  <p className="mt-3 text-sm text-slate-500">
                    No shifts on this day.
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2">
                    {v.shifts.map((s) => (
                      <ShiftRow
                        key={s.id}
                        shift={s}
                        onEdit={edit}
                        onCancel={(x) => {
                          setCancelling(x);
                          setReason("");
                        }}
                      />
                    ))}
                  </ul>
                )}
              </Panel>
            ))}
            <Panel title="On call (no ambulance)">
              {rota.data.on_call.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No one is on call on this day.
                </p>
              ) : (
                <ul className="space-y-2">
                  {rota.data.on_call.map((s) => (
                    <ShiftRow
                      key={s.id}
                      shift={s}
                      onEdit={edit}
                      onCancel={(x) => {
                        setCancelling(x);
                        setReason("");
                      }}
                    />
                  ))}
                </ul>
              )}
            </Panel>
          </div>
        </>
      )}
    </div>
  );
}
