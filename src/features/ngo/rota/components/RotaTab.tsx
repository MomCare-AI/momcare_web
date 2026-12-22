"use client";

import { useState } from "react";
import {
  Ambulance as AmbulanceIcon,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Pencil,
  PhoneCall,
  Plus,
  X,
} from "lucide-react";

import {
  ErrorNote,
  InfoNote,
  Pill,
  btnGhost,
  btnPrimary,
  field,
} from "../../components/ui";
import { Card, Dot, Empty, FormCard, Person } from "../../components/blocks";
import { ReasonForm } from "../../components/ReasonForm";
import { day as dayName } from "../../components/when";
import { onDay, shiftHours } from "../numbers";
import { HubAside } from "@/shared/ui/HubAside";
import { Loader } from "@/shared/ui/Loader";
import { useAmbulances, useCrew } from "../../fleet/hooks";
import { CREW_ROLES, type CrewRole } from "../../fleet/types";
import { dayString, isoToLocal, localToIso } from "../../outreach/dates";
import { useRota, useShiftMutations } from "../hooks";
import type { Shift } from "../types";
import { SelectField } from "@/shared/ui/SelectField";

interface ShiftForm {
  crew_member: string;
  ambulance: string;
  role: "" | CrewRole;
  starts_at: string;
  ends_at: string;
  note: string;
}

const BLANK: ShiftForm = {
  crew_member: "",
  ambulance: "",
  role: "",
  starts_at: "",
  ends_at: "",
  note: "",
};

const HOURS = [0, 6, 12, 18, 24];
const hour = (h: number) => `${String(h).padStart(2, "0")}:00`;

/** Another day as the date field writes it. */
function shiftDay(day: string, by: number) {
  const d = new Date(`${day}T00:00:00`);
  d.setDate(d.getDate() + by);
  return dayString(d);
}

function ShiftRow({
  shift,
  day,
  onEdit,
  onCancel,
}: {
  shift: Shift;
  day: string;
  onEdit: (s: Shift) => void;
  onCancel: (s: Shift) => void;
}) {
  // A shift that has ended is part of the record; the server refuses to edit it.
  const editable =
    shift.status === "scheduled" && new Date(shift.ends_at) > new Date();
  const { left, width } = onDay(shift, day);
  return (
    <li className="ngo-shift">
      <Person
        staff
        id={shift.crew_member.id}
        name={shift.crew_member.name}
        sub={`${shift.role_label} · ${shiftHours(shift, day)}${
          shift.note ? ` · ${shift.note}` : ""
        }`}
        size={38}
      />
      <span className="ngo-hours" aria-hidden>
        {width <= 0 && <span className="ngo-hint">Not on this day</span>}
        {width > 0 && (
          <span
            className="ngo-tone"
            data-tone={shift.on_duty_now ? "lime" : editable ? "main" : "soft"}
            style={{ left: `${left}%`, width: `${width}%` }}
          />
        )}
      </span>
      {shift.on_duty_now && (
        <span className="ngo-shift-now">
          <Pill tone="green">On duty now</Pill>
        </span>
      )}
      <span className="ngo-actions">
        {editable && (
          <>
            <button
              type="button"
              className="mc-iconbtn"
              aria-label={`Edit shift of ${shift.crew_member.name}`}
              title="Edit"
              onClick={() => onEdit(shift)}
            >
              <Pencil size={16} strokeWidth={1.9} aria-hidden />
            </button>
            <button
              type="button"
              className="mc-iconbtn"
              aria-label={`Cancel shift of ${shift.crew_member.name}`}
              title="Cancel this shift"
              onClick={() => onCancel(shift)}
            >
              <X size={17} strokeWidth={1.9} aria-hidden />
            </button>
          </>
        )}
      </span>
    </li>
  );
}

