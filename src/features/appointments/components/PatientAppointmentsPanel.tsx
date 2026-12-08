"use client";

import { useState } from "react";

import { useLocations } from "@/features/locations/hooks/useLocations";
import { Card, CardBody } from "@/shared/ui/Card";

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
      <Card>
        <CardBody>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <p className="mc-hint" style={{ margin: 0 }}>
              Every appointment she has had or has booked at this hospital.
            </p>
            {canBook && (
              <button
                type="button"
                className="mc-btn"
                onClick={() => setBooking(true)}
              >
                Book an appointment
              </button>
            )}
          </div>
        </CardBody>
      </Card>
      <div style={{ marginTop: 12 }}>
        <AppointmentList
          query={query}
          zone={{ hospitalZone, locations: locations.data?.results }}
          myStaffId={myStaffId}
          showPatient={false}
          empty="She has no appointments yet."
          page={page}
          onPage={setPage}
        />
      </div>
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
