import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { dayString } from "../../outreach/dates";
import { RotaTab } from "./RotaTab";

resetNgoTestState();

const FUTURE = "2099-01-01T08:00:00Z";
const FUTURE_END = "2099-01-01T16:00:00Z";

const SHIFT = {
  id: "sh1",
  crew_member: { id: "k1", name: "Imran Khan", role: "driver" },
  ambulance: { id: "a1", registration_number: "ISB-101" },
  role: "driver",
  role_label: "Driver",
  starts_at: FUTURE,
  ends_at: FUTURE_END,
  status: "scheduled",
  on_duty_now: true,
  note: "Night cover",
  cancelled_at: null,
  cancel_reason: null,
  created_at: "2026-12-01T00:00:00Z",
};
const ENDED = {
  ...SHIFT,
  id: "sh0",
  crew_member: { id: "k3", name: "Old Timer", role: "paramedic" },
  role: "paramedic",
  role_label: "Paramedic",
  starts_at: "2020-01-01T08:00:00Z",
  ends_at: "2020-01-01T16:00:00Z",
  on_duty_now: false,
  note: "",
};
const ON_CALL = {
  ...SHIFT,
  id: "sh2",
  crew_member: { id: "k2", name: "Sana Malik", role: "midwife" },
  ambulance: null,
  role: "midwife",
  role_label: "Midwife",
  on_duty_now: false,
  note: "",
};

const ROTA = {
  date: dayString(new Date()),
  generated_at: "2026-12-08T09:00:00Z",
  ambulances: [
    {
      ambulance: {
        id: "a1",
        registration_number: "ISB-101",
        status: "available",
      },
      shifts: [SHIFT, ENDED],
      on_duty_now: ["Imran Khan"],
      uncovered_now: false,
    },
    {
      ambulance: { id: "a2", registration_number: "ISB-202", status: "off" },
      shifts: [],
      on_duty_now: [],
      uncovered_now: true,
    },
  ],
  on_call: [ON_CALL],
  note: "On duty is read from the rota; an ambulance's own status (available / off) is set by a person.",
};

const ROUTES = {
  "GET /api/ngo/rota/": { body: ROTA },
  "GET /api/ngo/crew/": {
    body: page([
      {
        id: "k1",
        name: "Imran Khan",
        role: "driver",
        role_label: "Driver",
        phone: "+923001112233",
        ambulance_id: "a1",
        user: null,
        is_active: true,
      },
      {
        id: "k2",
        name: "Sana Malik",
        role: "midwife",
        role_label: "Midwife",
        phone: "+923001112244",
        ambulance_id: null,
        user: null,
        is_active: true,
      },
      {
        id: "k9",
        name: "Left The Crew",
        role: "nurse",
        role_label: "Nurse",
        phone: "+923001112255",
        ambulance_id: null,
        user: null,
        is_active: false,
      },
    ]),
  },
  "GET /api/ngo/ambulances/": {
    body: page([
      {
        id: "a1",
        registration_number: "ISB-101",
        is_active: true,
        crew: [],
      },
    ]),
  },
};

