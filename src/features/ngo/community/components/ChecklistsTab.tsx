"use client";

import { useState } from "react";

import { useNgoSession } from "../../hooks/useNgoSession";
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
import { makeCode, splitList } from "../codes";
import { useChecklistMutations, useChecklists } from "../hooks";
import type {
  Checklist,
  ChecklistInput,
  ChecklistItem,
  ChecklistPhase,
  ChecklistStatus,
  ItemType,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

const STATUS_TONE: Record<ChecklistStatus, "slate" | "green" | "amber"> = {
  draft: "amber",
  published: "green",
  retired: "slate",
};
const PHASE_LABEL: Record<ChecklistPhase, string> = {
  antenatal: "Antenatal visits",
  postnatal: "Postnatal visits",
  any: "Any visit",
};
const TYPE_LABEL: Record<ItemType, string> = {
  yes_no: "Yes or no",
  choice: "One of a list",
  number: "A number",
  text: "A short note",
};

interface Row {
  /** Empty until the form is saved; a row loaded from the server keeps its code. */
  code: string;
  label: string;
  type: ItemType;
  required: boolean;
  choices: string;
  min: string;
  max: string;
  unit: string;
}

interface Initial {
  name: string;
  description: string;
  phase: ChecklistPhase;
  rows: Row[];
}

const blankRow = (): Row => ({
  code: "",
  label: "",
  type: "yes_no",
  required: false,
  choices: "",
  min: "",
  max: "",
  unit: "",
});

function toRow(i: ChecklistItem): Row {
  return {
    code: i.code,
    label: i.label,
    type: i.type,
    required: i.required,
    choices: i.choices?.join(", ") ?? "",
    min: i.min?.toString() ?? "",
    max: i.max?.toString() ?? "",
    unit: i.unit ?? "",
  };
}

function toItems(rows: Row[]): ChecklistItem[] {
  const taken = new Set(rows.map((r) => r.code).filter(Boolean));
  return rows.map((r) => {
    const item: ChecklistItem = {
      code: r.code || makeCode(r.label, taken),
      label: r.label.trim(),
      type: r.type,
      required: r.required,
    };
    if (r.type === "choice") item.choices = splitList(r.choices);
    if (r.type === "number") {
      item.min = r.min.trim() === "" ? null : Number(r.min);
      item.max = r.max.trim() === "" ? null : Number(r.max);
      item.unit = r.unit.trim();
    }
    return item;
  });
}

function ChecklistForm({
  initial,
  editingId,
  onDone,
}: {
  initial: Initial;
  /** Set when a draft is edited in place; its name cannot change. */
  editingId: string | null;
  onDone: () => void;
}) {
  const { create, update } = useChecklistMutations();
  const [name, setName] = useState(initial.name);
  const [description, setDescription] = useState(initial.description);
  const [phase, setPhase] = useState(initial.phase);
  const [rows, setRows] = useState<Row[]>(initial.rows);
  const set = (i: number, patch: Partial<Row>) =>
    setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  const saving = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input: ChecklistInput = {
      name: name.trim(),
      description: description.trim(),
      phase,
      items: toItems(rows),
    };
    if (editingId) {
      update.mutate(
        {
          id: editingId,
          input: {
            description: input.description,
            phase: input.phase,
            items: input.items,
          },
        },
        { onSuccess: onDone }
      );
    } else {
      create.mutate(input, { onSuccess: onDone });
    }
  };

  return (
    <div className="mt-6">
      <Panel title={editingId ? "Edit draft" : "New checklist"}>
        <form onSubmit={submit} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Name
              <input
                maxLength={100}
                required
                disabled={editingId !== null}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className={`${field} mt-1`}
              />
            </label>
            <label className="text-sm font-medium text-slate-700">
              Used for
              <SelectField
                value={phase}
                onChange={(e) => setPhase(e.target.value as ChecklistPhase)}
                className={`${field} mt-1`}
              >
                {(Object.keys(PHASE_LABEL) as ChecklistPhase[]).map((p) => (
                  <option key={p} value={p}>
                    {PHASE_LABEL[p]}
                  </option>
                ))}
              </SelectField>
            </label>
            <label className="text-sm font-medium text-slate-700 sm:col-span-2">
              What it is for (optional)
              <input
                maxLength={500}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={`${field} mt-1`}
              />
            </label>
          </div>

          <fieldset>
            <legend className="text-sm font-medium text-slate-700">
              Questions the worker asks
            </legend>
            {rows.map((r, i) => (
              <div
                key={i}
                className="mt-2 grid gap-2 rounded-xl bg-slate-50 p-3 sm:grid-cols-6"
              >
                <input
                  maxLength={200}
                  aria-label={`Question ${i + 1}`}
                  placeholder="Question"
                  value={r.label}
                  onChange={(e) => set(i, { label: e.target.value })}
                  className={`${field} sm:col-span-3`}
                />
                <SelectField
                  aria-label={`Answer type ${i + 1}`}
                  value={r.type}
                  onChange={(e) => set(i, { type: e.target.value as ItemType })}
                  className={`${field} sm:col-span-2`}
                >
                  {(Object.keys(TYPE_LABEL) as ItemType[]).map((t) => (
                    <option key={t} value={t}>
                      {TYPE_LABEL[t]}
                    </option>
                  ))}
                </SelectField>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    className="h-4 w-4 accent-teal-600"
                    checked={r.required}
                    onChange={(e) => set(i, { required: e.target.checked })}
                  />
                  Required
                </label>
                {r.type === "choice" && (
                  <input
                    maxLength={1000}
                    aria-label={`Choices ${i + 1}`}
                    placeholder="Choices, separated by commas"
                    value={r.choices}
                    onChange={(e) => set(i, { choices: e.target.value })}
                    className={`${field} sm:col-span-6`}
                  />
                )}
                {r.type === "number" && (
                  <>
                    <input
                      aria-label={`Lowest ${i + 1}`}
                      type="number"
                      placeholder="Lowest"
                      value={r.min}
                      onChange={(e) => set(i, { min: e.target.value })}
                      className={`${field} sm:col-span-2`}
                    />
                    <input
                      aria-label={`Highest ${i + 1}`}
                      type="number"
                      placeholder="Highest"
                      value={r.max}
                      onChange={(e) => set(i, { max: e.target.value })}
                      className={`${field} sm:col-span-2`}
                    />
                    <input
                      maxLength={20}
                      aria-label={`Unit ${i + 1}`}
                      placeholder="Unit"
                      value={r.unit}
                      onChange={(e) => set(i, { unit: e.target.value })}
                      className={`${field} sm:col-span-2`}
                    />
                  </>
                )}
                <div className="sm:col-span-6">
                  <button
                    type="button"
                    className={btnSmall}
                    disabled={rows.length === 1}
                    onClick={() => setRows(rows.filter((_, j) => j !== i))}
                  >
                    Remove question {i + 1}
                  </button>
                </div>
              </div>
            ))}
            <button
              type="button"
              className={`${btnSmall} mt-2`}
              onClick={() => setRows([...rows, blankRow()])}
            >
              Add a question
            </button>
          </fieldset>

          <ErrorNote error={create.error ?? update.error} />
          <div className="flex gap-2">
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving ? "Saving…" : "Save draft"}
            </button>
            <button type="button" className={btnGhost} onClick={onDone}>
              Cancel
            </button>
          </div>
        </form>
      </Panel>
    </div>
  );
}

