"use client";

import { useState } from "react";
import {
  CalendarDays,
  HeartHandshake,
  Pencil,
  Plus,
  Users,
  Watch,
  type LucideIcon,
} from "lucide-react";

import { useNgoSession } from "@/features/ngo/hooks/useNgoSession";
import {
  Card,
  Choices,
  Dot,
  Empty,
  Figures,
  FormCard,
  Meter,
} from "@/features/ngo/components/blocks";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnGhost,
  btnPrimary,
  btnSmall,
  btnSmallDanger,
  btnSmallDangerSolid,
  field,
  label,
} from "@/features/ngo/components/ui";
import { day, daysFromToday } from "@/features/ngo/components/when";
import {
  useProgrammeMutations,
  useProgrammes,
} from "@/features/ngo/outreach/hooks";
import type { Programme, ProgrammeInput } from "@/features/ngo/outreach/types";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars } from "@/shared/ui/charts";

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

type Goal = "mothers" | "bands" | "camps";

const GOALS: { value: Goal; label: string; counted: string }[] = [
  { value: "mothers", label: "Mothers", counted: "mothers in programs" },
  { value: "bands", label: "Bands", counted: "bands with mothers" },
  { value: "camps", label: "Camps", counted: "camps held" },
];

/** How far a program got with one of its goals; `target` null when none was set. */
function goalOf(p: Programme, goal: Goal) {
  if (!p.progress) return { done: 0, target: null };
  if (goal === "mothers")
    return {
      done: p.progress.beneficiaries_active,
      target: p.targets.beneficiaries,
    };
  if (goal === "bands")
    return { done: p.progress.bands_held, target: p.targets.bands };
  return { done: p.progress.camps_held, target: p.targets.camps };
}

