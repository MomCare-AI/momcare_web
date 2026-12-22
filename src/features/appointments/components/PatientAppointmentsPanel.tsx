"use client";

import { CalendarPlus } from "lucide-react";
import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";

import { useAppointments } from "../hooks";
import { AppointmentList } from "./AppointmentList";
import { BookModal } from "./BookModal";

/** One patient's appointments, past and future, with a button to book her another. */
export function PatientAppointmentsPanel({
  patientId,
  patientName,
  hospitalZone,
  myStaffId,
  canBook,
}: {
  patientId: string;
  patientName: string;
  hospitalZone: string | null;
  myStaffId?: string;
  canBook: boolean;
}) {
  const [page, setPage] = useState(1);
  const [booking, setBooking] = useState(false);
  const locations = useLocations();
  const query = useAppointments({
    from: "",
    to: "",
    status: "",
    type: "",
    mine: false,
    patient: patientId,
    page,
  });
  return (
    <>
      <AppointmentList
        title="Her appointments"
        note="Every one she has had or has booked at this hospital."
        aside={
          canBook && (
            <button
              type="button"
              className="mc-btn"
              onClick={() => setBooking(true)}
            >
              <CalendarPlus size={17} strokeWidth={1.9} aria-hidden="true" />
              Book an appointment
            </button>
          )
        }
        query={query}
        zone={{ hospitalZone, locations: locations.data?.results }}
        myStaffId={myStaffId}
        showPatient={false}
        empty="She has no appointments yet."
        page={page}
        onPage={setPage}
      />
      {booking && (
        <BookModal
          patient={{ id: patientId, name: patientName }}
          hospitalZone={hospitalZone}
          locations={locations.data?.results}
          onClose={() => setBooking(false)}
        />
      )}
    </>
  );
}