export function ChecklistsTab() {
  const list = useChecklists();
  const { action } = useChecklistMutations();
  const isAdmin = useNgoSession()?.roleCode === "ngo_admin";
  const [form, setForm] = useState<null | {
    editingId: string | null;
    initial: Initial;
  }>(null);
  const [open, setOpen] = useState<string | null>(null);
  // Each opening of the form is a fresh form (review batch 46): keyed only by
  // the edited id, "New version" of B after "New version" of A kept A's name
  // and questions (both keyed "new") and Save made A v(n+1).
  const [opened, setOpened] = useState(0);
  const openForm = (next: { editingId: string | null; initial: Initial }) => {
    setOpened((n) => n + 1);
    setForm(next);
  };

  const fromChecklist = (c: Checklist, editing: boolean) =>
    openForm({
      editingId: editing ? c.id : null,
      initial: {
        name: c.name,
        description: c.description,
        phase: c.phase,
        rows: c.items.map(toRow),
      },
    });

  return (
    <>
      <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
        <p className="max-w-2xl text-sm text-slate-500">
          The questions your field workers ask on a home visit. Nothing is
          pre-written: they are yours. A published version cannot be changed;
          make a new version instead.
        </p>
        {isAdmin && form === null && (
          <button
            type="button"
            className={btnPrimary}
            onClick={() =>
              openForm({
                editingId: null,
                initial: {
                  name: "",
                  description: "",
                  phase: "any",
                  rows: [blankRow()],
                },
              })
            }
          >
            New checklist
          </button>
        )}
      </div>

      {form && (
        <ChecklistForm
          key={opened}
          initial={form.initial}
          editingId={form.editingId}
          onDone={() => setForm(null)}
        />
      )}

      <ErrorNote error={list.error ?? action.error} />

      <div className="mt-4 space-y-3">
        {list.isLoading && <p className="text-sm text-slate-500">Loading…</p>}
        {list.data?.length === 0 && (
          <p className="text-sm text-slate-500">No checklists yet.</p>
        )}
        {list.data?.map((c) => (
          <section
            key={c.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h3 className="font-semibold text-slate-900">
                  {c.name} <span className="text-slate-500">v{c.version}</span>
                </h3>
                <p className="text-xs text-slate-500">
                  {PHASE_LABEL[c.phase]} · {c.items.length} question
                  {c.items.length === 1 ? "" : "s"}
                </p>
              </div>
              <Pill tone={STATUS_TONE[c.status]}>
                {c.status === "draft"
                  ? "Draft"
                  : c.status === "published"
                    ? "In use"
                    : "Retired"}
              </Pill>
            </div>
            {c.description && (
              <p className="mt-2 text-sm text-slate-600">{c.description}</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                className={btnSmall}
                aria-expanded={open === c.id}
                onClick={() => setOpen(open === c.id ? null : c.id)}
              >
                {open === c.id ? "Hide questions" : "Show questions"}
              </button>
              {isAdmin && c.status === "draft" && (
                <>
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => fromChecklist(c, true)}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={btnSmall}
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({ id: c.id, action: "publish" })
                    }
                  >
                    Publish
                  </button>
                </>
              )}
              {isAdmin && c.status === "published" && (
                <>
                  <button
                    type="button"
                    className={btnSmall}
                    onClick={() => fromChecklist(c, false)}
                  >
                    New version
                  </button>
                  <button
                    type="button"
                    className={btnSmallDanger}
                    disabled={action.isPending}
                    onClick={() =>
                      action.mutate({ id: c.id, action: "retire" })
                    }
                  >
                    Retire
                  </button>
                </>
              )}
            </div>
            {open === c.id && (
              <ol className="mt-3 list-inside list-decimal space-y-1 text-sm text-slate-700">
                {c.items.map((i) => (
                  <li key={i.code}>
                    {i.label}{" "}
                    <span className="text-slate-500">
                      ({TYPE_LABEL[i.type]}
                      {i.required ? ", required" : ""})
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