describe("Rota tab", () => {
  it("shows each ambulance's shifts, who is on duty now, who is on call", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<RotaTab />);
    expect(await screen.findByText("ISB-101")).toBeTruthy();
    expect(screen.getByText("On duty: Imran Khan")).toBeTruthy();
    expect(screen.getByText("No one on duty now")).toBeTruthy();
    expect(screen.getByText("Sana Malik")).toBeTruthy();
    expect(screen.getByText("No shifts on this day.")).toBeTruthy();
    expect(screen.getByText(/set by a person/)).toBeTruthy();
    // Today is asked for by default.
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/ngo/rota/" &&
          c.search.get("date") === dayString(new Date())
      )
    ).toBe(true);
  });

  it("asks for the day chosen and stops claiming who is on duty for another day", async () => {
    const { calls } = stubNgoApi(ROUTES);
    // Yesterday, not a fixed date: a fixed one fails on the day it names.
    const otherDay = dayString(new Date(), 1);
    renderWithClient(<RotaTab />);
    await screen.findByText("ISB-101");
    fireEvent.change(screen.getByLabelText("Day"), {
      target: { value: otherDay },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/rota/" && c.search.get("date") === otherDay
        )
      ).toBe(true)
    );
    // "Now" only means something for today.
    await waitFor(() =>
      expect(screen.queryByText("No one on duty now")).toBeNull()
    );
    expect(screen.queryByText("On duty: Imran Khan")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Today" }));
    expect(await screen.findByText("No one on duty now")).toBeTruthy();
  });

  it("opens while the server's day is still yesterday, and claims nobody is on duty", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/rota/": {
        body: {
          ...ROTA,
          ambulances: ROTA.ambulances.map((v) => ({
            ...v,
            on_duty_now: null,
            uncovered_now: null,
          })),
        },
      },
    });
    renderWithClient(<RotaTab />);
    expect(await screen.findByText("ISB-101")).toBeTruthy();
    expect(screen.queryByText(/^On duty: /)).toBeNull();
    expect(screen.queryByText("No one on duty now")).toBeNull();
  });

  it("offers editing only for a shift that has not ended", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<RotaTab />);
    await screen.findByText("ISB-101");
    expect(
      screen.getByRole("button", { name: "Edit shift of Imran Khan" })
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Edit shift of Old Timer" })
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Cancel shift of Old Timer" })
    ).toBeNull();
  });

  it("adds a shift for an active crew member, converting times and leaving the role to the server", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/crew-shifts/": { status: 201, body: SHIFT },
    });
    renderWithClient(<RotaTab />);
    await screen.findByText("ISB-101");
    fireEvent.click(screen.getByRole("button", { name: "Add a shift" }));
    const crew = screen.getByLabelText("Crew member") as HTMLSelectElement;
    await waitFor(() =>
      expect(
        within(crew).getByRole("option", { name: "Imran Khan" })
      ).toBeTruthy()
    );
    // Someone who left the crew cannot be put on a rota.
    expect(
      within(crew).queryByRole("option", { name: "Left The Crew" })
    ).toBeNull();
    fireEvent.change(crew, { target: { value: "k1" } });
    fireEvent.change(screen.getByLabelText("Starts"), {
      target: { value: "2099-01-02T08:00" },
    });
    fireEvent.change(screen.getByLabelText("Ends"), {
      target: { value: "2099-01-02T16:00" },
    });
    fireEvent.change(screen.getByLabelText("Note (optional)"), {
      target: { value: "  Cover for Sana " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    const body = calls.find((c) => c.method === "POST")!.body as Record<
      string,
      unknown
    >;
    expect(body).toEqual({
      crew_member: "k1",
      ambulance: null,
      starts_at: new Date("2099-01-02T08:00").toISOString(),
      ends_at: new Date("2099-01-02T16:00").toISOString(),
      note: "Cover for Sana",
    });
  });

  it("names the ambulance when one is chosen", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/crew-shifts/": { status: 201, body: SHIFT },
    });
    renderWithClient(<RotaTab />);
    await screen.findByText("ISB-101");
    fireEvent.click(screen.getByRole("button", { name: "Add a shift" }));
    await screen.findByRole("option", { name: "Imran Khan" });
    await screen.findByRole("option", { name: "ISB-101" });
    fireEvent.change(screen.getByLabelText("Crew member"), {
      target: { value: "k1" },
    });
    fireEvent.change(screen.getByLabelText("Ambulance"), {
      target: { value: "a1" },
    });
    fireEvent.change(screen.getByLabelText("Role on this shift"), {
      target: { value: "driver" },
    });
    fireEvent.change(screen.getByLabelText("Starts"), {
      target: { value: "2099-01-02T08:00" },
    });
    fireEvent.change(screen.getByLabelText("Ends"), {
      target: { value: "2099-01-02T16:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      crew_member: "k1",
      ambulance: "a1",
      role: "driver",
    });
  });

  it("shows the server's refusal when the person is already on a shift then", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/crew-shifts/": {
        status: 409,
        body: {
          detail: "Imran Khan is already on a shift then.",
          code: "shift_overlap",
          starts_at: ["Imran Khan is already on a shift then."],
        },
      },
    });
    renderWithClient(<RotaTab />);
    await screen.findByText("ISB-101");
    fireEvent.click(screen.getByRole("button", { name: "Add a shift" }));
    await screen.findByRole("option", { name: "Imran Khan" });
    fireEvent.change(screen.getByLabelText("Crew member"), {
      target: { value: "k1" },
    });
    fireEvent.change(screen.getByLabelText("Starts"), {
      target: { value: "2099-01-01T10:00" },
    });
    fireEvent.change(screen.getByLabelText("Ends"), {
      target: { value: "2099-01-01T12:00" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText("Imran Khan is already on a shift then.")
    ).toBeTruthy();
  });

  it("edits a shift without letting the person change", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/crew-shifts/sh1/": { body: SHIFT },
    });
    renderWithClient(<RotaTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit shift of Imran Khan" })
    );
    const crew = screen.getByLabelText("Crew member") as HTMLSelectElement;
    expect(crew.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Note (optional)"), {
      target: { value: "Night cover, swapped" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    const body = calls.find((c) => c.method === "PATCH")!.body as Record<
      string,
      unknown
    >;
    expect(body).toMatchObject({
      ambulance: "a1",
      role: "driver",
      note: "Night cover, swapped",
    });
    expect(body).not.toHaveProperty("crew_member");
  });

  it("cancels a shift only with a reason", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/crew-shifts/sh1/cancel/": {
        body: { ...SHIFT, status: "cancelled" },
      },
    });
    renderWithClient(<RotaTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Cancel shift of Imran Khan" })
    );
    const confirm = screen.getByRole("button", {
      name: "Confirm cancel",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Why is the shift cancelled?"), {
      target: { value: "  Driver unwell " },
    });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/cancel/"))).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/cancel/"))!.body).toEqual({
      reason: "Driver unwell",
    });
  });
});
