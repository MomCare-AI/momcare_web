"use client";

import { useState } from "react";
import { CalendarClock, CalendarRange, Plus, Video, X } from "lucide-react";

import {
  Filter,
  Panel,
  Side,
  Split,
  Toggle,
} from "@/features/daily-work/parts";
import { useWide } from "@/features/daily-work/useWide";
import { Pager } from "@/features/platform-admin/components/Pager";
import { addDays, formatClock, formatZoned, todayIn } from "@/shared/lib/zoned";
import { AxisBars, ShareRows, type Slice } from "@/shared/ui/charts";
import { ConfirmDialog } from "@/shared/ui/ConfirmDialog";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import { useSlots, useWithdrawSlot } from "../hooks";
import { datesBetween, dateOf, dayWords } from "../schedule";
import type { Slot } from "../types";
import { FEATURE_OFF_TEXT, isFeatureOff, zoneFor } from "../words";
import { Mode } from "./AppointmentRows";
import { isToday, Schedule } from "./Schedule";
import { SlotModal, type LocationChoice, type StaffChoice } from "./SlotModal";
import { StaffFace } from "./StaffFace";
import { SelectField } from "@/shared/ui/SelectField";
import { WeeklyScheduleModal } from "./WeeklyScheduleModal";
import s from "./visits.module.css";

/** Wide enough for hours down the side and a column for each day. */
const SCHEDULE = 860;
const WEEK = 7;
const BARS = 62;
const TONES = ["main", "soft", "ink", "none"] as const;

