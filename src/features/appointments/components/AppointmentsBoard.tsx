"use client";

import { useMemo, useState } from "react";
import { CalendarPlus } from "lucide-react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { useStaffList } from "@/features/staff/hooks/useStaff";
import { addDays, todayIn } from "@/shared/lib/zoned";
import { PageHeader } from "@/shared/ui/PageHeader";

import { useAppointments, useTodaysAppointments } from "../hooks";
import type {
  AppointmentFilters,
  AppointmentStatus,
  AppointmentType,
} from "../types";
import { HOSTING_ROLES, TYPES } from "../words";
import { AppointmentList } from "./AppointmentList";
import { BookModal } from "./BookModal";
import { SlotsPanel } from "./SlotsPanel";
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
        .filter((s) => s.is_active && HOSTING_ROLES.includes(s.role_code))
        .map((s) => ({ id: s.id, name: s.full_name })),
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
  const calendar = useAppointments(filters, tab === "calendar");
  const canWriteSlots = isClinician || isAdmin;

  return (
    <>
      <PageHeader
        title="Appointments"
        description="Book patients into the slots your clinicians have opened, see who is coming today, and keep the notes for each visit. Dates and times are on the clock of the branch."
        actions={
          (isClinician || isAdmin) && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setBooking(true)}
            >
              <CalendarPlus size={15} strokeWidth={2.1} aria-hidden="true" />
              Book an appointment
            </button>
          )
        }
      />

      <nav
        className="mc-tabs"
        aria-label="Appointment views"
        style={{ marginBottom: 12 }}
      >
        {TAB_LIST.map((t) => (
          <button
            key={t.id}
            type="button"
            className="mc-tab"
            aria-current={tab === t.id ? "page" : undefined}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {tab !== "availability" && (
        <label className="mc-check" style={{ marginBottom: 14 }}>
          <input
            type="checkbox"
            checked={mine}
            onChange={(e) => {
              setMine(e.target.checked);
              setPage(1);
              setTodayPage(1);
            }}
          />
          <span>Only mine</span>
        </label>
      )}

      {tab === "today" && (
        <AppointmentList
          query={todays}
          zone={zone}
          myStaffId={myStaffId}
          empty="Nobody is booked for today."
          page={todayPage}
          onPage={setTodayPage}
        />
      )}

      {tab === "calendar" && (
        <>
          <div className="mc-grid-even">
            <div>
              <label className="mc-label" htmlFor="cal-from">
                From
              </label>
              <input
                id="cal-from"
                type="date"
                className="mc-input"
                value={from}
                onChange={(e) => {
                  setFrom(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label className="mc-label" htmlFor="cal-to">
                To
              </label>
              <input
                id="cal-to"
                type="date"
                className="mc-input"
                value={to}
                onChange={(e) => {
                  setTo(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div>
              <label className="mc-label" htmlFor="cal-status">
                Status
              </label>
              <SelectField
                id="cal-status"
                className="mc-input"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as AppointmentStatus | "");
                  setPage(1);
                }}
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </SelectField>
            </div>
            <div>
              <label className="mc-label" htmlFor="cal-type">
                Kind
              </label>
              <SelectField
                id="cal-type"
                className="mc-input"
                value={type}
                onChange={(e) => {
                  setType(e.target.value as AppointmentType | "");
                  setPage(1);
                }}
              >
                <option value="">Any kind</option>
                {TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </SelectField>
            </div>
          </div>
          <AppointmentList
            query={calendar}
            zone={zone}
            myStaffId={myStaffId}
            empty="Nothing matches these dates and filters."
            page={page}
            onPage={setPage}
          />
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
