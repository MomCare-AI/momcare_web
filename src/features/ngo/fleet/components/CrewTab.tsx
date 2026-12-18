"use client";

import { useState } from "react";

import { HubAside } from "@/shared/ui/HubAside";
import { useNgoMembers } from "../../account/hooks";
import {
  ErrorNote,
  Panel,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { useAmbulances, useCrew, useCrewMutations } from "../hooks";
import { CREW_ROLES, type CrewInput, type CrewMember } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const BLANK: CrewInput = {
  name: "",
  role: "driver",
  phone: "",
  ambulance: null,
  user: null,
};

export function CrewTab() {
  const crew = useCrew();
  const ambulances = useAmbulances();
  const members = useNgoMembers();
  const { add, update, deactivate } = useCrewMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<CrewInput>(BLANK);
  const [removing, setRemoving] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (m: CrewMember) => {
    setForm({
      name: m.name,
      role: m.role,
      phone: m.phone,
      // A deactivated ambulance is not in the picker and the server refuses
      // it: an edit of her phone failed with an ambulance error while the
      // form showed "Not assigned" (review batch 43).
      ambulance: ambulances.data?.some((a) => a.id === m.ambulance_id)
        ? m.ambulance_id
        : null,
      user: m.user?.id ?? null,
    });
    setEditing(m.id);
  };
  const saving = add.isPending || update.isPending;
  const plate = (id: string | null) =>
    ambulances.data?.find((a) => a.id === id)?.registration_number ?? "—";

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editing === "new") add.mutate(form, { onSuccess: close });
    else if (editing)
      update.mutate({ id: editing, input: form }, { onSuccess: close });
  };

  return (
    <div className="mt-6 space-y-4">
      {editing === null && (
        <HubAside>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(BLANK);
              setEditing("new");
            }}
          >
            Add a crew member
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <Panel
          title={editing === "new" ? "Add a crew member" : "Edit crew member"}
        >
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Name
              <input
                maxLength={120}
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Phone
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Role
              <SelectField
                value={form.role}
                onChange={(e) =>
                  setForm({
                    ...form,
                    role: e.target.value as CrewInput["role"],
                  })
                }
                className={`${field} mt-1`}
              >
                {CREW_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Ambulance
              <SelectField
                value={form.ambulance ?? ""}
                onChange={(e) =>
                  setForm({ ...form, ambulance: e.target.value || null })
                }
                className={`${field} mt-1`}
              >
                <option value="">Not assigned</option>
                {ambulances.data?.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.registration_number}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Sign-in account (the app that sends the ambulance&apos;s position)
              <SelectField
                value={form.user ?? ""}
                onChange={(e) =>
                  setForm({ ...form, user: e.target.value || null })
                }
                className={`${field} mt-1`}
              >
                <option value="">No account</option>
                {members.data
                  ?.filter((m) => m.is_active)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {`${m.first_name} ${m.last_name}`.trim() || m.email}
                    </option>
                  ))}
              </SelectField>
            </label>
            <div className="sm:col-span-2">
              <ErrorNote error={add.error ?? update.error} />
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

      <ErrorNote error={deactivate.error} />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Name</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Phone</th>
              <th className="px-4 py-3">Ambulance</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {crew.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={5}>
                  Loading the crew…
                </td>
              </tr>
            )}
            {crew.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={5}>
                  No crew members yet.
                </td>
              </tr>
            )}
            {crew.data?.map((m) => (
              <tr key={m.id} className="align-top">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {m.name}
                </td>
                <td className="px-4 py-3 text-slate-600">{m.role_label}</td>
                <td className="px-4 py-3 text-slate-600">{m.phone}</td>
                <td className="px-4 py-3 text-slate-600">
                  {plate(m.ambulance_id)}
                </td>
                <td className="px-4 py-3">
                  {removing === m.id ? (
                    <form
                      className="flex flex-col gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        deactivate.mutate(
                          { id: m.id, reason },
                          {
                            onSuccess: () => {
                              setRemoving(null);
                              setReason("");
                            },
                          }
                        );
                      }}
                    >
                      <label className="text-xs font-medium text-slate-700">
                        Why are they leaving the crew?
                        <input
                          maxLength={500}
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          className={`${field} mt-1 py-1.5 text-xs`}
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className={btnSmallDanger}
                          disabled={!reason.trim() || deactivate.isPending}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className={btnSmall}
                          onClick={() => setRemoving(null)}
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        type="button"
                        className={btnSmall}
                        onClick={() => edit(m)}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={btnSmallDanger}
                        onClick={() => {
                          setRemoving(m.id);
                          setReason("");
                        }}
                      >
                        Remove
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
