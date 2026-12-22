import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  APPT,
  JOIN,
  LOCATION,
  SLOT,
  STARTED,
  STAFF,
  ZONE,
  videoOpenNow,
} from "../testing/appointments";
import { AppointmentsBoard } from "./AppointmentsBoard";

resetNgoTestState();

const TODAY = "GET /api/appointments/today/";
const LIST = "GET /api/appointments/";
const LOCS = "GET /api/locations/";
const STAFF_LIST = "GET /api/staff/";
const SLOTS = "GET /api/availability-slots/";

const base = {
  [TODAY]: { body: page([APPT]) },
  [LOCS]: { body: page([LOCATION]) },
  [STAFF_LIST]: { body: page(STAFF) },
  [SLOTS]: { body: page([SLOT]) },
};

const board = (over: Partial<Parameters<typeof AppointmentsBoard>[0]> = {}) =>
  renderWithClient(
    <AppointmentsBoard
      hospitalZone={ZONE}
      myStaffId="st1"
      isAdmin={false}
      isClinician
      {...over}
    />
  );

describe("today's appointments", () => {
  it("lists who is coming, on the branch's clock, with a link to the patient", async () => {
    stubNgoApi(base);
    board();
    const link = await screen.findByRole("link", { name: "Ayesha Bibi" });
    expect(link.getAttribute("href")).toBe("/dashboard/patients/p1");
    // 04:30 UTC is 09:30 in Karachi, whatever zone the browser is in. The
    // page also lists the next visits beside the list, so look in her row.
    const row = link.closest("[id^='visit-']") as HTMLElement;
    expect(within(row).getByText(/09:30/)).toBeTruthy();
    expect(screen.getByText("Booked")).toBeTruthy();
    expect(screen.getByText(/Swelling in my feet/)).toBeTruthy();
  });

  it("asks only for its own list when 'Only mine' is ticked", async () => {
    const { calls } = stubNgoApi(base);
    board();
    await screen.findByRole("link", { name: "Ayesha Bibi" });
    fireEvent.click(screen.getByLabelText("Only mine"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname.endsWith("/today/") &&
            c.search.get("assigned_to") === "me"
        )
      ).toBe(true)
    );
  });

  it("pages today's list past the first page (review batch 41)", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [TODAY]: { body: { ...page([APPT], "next"), count: 30, total_pages: 2 } },
    });
    board();
    await screen.findByRole("link", { name: "Ayesha Bibi" });
    expect(screen.getByText(/Page 1 of 2/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.pathname.endsWith("/today/") && c.search.get("page") === "2"
        )
      ).toBe(true)
    );
  });

  it("says plainly when nobody is booked", async () => {
    stubNgoApi({ ...base, [TODAY]: { body: page([]) } });
    board();
    expect(await screen.findByText("Nobody is booked for today.")).toBeTruthy();
  });

  it("explains a hospital that has appointments switched off", async () => {
    stubNgoApi({
      ...base,
      [TODAY]: {
        status: 403,
        body: {
          detail: "This feature is switched off.",
          code: "feature_disabled",
        },
      },
    });
    board();
    expect(
      await screen.findByText("Appointments are switched off")
    ).toBeTruthy();
    expect(screen.getByText(/switched off for this hospital/)).toBeTruthy();
  });
});

describe("working a visit", () => {
  it("offers done and did-not-attend only once the visit has begun", async () => {
    stubNgoApi({ ...base, [TODAY]: { body: page([APPT, STARTED]) } });
    board();
    await screen.findAllByText("Ayesha Bibi");
    expect(screen.getAllByRole("button", { name: "Mark done" })).toHaveLength(
      1
    );
    expect(
      screen.getAllByRole("button", { name: "Did not attend" })
    ).toHaveLength(1);
    // The upcoming one can be moved; the begun one cannot.
    expect(screen.getAllByRole("button", { name: "Move" })).toHaveLength(1);
  });

  it("marks a begun visit done", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [TODAY]: { body: page([STARTED]) },
      "PATCH /api/appointments/a2/": {
        body: { ...STARTED, status: "completed" },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Mark done" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      status: "completed",
    });
  });

  it("records a no-show only after the clinician confirms", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [TODAY]: { body: page([STARTED]) },
      "POST /api/appointments/a2/no-show/": {
        body: { ...STARTED, status: "no_show" },
      },
    });
    board();
    fireEvent.click(
      await screen.findByRole("button", { name: "Did not attend" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Did not attend" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/no-show/"))).toBe(true)
    );
  });

  it("shows the server's refusal when a visit cannot be completed", async () => {
    stubNgoApi({
      ...base,
      [TODAY]: { body: page([STARTED]) },
      "PATCH /api/appointments/a2/": {
        status: 409,
        body: { detail: "The appointment has not started yet." },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Mark done" }));
    expect(
      await screen.findByText("The appointment has not started yet.")
    ).toBeTruthy();
  });

  it("cancels with a reason", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/appointments/a1/cancel/": {
        body: { ...APPT, status: "cancelled" },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Cancel" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "Doctor is unwell" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cancel appointment" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/cancel/"))).toBe(true)
    );
    expect(calls.find((c) => c.pathname.endsWith("/cancel/"))?.body).toEqual({
      reason: "Doctor is unwell",
    });
  });

  it("saves private notes", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "PATCH /api/appointments/a1/": {
        body: { ...APPT, staff_notes: "Bring the scan" },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Add notes" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Notes"), {
      target: { value: "Bring the scan" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save notes" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      staff_notes: "Bring the scan",
    });
  });

  it("moves a visit to another free slot", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/appointments/a1/reschedule/": {
        status: 201,
        body: { ...APPT, id: "a9" },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Move" }));
    const dialog = await screen.findByRole("dialog");
    const go = within(dialog).getByRole("button", {
      name: "Move appointment",
    }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    fireEvent.click(await within(dialog).findByRole("radio"));
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "Clinic closed" },
    });
    fireEvent.click(go);
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/reschedule/"))).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname.endsWith("/reschedule/"))?.body
    ).toEqual({ slot: "s1", reason: "Clinic closed" });
    // Only free slots were offered.
    expect(
      calls
        .filter((c) => c.pathname.endsWith("/availability-slots/"))
        .every((c) => c.search.get("available") === "true")
    ).toBe(true);
  });

  it("needs the video agreement before moving onto a video slot", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [SLOTS]: { body: page([{ ...SLOT, mode: "video" }]) },
      "POST /api/appointments/a1/reschedule/": { status: 201, body: APPT },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Move" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(await within(dialog).findByRole("radio"));
    const go = within(dialog).getByRole("button", {
      name: "Move appointment",
    }) as HTMLButtonElement;
    expect(go.disabled).toBe(true);
    fireEvent.click(within(dialog).getByRole("checkbox"));
    expect(go.disabled).toBe(false);
    fireEvent.click(go);
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/reschedule/"))).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname.endsWith("/reschedule/"))?.body
    ).toEqual({
      slot: "s1",
      video_terms_acknowledged: true,
    });
  });
});

