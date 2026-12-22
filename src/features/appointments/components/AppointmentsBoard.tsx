"use client";

import { useMemo, useState } from "react";
import { CalendarPlus, ChevronLeft, ChevronRight, X } from "lucide-react";

import {
  Figures,
  Filter,
  Foot,
  Panel,
  Queue,
  Side,
  Split,
  Toggle,
  showRow,
} from "@/features/daily-work/parts";
import { useWide } from "@/features/daily-work/useWide";
import { useLocations } from "@/features/locations/hooks/useLocations";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { Face } from "@/shared/faces/Face";
import { addDays, formatClock, todayIn } from "@/shared/lib/zoned";
import { AxisBars, ShareRows } from "@/shared/ui/charts";
import { PageHeader } from "@/shared/ui/PageHeader";

import { useAppointments, useTodaysAppointments } from "../hooks";
import {
  datesBetween,
  dateOf,
  dayWords,
  kindShare,
  nextUp,
  overUnmarked,
  MODE_SERIES,
  visitBars,
} from "../schedule";
import type {
  Appointment,
  AppointmentFilters,
  AppointmentStatus,
  AppointmentType,
} from "../types";
import { HOSTING_ROLES, TYPES, zoneFor } from "../words";
import { AppointmentList } from "./AppointmentList";
import { BookModal } from "./BookModal";
import { SlotsPanel } from "./SlotsPanel";
import { VisitSchedule } from "./VisitSchedule";
import s from "./visits.module.css";
import { SelectField } from "@/shared/ui/SelectField";

type TabId = "today" | "calendar" | "availability";

const TAB_LIST: { id: TabId; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "calendar", label: "Calendar" },
  { id: "availability", label: "Availability" },
];

const STATUSES: { value: AppointmentStatus | ""; label: string }[] = [
  { value: "", label: "Any status" },
  { value: "booked", label: "Booked" },
  { value: "completed", label: "Completed" },
  { value: "no_show", label: "Did not attend" },
  { value: "cancelled", label: "Cancelled" },
  { value: "rescheduled", label: "Moved" },
];

/** Wide enough for hours down the side and a column for each day. */
const SCHEDULE = 860;
/** Days drawn side by side; a longer range is read in the bars and the list. */
const WEEK = 7;
/** Days a bar is drawn for: about two months. */
const BARS = 62;

/** How far the day has got, in words that differ from the badges on the rows. */
const progress = (visits: Appointment[]) => {
  const count = (...states: AppointmentStatus[]) =>
    visits.filter((a) => states.includes(a.status)).length;
  return [
    {
      key: "booked",
      label: "Not seen yet",
      value: count("booked"),
      // Soft blue for still to come, full blue once seen: the two were the
      // same blue, so the bar could not tell them apart.
      tone: "soft" as const,
    },
    {
      key: "completed",
      label: "Seen",
      value: count("completed"),
      tone: "main" as const,
    },
    {
      key: "no_show",
      label: "Did not come",
      value: count("no_show"),
      tone: "ink" as const,
    },
    {
      key: "off",
      label: "Cancelled or moved",
      value: count("cancelled", "rescheduled"),
      tone: "none" as const,
    },
  ];
};
const progressKey = (a: Appointment) =>
  a.status === "cancelled" || a.status === "rescheduled" ? "off" : a.status;

