"use client";

import { useState } from "react";

import { useNgoSession } from "@/features/ngo/hooks/useNgoSession";
import {
  ErrorNote,
  PageHeader,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "@/features/ngo/components/ui";
import {
  useProgrammeMutations,
  useProgrammes,
} from "@/features/ngo/outreach/hooks";
import type { Programme, ProgrammeInput } from "@/features/ngo/outreach/types";
import { formatDay } from "@/shared/lib/zoned";

const BLANK: ProgrammeInput = {
  name: "",
  description: "",
  funder: "",
  starts_on: "",
  ends_on: null,
  target_beneficiaries: null,
  target_bands: null,
  target_camps: null,
};

/** Reads "12 of 40" for a target, or just the count when there is no target. */
function Progress({
  label,
  done,
  target,
}: {
  label: string;
  done: number;
  target: number | null;
}) {
  const pct = target ? Math.min(100, Math.round((done / target) * 100)) : null;
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-600">
        <span>{label}</span>
        <span>{target ? `${done} of ${target}` : done}</span>
      </div>
      {pct !== null && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
          className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100"
        >
          <div className="h-full bg-teal-500" style={{ width: `${pct}%` }} />
        </div>
      )}
    </div>
  );
}

function toInput(p: Programme): ProgrammeInput {
  return {
    name: p.name,
    description: p.description,
    funder: p.funder,
    starts_on: p.starts_on,
    ends_on: p.ends_on,
    target_beneficiaries: p.targets.beneficiaries,
    target_bands: p.targets.bands,
    target_camps: p.targets.camps,
  };
}

const num = (v: string) => (v.trim() === "" ? null : Number(v));

export default function NgoProgramsPage() {
  const list = useProgrammes();
  const { create, update, close } = useProgrammeMutations();
  const isAdmin = useNgoSession()?.roleCode === "ngo_admin";
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<ProgrammeInput>(BLANK);
  const [closing, setClosing] = useState<string | null>(null);

  const stop = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const saving = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = { ...form, name: form.name.trim() };
    if (editing === "new") create.mutate(input, { onSuccess: stop });
    else if (editing)
      update.mutate({ id: editing, input }, { onSuccess: stop });
  };

  return (
    <>
      <PageHeader
        title="Programs"
        subtitle="The programs your bands and camps are run under, with progress against each target."
        action={
          isAdmin && editing === null ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                setForm(BLANK);
                setEditing("new");
              }}
            >
              New program
            </button>
          ) : undefined
        }
      />

      {editing !== null && (
        <div className="mt-6">
          <Panel title={editing === "new" ? "New program" : "Edit program"}>
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Name
                <input
                  maxLength={150}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                What it is for (optional)
                <input
                  maxLength={2000}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Funder (optional)
                <input
                  maxLength={150}
                  value={form.funder}
                  onChange={(e) => setForm({ ...form, funder: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <span />
              <label className="text-sm font-medium text-slate-700">
                Starts on
                <input
                  required
                  type="date"
                  value={form.starts_on}
                  onChange={(e) =>
                    setForm({ ...form, starts_on: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Ends on (optional)
                <input
                  type="date"
                  value={form.ends_on ?? ""}
                  onChange={(e) =>
                    setForm({ ...form, ends_on: e.target.value || null })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              {(
                [
                  ["target_beneficiaries", "Mothers to reach"],
                  ["target_bands", "Bands to lend"],
                  ["target_camps", "Camps to hold"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="text-sm font-medium text-slate-700">
                  {label} (optional)
                  <input
                    type="number"
                    min={0}
                    value={form[key] ?? ""}
                    onChange={(e) =>
                      setForm({ ...form, [key]: num(e.target.value) })
                    }
                    className={`${field} mt-1`}
                  />
                </label>
              ))}
              <div className="sm:col-span-2">
                <ErrorNote error={create.error ?? update.error} />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={saving}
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

      <ErrorNote error={list.error ?? close.error} />

      <div className="mt-6 grid gap-4">
        {list.isLoading && <p className="text-sm text-slate-500">Loading…</p>}
        {list.data?.length === 0 && (
          <p className="text-sm text-slate-500">No programs yet.</p>
        )}
        {list.data?.map((p) => (
          <section
            key={p.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">{p.name}</h2>
                <p className="text-xs text-slate-500">
                  {formatDay(p.starts_on)}
                  {p.ends_on ? ` to ${formatDay(p.ends_on)}` : " onwards"}
                  {p.funder ? ` · ${p.funder}` : ""}
                </p>
              </div>
              <Pill tone={p.status === "active" ? "green" : "slate"}>
                {p.status_label}
              </Pill>
            </div>
            {p.description && (
              <p className="mt-2 text-sm text-slate-600">{p.description}</p>
            )}
            {p.progress && (
              <div className="mt-4 space-y-3">
                <Progress
                  label="Mothers in the program"
                  done={p.progress.beneficiaries_active}
                  target={p.targets.beneficiaries}
                />
                <Progress
                  label="Bands with those mothers"
                  done={p.progress.bands_held}
                  target={p.targets.bands}
                />
                <Progress
                  label="Camps held"
                  done={p.progress.camps_held}
                  target={p.targets.camps}
                />
                <p className="text-xs text-slate-500">
                  {p.progress.camps_scheduled} camp(s) scheduled.
                </p>
              </div>
            )}
            {isAdmin && p.status === "active" && (
              <div className="mt-4 flex flex-wrap gap-2">
                {closing === p.id ? (
                  <>
                    <button
                      type="button"
                      className={btnSmallDanger}
                      disabled={close.isPending}
                      onClick={() =>
                        close.mutate(p.id, {
                          onSuccess: () => setClosing(null),
                        })
                      }
                    >
                      Confirm: close this program
                    </button>
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() => setClosing(null)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className={btnSmall}
                      onClick={() => {
                        setForm(toInput(p));
                        setEditing(p.id);
                      }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      className={btnSmallDanger}
                      onClick={() => setClosing(p.id)}
                    >
                      Close
                    </button>
                  </>
                )}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