/** Every slot in a date range, for adding, changing and withdrawing availability. */
export function SlotsPanel({
  hospitalZone,
  locations,
  staff,
  canWrite,
  askWho,
}: {
  hospitalZone: string | null;
  locations: LocationChoice[];
  staff: StaffChoice[];
  canWrite: boolean;
  askWho: boolean;
}) {
  const today = todayIn(hospitalZone);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 13));
  const [who, setWho] = useState("");
  const [freeOnly, setFreeOnly] = useState(false);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Slot | "new" | null>(null);
  const [withdrawing, setWithdrawing] = useState<Slot | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [weekly, setWeekly] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const withdraw = useWithdrawSlot();
  const {
    data,
    isPending,
    isError,
    error: loadError,
  } = useSlots(
    { from, to, staff: who, availableOnly: freeOnly, page },
    true,
    true
  );

  const wide = useWide(SCHEDULE);
  const [open, setOpen] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [person, setPerson] = useState<string | null>(null);
  const clear = () => {
    setOpen(null);
    setDay(null);
    setPerson(null);
  };
  const refilter = (change: () => void) => {
    change();
    setPage(1);
    clear();
  };

  const rows = data?.results ?? [];
  const zoneOf = (x: Slot) => zoneFor(locations, x.location_id, hospitalZone);
  const ofPerson = person ? rows.filter((x) => x.staff_id === person) : rows;
  const onDay = day
    ? rows.filter((x) => dateOf(x.starts_at, zoneOf(x)) === day)
    : rows;
  const shown = ofPerson.filter((x) => onDay.includes(x));
  const chosen = rows.find((x) => x.id === open);
  const dates = datesBetween(from, to || addDays(from, BARS), BARS);
  const partial =
    data && data.count > rows.length
      ? `This page: ${rows.length} of ${data.count}`
      : undefined;
  const people: Slice[] = [
    ...new Map(rows.map((x) => [x.staff_id, x.staff_name])),
  ].map(([key, label], i) => ({
    key,
    label,
    value: onDay.filter((x) => x.staff_id === key).length,
    tone: TONES[i % TONES.length],
  }));

  const row = (x: Slot) => {
    const tz = zoneOf(x);
    const [date, clock] = formatZoned(x.starts_at, tz).split(", ");
    return (
      <div key={x.id} className={s.row}>
        <div className={s.time}>
          <b>{clock}</b>
          <span>to {formatClock(x.ends_at, tz)}</span>
          <span>{date}</span>
        </div>
        <div className={s.facts}>
          <StaffFace staffId={x.staff_id} name={x.staff_name} size={42} />
          <span>
            <b>{x.staff_name}</b>
            {x.location_name}
          </span>
        </div>
        <div className={s.kind}>
          {x.appointment_type ? x.appointment_type_display : "Any kind"}
          <Mode video={x.mode === "video"} />
          {x.notes && <span className={s.quiet}>{x.notes}</span>}
        </div>
        <span
          className={`mc-badge ${x.is_booked ? "mc-badge-info" : "mc-badge-stable"} ${s.state}`}
        >
          {x.is_booked ? "Booked" : "Free"}
        </span>
        {canWrite && !x.is_booked && (
          <div className={s.buttons}>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setEditing(x)}
            >
              Edit
            </button>
            <button
              type="button"
              className="mc-btn-ghost mc-btn-sm"
              onClick={() => setWithdrawing(x)}
            >
              Withdraw
            </button>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      {opened && (
        <div className="mc-alert mc-alert-success" role="status">
          {opened}
        </div>
      )}
      {error && (
        <div className="mc-alert mc-alert-error" role="alert">
          {error}
        </div>
      )}
      <Panel
        title="Open for booking"
        note={
          wide && rows.length > 0
            ? [
                partial ? `${partial} are drawn.` : null,
                dates.length > WEEK
                  ? `The first ${WEEK} days are drawn. The list below has them all.`
                  : null,
              ]
                .filter(Boolean)
                .join(" ") || undefined
            : undefined
        }
        aside={
          <>
            <Filter label="From" htmlFor="slots-from">
              <input
                id="slots-from"
                type="date"
                className="mc-input"
                value={from}
                onChange={(e) => refilter(() => setFrom(e.target.value))}
              />
            </Filter>
            <Filter label="To" htmlFor="slots-to">
              <input
                id="slots-to"
                type="date"
                className="mc-input"
                value={to}
                onChange={(e) => refilter(() => setTo(e.target.value))}
              />
            </Filter>
            {askWho && (
              <Filter label="Clinician" htmlFor="slots-staff">
                <SelectField
                  id="slots-staff"
                  className="mc-input"
                  value={who}
                  onChange={(e) => refilter(() => setWho(e.target.value))}
                >
                  <option value="">Everyone</option>
                  {staff.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.name}
                    </option>
                  ))}
                </SelectField>
              </Filter>
            )}
            <Toggle
              label="Only free slots"
              checked={freeOnly}
              onChange={(checked) => refilter(() => setFreeOnly(checked))}
            />
            {canWrite && (
              <button
                type="button"
                className="mc-btn-ghost"
                onClick={() => {
                  setOpened(null);
                  setWeekly(true);
                }}
              >
                <CalendarRange size={17} strokeWidth={1.9} aria-hidden="true" />
                Open a weekly schedule
              </button>
            )}
            {canWrite && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setEditing("new")}
              >
                <Plus size={17} strokeWidth={1.9} aria-hidden="true" />
                Add availability
              </button>
            )}
          </>
        }
      >
        {isPending && <RowSkeleton count={4} variant="plain" />}
        {isError && (
          <div className="mc-alert mc-alert-error" role="alert">
            {isFeatureOff(loadError)
              ? FEATURE_OFF_TEXT
              : loadError instanceof Error
                ? loadError.message
                : "Could not load the slots."}
          </div>
        )}
        {data && rows.length === 0 && (
          <EmptyState
            icon={<CalendarClock size={20} strokeWidth={1.9} aria-hidden />}
            title="No slots in this range"
            text={
              canWrite
                ? "Add availability so patients can be booked."
                : "Nobody has added availability here yet."
            }
          />
        )}
        {wide && from && rows.length > 0 && (
          <>
            <ul className={s.key}>
              <li>
                <i data-tone="soft" aria-hidden />
                Can be booked
              </li>
              <li>
                <i aria-hidden />
                Taken
              </li>
            </ul>
            <Schedule
              label="Slots by day"
              zone={hospitalZone}
              zoneOf={zoneOf}
              picked={open}
              onPick={(id) => setOpen(open === id ? null : id)}
              columns={dates.slice(0, WEEK).map((date) => {
                const items = rows.filter(
                  (x) => dateOf(x.starts_at, zoneOf(x)) === date
                );
                const words = dayWords(date);
                return {
                  key: date,
                  today: isToday(date, hospitalZone),
                  items,
                  head: (
                    <>
                      <span>
                        <b>{words.weekday}</b>
                        {words.day}
                      </span>
                      {items.length > 0 && <em>{items.length}</em>}
                    </>
                  ),
                };
              })}
              block={(x) => {
                const start = formatClock(x.starts_at, zoneOf(x));
                return {
                  name: `${x.staff_name}, ${start} to ${formatClock(x.ends_at, zoneOf(x))}, ${x.mode === "video" ? "video call" : "in person"}, ${x.is_booked ? "booked" : "free"}`,
                  title: x.staff_name,
                  line: `${start} · ${x.appointment_type ? x.appointment_type_display : "Any kind"}`,
                  tone: x.is_booked ? "main" : "soft",
                  icon:
                    x.mode === "video" ? (
                      <Video size={16} strokeWidth={1.9} aria-hidden />
                    ) : undefined,
                };
              }}
            />
            {chosen && <div className={s.chosen}>{row(chosen)}</div>}
          </>
        )}
      </Panel>

      {rows.length > 0 && data && (
        <Split wide="list" filterFirst>
          <Panel
            flush
            title="Every slot"
            count={data.count}
            aside={
              (day || person) && (
                <button type="button" className="mc-picked" onClick={clear}>
                  Showing {shown.length} of {rows.length}
                  <X size={16} strokeWidth={1.9} aria-hidden />
                  <span className="sr-only">Show every slot</span>
                </button>
              )
            }
          >
            {shown.map(row)}
            {data.total_pages > 1 && (
              <div className={s.pages}>
                <Pager
                  page={page}
                  totalPages={data.total_pages}
                  count={data.count}
                  onPage={(n) => {
                    setPage(n);
                    clear();
                  }}
                />
              </div>
            )}
          </Panel>
          <Side>
            <Panel title="Slots by day" note={partial}>
              <AxisBars
                label="Slots by day"
                yLabel="Slots"
                height={150}
                bars={dates.map((date, i) => {
                  const words = dayWords(date);
                  const here = ofPerson.filter(
                    (x) => dateOf(x.starts_at, zoneOf(x)) === date
                  );
                  const every =
                    dates.length <= 8 ? 1 : dates.length <= 16 ? 3 : 7;
                  return {
                    key: date,
                    label:
                      i % every === 0
                        ? dates.length <= 8
                          ? words.weekday
                          : words.day
                        : "",
                    title: `${words.weekday} ${words.day}`,
                    parts: [
                      {
                        key: "taken",
                        value: here.filter((x) => x.is_booked).length,
                      },
                      {
                        key: "open",
                        value: here.filter((x) => !x.is_booked).length,
                      },
                    ],
                  };
                })}
                series={[
                  { key: "open", label: "Can be booked", tone: "soft" },
                  { key: "taken", label: "Taken", tone: "main" },
                ]}
                picked={day}
                onPick={(key) => setDay(day === key ? null : key)}
              />
            </Panel>
            <Panel title="By clinician" note={partial}>
              <ShareRows
                label="Slots by clinician"
                slices={people}
                picked={person}
                onPick={(key) => setPerson(person === key ? null : key)}
              />
            </Panel>
          </Side>
        </Split>
      )}

      {editing && (
        <SlotModal
          slot={editing === "new" ? undefined : editing}
          locations={locations}
          staff={staff}
          askWho={askWho}
          hospitalZone={hospitalZone}
          onClose={() => setEditing(null)}
        />
      )}
      {weekly && (
        <WeeklyScheduleModal
          locations={locations}
          staff={staff}
          askWho={askWho}
          hospitalZone={hospitalZone}
          onClose={() => setWeekly(false)}
          onOpened={(r) => {
            setWeekly(false);
            setOpened(
              `Opened ${r.created} ${r.created === 1 ? "time" : "times"}.` +
                (r.skipped_existing
                  ? ` ${r.skipped_existing} already open were left as they were.`
                  : "")
            );
          }}
        />
      )}
      <ConfirmDialog
        open={!!withdrawing}
        title="Withdraw this slot"
        message="Nobody can book it any more. It stays in the history. A slot someone has booked cannot be withdrawn: cancel the appointment first."
        confirmLabel="Withdraw"
        busy={withdraw.isPending}
        onConfirm={() => {
          if (!withdrawing) return;
          setError(null);
          withdraw.mutate(withdrawing.id, {
            onSuccess: () => setWithdrawing(null),
            onError: (e) => {
              setError(
                e instanceof Error ? e.message : "Could not withdraw the slot."
              );
              setWithdrawing(null);
            },
          });
        }}
        onClose={() => setWithdrawing(null)}
      />
    </>
  );
}