/** The hospital's appointments: today's list, a date-range calendar, and the slots people can be booked into. */
export function AppointmentsBoard({
  hospitalZone,
  myStaffId,
  isAdmin,
  isClinician,
}: {
  hospitalZone: string | null;
  myStaffId?: string;
  isAdmin: boolean;
  isClinician: boolean;
}) {
  const [tab, setTab] = useState<TabId>("today");
  const [mine, setMine] = useState(false);
  const [booking, setBooking] = useState(false);
  const today = todayIn(hospitalZone);
  const [from, setFrom] = useState(today);
  const [to, setTo] = useState(addDays(today, 6));
  const [status, setStatus] = useState<AppointmentStatus | "">("booked");
  const [type, setType] = useState<AppointmentType | "">("");
  const [page, setPage] = useState(1);
  // Review batch 41: today's list is 25 a page too; without a pager a busy
  // hospital-wide day lost every booking past the 25th.
  const [todayPage, setTodayPage] = useState(1);

  const locationsQuery = useLocations();
  const staffQuery = useStaffList();
  const allLocations = locationsQuery.data?.results;
  const locations = useMemo(
    () =>
      (allLocations ?? [])
        .filter((l) => l.is_active)
        .map((l) => ({ id: l.id, name: l.name, timezone: l.timezone })),
    [allLocations]
  );
  const staff = useMemo(
    () =>
      (staffQuery.data ?? [])
        .filter((x) => x.is_active && HOSTING_ROLES.includes(x.role_code))
        .map((x) => ({ id: x.id, name: x.full_name })),
    [staffQuery.data]
  );
  const zone = { hospitalZone, locations: allLocations };

  const filters: AppointmentFilters = {
    from,
    to,
    status,
    type,
    mine,
    patient: "",
    page,
  };
  const todays = useTodaysAppointments(mine, todayPage);
  const calendar = useAppointments(filters, tab === "calendar", true);
  const canWriteSlots = isClinician || isAdmin;

  const wide = useWide(SCHEDULE);
  // One visit opened on the schedule, and what the charts beside a list have picked from it.
  const [open, setOpen] = useState<string | null>(null);
  const [state, setState] = useState<string | null>(null);
  const [day, setDay] = useState<string | null>(null);
  const [kind, setKind] = useState<string | null>(null);
  const clear = () => {
    setOpen(null);
    setState(null);
    setDay(null);
    setKind(null);
  };

  const todayRows = todays.data?.results ?? [];
  // Beside today's list: who comes next, or else who still needs marking.
  const upcoming = nextUp(todayRows, 3);
  const unmarked = overUnmarked(todayRows, 3);
  const todayShown = state
    ? todayRows.filter((a) => progressKey(a) === state)
    : todayRows;

  const rows = calendar.data?.results ?? [];
  const zoneOf = (a: { location_id: string }) =>
    zoneFor(allLocations, a.location_id, hospitalZone);
  const inKind = kind ? rows.filter((a) => a.appointment_type === kind) : rows;
  const inDay = day
    ? rows.filter((a) => dateOf(a.starts_at, zoneOf(a)) === day)
    : rows;
  const shown = inKind.filter((a) => inDay.includes(a));
  const dates = datesBetween(from, to || addDays(from, WEEK - 1), WEEK);
  const longer = !to || to > addDays(from, WEEK - 1);
  const partial =
    calendar.data && calendar.data.count > rows.length
      ? `This page: ${rows.length} of ${calendar.data.count}`
      : undefined;
  /** The same stretch of days, that many weeks on or back; 0 starts it today again. */
  const move = (weeks: number) => {
    const first = weeks === 0 ? today : addDays(from, weeks * WEEK);
    setFrom(first);
    setTo(addDays(first, WEEK - 1));
    setPage(1);
    clear();
  };
  const refilter = (change: () => void) => {
    change();
    setPage(1);
    clear();
  };
  const range = (() => {
    if (!from) return "Any date";
    const first = dayWords(from);
    const last = to ? dayWords(to) : null;
    return `${first.weekday} ${first.day}${last ? ` to ${last.weekday} ${last.day}` : " onwards"}`;
  })();

  const onlyMine = (
    <Toggle
      label="Only mine"
      checked={mine}
      onChange={(checked) => {
        setMine(checked);
        setPage(1);
        setTodayPage(1);
        clear();
      }}
    />
  );
  const showing = (some: number, all: number) => (
    <button type="button" className="mc-picked" onClick={clear}>
      Showing {some} of {all}
      <X size={16} strokeWidth={1.9} aria-hidden />
      <span className="sr-only">Show every visit</span>
    </button>
  );

  const todayList = () => (
    <AppointmentList
      title="Today's visits"
      aside={
        <>
          {state && showing(todayShown.length, todayRows.length)}
          {onlyMine}
        </>
      }
      query={todays}
      items={todayShown}
      zone={zone}
      myStaffId={myStaffId}
      empty="Nobody is booked for today."
      page={todayPage}
      onPage={(n) => {
        setTodayPage(n);
        clear();
      }}
    />
  );
  const calendarList = () => (
    <AppointmentList
      title="Every visit"
      aside={(day || kind) && showing(shown.length, rows.length)}
      query={calendar}
      items={shown}
      zone={zone}
      myStaffId={myStaffId}
      empty="Nothing matches these dates and filters."
      page={page}
      onPage={(n) => {
        setPage(n);
        clear();
      }}
    />
  );

  return (
    <>
      <PageHeader title="Appointments" />

      <div className="mc-tabs-bar">
        <nav className="mc-tabs" aria-label="Appointment views">
          {TAB_LIST.map((t) => (
            <button
              key={t.id}
              type="button"
              className="mc-tab"
              aria-current={tab === t.id ? "page" : undefined}
              onClick={() => {
                setTab(t.id);
                clear();
              }}
            >
              {t.label}
            </button>
          ))}
        </nav>
        {(isClinician || isAdmin) && (
          <div className="mc-tabs-actions">
            <button
              type="button"
              className="mc-btn"
              onClick={() => setBooking(true)}
            >
              <CalendarPlus size={17} strokeWidth={1.9} aria-hidden="true" />
              Book an appointment
            </button>
          </div>
        )}
      </div>

      {tab === "today" && (
        <>
          {wide && todayRows.length > 0 && (
            <Panel
              title="Today by clinician"
              note="On the clock of each branch. Press a visit to work on it."
            >
              <VisitSchedule
                visits={todayRows}
                dates={[today]}
                by="clinician"
                zone={zone}
                myStaffId={myStaffId}
                picked={open}
                onPick={setOpen}
              />
            </Panel>
          )}
          {todayRows.length > 0 ? (
            <Split wide="list" filterFirst>
              {todayList()}
              <Panel title="How today is going" sticky>
                <ShareRows
                  label="Today's visits by how far they have got"
                  slices={progress(todayRows)}
                  picked={state}
                  onPick={(key) => setState(state === key ? null : key)}
                />
                <Queue
                  title={
                    upcoming.length > 0 || unmarked.length === 0
                      ? "Next up"
                      : "Over, not marked seen or missed"
                  }
                  empty="Nobody else is booked for today."
                  items={(upcoming.length > 0 ? upcoming : unmarked).map(
                    (a) => ({
                      key: a.id,
                      face: <Face id={a.patient_id} size={38} />,
                      name: a.patient_name,
                      detail: `${a.appointment_type_display} · ${
                        a.mode === "video" ? "Video call" : "In person"
                      } · ${a.staff_name}`,
                      time: formatClock(a.starts_at, zoneOf(a)),
                      onOpen: () => showRow(`visit-${a.id}`),
                      openLabel: `Show the visit of ${a.patient_name} in the list`,
                    })
                  )}
                />
                <Foot>
                  <Figures
                    items={[
                      {
                        label: "By video",
                        value: todayRows.filter((a) => a.mode === "video")
                          .length,
                      },
                      {
                        label: "Clinicians",
                        value: new Set(todayRows.map((a) => a.staff_id)).size,
                      },
                    ]}
                  />
                </Foot>
              </Panel>
            </Split>
          ) : (
            todayList()
          )}
        </>
      )}

      {tab === "calendar" && (
        <>
          <Panel
            title={range}
            note={
              wide
                ? `${partial ? `${partial} are drawn. ` : ""}${
                    longer
                      ? `The first ${WEEK} days are drawn. The list below has them all.`
                      : "On the clock of each branch. Press a visit to work on it."
                  }`
                : undefined
            }
            aside={
              <>
                <div className={s.arrows}>
                  <button
                    type="button"
                    aria-label="Week before"
                    onClick={() => move(-1)}
                  >
                    <ChevronLeft size={18} strokeWidth={1.9} aria-hidden />
                  </button>
                  <button type="button" onClick={() => move(0)}>
                    This week
                  </button>
                  <button
                    type="button"
                    aria-label="Week after"
                    onClick={() => move(1)}
                  >
                    <ChevronRight size={18} strokeWidth={1.9} aria-hidden />
                  </button>
                </div>
                <Filter label="From" htmlFor="cal-from">
                  <input
                    id="cal-from"
                    type="date"
                    className="mc-input"
                    value={from}
                    onChange={(e) => refilter(() => setFrom(e.target.value))}
                  />
                </Filter>
                <Filter label="To" htmlFor="cal-to">
                  <input
                    id="cal-to"
                    type="date"
                    className="mc-input"
                    value={to}
                    onChange={(e) => refilter(() => setTo(e.target.value))}
                  />
                </Filter>
                <Filter label="Status" htmlFor="cal-status">
                  <SelectField
                    id="cal-status"
                    className="mc-input"
                    value={status}
                    onChange={(e) =>
                      refilter(() =>
                        setStatus(e.target.value as AppointmentStatus | "")
                      )
                    }
                  >
                    {STATUSES.map((x) => (
                      <option key={x.value} value={x.value}>
                        {x.label}
                      </option>
                    ))}
                  </SelectField>
                </Filter>
                <Filter label="Kind" htmlFor="cal-type">
                  <SelectField
                    id="cal-type"
                    className="mc-input"
                    value={type}
                    onChange={(e) =>
                      refilter(() =>
                        setType(e.target.value as AppointmentType | "")
                      )
                    }
                  >
                    <option value="">Any kind</option>
                    {TYPES.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </SelectField>
                </Filter>
                {onlyMine}
              </>
            }
          >
            {wide && from && rows.length > 0 && (
              <VisitSchedule
                visits={rows}
                dates={dates}
                by="day"
                zone={zone}
                myStaffId={myStaffId}
                picked={open}
                onPick={setOpen}
              />
            )}
          </Panel>
          {rows.length > 0 ? (
            <Split wide="list" filterFirst>
              {calendarList()}
              <Side>
                <Panel title="Visits by day" note={partial}>
                  <AxisBars
                    label="Visits by day"
                    yLabel="Visits"
                    height={150}
                    bars={visitBars(
                      inKind,
                      datesBetween(
                        from || dateOf(rows[0].starts_at, zoneOf(rows[0])),
                        to ||
                          dateOf(
                            rows[rows.length - 1].starts_at,
                            zoneOf(rows[rows.length - 1])
                          ),
                        BARS
                      ),
                      zoneOf
                    )}
                    series={MODE_SERIES}
                    picked={day}
                    onPick={(key) => setDay(day === key ? null : key)}
                  />
                </Panel>
                <Panel title="What they are for" note={partial}>
                  <ShareRows
                    label="Visits by kind"
                    slices={kindShare(inDay)}
                    picked={kind}
                    onPick={(key) => setKind(kind === key ? null : key)}
                  />
                </Panel>
              </Side>
            </Split>
          ) : (
            calendarList()
          )}
        </>
      )}

      {tab === "availability" && (
        <SlotsPanel
          hospitalZone={hospitalZone}
          locations={locations}
          staff={staff}
          canWrite={canWriteSlots}
          askWho={isAdmin}
        />
      )}

      {booking && (
        <BookModal
          hospitalZone={hospitalZone}
          locations={allLocations}
          onClose={() => setBooking(false)}
        />
      )}
    </>
  );
}
