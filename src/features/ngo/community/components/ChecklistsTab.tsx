"use client";

import { useState } from "react";
import { ListChecks, Plus } from "lucide-react";

import { Card, Dot, Empty, FormCard } from "../../components/blocks";
import { HubAside } from "@/shared/ui/HubAside";
import { Loader } from "@/shared/ui/Loader";
import { useNgoSession } from "../../hooks/useNgoSession";
import {
  ErrorNote,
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
    <FormCard
      icon={ListChecks}
      title={editingId ? "Edit draft" : "New checklist"}
      text="Write the questions in the words your field workers use. Publish it when it is ready."
      onSubmit={submit}
    >
      <label className="ngo-field">
        Name
        <input
          maxLength={100}
          required
          disabled={editingId !== null}
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
      </label>
      <label className="ngo-field">
        Used for
        <SelectField
          value={phase}
          onChange={(e) => setPhase(e.target.value as ChecklistPhase)}
          className={field}
        >
          {(Object.keys(PHASE_LABEL) as ChecklistPhase[]).map((p) => (
            <option key={p} value={p}>
              {PHASE_LABEL[p]}
            </option>
          ))}
        </SelectField>
      </label>
      <label className="ngo-field ngo-wide">
        What it is for (optional)
        <input
          maxLength={500}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className={field}
        />
      </label>

      <fieldset className="ngo-wide ngo-group">
        <legend>Questions the worker asks</legend>
        {rows.map((r, i) => (
          <div key={i} className="ngo-box ngo-question">
            <input
              maxLength={200}
              aria-label={`Question ${i + 1}`}
              placeholder="Question"
              value={r.label}
              onChange={(e) => set(i, { label: e.target.value })}
              className={`${field} ngo-q-text`}
            />
            <SelectField
              aria-label={`Answer type ${i + 1}`}
              value={r.type}
              onChange={(e) => set(i, { type: e.target.value as ItemType })}
              className={`${field} ngo-q-type`}
            >
              {(Object.keys(TYPE_LABEL) as ItemType[]).map((t) => (
                <option key={t} value={t}>
                  {TYPE_LABEL[t]}
                </option>
              ))}
            </SelectField>
            <label className="ngo-check">
              <input
                type="checkbox"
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
                className={`${field} ngo-q-all`}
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
                  className={`${field} ngo-q-type`}
                />
                <input
                  aria-label={`Highest ${i + 1}`}
                  type="number"
                  placeholder="Highest"
                  value={r.max}
                  onChange={(e) => set(i, { max: e.target.value })}
                  className={`${field} ngo-q-type`}
                />
                <input
                  maxLength={20}
                  aria-label={`Unit ${i + 1}`}
                  placeholder="Unit"
                  value={r.unit}
                  onChange={(e) => set(i, { unit: e.target.value })}
                  className={`${field} ngo-q-type`}
                />
              </>
            )}
            <div className="ngo-q-all">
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
          className={btnSmall}
          onClick={() => setRows([...rows, blankRow()])}
        >
          <Plus size={15} strokeWidth={1.9} aria-hidden />
          Add a question
        </button>
      </fieldset>

      {!!(create.error ?? update.error) && (
        <div className="ngo-wide">
          <ErrorNote error={create.error ?? update.error} />
        </div>
      )}
      <div className="ngo-actions ngo-wide">
        <button type="submit" className={btnPrimary} disabled={saving}>
          {saving ? "Saving…" : "Save draft"}
        </button>
        <button type="button" className={btnGhost} onClick={onDone}>
          Cancel
        </button>
      </div>
    </FormCard>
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
      <HubAside>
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
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            New checklist
          </button>
        )}
      </HubAside>
      <p className="ngo-text">
        The questions your field workers ask on a home visit. A published
        version cannot be changed; make a new version instead.
      </p>

      {form && (
        <ChecklistForm
          key={opened}
          initial={form.initial}
          editingId={form.editingId}
          onDone={() => setForm(null)}
        />
      )}

      <ErrorNote error={list.error ?? action.error} />

      <div className="ngo-programs">
        {list.isLoading && (
          <div className="ngo-waiting">
            <Loader kind="water" label="Loading" />
          </div>
        )}
        {list.data?.length === 0 && (
          <Card>
            <Empty
              icon={ListChecks}
              title="No checklists yet."
              text="Nothing is pre-written. Your administrator writes the first one."
            />
          </Card>
        )}
        {list.data?.map((c) => (
          <section key={c.id} className="ngo-card">
            <div className="ngo-program-head">
              <Dot
                icon={ListChecks}
                tone={
                  c.status === "published"
                    ? "main"
                    : c.status === "draft"
                      ? "lime"
                      : undefined
                }
              />
              <div className="ngo-item-main">
                <h3 className="ngo-card-title">
                  {c.name} <span className="ngo-card-total">v{c.version}</span>
                </h3>
                <p className="ngo-card-note">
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
            {c.description && <p className="ngo-text">{c.description}</p>}
            <div className="ngo-actions">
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
              <ol className="ngo-questions">
                {c.items.map((i) => (
                  <li key={i.code}>
                    {i.label}{" "}
                    <span className="ngo-hint">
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
