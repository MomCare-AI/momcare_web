"use client";

import { useState } from "react";
import { ArrowLeftRight } from "lucide-react";

import { Choices, Dot, Item, Meter } from "../../components/blocks";
import { Drawer, DrawerPart } from "../../components/Drawer";
import {
  RANGES,
  RANGE_AXIS,
  barsOverTime,
  rangeStart,
  type Range,
} from "../../components/overTime";
import { day } from "../../components/when";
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
  type Movement,
  type MovementKind,
  type SupplyItem,
} from "../types";
import { CATEGORY_ICON, MOVEMENT_ICON } from "../look";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars } from "@/shared/ui/charts";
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
  if (isLoading)
    return <Loader kind="water" size="sm" label="Loading what was recorded" />;
  if (error) return <ErrorNote error={error} />;
  if (!data?.length) return <p className="ngo-text">Nothing recorded yet.</p>;
  return (
    <>
      <InAndOut moves={data} unit={unit} />
      <ul className="ngo-list">
        {data.map((m) => (
          <Item
            key={m.id}
            lead={
              <Dot
                icon={MOVEMENT_ICON[m.kind]}
                tone={m.change > 0 ? "main" : "soft"}
                size={18}
              />
            }
            title={`${m.kind_label}: ${m.change > 0 ? "+" : ""}${m.change} ${unit}`}
            sub={
              <>
                {[
                  m.member ? `To ${m.member.name}` : null,
                  m.camp ? `Camp: ${m.camp.title}` : null,
                  m.batch_number ? `Batch ${m.batch_number}` : null,
                  m.expiry_date ? `Expires ${day(m.expiry_date)}` : null,
                  `By ${m.recorded_by.name}${
                    m.recorded_via === "field_app" ? " (field app)" : ""
                  }`,
                ]
                  .filter(Boolean)
                  .join(" · ")}
                {m.note && <span className="ngo-trail-note">{m.note}</span>}
              </>
            }
            end={<span className="ngo-hint">{day(m.occurred_at)}</span>}
          />
        ))}
      </ul>
    </>
  );
}

