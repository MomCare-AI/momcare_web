"use client";

import { useState } from "react";

import { Drawer } from "../../components/Drawer";
import {
  ErrorNote,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  field,
} from "../../components/ui";
import { useCommunityMembers } from "../../community/hooks";
import { useCamps } from "../../outreach/hooks";
import { useMovements, useSupplyMutations } from "../hooks";
import {
  CATEGORIES,
  MOVEMENT_KINDS,
  type Category,
  type MovementKind,
  type SupplyItem,
} from "../types";
import { SelectField } from "@/shared/ui/SelectField";

interface MovementForm {
  kind: MovementKind;
  quantity: string;
  batch_number: string;
  expiry_date: string;
  camp: string;
  member: string;
  note: string;
}

const BLANK: MovementForm = {
  kind: "receive",
  quantity: "",
  batch_number: "",
  expiry_date: "",
  camp: "",
  member: "",
  note: "",
};

function Ledger({ id, unit }: { id: string; unit: string }) {
  const { data, isLoading, error } = useMovements(id);
  if (isLoading) return <p className="text-sm text-slate-500">Loading…</p>;
  if (error) return <ErrorNote error={error} />;
  if (!data?.length)
    return <p className="text-sm text-slate-500">Nothing recorded yet.</p>;
  return (
    <ul className="space-y-2">
      {data.map((m) => (
        <li key={m.id} className="rounded-xl bg-slate-50 px-3 py-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-medium text-slate-900">
              {m.kind_label}: {m.change > 0 ? "+" : ""}
              {m.change} {unit}
            </span>
            <span className="text-xs text-slate-500">
              {new Date(m.occurred_at).toLocaleDateString()}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            {[
              m.member ? `To ${m.member.name}` : null,
              m.camp ? `Camp: ${m.camp.title}` : null,
              m.batch_number ? `Batch ${m.batch_number}` : null,
              m.expiry_date ? `Expires ${m.expiry_date}` : null,
              `By ${m.recorded_by.name}${
                m.recorded_via === "field_app" ? " (field app)" : ""
              }`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          {m.note && <p className="text-xs text-slate-600">{m.note}</p>}
        </li>
      ))}
    </ul>
  );
}

function Body({ item }: { item: SupplyItem }) {
  const { update, retire, record } = useSupplyMutations();
  const camps = useCamps();
  const members = useCommunityMembers({
    search: "",
    status: "active",
    worker: "",
  });
  const [edit, setEdit] = useState<null | {
    name: string;
    category: Category;
    unit: string;
    reorder: string;
    description: string;
  }>(null);
  const [mv, setMv] = useState<MovementForm | null>(null);
  const [retiring, setRetiring] = useState<string | null>(null);
  const active = item.is_active;

  const saveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    update.mutate(
      {
        id: item.id,
        input: {
          name: edit.name.trim(),
          category: edit.category,
          unit: edit.unit.trim(),
          reorder_level: Number(edit.reorder) || 0,
          description: edit.description.trim(),
        },
      },
      { onSuccess: () => setEdit(null) }
    );
  };

  const saveMovement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mv) return;
    const quantity = Number(mv.quantity);
    record.mutate(
      {
        id: item.id,
        movement: {
          kind: mv.kind,
          quantity,
          batch_number: mv.batch_number.trim(),
          expiry_date: mv.expiry_date || null,
          camp: mv.kind === "to_camp" && mv.camp ? mv.camp : null,
          member: mv.kind === "distribute" && mv.member ? mv.member : null,
          note: mv.note.trim(),
        },
      },
      { onSuccess: () => setMv(null) }
    );
  };

  return (
    <div className="space-y-6 px-5 pb-8">
      <section className="flex flex-wrap items-center gap-3">
        <p className="text-3xl font-bold text-slate-900">
          {item.on_hand}{" "}
          <span className="text-base font-medium text-slate-500">
            {item.unit} in stock
          </span>
        </p>
        {item.low_stock && active && <Pill tone="amber">Running low</Pill>}
        {!active && <Pill tone="slate">Retired</Pill>}
        <p className="w-full text-xs text-slate-500">
          Stock is the total of everything recorded below. Reorder level:{" "}
          {item.reorder_level}.
        </p>
        {item.deactivation_reason && (
          <p className="w-full text-sm text-slate-600">
            Retired: {item.deactivation_reason}
          </p>
        )}
      </section>

      {active && (
        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              Item
            </h3>
            {edit === null && (
              <button
                type="button"
                className={btnSmall}
                onClick={() =>
                  setEdit({
                    name: item.name,
                    category: item.category,
                    unit: item.unit,
                    reorder: String(item.reorder_level),
                    description: item.description,
                  })
                }
              >
                Edit item
              </button>
            )}
          </div>
          {edit ? (
            <form
              onSubmit={saveEdit}
              className="mt-3 grid gap-3 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Name
                <input
                  maxLength={100}
                  required
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Kind
                <SelectField
                  value={edit.category}
                  onChange={(e) =>
                    setEdit({ ...edit, category: e.target.value as Category })
                  }
                  className={`${field} mt-1`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Counted in
                <input
                  maxLength={20}
                  required
                  value={edit.unit}
                  onChange={(e) => setEdit({ ...edit, unit: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Reorder when at or below
                <input
                  type="number"
                  min={0}
                  value={edit.reorder}
                  onChange={(e) =>
                    setEdit({ ...edit, reorder: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Description (optional)
                <input
                  maxLength={500}
                  value={edit.description}
                  onChange={(e) =>
                    setEdit({ ...edit, description: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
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
                    onClick={() => setEdit(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          ) : (
            <p className="mt-2 text-sm text-slate-600">
              {item.category_label}
              {item.description ? ` · ${item.description}` : ""}
            </p>
          )}
        </section>
      )}

      {active && (
        <section>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Record stock moving
          </h3>
          {mv === null ? (
            <button
              type="button"
              className={`${btnSmall} mt-2`}
              onClick={() => setMv(BLANK)}
            >
              Record a movement
            </button>
          ) : (
            <form
              onSubmit={saveMovement}
              className="mt-3 grid gap-3 rounded-xl border border-slate-200 p-3 sm:grid-cols-2"
            >
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                What happened
                <SelectField
                  value={mv.kind}
                  onChange={(e) =>
                    setMv({ ...mv, kind: e.target.value as MovementKind })
                  }
                  className={`${field} mt-1`}
                >
                  {MOVEMENT_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="text-sm font-medium text-slate-700">
                {mv.kind === "adjust"
                  ? "Change (negative for fewer)"
                  : `How many ${item.unit}`}
                <input
                  required
                  type="number"
                  min={mv.kind === "adjust" ? undefined : 1}
                  value={mv.quantity}
                  onChange={(e) => setMv({ ...mv, quantity: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Batch number (optional)
                <input
                  maxLength={40}
                  value={mv.batch_number}
                  onChange={(e) =>
                    setMv({ ...mv, batch_number: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              {mv.kind === "receive" && (
                <label className="text-sm font-medium text-slate-700">
                  Expires on (optional)
                  <input
                    type="date"
                    value={mv.expiry_date}
                    onChange={(e) =>
                      setMv({ ...mv, expiry_date: e.target.value })
                    }
                    className={`${field} mt-1`}
                  />
                </label>
              )}
              {mv.kind === "to_camp" && (
                <label className="text-sm font-medium text-slate-700">
                  Camp
                  {/* Required: the server refuses stock taken to no camp
                      (camp_required), so "Not named" always failed (batch 46). */}
                  <SelectField
                    value={mv.camp}
                    onChange={(e) => setMv({ ...mv, camp: e.target.value })}
                    className={`${field} mt-1`}
                    required
                  >
                    <option value="" disabled>
                      Choose the camp
                    </option>
                    {camps.data?.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title}
                      </option>
                    ))}
                  </SelectField>
                </label>
              )}
              {mv.kind === "distribute" && (
                <label className="text-sm font-medium text-slate-700">
                  Woman
                  <SelectField
                    value={mv.member}
                    onChange={(e) => setMv({ ...mv, member: e.target.value })}
                    className={`${field} mt-1`}
                  >
                    <option value="">Not named</option>
                    {members.data
                      ?.filter((m) => !m.deidentified)
                      .map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.name}
                        </option>
                      ))}
                  </SelectField>
                </label>
              )}
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                {mv.kind === "adjust" ? "Why (required)" : "Note (optional)"}
                <input
                  maxLength={500}
                  required={mv.kind === "adjust"}
                  value={mv.note}
                  onChange={(e) => setMv({ ...mv, note: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">
                  This is a record of supplies, not a prescription.
                </p>
                <ErrorNote error={record.error} />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={record.isPending}
                  >
                    {record.isPending ? "Saving…" : "Record"}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setMv(null)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      )}

      <section>
        <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          Everything recorded
        </h3>
        <div className="mt-2">
          <Ledger id={item.id} unit={item.unit} />
        </div>
      </section>

      {active && (
        <section>
          {retiring === null ? (
            <button
              type="button"
              className={btnSmallDanger}
              onClick={() => setRetiring("")}
            >
              Retire this item
            </button>
          ) : (
            <form
              className="space-y-2"
              onSubmit={(e) => {
                e.preventDefault();
                retire.mutate({ id: item.id, reason: retiring });
              }}
            >
              <label className="block text-sm font-medium text-slate-700">
                Why is it being retired? (optional)
                <input
                  maxLength={500}
                  value={retiring}
                  onChange={(e) => setRetiring(e.target.value)}
                  className={`${field} mt-1`}
                />
              </label>
              <ErrorNote error={retire.error} />
              <div className="flex gap-2">
                <button
                  type="submit"
                  className={btnSmallDanger}
                  disabled={retire.isPending}
                >
                  Confirm retire
                </button>
                <button
                  type="button"
                  className={btnSmall}
                  onClick={() => setRetiring(null)}
                >
                  Back
                </button>
              </div>
              <p className="text-xs text-slate-500">
                A retired item stays in your records with its history.
              </p>
            </form>
          )}
        </section>
      )}
    </div>
  );
}

export function SupplyDrawer({
  item,
  onClose,
}: {
  item: SupplyItem;
  onClose: () => void;
}) {
  return (
    <Drawer label="Supply item" title={item.name} onClose={onClose}>
      <Body key={item.updated_at} item={item} />
    </Drawer>
  );
}
