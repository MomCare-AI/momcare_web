"use client";

import { useState } from "react";
import { Package, PackageCheck, PackagePlus, Plus } from "lucide-react";

import {
  ErrorNote,
  PageHeader,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  field,
} from "@/features/ngo/components/ui";
import {
  Card,
  Dot,
  Empty,
  EmptyRow,
  Facts,
  Figures,
  FormCard,
  Item,
  Meter,
  TableCard,
  useSteps,
} from "@/features/ngo/components/blocks";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import { CATEGORY_ICON } from "@/features/ngo/supplies/look";
import { kindBars } from "@/features/ngo/supplies/numbers";
import { AxisBars } from "@/shared/ui/charts";
import { SupplyDrawer } from "@/features/ngo/supplies/components/SupplyDrawer";
import { useSupplies, useSupplyMutations } from "@/features/ngo/supplies/hooks";
import { daysFromToday } from "@/features/ngo/components/when";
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
  const steps = useSteps(list.data);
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
    <div className="ngo-stack">
      <PageHeader
        title="Supplies"
        subtitle="Tablets, kits and strips your team holds. Stock is the total of what you record."
        action={
          !adding ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => setAdding(true)}
            >
              <Plus size={17} strokeWidth={1.9} aria-hidden />
              Add an item
            </button>
          ) : undefined
        }
      />

      {adding && (
        <FormCard
          icon={PackagePlus}
          title="New item"
          text="A new item starts at zero. Record what you received once it is added."
          onSubmit={submit}
        >
          <label className="ngo-field ngo-wide">
            Name
            <input
              maxLength={100}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Kind
            <SelectField
              value={form.category}
              onChange={(e) =>
                setForm({ ...form, category: e.target.value as Category })
              }
              className={field}
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Counted in
            <input
              maxLength={20}
              required
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Reorder when at or below
            <input
              type="number"
              min={0}
              value={form.reorder}
              onChange={(e) => setForm({ ...form, reorder: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Description (optional)
            <input
              maxLength={500}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className={field}
            />
          </label>
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={create.error} />
            <div className="ngo-actions">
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
        </FormCard>
      )}

      <ErrorNote error={list.error} />

      {!!list.data?.length && (
        <Overview items={list.data} onOpen={(id) => setOpen(id)} />
      )}

      <TableCard
        title="Stock"
        count={list.data?.length}
        more={steps.more}
        tools={
          <>
            <label className="ngo-check">
              <input
                type="checkbox"
                className="ngo-switch"
                checked={filters.lowOnly}
                onChange={(e) =>
                  setFilters({ ...filters, lowOnly: e.target.checked })
                }
              />
              Running low only
            </label>
            <div className="ngo-select">
              <SelectField
                aria-label="Filter by kind"
                value={filters.category}
                onChange={(e) =>
                  setFilters({ ...filters, category: e.target.value })
                }
                className={field}
              >
                <option value="">All kinds</option>
                {CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div className="ngo-select" data-narrow="true">
              <SelectField
                aria-label="Filter by state"
                value={filters.active}
                onChange={(e) =>
                  setFilters({ ...filters, active: e.target.value })
                }
                className={field}
              >
                <option value="true">In use</option>
                <option value="false">Retired</option>
                <option value="all">All</option>
              </SelectField>
            </div>
          </>
        }
      >
        <thead>
          <tr>
            <th>Item</th>
            <th>Kind</th>
            <th>In stock</th>
            <th>Reorder at</th>
            <th>State</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {list.isLoading && <TableRowsSkeleton cols={6} />}
          {list.data?.length === 0 && (
            <EmptyRow
              cols={6}
              icon={Package}
              title="Nothing matches."
              text={
                filters.lowOnly
                  ? "Nothing is running low."
                  : "Add the tablets, kits and strips your team hands out."
              }
            />
          )}
          {steps.rows?.map((i) => (
            <tr key={i.id}>
              <td className="mc-dtable-primary">
                <span className="ngo-who">
                  <Dot
                    icon={CATEGORY_ICON[i.category]}
                    tone={
                      !i.is_active ? "soft" : i.low_stock ? "medium" : "main"
                    }
                    size={18}
                  />
                  <button
                    type="button"
                    className="ngo-namebtn"
                    aria-label={`See ${i.name}`}
                    onClick={() => setOpen(i.id)}
                  >
                    {i.name}
                  </button>
                </span>
              </td>
              <td>{i.category_label}</td>
              <td>
                <span className="ngo-stock">
                  <b>
                    {i.on_hand} {i.unit}
                  </b>
                  {i.reorder_level > 0 && (
                    <Meter
                      value={i.on_hand}
                      of={Math.max(i.on_hand, i.reorder_level * 2)}
                      mark={i.reorder_level}
                      tone={i.low_stock ? "medium" : "main"}
                      label={`${i.on_hand} in stock, reorder at ${i.reorder_level}`}
                    />
                  )}
                </span>
              </td>
              <td>
                {i.reorder_level > 0 ? (
                  i.reorder_level
                ) : (
                  <span className="ngo-hint">Not set</span>
                )}
              </td>
              <td>
                {!i.is_active ? (
                  <Pill tone="slate">Retired</Pill>
                ) : i.low_stock ? (
                  <Pill tone="amber">Running low</Pill>
                ) : (
                  <Pill tone="green">OK</Pill>
                )}
              </td>
              <td>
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
      </TableCard>

      {opened && <SupplyDrawer item={opened} onClose={() => setOpen(null)} />}
    </div>
  );
}

/** What there is of each kind, and what to order now. */
function Overview({
  items,
  onOpen,
}: {
  items: SupplyItem[];
  onOpen: (id: string) => void;
}) {
  const active = items.filter((i) => i.is_active);
  const low = active
    .filter((i) => i.low_stock)
    .sort(
      (a, b) =>
        a.on_hand / (a.reorder_level || 1) - b.on_hand / (b.reorder_level || 1)
    );
  if (!active.length) return null;
  return (
    <div className="ngo-split">
      <Card title="Items by kind">
        <div className="ngo-plot">
          <Figures
            items={[
              { label: "items in use", value: active.length },
              { label: "to order now", value: low.length },
              {
                label: "used up",
                value: active.filter((i) => i.on_hand <= 0).length,
              },
            ]}
          />
          <AxisBars
            label="Items by kind"
            yLabel="Items"
            height={214}
            bars={kindBars(active)}
            series={[
              { key: "ok", label: "Enough", tone: "main" },
              {
                key: "low",
                label: "At or below the reorder level",
                tone: "medium",
              },
            ]}
          />
        </div>
      </Card>
      <Card title="Order now" count={low.length || undefined}>
        {low.length === 0 ? (
          <Empty
            icon={PackageCheck}
            tone="lime"
            title="Enough of everything"
            text="Nothing in this list has reached its reorder level."
          />
        ) : (
          <ul className="ngo-list ngo-scroll">
            {low.map((i) => (
              <Item
                key={i.id}
                lead={
                  <Dot
                    icon={CATEGORY_ICON[i.category]}
                    tone="medium"
                    size={18}
                  />
                }
                title={i.name}
                sub={`${i.on_hand} left, reorder at ${i.reorder_level}`}
                onClick={() => onOpen(i.id)}
                label={`See ${i.name}, ${i.on_hand} left`}
              />
            ))}
          </ul>
        )}
        <div className="ngo-card-foot">
          <Facts
            items={[
              {
                label: "Next to order (under twice the reorder level)",
                value: active.filter(
                  (i) => !i.low_stock && i.on_hand < 2 * i.reorder_level
                ).length,
              },
              {
                label: "Changed in the last 7 days",
                value: active.filter((i) => daysFromToday(i.updated_at) > -7)
                  .length,
              },
            ]}
          />
        </div>
      </Card>
    </div>
  );
}
