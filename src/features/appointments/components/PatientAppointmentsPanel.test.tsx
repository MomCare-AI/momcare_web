import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { APPT, LOCATION, ZONE } from "../testing/appointments";
import { PatientAppointmentsPanel } from "./PatientAppointmentsPanel";

resetNgoTestState();

const routes = {
  "GET /api/appointments/": { body: page([APPT]) },
  "GET /api/locations/": { body: page([LOCATION]) },
  "GET /api/availability-slots/": { body: page([]) },
};

const panel = (canBook = true) =>
  renderWithClient(
    <PatientAppointmentsPanel
      patientId="p1"
      patientName="Ayesha Bibi"
      hospitalZone={ZONE}
      canBook={canBook}
      myStaffId="st1"
    />
  );

describe("a patient's appointments", () => {
  it("asks only for her appointments and does not repeat her name on every row", async () => {
    const { calls } = stubNgoApi(routes);
    panel();
    expect(await screen.findByText("Booked")).toBeTruthy();
    expect(
      calls
        .find((c) => c.pathname === "/api/appointments/")
        ?.search.get("patient")
    ).toBe("p1");
    expect(screen.queryByRole("link", { name: "Ayesha Bibi" })).toBeNull();
  });

  it("opens booking with her already chosen", async () => {
    stubNgoApi(routes);
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Book an appointment" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("Ayesha Bibi")).toBeTruthy();
  });

  it("offers no booking to someone who may not book", async () => {
    stubNgoApi(routes);
    panel(false);
    await screen.findByText("Booked");
    expect(
      screen.queryByRole("button", { name: "Book an appointment" })
    ).toBeNull();
  });

  it("says plainly when she has none", async () => {
    stubNgoApi({ ...routes, "GET /api/appointments/": { body: page([]) } });
    panel();
    expect(
      await screen.findByText("She has no appointments yet.")
    ).toBeTruthy();
  });
});
