"use client";

import { useState } from "react";

import { HubAside } from "@/shared/ui/HubAside";
import {
  AdminAreaPicker,
  type AreaChoice,
} from "@/features/geo/components/AdminAreaPicker";
import {
  ErrorNote,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { useAmbulanceMutations, useAmbulances } from "../hooks";
import {
  VEHICLE_TYPES,
  type Ambulance,
  type AmbulanceInput,
  type AmbulanceStatus,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS_PILL: Record<
  AmbulanceStatus,
  { tone: "green" | "amber" | "slate"; label: string }
> = {
  available: { tone: "green", label: "Available" },
  busy: { tone: "amber", label: "On a case" },
  off: { tone: "slate", label: "Off duty" },
};

function blank(country: string): AmbulanceInput {
  return {
    registration_number: "",
    vehicle_type: "bls",
    capacity: 1,
    status: "available",
    country_code: country,
    base_admin1: null,
    base_admin2: null,
    base_address: "",
    remarks: "",
  };
}

function fromAmbulance(a: Ambulance, country: string): AmbulanceInput {
  return {
    registration_number: a.registration_number,
    vehicle_type: a.vehicle_type,
    capacity: a.capacity,
    status: a.status === "off" ? "off" : "available",
    country_code: a.base_area.country_code || country,
    base_admin1: a.base_area.admin1,
    base_admin2: a.base_area.admin2,
    base_address: a.base_address,
    remarks: a.remarks,
  };
}

export function AmbulancesTab({ country }: { country: string }) {
  const list = useAmbulances();
  const { add, update, deactivate } = useAmbulanceMutations();
  // `null` = the form is closed; "new" = adding; otherwise the id being edited.
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<AmbulanceInput>(blank(country));
  // The ambulance being taken out of service, with the reason typed so far.
  const [removing, setRemoving] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  // On a case the server shows "busy" and hides the stored status, so the
  // form cannot know it: unless the user changes the status, leave it out of
  // the edit (review batch 43: an "off duty" ambulance came back available
  // after any edit made during a case).
  const [busyAtEdit, setBusyAtEdit] = useState(false);

  const close = () => {
    setEditing(null);
    setBusyAtEdit(false);
    setForm(blank(country));
  };
  const area: AreaChoice = {
    admin1: form.base_admin1,
    admin2: form.base_admin2,
  };
  const saving = add.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      ...form,
      registration_number: form.registration_number.trim(),
    };
    if (editing === "new") add.mutate(input, { onSuccess: close });
    else if (editing) {
      const { status, ...rest } = input;
      update.mutate(
        {
          id: editing,
          input: busyAtEdit && status === "available" ? rest : input,
        },
        { onSuccess: close }
      );
    }
  };

  return (
    <div className="mt-6 space-y-4">
      {editing === null && (
        <HubAside>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(blank(country));
              setEditing("new");
            }}
          >
            Add an ambulance
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <Panel
          title={editing === "new" ? "Add an ambulance" : "Edit ambulance"}
        >
          <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Registration number
              <input
                maxLength={40}
                required
                value={form.registration_number}
                onChange={(e) =>
                  setForm({ ...form, registration_number: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Type
              <SelectField
                value={form.vehicle_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicle_type: e.target
                      .value as AmbulanceInput["vehicle_type"],
                  })
                }
                className={`${field} mt-1`}
              >
                {VEHICLE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700">
              Patients it can carry
              <input
                type="number"
                min={1}
                max={20}
                required
                value={form.capacity}
                onChange={(e) =>
                  setForm({ ...form, capacity: Number(e.target.value) })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Availability
              <SelectField
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as "available" | "off",
                  })
                }
                className={`${field} mt-1`}
              >
                <option value="available">Available</option>
                <option value="off">Off duty</option>
              </SelectField>
            </label>
            <div className="sm:col-span-2">
              <p className="mb-1 text-sm font-medium text-slate-700">
                Where it is based
              </p>
              <AdminAreaPicker
                country={form.country_code || country}
                value={area}
                idPrefix="ambulance-base"
                onChange={(a) =>
                  setForm({
                    ...form,
                    base_admin1: a.admin1,
                    base_admin2: a.admin2,
                  })
                }
              />
            </div>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Base address (optional)
              <input
                maxLength={255}
                value={form.base_address}
                onChange={(e) =>
                  setForm({ ...form, base_address: e.target.value })
                }
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              Remarks (optional)
              <input
                maxLength={500}
                value={form.remarks}
                onChange={(e) => setForm({ ...form, remarks: e.target.value })}
                className={`${field} mt-1`}
              />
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
              <th className="px-4 py-3">Registration</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Base</th>
              <th className="px-4 py-3">Crew</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {list.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading the fleet…
                </td>
              </tr>
            )}
            {list.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No ambulances yet.
                </td>
              </tr>
            )}
            {list.data?.map((a) => (
              <tr key={a.id} className="align-top">
                <td className="px-4 py-3 font-medium text-slate-900">
                  {a.registration_number}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {a.vehicle_type_label}
                </td>
                <td className="px-4 py-3">
                  <Pill tone={STATUS_PILL[a.status].tone}>
                    {STATUS_PILL[a.status].label}
                  </Pill>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {[a.base_area.district, a.base_area.province]
                    .filter(Boolean)
                    .join(", ") || "—"}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {a.crew.length === 0
                    ? "—"
                    : a.crew.map((c) => c.name).join(", ")}
                </td>
                <td className="px-4 py-3">
                  {removing === a.id ? (
                    <form
                      className="flex flex-col gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        deactivate.mutate(
                          { id: a.id, reason },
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
                        Why is it leaving the fleet?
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
                        onClick={() => {
                          setForm(fromAmbulance(a, country));
                          setBusyAtEdit(a.status === "busy");
                          setEditing(a.id);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className={btnSmallDanger}
                        disabled={a.status === "busy"}
                        title={
                          a.status === "busy"
                            ? "It is on an open case"
                            : undefined
                        }
                        onClick={() => {
                          setRemoving(a.id);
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