describe("the video visit", () => {
  it("shows the call button only to the clinician it is booked with, inside the window", async () => {
    stubNgoApi({ ...base, [TODAY]: { body: page([videoOpenNow()]) } });
    board();
    expect(
      await screen.findByRole("button", { name: "Join call" })
    ).toBeTruthy();
  });

  it("hides it from another clinician", async () => {
    stubNgoApi({ ...base, [TODAY]: { body: page([videoOpenNow()]) } });
    board({ myStaffId: "st2" });
    await screen.findByRole("link", { name: "Ayesha Bibi" });
    expect(screen.queryByRole("button", { name: "Join call" })).toBeNull();
  });

  it("hides it outside the window", async () => {
    stubNgoApi({
      ...base,
      [TODAY]: {
        body: page([
          {
            ...videoOpenNow(),
            join_window: {
              opens_at: "2099-01-05T04:15:00Z",
              closes_at: "2099-01-05T05:30:00Z",
            },
          },
        ]),
      },
    });
    board();
    await screen.findByRole("link", { name: "Ayesha Bibi" });
    expect(screen.queryByRole("button", { name: "Join call" })).toBeNull();
  });

  it("fetches the link only when asked, and says the call is not recorded", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [TODAY]: { body: page([videoOpenNow()]) },
      "GET /api/appointments/a3/join/": { body: JOIN },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Join call" }));
    const dialog = await screen.findByRole("dialog");
    // Opening the dialog does not fetch (every fetch is logged by the server).
    expect(calls.some((c) => c.pathname.endsWith("/join/"))).toBe(false);
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Get the call link" })
    );
    const open = await within(dialog).findByRole("link", {
      name: "Open the call",
    });
    expect(open.getAttribute("href")).toBe("https://meet.example.org/abc123");
    expect(open.getAttribute("rel")).toContain("noopener");
    expect(
      within(dialog).getByText(/demonstration video service/)
    ).toBeTruthy();
    expect(within(dialog).getByText(/Not recorded/)).toBeTruthy();
  });

  it("explains a refusal in plain words", async () => {
    stubNgoApi({
      ...base,
      [TODAY]: { body: page([videoOpenNow()]) },
      "GET /api/appointments/a3/join/": {
        status: 409,
        body: { detail: "x", code: "outside_join_window" },
      },
    });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Join call" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Get the call link" })
    );
    expect(
      await within(dialog).findByText(/15 minutes before the start/)
    ).toBeTruthy();
  });
});

describe("the calendar", () => {
  it("asks for the chosen dates, status and kind", async () => {
    const { calls } = stubNgoApi({ ...base, [LIST]: { body: page([APPT]) } });
    board();
    fireEvent.click(await screen.findByRole("button", { name: "Calendar" }));
    await screen.findByRole("link", { name: "Ayesha Bibi" });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2099-01-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2099-01-31" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "completed" },
    });
    fireEvent.change(screen.getByLabelText("Kind"), {
      target: { value: "lab" },
    });
    await waitFor(() => {
      const last = [...calls]
        .reverse()
        .find((c) => c.pathname === "/api/appointments/");
      expect(last?.search.get("from")).toBe("2099-01-01");
      expect(last?.search.get("to")).toBe("2099-01-31");
      expect(last?.search.get("status")).toBe("completed");
      expect(last?.search.get("type")).toBe("lab");
    });
  });
});
