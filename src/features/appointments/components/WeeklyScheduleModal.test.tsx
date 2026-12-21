import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { LOCATION, SLOT, ZONE } from "../testing/appointments";
import { SlotsPanel } from "./SlotsPanel";

resetNgoTestState();

const SLOTS = "GET /api/availability-slots/";
const BULK = "POST /api/availability-slots/bulk/";
const STAFF = [
  { id: "st1", name: "Dr Sana Malik" },
  { id: "st2", name: "Nurse Huma" },
];

/** What the server answers a preview: 04:30 UTC is 09:30 on the branch's clock. */
const COUNT = {
  created: 32,
  skipped_existing: 3,
  skipped_past: 1,
  total_requested: 36,
  first: [
    { starts_at: "2099-01-05T04:00:00Z", ends_at: "2099-01-05T04:30:00Z" },
    { starts_at: "2099-01-05T04:30:00Z", ends_at: "2099-01-05T05:00:00Z" },
  ],
};

const panel = (askWho = false) =>
  renderWithClient(
    <SlotsPanel
      hospitalZone={ZONE}
      locations={[LOCATION]}
      staff={STAFF}
      canWrite
      askWho={askWho}
    />
  );

async function openForm() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Open a weekly schedule" })
  );
  return screen.findByRole("dialog");
}

const button = (dialog: HTMLElement, name: string) =>
  within(dialog).getByRole("button", { name }) as HTMLButtonElement;

