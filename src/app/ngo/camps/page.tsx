"use client";

import { useState } from "react";
import { CheckCircle2, ClipboardList, Pencil, XCircle } from "lucide-react";

import { useNgoMembers, useNgoSettings } from "@/features/ngo/account/hooks";
import { AdminAreaPicker } from "@/features/geo/components/AdminAreaPicker";
import {
  ErrorNote,
  PageHeader,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import { CampScreeningsDrawer } from "@/features/ngo/screenings/components/CampScreeningsDrawer";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { isoToLocal, localToIso } from "@/features/ngo/outreach/dates";
import {
  useCampDetail,
  useCampMutations,
  useCamps,
  useProgrammes,
} from "@/features/ngo/outreach/hooks";
import type {
  Camp,
  CampInput,
  CampStatus,
} from "@/features/ngo/outreach/types";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS_TONE: Record<CampStatus, "teal" | "green" | "slate"> = {
  scheduled: "teal",
  completed: "green",
  cancelled: "slate",
};

interface Form {
  title: string;
  description: string;
  services: string;
  starts_at: string;
  ends_at: string;
  admin1: number | null;
  admin2: number | null;
  address: string;
  latitude: string;
  longitude: string;
  resources: { item: string; quantity: string }[];
  expected_attendance: string;
  coordinators: string[];
  programme: string;
}

const BLANK: Form = {
  title: "",
  description: "",
  services: "",
  starts_at: "",
  ends_at: "",
  admin1: null,
  admin2: null,
  address: "",
  latitude: "",
  longitude: "",
  resources: [],
  expected_attendance: "0",
  coordinators: [],
  programme: "",
};

function fromCamp(c: Camp): Form {
  return {
    title: c.title,
    description: c.description,
    services: c.services.join(", "),
    starts_at: isoToLocal(c.starts_at),
    ends_at: isoToLocal(c.ends_at),
    admin1: c.area.admin1,
    admin2: c.area.admin2,
    address: c.address,
    latitude: c.latitude?.toString() ?? "",
    longitude: c.longitude?.toString() ?? "",
    resources: c.resources.map((r) => ({
      item: r.item,
      quantity: r.quantity?.toString() ?? "",
    })),
    expected_attendance: String(c.expected_attendance),
    coordinators: c.coordinators?.map((m) => m.id) ?? [],
    programme: c.programme_id ?? "",
  };
}

function toInput(f: Form, country: string): CampInput {
  return {
    title: f.title.trim(),
    description: f.description.trim(),
    services: f.services
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
    starts_at: localToIso(f.starts_at),
    ends_at: localToIso(f.ends_at),
    country_code: country,
    admin1: f.admin1 as number,
    admin2: f.admin2,
    address: f.address.trim(),
    // The server keeps 6 decimal places (~10 cm) and refuses more; a map
    // app's pasted coordinates carry 14 (review batch 43).
    latitude: f.latitude.trim() ? sixPlaces(f.latitude) : null,
    longitude: f.longitude.trim() ? sixPlaces(f.longitude) : null,
    resources: f.resources
      .filter((r) => r.item.trim())
      .map((r) => ({
        item: r.item.trim(),
        quantity: r.quantity.trim() ? Number(r.quantity) : null,
      })),
    expected_attendance: Number(f.expected_attendance) || 0,
    coordinators: f.coordinators,
    programme: f.programme || null,
  };
}

export default function NgoCampsPage() {
  const camps = useCamps();
  const members = useNgoMembers();
  const programmes = useProgrammes();
  const country = useNgoSettings().data?.profile.country_code ?? "PK";
  const { create, update, complete, cancel } = useCampMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<Form>(BLANK);
  // The detail call carries the coordinators the list leaves out.
  const detail = useCampDetail(editing && editing !== "new" ? editing : null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [finishing, setFinishing] = useState<{
    id: string;
    kind: "complete" | "cancel";
  } | null>(null);
  const [text, setText] = useState("");
  const [attendance, setAttendance] = useState("");
  const [screeningId, setScreeningId] = useState<string | null>(null);

  if (editing && editing !== "new" && detail.data && loadedFor !== editing) {
    setLoadedFor(editing);
    setForm(fromCamp(detail.data));
  }

  const stop = () => {
    setEditing(null);
    setLoadedFor(null);
    setForm(BLANK);
  };
  const saving = create.isPending || update.isPending;
  const canSubmit = form.admin1 !== null && form.starts_at && form.ends_at;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = toInput(form, country);
    if (editing === "new") create.mutate(input, { onSuccess: stop });
    else if (editing)
      update.mutate({ id: editing, input }, { onSuccess: stop });
  };

  const finish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!finishing) return;
    const done = () => {
      setFinishing(null);
      setText("");
      setAttendance("");
    };
    if (finishing.kind === "complete") {
      complete.mutate(
        { id: finishing.id, attendance: Number(attendance), note: text },
        { onSuccess: done }
      );
    } else {
      cancel.mutate({ id: finishing.id, reason: text }, { onSuccess: done });
    }
  };

  return (
    <>
      <PageHeader
        title="Health camps"
        subtitle="Camps your team runs. Mothers nearby see upcoming camps in their app."
        action={
          editing === null ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                setForm(BLANK);
                setEditing("new");
              }}
            >
              Schedule a camp
            </button>
          ) : undefined
        }
      />

      {editing !== null && (
        <div className="mt-6">
          <Panel title={editing === "new" ? "Schedule a camp" : "Edit camp"}>
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Title
                <input
                  maxLength={150}
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Description (optional)
                <input
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Services offered (separate with commas)
                <input
                  maxLength={1000}
                  value={form.services}
                  onChange={(e) =>
                    setForm({ ...form, services: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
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
                  onChange={(e) =>
                    setForm({ ...form, ends_at: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <div className="sm:col-span-2">
                <AdminAreaPicker
                  country={country}
                  idPrefix="camp"
                  value={{ admin1: form.admin1, admin2: form.admin2 }}
                  onChange={(a) =>
                    setForm({ ...form, admin1: a.admin1, admin2: a.admin2 })
                  }
                />
              </div>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Address
                <input
                  maxLength={255}
                  required
                  value={form.address}
                  onChange={(e) =>
                    setForm({ ...form, address: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Latitude (optional)
                <input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) =>
                    setForm({ ...form, latitude: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Longitude (optional)
                <input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) =>
                    setForm({ ...form, longitude: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Expected people
                <input
                  type="number"
                  min={0}
                  value={form.expected_attendance}
                  onChange={(e) =>
                    setForm({ ...form, expected_attendance: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Program (optional)
                <SelectField
                  value={form.programme}
                  onChange={(e) =>
                    setForm({ ...form, programme: e.target.value })
                  }
                  className={`${field} mt-1`}
                >
                  <option value="">None</option>
                  {programmes.data
                    ?.filter(
                      (p) => p.status === "active" || p.id === form.programme
                    )
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </SelectField>
              </label>

              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-slate-700">
                  Who is coordinating
                </legend>
                <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1">
                  {members.data
                    ?.filter(
                      (m) => m.is_active && m.role !== "ngo_field_worker"
                    )
                    .map((m) => (
                      <label
                        key={m.id}
                        className="flex items-center gap-2 text-sm text-slate-800"
                      >
                        <input
                          type="checkbox"
                          className="h-4 w-4 accent-teal-600"
                          checked={form.coordinators.includes(m.id)}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              coordinators: e.target.checked
                                ? [...form.coordinators, m.id]
                                : form.coordinators.filter((id) => id !== m.id),
                            })
                          }
                        />
                        {`${m.first_name} ${m.last_name}`.trim() || m.email}
                      </label>
                    ))}
                </div>
              </fieldset>

              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-slate-700">
                  Resources to bring
                </legend>
                {form.resources.map((r, i) => (
                  <div key={i} className="mt-2 flex gap-2">
                    <input
                      maxLength={80}
                      aria-label={`Resource ${i + 1}`}
                      placeholder="Item"
                      value={r.item}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          resources: form.resources.map((x, j) =>
                            j === i ? { ...x, item: e.target.value } : x
                          ),
                        })
                      }
                      className={field}
                    />
                    <input
                      aria-label={`Quantity ${i + 1}`}
                      type="number"
                      min={0}
                      placeholder="How many"
                      value={r.quantity}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          resources: form.resources.map((x, j) =>
                            j === i ? { ...x, quantity: e.target.value } : x
                          ),
                        })
                      }
                      className={`${field} max-w-32`}
                    />
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() =>
                        setForm({
                          ...form,
                          resources: form.resources.filter((_, j) => j !== i),
                        })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  className={`${btnSmall} mt-2`}
                  onClick={() =>
                    setForm({
                      ...form,
                      resources: [
                        ...form.resources,
                        { item: "", quantity: "" },
                      ],
                    })
                  }
                >
                  Add a resource
                </button>
              </fieldset>

              <div className="sm:col-span-2">
                <ErrorNote error={create.error ?? update.error} />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={saving || !canSubmit}
                  >
                    {saving ? "Saving…" : "Save"}
                  </button>
                  <button type="button" className={btnGhost} onClick={stop}>
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </Panel>
        </div>
      )}

      <ErrorNote error={camps.error ?? complete.error ?? cancel.error} />

      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Camp</th>
              <th className="px-4 py-3">When</th>
              <th className="px-4 py-3">Where</th>
              <th className="px-4 py-3">People</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {camps.isLoading && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  Loading…
                </td>
              </tr>
            )}
            {camps.data?.length === 0 && (
              <tr>
                <td className="px-4 py-6 text-slate-500" colSpan={6}>
                  No camps yet.
                </td>
              </tr>
            )}
            {camps.data?.map((c) => (
              <tr key={c.id} className="align-top">
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{c.title}</p>
                  {c.services.length > 0 && (
                    <p className="text-xs text-slate-500">
                      {c.services.join(", ")}
                    </p>
                  )}
                  {c.status_note && (
                    <p className="text-xs text-slate-500">{c.status_note}</p>
                  )}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {new Date(c.starts_at).toLocaleString()}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c.area.label ?? c.address}
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {c.status === "completed"
                    ? `${c.actual_attendance ?? 0} came`
                    : `${c.expected_attendance} expected`}
                </td>
                <td className="px-4 py-3">
                  <Pill tone={STATUS_TONE[c.status]}>{c.status_label}</Pill>
                </td>
                <td className="px-4 py-3">
                  {finishing?.id !== c.id && (
                    <ActionMenu label={`Actions for ${c.title}`}>
                      <ActionMenuItem
                        icon={<ClipboardList size={15} aria-hidden />}
                        label="Screenings"
                        onClick={() => setScreeningId(c.id)}
                      />
                      {c.status === "scheduled" && (
                        <>
                          <ActionMenuItem
                            icon={<Pencil size={15} aria-hidden />}
                            label="Edit"
                            onClick={() => {
                              setLoadedFor(null);
                              setEditing(c.id);
                            }}
                          />
                          <ActionMenuItem
                            icon={<CheckCircle2 size={15} aria-hidden />}
                            label="Mark held"
                            onClick={() => {
                              setFinishing({ id: c.id, kind: "complete" });
                              setText("");
                              setAttendance("");
                            }}
                          />
                          <ActionMenuItem
                            icon={<XCircle size={15} aria-hidden />}
                            label="Cancel"
                            danger
                            onClick={() => {
                              setFinishing({ id: c.id, kind: "cancel" });
                              setText("");
                            }}
                          />
                        </>
                      )}
                    </ActionMenu>
                  )}
                  {c.status === "scheduled" && finishing?.id === c.id && (
                    <form className="flex flex-col gap-2" onSubmit={finish}>
                      {finishing.kind === "complete" && (
                        <label className="text-xs font-medium text-slate-700">
                          How many people came?
                          <input
                            required
                            type="number"
                            min={0}
                            value={attendance}
                            onChange={(e) => setAttendance(e.target.value)}
                            className={`${field} mt-1 py-1.5 text-xs`}
                          />
                        </label>
                      )}
                      <label className="text-xs font-medium text-slate-700">
                        {finishing.kind === "complete"
                          ? "Note (optional)"
                          : "Why is it cancelled?"}
                        <input
                          maxLength={500}
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          className={`${field} mt-1 py-1.5 text-xs`}
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="submit"
                          className={btnSmall}
                          disabled={complete.isPending || cancel.isPending}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          className={btnSmall}
                          onClick={() => setFinishing(null)}
                        >
                          Back
                        </button>
                      </div>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {screeningId && camps.data?.find((c) => c.id === screeningId) && (
        <CampScreeningsDrawer
          camp={camps.data.find((c) => c.id === screeningId) as Camp}
          onClose={() => setScreeningId(null)}
        />
      )}
    </>
  );
}

function sixPlaces(value: string): number {
  return Math.round(Number(value) * 1e6) / 1e6;
}