/** What came in and what went out, in the item's own unit. */
function InAndOut({ moves, unit }: { moves: Movement[]; unit: string }) {
  const [range, setRange] = useState<Range>("12w");
  const recent = moves.filter(
    (m) => new Date(m.occurred_at).getTime() >= rangeStart(range)
  );
  if (moves.length < 2) return null;
  return (
    <div className="ngo-moves">
      <Choices
        size="sm"
        label="Time range"
        value={range}
        onChange={setRange}
        options={RANGES}
      />
      {recent.length === 0 ? (
        <p className="ngo-hint">Nothing moved in this time.</p>
      ) : (
        <AxisBars
          label="Stock in and out"
          yLabel={`Counted in: ${unit}`}
          xLabel={RANGE_AXIS[range]}
          height={180}
          bars={barsOverTime(
            recent,
            range,
            ["in", "out"] as const,
            (m) => m.occurred_at,
            (m) => (m.change > 0 ? "in" : "out"),
            undefined,
            (m) => Math.abs(m.change)
          )}
          series={[
            { key: "in", label: "In", tone: "main" },
            { key: "out", label: "Out", tone: "lime" },
          ]}
        />
      )}
    </div>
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
    <>
      <section className="ngo-stackgap">
        <p className="ngo-lead">
          <b>{item.on_hand}</b> {item.unit} in stock
        </p>
        {item.reorder_level > 0 && active && (
          <Meter
            value={item.on_hand}
            of={Math.max(item.on_hand, item.reorder_level * 2)}
            mark={item.reorder_level}
            tone={item.low_stock ? "medium" : "main"}
            label={`${item.on_hand} in stock, reorder at ${item.reorder_level}`}
          />
        )}
        <p className="ngo-hint">
          Stock is the total of everything recorded below. Reorder level:{" "}
          {item.reorder_level}.
        </p>
        {item.deactivation_reason && (
          <p className="ngo-text">Retired: {item.deactivation_reason}</p>
        )}
      </section>

      {active && (
        <DrawerPart
          title="Item"
          aside={
            edit === null && (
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
            )
          }
        >
          {edit ? (
            <form onSubmit={saveEdit} className="ngo-box ngo-form">
              <label className="ngo-field ngo-wide">
                Name
                <input
                  maxLength={100}
                  required
                  value={edit.name}
                  onChange={(e) => setEdit({ ...edit, name: e.target.value })}
                  className={field}
                />
              </label>
              <label className="ngo-field">
                Kind
                <SelectField
                  value={edit.category}
                  onChange={(e) =>
                    setEdit({ ...edit, category: e.target.value as Category })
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
                  value={edit.unit}
                  onChange={(e) => setEdit({ ...edit, unit: e.target.value })}
                  className={field}
                />
              </label>
              <label className="ngo-field">
                Reorder when at or below
                <input
                  type="number"
                  min={0}
                  value={edit.reorder}
                  onChange={(e) =>
                    setEdit({ ...edit, reorder: e.target.value })
                  }
                  className={field}
                />
              </label>
              <label className="ngo-field ngo-wide">
                Description (optional)
                <input
                  maxLength={500}
                  value={edit.description}
                  onChange={(e) =>
                    setEdit({ ...edit, description: e.target.value })
                  }
                  className={field}
                />
              </label>
              <div className="ngo-wide ngo-stackgap">
                <ErrorNote error={update.error} />
                <div className="ngo-actions">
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
            <p className="ngo-text">
              {item.category_label}
              {item.description ? ` · ${item.description}` : ""}
            </p>
          )}
        </DrawerPart>
      )}

      {active && (
        <DrawerPart title="Record stock moving">
          {mv === null ? (
            <button
              type="button"
              className={`${btnSmall}`}
              onClick={() => setMv(BLANK)}
            >
              <ArrowLeftRight size={16} strokeWidth={1.9} aria-hidden />
              Record a movement
            </button>
          ) : (
            <form onSubmit={saveMovement} className="ngo-box ngo-form">
              <label className="ngo-field ngo-wide">
                What happened
                <SelectField
                  value={mv.kind}
                  onChange={(e) =>
                    setMv({ ...mv, kind: e.target.value as MovementKind })
                  }
                  className={field}
                >
                  {MOVEMENT_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </SelectField>
              </label>
              <label className="ngo-field">
                {mv.kind === "adjust"
                  ? "Change (negative for fewer)"
                  : `How many ${item.unit}`}
                <input
                  required
                  type="number"
                  min={mv.kind === "adjust" ? undefined : 1}
                  value={mv.quantity}
                  onChange={(e) => setMv({ ...mv, quantity: e.target.value })}
                  className={field}
                />
              </label>
              <label className="ngo-field">
                Batch number (optional)
                <input
                  maxLength={40}
                  value={mv.batch_number}
                  onChange={(e) =>
                    setMv({ ...mv, batch_number: e.target.value })
                  }
                  className={field}
                />
              </label>
              {mv.kind === "receive" && (
                <label className="ngo-field">
                  Expires on (optional)
                  <input
                    type="date"
                    value={mv.expiry_date}
                    onChange={(e) =>
                      setMv({ ...mv, expiry_date: e.target.value })
                    }
                    className={field}
                  />
                </label>
              )}
              {mv.kind === "to_camp" && (
                <label className="ngo-field">
                  Camp
                  {/* Required: the server refuses stock taken to no camp
                      (camp_required), so "Not named" always failed (batch 46). */}
                  <SelectField
                    value={mv.camp}
                    onChange={(e) => setMv({ ...mv, camp: e.target.value })}
                    className={field}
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
                <label className="ngo-field">
                  Woman
                  <SelectField
                    value={mv.member}
                    onChange={(e) => setMv({ ...mv, member: e.target.value })}
                    className={field}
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
              <label className="ngo-field ngo-wide">
                {mv.kind === "adjust" ? "Why (required)" : "Note (optional)"}
                <input
                  maxLength={500}
                  required={mv.kind === "adjust"}
                  value={mv.note}
                  onChange={(e) => setMv({ ...mv, note: e.target.value })}
                  className={field}
                />
              </label>
              <div className="ngo-wide ngo-stackgap">
                <p className="ngo-hint">
                  This is a record of supplies, not a prescription.
                </p>
                <ErrorNote error={record.error} />
                <div className="ngo-actions">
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
        </DrawerPart>
      )}

      <DrawerPart title="Everything recorded">
        <Ledger id={item.id} unit={item.unit} />
      </DrawerPart>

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
              className="ngo-rowform"
              onSubmit={(e) => {
                e.preventDefault();
                retire.mutate({ id: item.id, reason: retiring });
              }}
            >
              <label className="ngo-field">
                Why is it being retired? (optional)
                <input
                  maxLength={500}
                  value={retiring}
                  onChange={(e) => setRetiring(e.target.value)}
                  className={field}
                />
              </label>
              <ErrorNote error={retire.error} />
              <div className="ngo-actions">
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
              <p className="ngo-hint">
                A retired item stays in your records with its history.
              </p>
            </form>
          )}
        </section>
      )}
    </>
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
    <Drawer
      label="Supply item"
      title={item.name}
      lead={
        <Dot
          icon={CATEGORY_ICON[item.category]}
          tone={!item.is_active ? "soft" : item.low_stock ? "medium" : "main"}
        />
      }
      badges={
        !item.is_active ? (
          <Pill tone="slate">Retired</Pill>
        ) : (
          item.low_stock && <Pill tone="amber">Running low</Pill>
        )
      }
      onClose={onClose}
    >
      <Body key={item.updated_at} item={item} />
    </Drawer>
  );
}
