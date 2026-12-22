import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { EXERCISE, PLAN, SCHEDULE, TIMELINE } from "../testing/adherence";
import { AdherencePanel } from "./AdherencePanel";

resetNgoTestState();

const TIMELINE_URL = "GET /api/pregnancies/pg1/medication-adherence/";
const EXERCISE_URL = "GET /api/pregnancies/pg1/exercise-logs/";
const PLAN_URL = "GET /api/pregnancies/pg1/current-care-plan/";
const SCHEDULE_URL = "/api/care-plans/cp1/medications";

const routes = {
  [TIMELINE_URL]: { body: TIMELINE },
  [EXERCISE_URL]: { body: EXERCISE },
  [PLAN_URL]: { body: PLAN },
};

const panel = (canSchedule = true) =>
  renderWithClient(
    <AdherencePanel pregnancyId="pg1" canSchedule={canSchedule} />
  );

describe("her medicines", () => {
  it("shows each medicine of the care plan with the times she is reminded, or that none are set", async () => {
    stubNgoApi(routes);
    panel();
    // The medicine is named in her list; her doses name it again, day by day.
    const meds = within(
      await screen.findByRole("region", { name: "Medicine reminders" })
    );
    expect(await meds.findByText("Folic acid 5 mg")).toBeTruthy();
    const times = screen.getByRole("list", {
      name: "Reminder times for Folic acid 5 mg",
    });
    expect(
      within(times)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["08:00", "20:00"]);
    expect(screen.getByText("Every day from 1 Dec 2026")).toBeTruthy();
    expect(meds.getByText("Iron 60 mg")).toBeTruthy();
    expect(screen.getByText("No reminders set")).toBeTruthy();
  });

  it("says her care plan did not load, never that she has no medicines", async () => {
    stubNgoApi({
      ...routes,
      [PLAN_URL]: { status: 500, body: { detail: "Server error." } },
    });
    panel();
    expect(
      await screen.findByText("Could not load her care plan's medicines")
    ).toBeTruthy();
    expect(screen.queryByText("No medicines to remind her about")).toBeNull();
  });

  it("gives a reader no way to set or stop reminders", async () => {
    stubNgoApi(routes);
    panel(false);
    await within(
      await screen.findByRole("region", { name: "Medicine reminders" })
    ).findByText("Folic acid 5 mg");
    expect(screen.queryByRole("button", { name: "Set times" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Change times" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Stop" })).toBeNull();
    expect(
      screen.getByText(/Only a doctor can set or stop reminders/)
    ).toBeTruthy();
  });

  it("sets times for a medicine that has none, on that medicine's own address", async () => {
    const { calls } = stubNgoApi({
      ...routes,
      "PUT /api/care-plans/cp1/medications/m2/schedule/": {
        status: 201,
        body: { ...SCHEDULE, id: "sc2", medication_id: "m2" },
      },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Set times" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Time 1"), {
      target: { value: "21:00" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add a time" }));
    fireEvent.change(within(dialog).getByLabelText("Time 2"), {
      target: { value: "09:00" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save reminders" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PUT")).toBe(true)
    );
    const put = calls.find((c) => c.method === "PUT");
    expect(put?.pathname).toBe("/api/care-plans/cp1/medications/m2/schedule/");
    // Sorted, and no dates: it starts today.
    expect(put?.body).toEqual({ times: ["09:00", "21:00"] });
  });

  it("changes the times of an existing reminder without moving its start date", async () => {
    const { calls } = stubNgoApi({
      ...routes,
      "PUT /api/care-plans/cp1/medications/m1/schedule/": { body: SCHEDULE },
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Change times" })
    );
    const dialog = await screen.findByRole("dialog");
    expect(
      (within(dialog).getByLabelText("Time 1") as HTMLInputElement).value
    ).toBe("08:00");
    expect(
      (within(dialog).getByLabelText("Starts") as HTMLInputElement).value
    ).toBe("2026-12-01");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Remove time 2" })
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save reminders" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PUT")).toBe(true)
    );
    // The server refuses a start in the past, so an unchanged start is not sent.
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      times: ["08:00"],
      end_date: null,
    });
  });

  it("refuses an empty or repeated time before asking the server", async () => {
    stubNgoApi(routes);
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Set times" }));
    const dialog = await screen.findByRole("dialog");
    const save = within(dialog).getByRole("button", {
      name: "Save reminders",
    }) as HTMLButtonElement;
    fireEvent.change(within(dialog).getByLabelText("Time 1"), {
      target: { value: "" },
    });
    expect(within(dialog).getByText("Fill in every time.")).toBeTruthy();
    expect(save.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText("Time 1"), {
      target: { value: "08:00" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add a time" }));
    fireEvent.change(within(dialog).getByLabelText("Time 2"), {
      target: { value: "08:00" },
    });
    expect(
      within(dialog).getByText("Each time can appear only once.")
    ).toBeTruthy();
    expect(save.disabled).toBe(true);
  });

  it("allows at most six times a day", async () => {
    stubNgoApi(routes);
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Set times" }));
    const dialog = await screen.findByRole("dialog");
    for (let i = 0; i < 5; i += 1)
      fireEvent.click(
        within(dialog).getByRole("button", { name: "Add a time" })
      );
    expect(
      within(dialog).queryByRole("button", { name: "Add a time" })
    ).toBeNull();
    expect(within(dialog).getByLabelText("Time 6")).toBeTruthy();
  });

  it("shows the server's reason for a start date in the past", async () => {
    stubNgoApi({
      ...routes,
      "PUT /api/care-plans/cp1/medications/m2/schedule/": {
        status: 400,
        body: { start_date: ["Cannot start in the past."] },
      },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Set times" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText("Starts"), {
      target: { value: "2020-01-01" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save reminders" })
    );
    expect(
      (await within(dialog).findAllByText("Cannot start in the past.")).length
    ).toBeGreaterThan(0);
  });

  it("stops reminders with an optional reason", async () => {
    const { calls } = stubNgoApi({
      ...routes,
      "DELETE /api/care-plans/cp1/medications/m1/schedule/": { status: 204 },
    });
    panel();
    fireEvent.click(await screen.findByRole("button", { name: "Stop" }));
    const dialog = await screen.findByRole("dialog");
    expect(calls.some((c) => c.method === "DELETE")).toBe(false);
    fireEvent.change(within(dialog).getByLabelText(/Reason/), {
      target: { value: "Finished the course" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Stop reminders" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "DELETE")).toBe(true)
    );
    expect(calls.find((c) => c.method === "DELETE")?.body).toEqual({
      reason: "Finished the course",
    });
    expect(
      calls
        .find((c) => c.method === "DELETE")
        ?.pathname.startsWith(SCHEDULE_URL)
    ).toBe(true);
  });
});

describe("did she take them", () => {
  it("shows the adherence, the counts and each day's doses", async () => {
    stubNgoApi(routes);
    panel();
    const figs = await screen.findByRole("list", {
      name: "Her doses in this period",
    });
    expect(
      within(figs)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual([
      "60%of the doses that were due were taken",
      "Taken3",
      "Skipped1",
      "Not confirmed1",
      "Not yet due1",
    ]);
    const days = screen.getByRole("region", { name: "Day by day" });
    expect(within(days).getByText("A dose missed")).toBeTruthy();
    expect(within(days).getByText("Not confirmed")).toBeTruthy();
    expect(within(days).getByText("Today, still running")).toBeTruthy();
    // A day with no doses is left out of the list.
    expect(within(days).queryByText("No doses")).toBeNull();
  });

  it("never reads nothing-due as a good result", async () => {
    stubNgoApi({
      ...routes,
      [TIMELINE_URL]: {
        body: {
          ...TIMELINE,
          adherence_pct: null,
          counts: { taken: 0, skipped: 0, missed: 0, pending: 1 },
        },
      },
    });
    panel();
    expect(
      await screen.findByText(/No dose has come due in this period/)
    ).toBeTruthy();
    expect(screen.queryByText(/% of the doses/)).toBeNull();
  });

  it("warns when she has gone three days without taking her medicines", async () => {
    stubNgoApi({
      ...routes,
      [TIMELINE_URL]: {
        body: {
          ...TIMELINE,
          missed_flag: {
            first_missed_day: "2026-12-05",
            raised_at: "2026-12-08T01:00:00Z",
          },
        },
      },
    });
    panel();
    const warn = await screen.findByRole("alert");
    expect(warn.textContent).toMatch(/3 days in a row, since 5 Dec 2026/);
  });

  it("asks for a longer period counted back from her own today", async () => {
    const { calls } = stubNgoApi(routes);
    panel();
    await screen.findByText("60%");
    fireEvent.click(
      within(screen.getByRole("group", { name: "Period" })).getByRole(
        "button",
        { name: "Last 30 days" }
      )
    );
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("from") === "2026-11-09")).toBe(
        true
      )
    );
    const wide = calls.find((c) => c.search.get("from") === "2026-11-09");
    expect(wide?.search.get("to")).toBe("2026-12-08");
  });

  it("lists the exercise she marked done", async () => {
    stubNgoApi(routes);
    panel();
    expect(await screen.findByText("Walk for 30 minutes")).toBeTruthy();
    expect(screen.getByText("Done")).toBeTruthy();
    expect(screen.getByText("Not done")).toBeTruthy();
    expect(
      screen.getByText(/of the last 14 days with exercise/).textContent
    ).toMatch(/^2 of the last 14 days/);
  });

  it("says plainly when there is no care plan to take medicines from", async () => {
    stubNgoApi({
      ...routes,
      [PLAN_URL]: { body: { ...PLAN, care_plan: null } },
      [TIMELINE_URL]: { body: { ...TIMELINE, schedules: [] } },
    });
    panel();
    expect(
      await screen.findByText("No medicines to remind her about")
    ).toBeTruthy();
  });
});
