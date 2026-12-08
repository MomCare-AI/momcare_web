import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { LOCATION, SLOT, ZONE } from "../testing/appointments";
import { SlotsPanel } from "./SlotsPanel";

resetNgoTestState();

const SLOTS = "GET /api/availability-slots/";
const STAFF = [
  { id: "st1", name: "Dr Sana Malik" },
  { id: "st2", name: "Nurse Huma" },
];

const panel = (over: Partial<Parameters<typeof SlotsPanel>[0]> = {}) =>
  renderWithClient(
    <SlotsPanel
      hospitalZone={ZONE}
      locations={[LOCATION]}
      staff={STAFF}
      canWrite
      askWho={false}
      {...over}
    />
  );

describe("availability", () => {
  it("lists slots on the branch's clock and marks the booked ones", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([SLOT, { ...SLOT, id: "s2", is_booked: true }]) },
    });
    panel();
    expect((await screen.findAllByText(/09:30/)).length).toBe(2);
    expect(screen.getByText("Free")).toBeTruthy();
    expect(screen.getByText("Booked")).toBeTruthy();
    // A booked slot cannot be edited or withdrawn: one set of buttons only.
    expect(screen.getAllByRole("button", { name: "Edit" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Withdraw" })).toHaveLength(1);
  });

  it("filters to free slots and to one clinician", async () => {
    const { calls } = stubNgoApi({ [SLOTS]: { body: page([SLOT]) } });
    panel({ askWho: true });
    await screen.findByText("Free");
    fireEvent.click(screen.getByLabelText("Only free slots"));
    fireEvent.change(screen.getByLabelText("Clinician"), {
      target: { value: "st2" },
    });
    await waitFor(() => {
      const last = calls[calls.length - 1];
      expect(last.search.get("available")).toBe("true");
      expect(last.search.get("staff")).toBe("st2");
    });
  });

  it("gives a reader no way to change anything", async () => {
    stubNgoApi({ [SLOTS]: { body: page([SLOT]) } });
    panel({ canWrite: false });
    await screen.findByText("Free");
    expect(
      screen.queryByRole("button", { name: "Add availability" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });

  it("adds a slot, turning the branch's wall clock into the right instant", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      "POST /api/availability-slots/": { status: 201, body: SLOT },
    });
    // A branch whose clock differs from this computer's, so reading the time in the wrong zone shows.
    panel({
      hospitalZone: "America/New_York",
      locations: [{ ...LOCATION, timezone: "America/New_York" }],
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Add availability" })
    );
    const dialog = await screen.findByRole("dialog");
    const add = within(dialog).getByRole("button", {
      name: "Add slot",
    }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Starts/), {
      target: { value: "2099-01-10T09:00" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Ends/), {
      target: { value: "2099-01-10T09:30" },
    });
    fireEvent.change(within(dialog).getByLabelText("How"), {
      target: { value: "video" },
    });
    expect(add.disabled).toBe(false);
    fireEvent.click(add);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    // 09:00 in New York in January is 14:00 UTC. A clinician never names a clinician.
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      location: "loc1",
      starts_at: "2099-01-10T14:00:00.000Z",
      ends_at: "2099-01-10T14:30:00.000Z",
      appointment_type: "",
      mode: "video",
      notes: "",
    });
  });

  it("makes an administrator choose whose slot it is", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([]) },
      "POST /api/availability-slots/": { status: 201, body: SLOT },
    });
    panel({ askWho: true });
    fireEvent.click(
      await screen.findByRole("button", { name: "Add availability" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Starts/), {
      target: { value: "2099-01-10T09:00" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Ends/), {
      target: { value: "2099-01-10T09:30" },
    });
    const add = within(dialog).getByRole("button", {
      name: "Add slot",
    }) as HTMLButtonElement;
    expect(add.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/Clinician/), {
      target: { value: "st2" },
    });
    fireEvent.click(add);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(
      (calls.find((c) => c.method === "POST")?.body as { staff: string }).staff
    ).toBe("st2");
  });

  it("refuses a slot that ends before it starts, or lasts more than 12 hours, or is in the past", async () => {
    stubNgoApi({ [SLOTS]: { body: page([]) } });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Add availability" })
    );
    const dialog = await screen.findByRole("dialog");
    const add = within(dialog).getByRole("button", {
      name: "Add slot",
    }) as HTMLButtonElement;
    const set = (a: string, b: string) => {
      fireEvent.change(within(dialog).getByLabelText(/Starts/), {
        target: { value: a },
      });
      fireEvent.change(within(dialog).getByLabelText(/Ends/), {
        target: { value: b },
      });
    };
    set("2099-01-10T10:00", "2099-01-10T09:00");
    expect(
      within(dialog).getByText("The slot must end after it starts.")
    ).toBeTruthy();
    expect(add.disabled).toBe(true);
    set("2099-01-10T06:00", "2099-01-10T19:00");
    expect(within(dialog).getByText(/at most 12 hours/)).toBeTruthy();
    expect(add.disabled).toBe(true);
    set("2020-01-10T09:00", "2020-01-10T09:30");
    expect(
      within(dialog).getByText("A new slot must start in the future.")
    ).toBeTruthy();
    expect(add.disabled).toBe(true);
  });

  it("shows the server's reason when a slot overlaps another", async () => {
    stubNgoApi({
      [SLOTS]: { body: page([]) },
      "POST /api/availability-slots/": {
        status: 409,
        body: {
          detail: "This overlaps another slot of the same staff member.",
        },
      },
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Add availability" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Starts/), {
      target: { value: "2099-01-10T09:00" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Ends/), {
      target: { value: "2099-01-10T09:30" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add slot" }));
    expect(
      await within(dialog).findByText(
        "This overlaps another slot of the same staff member."
      )
    ).toBeTruthy();
  });

  it("edits a slot, sending only what changed", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([SLOT]) },
      "PATCH /api/availability-slots/s1/": { body: { ...SLOT, mode: "video" } },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const dialog = await screen.findByRole("dialog");
    // Shown on the branch's clock, not in UTC.
    expect(
      (within(dialog).getByLabelText(/Starts/) as HTMLInputElement).value
    ).toBe("2099-01-06T09:30");
    fireEvent.change(within(dialog).getByLabelText("How"), {
      target: { value: "video" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      mode: "video",
    });
  });

  it("withdraws a free slot after confirming", async () => {
    const { calls } = stubNgoApi({
      [SLOTS]: { body: page([SLOT]) },
      "DELETE /api/availability-slots/s1/": { status: 204 },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Withdraw" }));
    const dialog = await screen.findByRole("dialog");
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    fireEvent.click(within(dialog).getByRole("button", { name: "Withdraw" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "DELETE")).toBe(true)
    );
  });
});
