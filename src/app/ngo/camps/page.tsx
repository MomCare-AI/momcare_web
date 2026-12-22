"use client";

import { useState } from "react";
import {
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ClipboardList,
  Clock3,
  MapPin,
  Pencil,
  SearchX,
  Users,
  XCircle,
} from "lucide-react";

import { useNgoSettings } from "@/features/ngo/account/hooks";
import {
  Card,
  Choices,
  DayLeaf,
  Empty,
  EmptyRow,
  Figures,
  Item,
  TableCard,
  useSteps,
} from "@/features/ngo/components/blocks";
import { TableRowsSkeleton } from "@/features/ngo/components/NgoSkeletons";
import { RANGE_AXIS, barsOverTime } from "@/features/ngo/components/overTime";
import {
  ErrorNote,
  PageHeader,
  Pill,
  btnPrimary,
  btnSmall,
  btnSmallDangerSolid,
  btnSmallPrimary,
  field,
  label,
} from "@/features/ngo/components/ui";
import { clock, day, daysFromToday } from "@/features/ngo/components/when";
import {
  BLANK_CAMP,
  campToForm,
  formToCamp,
  type CampFormValues,
} from "@/features/ngo/outreach/campForm";
import {
  attendanceBars,
  attendanceTotals,
  comingCamps,
  heldCamps,
  unrecordedCamps,
} from "@/features/ngo/outreach/campNumbers";
import { CampForm } from "@/features/ngo/outreach/components/CampForm";
import {
  useCampDetail,
  useCampMutations,
  useCamps,
} from "@/features/ngo/outreach/hooks";
import type { Camp, CampStatus } from "@/features/ngo/outreach/types";
import { CampScreeningsDrawer } from "@/features/ngo/screenings/components/CampScreeningsDrawer";
import { ActionMenu, ActionMenuItem } from "@/shared/ui/ActionMenu";
import { Loader } from "@/shared/ui/Loader";
import { AxisBars } from "@/shared/ui/charts";

const STATUS_TONE: Record<CampStatus, "teal" | "green" | "slate"> = {
  scheduled: "teal",
  completed: "green",
  cancelled: "slate",
};

const STATUS_CHOICE: { value: CampStatus; label: string }[] = [
  { value: "scheduled", label: "To hold" },
  { value: "completed", label: "Held" },
  { value: "cancelled", label: "Cancelled" },
];

