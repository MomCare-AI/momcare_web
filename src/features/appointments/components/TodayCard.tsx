"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Video } from "lucide-react";

import { Face } from "@/shared/faces/Face";
import { addDays, formatClock, formatZoned, todayIn } from "@/shared/lib/zoned";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";
import { useAppointments, useTodaysAppointments } from "../hooks";
import { STATUS_BADGE } from "../words";

const SHOWN = 5;

/** Who is coming in, today or in the week ahead, in the hospital's own clock. */
export function TodayCard({
  mine,
  zone,
}: {
  mine: boolean;
  zone: string | null;
}) {
  const [range, setRange] = useState<"today" | "week">("week");
  const first = todayIn(zone);
  const today = useTodaysAppointments(mine);
  const week = useAppointments(
    {
      from: first,
      to: addDays(first, 6),
      status: "booked",
      type: "",
      mine,
      patient: "",
      page: 1,
    },
    range === "week"
  );
  const query = range === "week" ? week : today;
  const visits = query.data?.results ?? [];
  const more = (query.data?.count ?? 0) - Math.min(visits.length, SHOWN);

  return (
    <section className="mc-chart mc-chart-today" aria-label="Visits">
      <div className="mc-chart-head">
        <h2 className="mc-chart-title">
          <Link href="/dashboard/appointments">
            {mine ? "Your visits" : "Visits"}
            <ArrowUpRight size={18} strokeWidth={1.9} aria-hidden />
          </Link>
          {query.data && (
            <span className="mc-chart-count">{query.data.count}</span>
          )}
        </h2>
        <Switch
          label="Which visits"
          options={[
            { value: "today", label: "Today" },
            { value: "week", label: "7 days" },
          ]}
          value={range}
          onChange={setRange}
        />
      </div>
      {query.isPending ? (
        <Loader size="sm" label="Loading visits" />
      ) : query.isError ? (
        <p className="mc-chart-empty">
          {(query.error as { code?: string }).code === "feature_disabled"
            ? "Appointments are switched off for this hospital."
            : "Visits could not be loaded."}
        </p>
      ) : visits.length === 0 ? (
        <p className="mc-chart-empty">
          {`Nobody is booked ${mine ? "with you " : ""}${range === "today" ? "today" : "in the next 7 days"}.`}
        </p>
      ) : (
        <>
          <ul className="mc-feed">
            {visits.slice(0, SHOWN).map((visit) => {
              const [day, clock] = whenOf(visit.starts_at, zone, first);
              return (
                <li key={visit.id}>
                  <Link
                    href={`/dashboard/patients/${visit.patient_id}?tab=appointments`}
                    className="mc-feed-row"
                  >
                    <time className="mc-feed-time" dateTime={visit.starts_at}>
                      <b>{clock}</b>
                      {day}
                    </time>
                    <Face id={visit.patient_id} size={42} />
                    <span className="mc-feed-text">
                      <b>{visit.patient_name}</b>
                      <span>
                        {visit.mode === "video" && (
                          <Video size={14} strokeWidth={1.9} aria-hidden />
                        )}
                        {visit.appointment_type_display}, {visit.staff_name}
                      </span>
                    </span>
                    {range === "today" && (
                      <span
                        className={`mc-badge ${STATUS_BADGE[visit.status]}`}
                      >
                        {visit.status_display}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
          {more > 0 && <p className="mc-chart-note">And {more} more.</p>}
        </>
      )}
    </section>
  );
}

/** ["Today", "09:30"] or ["Thu 24", "09:30"], in the hospital's zone. */
function whenOf(at: string, zone: string | null, today: string) {
  const clock = formatClock(at, zone);
  const day = todayIn(zone, new Date(at).getTime());
  if (day === today) return ["Today", clock];
  if (day === addDays(today, 1)) return ["Tomorrow", clock];
  return [formatZoned(at, zone).split(" ").slice(0, 2).join(" "), clock];
}
