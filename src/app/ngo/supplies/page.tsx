"use client";

import { useState } from "react";

import {
  ErrorNote,
  PageHeader,
  Panel,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
  filterField,
} from "@/features/ngo/components/ui";
import { SupplyDrawer } from "@/features/ngo/supplies/components/SupplyDrawer";
import { useSupplies, useSupplyMutations } from "@/features/ngo/supplies/hooks";
import {
  CATEGORIES,
  type Category,
  type SupplyFilters,
  type SupplyItem,
} from "@/features/ngo/supplies/types";
import { SelectField } from "@/shared/ui/SelectField";

const BLANK_FILTERS: SupplyFilters = {
  category: "",
  active: "true",
  lowOnly: false,
};

export default function NgoSuppliesPage() {
  const [filters, setFilters] = useState(BLANK_FILTERS);
  const list = useSupplies(filters);
  const { create } = useSupplyMutations();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    category: "ifa_tablets" as Category,
    unit: "tablet",
    reorder: "0",
    description: "",
  });
  // The drawer reads the live row, so stock on hand updates after each movement.
  // An item the current filter no longer lists (a receipt lifted it above
  // "running low", or it was just created in another category) keeps the last
  // copy seen, instead of the drawer closing or never opening (batch 46).
  const live = list.data?.find((i) => i.id === open) ?? null;
  const [lastSeen, setLastSeen] = useState<SupplyItem | null>(null);
  if (live && live !== lastSeen) setLastSeen(live);
  const opened = live ?? (lastSeen?.id === open ? lastSeen : null);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    create.mutate(
      {
        name: form.name.trim(),
        category: form.category,
        unit: form.unit.trim(),
        reorder_level: Number(form.reorder) || 0,
        description: form.description.trim(),
      },
      {
        onSuccess: (item) => {
          setAdding(false);
          setLastSeen(item);
          setOpen(item.id);
          setForm({ ...form, name: "", description: "" });
        },
      }
    );
  };

  return (
    <>
      <PageHeader
        title="Supplies"
        subtitle="Tablets, kits and strips your team holds. Stock is the total of what you record, so every change has a reason and a date."
        action={
          !adding ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setAdding(true)}
            >
              Add an item
            </button>
          ) : undefined
        }
      />

      {adding && (
        <div className="mt-6">
          <Panel title="New item">
            <form onSubmit={submit} className="grid gap-3 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Name
                <input
                  maxLength={100}
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Kind
                <SelectField
                  value={form.category}
                  onChange={(e) =>
                    setForm({ ...form, category: e.target.value as Category })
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
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value })}
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Reorder when at or below
                <input
                  type="number"
                  min={0}
                  value={form.reorder}
                  onChange={(e) =>
                    setForm({ ...form, reorder: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Description (optional)
                <input
                  maxLength={500}
                  value={form.description}
                  onChange={(e) =>
                    setForm({ ...form, description: e.target.value })
                  }
                  className={`${field} mt-1`}
                />
              </label>
              <div className="sm:col-span-2">
                <p className="text-xs text-slate-500">
                  A new item starts at zero. Record what you received once it is
                  added.
                </p>
                <ErrorNote error={create.error} />
                <div className="mt-3 flex gap-2">
                  <button
                    type="submit"
                    className={btnPrimary}
                    disabled={create.isPending}
                  >
                    {create.isPending ? "Adding…" : "Add"}
                  </button>
                  <button
                    type="button"
                    className={btnGhost}
                    onClick={() => setAdding(false)}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </form>
          </Panel>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <SelectField
          aria-label="Filter by kind"
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className={filterField}
        >
          <option value="">All kinds</option>
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          aria-label="Filter by state"
          value={filters.active}
          onChange={(e) => setFilters({ ...filters, active: e.target.value })}
          className={filterField}
        >
          <option value="true">In use</option>
          <option value="false">Retired</option>
          <option value="all">All</option>
        </SelectField>
        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="h-4 w-4 accent-teal-600"
            checked={filters.lowOnly}
            onChange={(e) =>
              setFilters({ ...filters, lowOnly: e.target.checked })
            }
          />
          Running low only
        </label>
      </div>

      <ErrorNote error={list.error} />

      <div className="mt-4 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Kind</th>
              <th className="px-4 py-3">In stock</th>
              <th className="px-4 py-3">Reorder at</th>
              <th className="px-4 py-3">State</th>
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
                  Nothing matches.
                </td>
              </tr>
            )}
            {list.data?.map((i) => (
              <tr key={i.id}>
                <td className="px-4 py-3 font-medium text-slate-900">
                  {i.name}
                </td>
                <td className="px-4 py-3 text-slate-600">{i.category_label}</td>
                <td className="px-4 py-3 text-slate-900">
                  {i.on_hand} {i.unit}
                </td>
                <td className="px-4 py-3 text-slate-600">{i.reorder_level}</td>
                <td className="px-4 py-3">
                  {!i.is_active ? (
                    <Pill tone="slate">Retired</Pill>
                  ) : i.low_stock ? (
                    <Pill tone="amber">Running low</Pill>
                  ) : (
                    <Pill tone="green">OK</Pill>
                  )}
                </td>
                <td className="px-4 py-3">
                  <button
                    type="button"
                    className={btnSmall}
                    aria-label={`Open ${i.name}`}
                    onClick={() => setOpen(i.id)}
                  >
                    Open
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {opened && <SupplyDrawer item={opened} onClose={() => setOpen(null)} />}
    </>
  );
}
