"use client";

import { Check, UserX, Video, X } from "lucide-react";

import { Face } from "@/shared/faces/Face";
import { formatClock } from "@/shared/lib/zoned";

import { dateOf, dayWords } from "../schedule";
import type { Appointment } from "../types";
import { zoneFor } from "../words";
import { AppointmentRow } from "./AppointmentRows";
import { isToday, Schedule, type BlockTone } from "./Schedule";
import { StaffFace } from "./StaffFace";
import s from "./visits.module.css";

type Zone = {
  hospitalZone: string | null;
  locations: { id: string; timezone: string }[] | undefined;
};

const toneOf = (a: Appointment): BlockTone =>
  a.status === "completed"
    ? "green"
    : a.status === "no_show"
      ? "high"
      : a.status !== "booked"
        ? "quiet"
        : a.mode === "video"
          ? "soft"
          : "main";

/** What the colours mean, and only those that are on the schedule. */
function Key({ visits }: { visits: Appointment[] }) {
  const keys: { tone: BlockTone; label: string }[] = [
    { tone: "main", label: "In person" },
    { tone: "soft", label: "Video call" },
    { tone: "green", label: "Completed" },
    { tone: "high", label: "Did not attend" },
    { tone: "quiet", label: "Cancelled or moved" },
  ];
  const used = new Set(visits.map(toneOf));
  return (
    <ul className={s.key}>
      {keys
        .filter((k) => used.has(k.tone))
        .map((k) => (
          <li key={k.tone}>
            <i data-tone={k.tone} aria-hidden />
            {k.label}
          </li>
        ))}
    </ul>
  );
}

/** Visits laid out by the clock: a column for each day, or for each clinician of one day. */
export function VisitSchedule({
  visits,
  dates,
  by,
  zone,
  myStaffId,
  picked,
  onPick,
}: {
  visits: Appointment[];
  /** The days to draw; one date with `by="clinician"`. */
  dates: string[];
  by: "day" | "clinician";
  zone: Zone;
  myStaffId?: string;
  picked: string | null;
  onPick: (id: string | null) => void;
}) {
  const zoneOf = (a: Appointment) =>
    zoneFor(zone.locations, a.location_id, zone.hospitalZone);
  const chosen = visits.find((a) => a.id === picked);

  const columns =
    by === "day"
      ? dates.map((date) => {
          const items = visits.filter(
            (a) => dateOf(a.starts_at, zoneOf(a)) === date
          );
          const { weekday, day } = dayWords(date);
          return {
            key: date,
            today: isToday(date, zone.hospitalZone),
            items,
            head: (
              <>
                <span>
                  <b>{weekday}</b>
                  {day}
                </span>
                {items.length > 0 && <em>{items.length}</em>}
              </>
            ),
          };
        })
      : [...new Map(visits.map((a) => [a.staff_id, a.staff_name]))]
          .sort((a, b) => a[1].localeCompare(b[1]))
          .map(([staffId, name]) => {
            const items = visits.filter((a) => a.staff_id === staffId);
            return {
              key: staffId,
              items,
              head: (
                <>
                  <StaffFace staffId={staffId} name={name} size={36} />
                  <span>
                    <b>{name}</b>
                    {items.length} {items.length === 1 ? "visit" : "visits"}
                  </span>
                </>
              ),
            };
          });

  return (
    <>
      <Key visits={visits} />
      <Schedule
        label={by === "day" ? "Visits by day" : "Today's visits by clinician"}
        columns={columns}
        zone={zone.hospitalZone}
        zoneOf={zoneOf}
        picked={picked}
        onPick={(id) => onPick(picked === id ? null : id)}
        block={(a) => {
          const from = formatClock(a.starts_at, zoneOf(a));
          return {
            name: `${a.patient_name}, ${from} to ${formatClock(a.ends_at, zoneOf(a))}, ${a.appointment_type_display}, ${a.mode === "video" ? "video call" : "in person"}, ${a.status_display}`,
            title: a.patient_name,
            line: `${from} · ${a.appointment_type_display}`,
            tone: toneOf(a),
            icon:
              a.status === "completed" ? (
                <Check size={16} strokeWidth={1.9} aria-hidden />
              ) : a.status === "no_show" ? (
                <UserX size={16} strokeWidth={1.9} aria-hidden />
              ) : a.status !== "booked" ? (
                <X size={16} strokeWidth={1.9} aria-hidden />
              ) : a.mode === "video" ? (
                <Video size={16} strokeWidth={1.9} aria-hidden />
              ) : (
                <Face id={a.patient_id} size={24} />
              ),
          };
        }}
      />
      {chosen && (
        <div className={s.chosen}>
          <AppointmentRow a={chosen} zone={zone} myStaffId={myStaffId} />
        </div>
      )}
    </>
  );
}