/** Reads "12 of 40" for a target, or just the count when there is no target. */
function Progress({
  label: name,
  icon: Icon,
  done,
  target,
}: {
  label: string;
  icon: LucideIcon;
  done: number;
  target: number | null;
}) {
  const pct = target ? Math.min(100, Math.round((done / target) * 100)) : null;
  return (
    <div className="ngo-goal">
      <Icon size={18} strokeWidth={1.9} aria-hidden />
      <span>{name}</span>
      <span>
        <b>{done}</b>
        {target ? ` of ${target}` : ""}
      </span>
      {pct !== null && (
        <div
          role="progressbar"
          aria-label={name}
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <Meter
            value={pct}
            tone={pct >= 100 ? "lime" : "main"}
            label={`${pct} percent`}
          />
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
  const saveError = create.error ?? update.error;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = { ...form, name: form.name.trim() };
    if (editing === "new") create.mutate(input, { onSuccess: stop });
    else if (editing)
      update.mutate({ id: editing, input }, { onSuccess: stop });
  };

  // One program has nothing to stand beside.
  const compared = list.data?.filter((p) => p.progress) ?? [];

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Programs"
        subtitle="What your bands and camps are run under, against each target."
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
              <Plus size={17} strokeWidth={1.9} aria-hidden />
              New program
            </button>
          ) : undefined
        }
      />

      {editing !== null && (
        <FormCard
          icon={editing === "new" ? HeartHandshake : Pencil}
          title={editing === "new" ? "New program" : "Edit program"}
          text="Targets are optional. A target you set shows as progress on the program's card."
          onSubmit={submit}
        >
          <label className={`${label} ngo-wide`}>
            Name
            <input
              maxLength={150}
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={field}
            />
          </label>
          <label className={`${label} ngo-wide`}>
            What it is for (optional)
            <input
              maxLength={2000}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
              className={field}
            />
          </label>
          <label className={label}>
            Funder (optional)
            <input
              maxLength={150}
              value={form.funder}
              onChange={(e) => setForm({ ...form, funder: e.target.value })}
              className={field}
            />
          </label>
          <label className={label}>
            Starts on
            <input
              required
              type="date"
              value={form.starts_on}
              onChange={(e) => setForm({ ...form, starts_on: e.target.value })}
              className={field}
            />
          </label>
          <label className={label}>
            Ends on (optional)
            <input
              type="date"
              value={form.ends_on ?? ""}
              onChange={(e) =>
                setForm({ ...form, ends_on: e.target.value || null })
              }
              className={field}
            />
          </label>
          {(
            [
              ["target_beneficiaries", "Mothers to reach"],
              ["target_bands", "Bands to lend"],
              ["target_camps", "Camps to hold"],
            ] as const
          ).map(([key, name]) => (
            <label key={key} className={label}>
              {name} (optional)
              <input
                type="number"
                min={0}
                value={form[key] ?? ""}
                onChange={(e) =>
                  setForm({ ...form, [key]: num(e.target.value) })
                }
                className={field}
              />
            </label>
          ))}
          {!!saveError && (
            <div className="ngo-wide">
              <ErrorNote error={saveError} />
            </div>
          )}
          <div className="ngo-actions ngo-wide">
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </button>
            <button type="button" className={btnGhost} onClick={stop}>
              Cancel
            </button>
          </div>
        </FormCard>
      )}

      <ErrorNote error={list.error ?? close.error} />

      {compared.length > 1 && <Compare programs={compared} />}

      {list.isLoading && (
        <div className="ngo-waiting">
          <Loader kind="water" label="Loading programs" />
        </div>
      )}
      {list.data?.length === 0 && (
        <Card>
          <Empty
            icon={HeartHandshake}
            title="No programs yet."
            text={
              isAdmin
                ? "Create one to group your bands, mothers and camps, and to follow its targets."
                : "Your administrator creates them. They show here with their targets."
            }
          />
        </Card>
      )}
      {!!list.data?.length && (
        <div className="ngo-programs">
          {list.data.map((p) => (
            <ProgramCard key={p.id} program={p}>
              {isAdmin && p.status === "active" && (
                <div className="ngo-actions ngo-card-foot">
                  {closing === p.id ? (
                    <>
                      <button
                        type="button"
                        className={btnSmallDangerSolid}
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
            </ProgramCard>
          ))}
        </div>
      )}
    </div>
  );
}

/** Every program beside the others, for one goal at a time. */
function Compare({ programs }: { programs: Programme[] }) {
  const [goal, setGoal] = useState<Goal>("mothers");
  const rows = programs.map((p) => ({ p, ...goalOf(p, goal) }));
  const done = rows.reduce((n, r) => n + r.done, 0);
  const target = rows.reduce((n, r) => n + (r.target ?? 0), 0);
  // Only programs with a target can be ahead of or behind it.
  const doneOfTarget = rows.reduce(
    (n, r) => n + (r.target ? Math.min(r.done, r.target) : 0),
    0
  );
  const word = GOALS.find((g) => g.value === goal)!;
  return (
    <Card
      title={`${word.label} against target`}
      tools={
        <Choices
          size="sm"
          label="Goal"
          value={goal}
          onChange={setGoal}
          options={GOALS}
        />
      }
    >
      <div className="ngo-plot">
        <Figures
          items={[
            { label: word.counted, value: done },
            { label: "target in all", value: target || "—" },
            {
              label: "of the target",
              value: target ? Math.round((doneOfTarget / target) * 100) : "—",
              unit: target ? "%" : undefined,
            },
          ]}
        />
        <AxisBars
          label={`${word.label} against target, by program`}
          yLabel={word.label}
          xLabel="Program"
          height={222}
          series={[
            { key: "done", label: "Reached", tone: "main" },
            { key: "left", label: "Still to go", tone: "soft" },
          ]}
          bars={rows.map(({ p, done: d, target: t }) => ({
            key: p.id,
            label: p.name,
            parts: [
              { key: "done", value: d },
              { key: "left", value: Math.max(0, (t ?? d) - d) },
            ],
          }))}
        />
      </div>
    </Card>
  );
}

function ProgramCard({
  program: p,
  children,
}: {
  program: Programme;
  children: React.ReactNode;
}) {
  const left = p.ends_on ? daysFromToday(p.ends_on) : null;
  const active = p.status === "active";
  return (
    <section className="ngo-card" data-closed={!active || undefined}>
      <div className="ngo-program-head">
        <Dot icon={HeartHandshake} tone={active ? "lime" : undefined} />
        <div className="ngo-item-main">
          <h2 className="ngo-card-title">{p.name}</h2>
          <p className="ngo-card-note">
            {day(p.starts_on)}
            {p.ends_on ? ` to ${day(p.ends_on)}` : " onwards"}
            {p.funder ? ` · ${p.funder}` : ""}
          </p>
        </div>
        <Pill tone={active ? "green" : "slate"}>{p.status_label}</Pill>
      </div>
      {p.description && <p className="ngo-text">{p.description}</p>}
      {p.progress && (
        <>
          <Progress
            label="Mothers in the program"
            icon={Users}
            done={p.progress.beneficiaries_active}
            target={p.targets.beneficiaries}
          />
          <Progress
            label="Bands with those mothers"
            icon={Watch}
            done={p.progress.bands_held}
            target={p.targets.bands}
          />
          <Progress
            label="Camps held"
            icon={CalendarDays}
            done={p.progress.camps_held}
            target={p.targets.camps}
          />
          <div className="ngo-program-foot">
            <span>{p.progress.camps_scheduled} camp(s) scheduled.</span>
            {active && left !== null && (
              <span>
                {left > 0
                  ? `${left} ${left === 1 ? "day" : "days"} left`
                  : left === 0
                    ? "Ends today"
                    : "Past its end date"}
              </span>
            )}
          </div>
        </>
      )}
      {children}
    </section>
  );
}