describe("weekly schedule", () => {
  it("toggles the days of the week", async () => {
    stubNgoApi({ [SLOTS]: { body: page([]) } });
    panel();
    const dialog = await openForm();
    const days = within(dialog).getByRole("group", {
      name: /Days of the week/,
    });
    const sat = within(days).getByRole("button", { name: "Sat" });
    const mon = within(days).getByRole("button", { name: "Mon" });
    // Weekdays are chosen to begin with.
    expect(mon.getAttribute("aria-pressed")).toBe("true");
    expect(sat.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(sat);
    expect(sat.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(sat);
    expect(sat.getAttribute("aria-pressed")).toBe("false");
    // With no day chosen there is nothing to count.
    for (const d of ["Mon", "Tue", "Wed", "Thu", "Fri"])
      fireEvent.click(within(days).getByRole("button", { name: d }));
    expect(
      within(dialog).getByText("Choose at least one day of the week.")
    ).toBeTruthy();
    expect(button(dialog, "Preview").disabled).toBe(true);
  });

  it("previews the counts and the first times on the branch's clock, saving nothing", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: { body: COUNT },
    });
    panel();
    const dialog = await openForm();
    // Nothing can be opened before it has been counted.
    expect(button(dialog, "Open these times").disabled).toBe(true);
    fireEvent.click(button(dialog, "Preview"));
    expect(
      await within(dialog).findByText(
        "This opens 32 times (skips 3 already open, 1 in the past)."
      )
    ).toBeTruthy();
    expect(within(dialog).getAllByText(/09:00|09:30/).length).toBe(2);
    const sent = calls.find((c) => c.method === "POST")?.body as {
      preview: boolean;
    };
    expect(sent.preview).toBe(true);
    expect(button(dialog, "Open these times").disabled).toBe(false);
    // A change makes the count stale.
    fireEvent.change(within(dialog).getByLabelText("Each slot"), {
      target: { value: "15" },
    });
    expect(button(dialog, "Open these times").disabled).toBe(true);
  });

  it("opens the times with the right body, then refreshes the slots", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: (req) => ({
        status: (req.body as { preview?: boolean }).preview ? 200 : 201,
        body: COUNT,
      }),
    });
    panel(true);
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText(/Clinician/), {
      target: { value: "st2" },
    });
    fireEvent.change(within(dialog).getByLabelText("Kind of visit"), {
      target: { value: "anc_visit" },
    });
    fireEvent.change(within(dialog).getByLabelText("How"), {
      target: { value: "video" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Fri" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "Sat" }));
    fireEvent.change(within(dialog).getByLabelText(/From \(time\)/), {
      target: { value: "10:00" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Until \(time\)/), {
      target: { value: "12:30" },
    });
    fireEvent.change(within(dialog).getByLabelText("Each slot"), {
      target: { value: "20" },
    });
    fireEvent.change(within(dialog).getByLabelText(/First date/), {
      target: { value: "2099-01-04" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Last date/), {
      target: { value: "2099-02-01" },
    });
    fireEvent.click(button(dialog, "Preview"));
    await within(dialog).findByText(/This opens 32 times/);
    const slotLoads = calls.filter((c) => c.method === "GET").length;
    fireEvent.click(button(dialog, "Open these times"));
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "POST")).toHaveLength(2)
    );
    expect(calls.filter((c) => c.method === "POST")[1].body).toEqual({
      location: "loc1",
      staff: "st2",
      appointment_type: "anc_visit",
      mode: "video",
      days_of_week: [0, 1, 2, 3, 5],
      start_time: "10:00",
      end_time: "12:30",
      slot_minutes: 20,
      from_date: "2099-01-04",
      to_date: "2099-02-01",
    });
    expect(
      await screen.findByText(
        "Opened 32 times. 3 already open were left as they were."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    // The list is asked again so the new times show.
    await waitFor(() =>
      expect(calls.filter((c) => c.method === "GET").length).toBeGreaterThan(
        slotLoads
      )
    );
  });

  it("shows the server's field errors beside their fields", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([SLOT]) },
      [BULK]: {
        status: 400,
        body: {
          start_time: ["The branch is closed at this time."],
          to_date: ["A schedule can cover at most 8 weeks."],
        },
      },
    });
    panel();
    const dialog = await openForm();
    fireEvent.click(button(dialog, "Preview"));
    expect(
      await within(dialog).findAllByText("The branch is closed at this time.")
    ).not.toHaveLength(0);
    const field = within(dialog)
      .getByLabelText(/From \(time\)/)
      .closest("div") as HTMLElement;
    expect(
      within(field).getByText("The branch is closed at this time.")
    ).toBeTruthy();
    const last = within(dialog)
      .getByLabelText(/Last date/)
      .closest("div") as HTMLElement;
    expect(
      within(last).getByText("A schedule can cover at most 8 weeks.")
    ).toBeTruthy();
  });

  it("says plainly when the pattern asks for too many times, with the number", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: {
        status: 400,
        body: {
          code: "too_many_slots",
          detail: "Too many slots.",
          total_requested: 900,
        },
      },
    });
    panel();
    const dialog = await openForm();
    fireEvent.click(button(dialog, "Preview"));
    expect(
      await within(dialog).findByText(
        /too many times to open at once \(900 asked for\)/
      )
    ).toBeTruthy();
  });

  it("makes an administrator choose the clinician, and shows branch and clinician refusals under their fields", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: {
        status: 400,
        body: {
          location: ["This branch is not open."],
          staff: ["No such staff member."],
        },
      },
    });
    panel(true);
    const dialog = await openForm();
    // Left out, the slots would be the admin's own.
    expect(button(dialog, "Preview").disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Clinician/), {
      target: { value: "st2" },
    });
    expect(button(dialog, "Preview").disabled).toBe(false);
    fireEvent.click(button(dialog, "Preview"));
    await within(dialog).findAllByText("No such staff member.");
    expect(
      (calls.find((c) => c.method === "POST")?.body as { staff: string }).staff
    ).toBe("st2");
    const branch = within(dialog)
      .getByLabelText(/Branch/)
      .closest("div")?.parentElement as HTMLElement;
    expect(
      within(branch).getAllByText("This branch is not open.").length
    ).toBeGreaterThan(0);
    const clinician = within(dialog)
      .getByLabelText(/Clinician/)
      .closest("div[style]") as HTMLElement;
    expect(within(clinician).getByText("No such staff member.")).toBeTruthy();
  });

  it("lets a clinician open their own times without naming anyone", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: { body: COUNT },
    });
    panel(false);
    const dialog = await openForm();
    expect(within(dialog).queryByLabelText(/Clinician/)).toBeNull();
    fireEvent.click(button(dialog, "Preview"));
    await within(dialog).findByText(/This opens 32 times/);
    expect(
      "staff" in (calls.find((c) => c.method === "POST")?.body as object)
    ).toBe(false);
  });

  it("says so when video visits are switched off", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([]) },
      [BULK]: {
        status: 403,
        body: {
          code: "feature_disabled",
          feature: "teleconsult",
          detail: "This feature is switched off.",
        },
      },
    });
    panel();
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText("How"), {
      target: { value: "video" },
    });
    fireEvent.click(button(dialog, "Preview"));
    expect(
      await within(dialog).findByText(/Video visits are switched off/)
    ).toBeTruthy();
  });

  it("refuses a range longer than 8 weeks before asking the server", async () => {
    stubNgoApi({ [SLOTS]: { body: page([]) } });
    panel();
    const dialog = await openForm();
    fireEvent.change(within(dialog).getByLabelText(/First date/), {
      target: { value: "2099-01-01" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Last date/), {
      target: { value: "2099-02-26" },
    });
    expect(within(dialog).getByText(/at most 8 weeks/)).toBeTruthy();
    expect(button(dialog, "Preview").disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Last date/), {
      target: { value: "2099-02-25" },
    });
    expect(button(dialog, "Preview").disabled).toBe(false);
  });

  it("disables both buttons while a request is in flight", async () => {
    stubNgoApi({ [SLOTS]: { body: page([]) }, [BULK]: { body: COUNT } });
    // Hold the bulk call open until the test lets it go.
    const stubbed = globalThis.fetch;
    let release: () => void = () => {};
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) =>
        String(url).includes("/bulk/")
          ? new Promise<Response>((resolve) => {
              release = () => resolve(stubbed(url, init));
            })
          : stubbed(url, init)
      )
    );
    panel();
    const dialog = await openForm();
    fireEvent.click(button(dialog, "Preview"));
    const counting = await within(dialog).findByRole("button", {
      name: "Counting…",
    });
    expect((counting as HTMLButtonElement).disabled).toBe(true);
    expect(button(dialog, "Open these times").disabled).toBe(true);
    release();
    await within(dialog).findByText(/This opens 32 times/);
    expect(button(dialog, "Preview").disabled).toBe(false);

    fireEvent.click(button(dialog, "Open these times"));
    const opening = await within(dialog).findByRole("button", {
      name: "Opening…",
    });
    expect((opening as HTMLButtonElement).disabled).toBe(true);
    expect(button(dialog, "Preview").disabled).toBe(true);
    release();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