export function RotaTab() {
  const today = dayString(new Date());
  const [day, setDay] = useState(today);
  const rota = useRota(day);
  const crew = useCrew();
  const ambulances = useAmbulances();
  const { create, update, cancel } = useShiftMutations();
  const [editing, setEditing] = useState<null | "new" | string>(null);
  const [form, setForm] = useState<ShiftForm>(BLANK);
  const [cancelling, setCancelling] = useState<Shift | null>(null);

  const close = () => {
    setEditing(null);
    setForm(BLANK);
  };
  const edit = (s: Shift) => {
    setForm({
      crew_member: s.crew_member.id,
      // Only an ambulance still in service (review batch 43, as on the crew form).
      ambulance: ambulances.data?.some((a) => a.id === s.ambulance?.id)
        ? (s.ambulance?.id ?? "")
        : "",
      role: s.role,
      starts_at: isoToLocal(s.starts_at),
      ends_at: isoToLocal(s.ends_at),
      note: s.note,
    });
    setEditing(s.id);
  };
  const saving = create.isPending || update.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const base = {
      ambulance: form.ambulance || null,
      starts_at: localToIso(form.starts_at),
      ends_at: localToIso(form.ends_at),
      note: form.note.trim(),
      ...(form.role ? { role: form.role } : {}),
    };
    if (editing === "new")
      create.mutate(
        { crew_member: form.crew_member, ...base },
        { onSuccess: close }
      );
    else if (editing)
      // The person on a shift cannot be changed; cancel it and add another.
      update.mutate({ id: editing, input: base }, { onSuccess: close });
  };

  const isToday = day === today;
  const vans = rota.data?.ambulances ?? [];
  const fleet = vans.length;
  const covered = vans.filter((v) => v.uncovered_now === false).length;
  // The server only says who is on duty now for its own today.
  const nowKnown = isToday && vans.some((v) => v.on_duty_now !== null);
  const count =
    vans.reduce((n, v) => n + v.shifts.length, 0) +
    (rota.data?.on_call.length ?? 0);
  const shifts = (rows: Shift[]) => (
    <ul className="ngo-shifts">
      {rows.map((s) => (
        <ShiftRow
          key={s.id}
          shift={s}
          day={day}
          onEdit={edit}
          onCancel={setCancelling}
        />
      ))}
    </ul>
  );
  const activeCrew = crew.data?.filter((m) => m.is_active) ?? [];

  return (
    <>
      {editing === null && (
        <HubAside>
          <button
            type="button"
            className={btnPrimary}
            onClick={() => {
              setForm(BLANK);
              setEditing("new");
            }}
          >
            <Plus size={17} strokeWidth={1.9} aria-hidden />
            Add a shift
          </button>
        </HubAside>
      )}

      {editing !== null && (
        <FormCard
          icon={CalendarClock}
          title={editing === "new" ? "Add a shift" : "Edit shift"}
          text="The person on a shift cannot be changed. Cancel it and add another."
          onSubmit={submit}
        >
          <label className="ngo-field">
            Crew member
            <SelectField
              required
              disabled={editing !== "new"}
              value={form.crew_member}
              onChange={(e) =>
                setForm({ ...form, crew_member: e.target.value })
              }
              className={field}
            >
              <option value="">Choose…</option>
              {(editing === "new" ? activeCrew : (crew.data ?? [])).map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Ambulance
            <SelectField
              value={form.ambulance}
              onChange={(e) => setForm({ ...form, ambulance: e.target.value })}
              className={field}
            >
              <option value="">On call, no ambulance</option>
              {ambulances.data
                ?.filter((a) => a.is_active)
                .map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.registration_number}
                  </option>
                ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Starts
            <input
              required
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Ends
            <input
              required
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
              className={field}
            />
          </label>
          <label className="ngo-field">
            Role on this shift
            <SelectField
              value={form.role}
              onChange={(e) =>
                setForm({
                  ...form,
                  role: e.target.value as ShiftForm["role"],
                })
              }
              className={field}
            >
              <option value="">Their usual role</option>
              {CREW_ROLES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </SelectField>
          </label>
          <label className="ngo-field">
            Note (optional)
            <input
              value={form.note}
              maxLength={300}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              className={field}
            />
          </label>
          <div className="ngo-wide ngo-stackgap">
            <ErrorNote error={create.error ?? update.error} />
            <div className="ngo-actions">
              <button type="submit" className={btnPrimary} disabled={saving}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button type="button" className={btnGhost} onClick={close}>
                Cancel
              </button>
            </div>
          </div>
        </FormCard>
      )}

      {cancelling && (
        <Card title={`Cancel ${cancelling.crew_member.name}'s shift`}>
          <ReasonForm
            label="Why is the shift cancelled?"
            confirm="Confirm cancel"
            back="Back"
            busy={cancel.isPending}
            error={cancel.error}
            onBack={() => setCancelling(null)}
            onConfirm={(reason) =>
              cancel.mutate(
                { id: cancelling.id, reason },
                { onSuccess: () => setCancelling(null) }
              )
            }
          />
        </Card>
      )}

      <ErrorNote error={rota.error} />

      <Card
        className="ngo-rota"
        title={isToday ? "Who is on today" : `Who is on, ${dayName(day)}`}
        note={
          rota.data &&
          `${count} shift${count === 1 ? "" : "s"}${
            nowKnown
              ? ` · ${covered} of ${fleet} ambulances have someone on duty now`
              : ""
          }`
        }
        tools={
          <>
            {!isToday && (
              <button
                type="button"
                className={btnGhost}
                onClick={() => setDay(today)}
              >
                Today
              </button>
            )}
            <button
              type="button"
              className="mc-iconbtn"
              aria-label="Day before"
              onClick={() => setDay(shiftDay(day, -1))}
            >
              <ChevronLeft size={18} strokeWidth={1.9} aria-hidden />
            </button>
            <input
              type="date"
              aria-label="Day"
              value={day}
              onChange={(e) => e.target.value && setDay(e.target.value)}
              className={`${field} ngo-date`}
            />
            <button
              type="button"
              className="mc-iconbtn"
              aria-label="Day after"
              onClick={() => setDay(shiftDay(day, 1))}
            >
              <ChevronRight size={18} strokeWidth={1.9} aria-hidden />
            </button>
          </>
        }
      >
        {rota.isLoading && <Loader kind="water" label="Loading the rota" />}
        {rota.data && (
          <>
            <div className="ngo-hourline" aria-hidden>
              {HOURS.map((h) => (
                <span key={h} style={{ left: `${(h / 24) * 100}%` }}>
                  {hour(h)}
                </span>
              ))}
            </div>
            {rota.data.ambulances.length === 0 && (
              <Empty
                icon={AmbulanceIcon}
                title="No ambulances in the fleet yet."
              />
            )}
            {rota.data.ambulances.map((v) => (
              <section key={v.ambulance.id} className="ngo-rota-van">
                <div className="ngo-rota-head">
                  <Dot
                    icon={AmbulanceIcon}
                    size={18}
                    tone={
                      isToday && v.uncovered_now === false ? "main" : undefined
                    }
                  />
                  <h3 className="ngo-h3">{v.ambulance.registration_number}</h3>
                  {isToday &&
                    v.on_duty_now &&
                    (v.uncovered_now ? (
                      <Pill tone="amber">No one on duty now</Pill>
                    ) : (
                      <Pill tone="green">
                        On duty: {v.on_duty_now.join(", ")}
                      </Pill>
                    ))}
                </div>
                {v.shifts.length === 0 ? (
                  <p className="ngo-hint">No shifts on this day.</p>
                ) : (
                  shifts(v.shifts)
                )}
              </section>
            ))}
            <section className="ngo-rota-van">
              <div className="ngo-rota-head">
                <Dot icon={PhoneCall} size={18} />
                <h3 className="ngo-h3">On call (no ambulance)</h3>
              </div>
              {rota.data.on_call.length === 0 ? (
                <p className="ngo-hint">No one is on call on this day.</p>
              ) : (
                shifts(rota.data.on_call)
              )}
            </section>
          </>
        )}
      </Card>
      {rota.data && (
        <InfoNote>
          {rota.data.note} Cancelled shifts are kept on record but not shown
          here.
        </InfoNote>
      )}
    </>
  );
}