export default function NgoCampsPage() {
  const camps = useCamps();
  const country = useNgoSettings().data?.profile.country_code ?? "PK";
  const { create, update, complete, cancel } = useCampMutations();
  const [status, setStatus] = useState<CampStatus | "all">("all");
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<CampFormValues>(BLANK_CAMP);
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
    setForm(campToForm(detail.data));
  }

  const stop = () => {
    setEditing(null);
    setLoadedFor(null);
    setForm(BLANK_CAMP);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const input = formToCamp(form, country);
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

  const rows = camps.data?.filter(
    (c) => status === "all" || c.status === status
  );
  const steps = useSteps(rows);
  const screened = camps.data?.find((c) => c.id === screeningId);

  return (
    <div className="ngo-stack">
      <PageHeader
        title="Health camps"
        subtitle="Camps your team runs. Mothers nearby see upcoming camps in their app."
        action={
          editing === null ? (
            <button
              type="button"
              className={btnPrimary}
              onClick={() => {
                setForm(BLANK_CAMP);
                setEditing("new");
              }}
            >
              <CalendarPlus size={17} strokeWidth={1.9} aria-hidden />
              Schedule a camp
            </button>
          ) : undefined
        }
      />

      {editing !== null && (
        <CampForm
          isNew={editing === "new"}
          country={country}
          form={form}
          onChange={setForm}
          saving={create.isPending || update.isPending}
          error={create.error ?? update.error}
          onSubmit={submit}
          onCancel={stop}
        />
      )}

      <ErrorNote error={camps.error ?? complete.error ?? cancel.error} />

      {!camps.error && camps.data?.length !== 0 && (
        <div className="ngo-split">
          <Attendance camps={camps.data} />
          <Coming camps={camps.data} />
        </div>
      )}

      {!camps.error && (
        <TableCard
          title="Camps"
          count={rows?.length}
          more={steps.more}
          tools={
            <Choices
              label="Show camps"
              value={status}
              onChange={setStatus}
              options={[
                { value: "all", label: "All", count: camps.data?.length },
                ...STATUS_CHOICE.map((s) => ({
                  ...s,
                  count: camps.data?.filter((c) => c.status === s.value).length,
                })),
              ]}
            />
          }
        >
          <thead>
            <tr>
              <th>Camp</th>
              <th>When</th>
              <th>Where</th>
              <th>People</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {camps.isLoading && <TableRowsSkeleton cols={6} rows={5} />}
            {camps.data?.length === 0 ? (
              <EmptyRow
                cols={6}
                icon={CalendarDays}
                title="No camps yet."
                text="Schedule one and mothers nearby see it in their app."
              />
            ) : (
              rows?.length === 0 && (
                <EmptyRow cols={6} icon={SearchX} title="None of these" />
              )
            )}
            {steps.rows?.map((c) => (
              <tr key={c.id}>
                <td>
                  <span className="ngo-who">
                    <DayLeaf
                      iso={c.starts_at}
                      tone={c.status === "scheduled" ? "lime" : "none"}
                    />
                    <span className="ngo-item-main">
                      <span className="ngo-who-name">{c.title}</span>
                      {c.services.length > 0 && (
                        <span className="ngo-item-sub">
                          {c.services.join(", ")}
                        </span>
                      )}
                      {c.status_note && (
                        <span className="ngo-item-sub">{c.status_note}</span>
                      )}
                    </span>
                  </span>
                </td>
                <td>
                  {day(c.starts_at)}
                  <span className="ngo-item-sub">
                    {clock(c.starts_at)} to {clock(c.ends_at)}
                  </span>
                </td>
                <td>{c.area.label ?? c.address}</td>
                <td>
                  {c.status === "completed"
                    ? `${c.actual_attendance ?? 0} came`
                    : `${c.expected_attendance} expected`}
                  {c.status === "completed" && (
                    <span className="ngo-item-sub">
                      of {c.expected_attendance} expected
                    </span>
                  )}
                </td>
                <td>
                  <Pill tone={STATUS_TONE[c.status]}>{c.status_label}</Pill>
                </td>
                <td>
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
                    <form className="ngo-rowform" onSubmit={finish}>
                      {finishing.kind === "complete" && (
                        <label className={label}>
                          How many people came?
                          <input
                            required
                            type="number"
                            min={0}
                            value={attendance}
                            onChange={(e) => setAttendance(e.target.value)}
                            className={field}
                          />
                        </label>
                      )}
                      <label className={label}>
                        {finishing.kind === "complete"
                          ? "Note (optional)"
                          : "Why is it cancelled?"}
                        <input
                          maxLength={500}
                          value={text}
                          onChange={(e) => setText(e.target.value)}
                          className={field}
                        />
                      </label>
                      <div className="ngo-actions">
                        <button
                          type="submit"
                          className={
                            finishing.kind === "complete"
                              ? btnSmallPrimary
                              : btnSmallDangerSolid
                          }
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
        </TableCard>
      )}

      {screened && (
        <CampScreeningsDrawer
          camp={screened}
          onClose={() => setScreeningId(null)}
        />
      )}
    </div>
  );
}

/** How many people came against how many were expected, or camps per month. */
function Attendance({ camps }: { camps: Camp[] | undefined }) {
  const [by, setBy] = useState<"people" | "month">("people");
  if (!camps)
    return (
      <Card title="Expected and came">
        <Loader kind="report" size="sm" label="Loading" />
      </Card>
    );
  const held = heldCamps(camps);
  const totals = attendanceTotals(held);
  const left = unrecordedCamps(camps).length;
  return (
    <Card
      title={by === "people" ? "Expected and came" : "Camps by month"}
      tools={
        <Choices
          size="sm"
          label="Count"
          value={by}
          onChange={setBy}
          options={[
            { value: "people", label: "People" },
            { value: "month", label: "Camps" },
          ]}
        />
      }
    >
      {by === "people" && held.length === 0 ? (
        <Empty
          icon={Users}
          title="No camp has been counted yet"
          text={
            left
              ? `${left} past ${left === 1 ? "camp is" : "camps are"} waiting for its number of people. Use "Mark held" on the camp.`
              : "After a camp, mark it held and write how many people came."
          }
        />
      ) : (
        <div className="ngo-plot">
          <Figures
            items={
              by === "people"
                ? [
                    { label: "people came", value: totals.came },
                    { label: "were expected", value: totals.expected },
                    {
                      label: "of those expected",
                      value: totals.percent ?? "—",
                      unit: totals.percent === null ? undefined : "%",
                    },
                  ]
                : [
                    {
                      label: "camps held",
                      value: camps.filter((c) => c.status === "completed")
                        .length,
                    },
                    { label: "coming up", value: comingCamps(camps).length },
                    { label: "past, not counted", value: left },
                  ]
            }
          />
          {by === "people" ? (
            <AxisBars
              label="People expected and people who came, by camp"
              yLabel="People"
              xLabel="Camp date"
              height={226}
              bars={attendanceBars(held.slice(-12))}
              series={[
                { key: "came", label: "Came", tone: "main" },
                { key: "over", label: "More than expected", tone: "lime" },
                { key: "missing", label: "Did not come", tone: "soft" },
              ]}
            />
          ) : (
            <AxisBars
              label="Camps by month"
              yLabel="Camps"
              xLabel={RANGE_AXIS["12m"]}
              height={226}
              bars={barsOverTime(
                camps,
                "12m",
                ["completed", "scheduled", "cancelled"] as const,
                (c) => c.starts_at,
                (c) => c.status
              )}
              series={[
                { key: "completed", label: "Held", tone: "main" },
                { key: "scheduled", label: "To hold", tone: "lime" },
                { key: "cancelled", label: "Cancelled", tone: "none" },
              ]}
            />
          )}
        </div>
      )}
    </Card>
  );
}

const inDays = (iso: string) => {
  const n = daysFromToday(iso);
  return n <= 0 ? "Today" : n === 1 ? "Tomorrow" : `In ${n} days`;
};

/** The next camp in full, and the ones after it in a line each. */
function Coming({ camps }: { camps: Camp[] | undefined }) {
  if (!camps)
    return (
      <Card title="Coming up">
        <Loader kind="water" size="sm" label="Loading" />
      </Card>
    );
  const [next, ...later] = comingCamps(camps);
  if (!next)
    return (
      <Card title="Coming up">
        <Empty
          icon={CalendarDays}
          title="No camp is planned"
          text="Schedule the next one so mothers can plan their day."
        />
      </Card>
    );
  return (
    <Card title="Coming up" count={later.length + 1}>
      <div className="ngo-next">
        <div className="ngo-who">
          <DayLeaf iso={next.starts_at} tone="lime" />
          <span className="ngo-item-main">
            <b>{next.title}</b>
            <span className="ngo-next-in">{inDays(next.starts_at)}</span>
          </span>
        </div>
        <ul>
          <li>
            <Clock3 size={16} strokeWidth={1.9} aria-hidden />
            {clock(next.starts_at)} to {clock(next.ends_at)}
          </li>
          <li>
            <Users size={16} strokeWidth={1.9} aria-hidden />
            {next.expected_attendance} expected
          </li>
          <li>
            <MapPin size={16} strokeWidth={1.9} aria-hidden />
            {next.address || next.area.label}
          </li>
        </ul>
      </div>
      {later.length > 0 && (
        <ul className="ngo-list ngo-later">
          {later.slice(0, 2).map((c) => (
            <Item
              key={c.id}
              lead={<DayLeaf iso={c.starts_at} />}
              title={c.title}
              sub={c.area.label ?? c.address}
              end={<span className="ngo-hint">{inDays(c.starts_at)}</span>}
            />
          ))}
        </ul>
      )}
    </Card>
  );
}
