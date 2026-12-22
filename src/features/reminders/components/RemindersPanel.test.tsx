import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { addDays, todayIn } from "@/shared/lib/zoned";

import {
  ASPIRIN,
  GDM,
  IFA,
  PNC,
  REMINDERS,
  STAFF,
  TD,
  ZONE,
} from "../testing/reminders";
import { RemindersPanel } from "./RemindersPanel";

resetNgoTestState();

const LIST = "GET /api/pregnancies/pg1/reminders/";
const record = (code: string) =>
  `POST /api/pregnancies/pg1/reminders/${code}/actions/`;
const task = (code: string) =>
  `POST /api/pregnancies/pg1/reminders/${code}/task/`;
const base = {
  [LIST]: { body: REMINDERS },
  "GET /api/staff/": { body: page(STAFF) },
};

const panel = (over: Partial<Parameters<typeof RemindersPanel>[0]> = {}) =>
  renderWithClient(
    <RemindersPanel pregnancyId="pg1" hospitalZone={ZONE} canRecord {...over} />
  );

const rowOf = (label: string) => screen.findByRole("article", { name: label });
const dialog = () => within(screen.getByRole("dialog"));
const typeIn = (label: string | RegExp, value: string) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });
const today = todayIn(ZONE);
const refresh = (calls: { method: string; pathname: string }[]) =>
  calls.filter(
    (c) =>
      c.method === "GET" && c.pathname === "/api/pregnancies/pg1/reminders/"
  ).length;

const GDM_ROW = GDM.label;
const TD_ROW = TD.label;
const IFA_ROW = IFA.label;

describe("the reminder list", () => {
  it("says where she is and that a reminder never prescribes, orders or changes her risk score", async () => {
    stubNgoApi(base);
    panel();
    await rowOf(GDM_ROW);
    expect(screen.getByText("28w 5d")).toBeTruthy();
    expect(
      screen.getByText(
        /^Reminders are worked out from her dates and history\. They never prescribe, never order a test and never close themselves; they do not change her risk score\. Not reviewed by an obstetrician\.$/
      )
    ).toBeTruthy();
  });

  it("shows each reminder's state, why, window and what it never does", async () => {
    stubNgoApi(base);
    panel();
    const gdm = await rowOf(GDM_ROW);
    expect(within(gdm).getByText("Due now")).toBeTruthy();
    expect(
      within(gdm).getByText(
        /Screen for gestational diabetes between 24\+0 and 28\+6 weeks/
      )
    ).toBeTruthy();
    expect(
      within(gdm).getByText(
        "Window: 24 weeks to 28 weeks 6 days (2 Nov 2026 to 12 Dec 2026)"
      )
    ).toBeTruthy();
    expect(
      within(gdm).getByText(/Never orders a test and never marks itself done/)
    ).toBeTruthy();

    const aspirin = await rowOf(ASPIRIN.label);
    expect(within(aspirin).getByText("Missed")).toBeTruthy();
    expect(
      within(aspirin).getByText(
        /Never prescribes: recording a decision creates no medicine/
      )
    ).toBeTruthy();

    const td = await rowOf(TD_ROW);
    expect(within(td).getByText("Next dose scheduled")).toBeTruthy();
    expect(
      within(td).getByText("Next dose entered for 05 Jan 2027.")
    ).toBeTruthy();
    expect(within(td).queryByText(/Window:/)).toBeNull();
  });

  it("shows the possible evidence for the diabetes screen, labelled as evidence and never as an answer", async () => {
    stubNgoApi(base);
    panel();
    const gdm = await rowOf(GDM_ROW);
    expect(
      within(gdm).getByText(
        /Possible evidence only: a glucose value never marks the screen done/
      )
    ).toBeTruthy();
    expect(
      within(gdm).getByText(
        "Glucose 112 mg/dL (fasting), reading of 5 Dec 2026"
      )
    ).toBeTruthy();
    expect(
      within(gdm).getByText(
        "Lab fasting glucose 5.1 mmol/L (fasting), collected 3 Dec 2026"
      )
    ).toBeTruthy();
  });

  it("lists the aspirin risk factors recorded and the questions still unanswered, without a verdict", async () => {
    stubNgoApi(base);
    panel();
    const aspirin = await rowOf(ASPIRIN.label);
    expect(
      within(aspirin).getByText("Recorded: Chronic hypertension")
    ).toBeTruthy();
    expect(
      within(aspirin).getByText(
        "Not yet answered: Diabetes (type 1 or 2) before pregnancy"
      )
    ).toBeTruthy();
  });

  it("lists the tetanus doses, and the next postnatal contact on the derived row", async () => {
    stubNgoApi(base);
    panel();
    const td = await rowOf(TD_ROW);
    expect(
      within(td).getByText("Dose 1 given 1 Dec 2026, next due 5 Jan 2027")
    ).toBeTruthy();
    const pnc = await rowOf(PNC.label);
    expect(
      within(pnc).getByText("Next: postnatal contact 2, 48 to 72 hours")
    ).toBeTruthy();
    expect(within(pnc).getByText("Not yet")).toBeTruthy();
  });

  it("shows the screenings an EPDS reminder rests on", async () => {
    const epds = {
      ...IFA,
      code: "epds_screen",
      label: "Depression screen (EPDS)",
      state: "done" as const,
      context: {
        phase: "postnatal",
        postnatal_due_from_day: 14,
        screened_this_phase: true,
        screenings: [
          {
            id: "s1",
            instrument: "epds",
            completed_at: "2026-12-04T05:00:00Z",
            phase: "postnatal",
          },
        ],
      },
      open_task: null,
    };
    stubNgoApi({
      ...base,
      [LIST]: { body: { ...REMINDERS, reminders: [epds] } },
    });
    panel();
    const row = await rowOf("Depression screen (EPDS)");
    expect(
      within(row).getByText("EPDS completed 4 Dec 2026 (postnatal)")
    ).toBeTruthy();
  });

  it("says what was recorded, by whom and when on the hospital's clock, and keeps earlier entries under History", async () => {
    stubNgoApi(base);
    panel();
    const td = await rowOf(TD_ROW);
    expect(
      within(td).getByText(
        "Recorded: Done on 1 Dec 2026, dose 1, next dose 5 Jan 2027: Left arm."
      )
    ).toBeTruthy();
    expect(
      within(td).getByText("Dr Sana Malik, Tue 1 Dec, 10:00")
    ).toBeTruthy();
    // Only the earlier entry is listed under History: the current one is already shown above.
    const history = within(td)
      .getByText("History and sources")
      .closest("details")!;
    expect(
      within(history).getByText(
        "Deferred until 30 Nov 2026 (recorded Fri 20 Nov, 10:00)"
      )
    ).toBeTruthy();
    expect(
      within(history).queryByText(/Done on 1 Dec 2026, dose 1/)
    ).toBeNull();
  });

  it("names each source in words where the server gave the wording, and by its code where it did not", async () => {
    stubNgoApi(base);
    panel();
    const gdm = await rowOf(GDM_ROW);
    expect(
      within(gdm).getByText(
        "American Diabetes Association. Standards of Care in Diabetes, 2025."
      )
    ).toBeTruthy();
    const td = await rowOf(TD_ROW);
    expect(within(td).getByText("WHO-TT17")).toBeTruthy();
    expect(within(td).getByText("PK-EPI")).toBeTruthy();
    // No history and no sources: nothing to open.
    const pnc = await rowOf(PNC.label);
    expect(within(pnc).getByText("History and sources")).toBeTruthy();
    const ifa = await rowOf(IFA_ROW);
    expect(within(ifa).queryByText("History and sources")).toBeNull();
  });

  it("shows an open task with its priority and due time, linked to the task list", async () => {
    stubNgoApi(base);
    panel();
    const ifa = await rowOf(IFA_ROW);
    expect(
      within(ifa).getByText(/Task open \(soon, due .*09:30\)/)
    ).toBeTruthy();
    expect(
      within(ifa)
        .getByRole("link", { name: "Open the tasks" })
        .getAttribute("href")
    ).toBe("/dashboard/tasks");
  });

  it("offers Record to clinicians, and Make a task only where no task is open", async () => {
    stubNgoApi(base);
    panel();
    const gdm = await rowOf(GDM_ROW);
    expect(
      within(gdm).getByRole("button", { name: "Record what was done" })
    ).toBeTruthy();
    expect(
      within(gdm).getByRole("button", { name: "Make a task" })
    ).toBeTruthy();
    const ifa = await rowOf(IFA_ROW);
    expect(
      within(ifa).getByRole("button", { name: "Record what was done" })
    ).toBeTruthy();
    expect(
      within(ifa).queryByRole("button", { name: "Make a task" })
    ).toBeNull();
  });

  it("offers nothing on the derived postnatal row, even to a clinician", async () => {
    stubNgoApi(base);
    panel();
    const pnc = await rowOf(PNC.label);
    expect(within(pnc).queryByRole("button")).toBeNull();
  });

  it("is read-only for anyone who may not record", async () => {
    stubNgoApi(base);
    panel({ canRecord: false });
    await rowOf(GDM_ROW);
    expect(
      screen.queryByRole("button", { name: "Record what was done" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Make a task" })).toBeNull();
  });

  it("groups the reminders by what they ask now, with counts that filter the page", async () => {
    stubNgoApi(base);
    panel();
    await rowOf(GDM_ROW);
    const act = screen.getByRole("region", { name: "Overdue or missed" });
    expect(
      within(act).getByRole("article", { name: ASPIRIN.label })
    ).toBeTruthy();
    expect(within(act).getByRole("article", { name: IFA_ROW })).toBeTruthy();
    const tiles = within(screen.getByRole("group", { name: "Show reminders" }));
    const overdue = tiles.getByRole("button", { name: /Overdue or missed/ });
    expect(overdue.textContent).toContain("2");
    fireEvent.click(overdue);
    expect(overdue.getAttribute("aria-pressed")).toBe("true");
    expect(screen.queryByRole("article", { name: GDM_ROW })).toBeNull();
    expect(screen.getByRole("article", { name: IFA_ROW })).toBeTruthy();
    fireEvent.click(overdue);
    expect(screen.getByRole("article", { name: GDM_ROW })).toBeTruthy();
  });

  it("says plainly when nothing applies", async () => {
    stubNgoApi({ ...base, [LIST]: { body: { ...REMINDERS, reminders: [] } } });
    panel();
    expect(await screen.findByText("No reminders")).toBeTruthy();
  });

  it("explains a hospital with reminders switched off, and shows any other failure", async () => {
    stubNgoApi({
      ...base,
      [LIST]: {
        status: 403,
        body: {
          detail: "This feature is not enabled.",
          code: "feature_disabled",
        },
      },
    });
    panel();
    expect(
      await screen.findByText(
        /Clinical reminders are switched off for this hospital/
      )
    ).toBeTruthy();
  });

  it("shows a failure to load as an alert", async () => {
    stubNgoApi({
      ...base,
      [LIST]: { status: 500, body: { detail: "The server could not answer." } },
    });
    panel();
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /server could not answer/
    );
  });
});

describe("recording what was done", () => {
  const open = async (label: string, over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [record(IFA.code)]: {
        status: 201,
        body: { ...IFA, state: "done", open_task: null },
      },
      [record(GDM.code)]: { status: 201, body: { ...GDM, state: "done" } },
      [record(TD.code)]: { status: 201, body: { ...TD, state: "done" } },
      [record(ASPIRIN.code)]: {
        status: 201,
        body: { ...ASPIRIN, state: "not_indicated" },
      },
      ...over,
    });
    panel();
    fireEvent.click(
      within(await rowOf(label)).getByRole("button", {
        name: "Record what was done",
      })
    );
    await dialog().findByLabelText("What happened");
    return stub;
  };
  const post = (calls: { method: string; body: unknown }[]) =>
    calls.find((c) => c.method === "POST")?.body;

  it("sends just 'done' when nothing else was filled in, says what the reminder became and asks again", async () => {
    const { calls } = await open(IFA_ROW);
    const before = refresh(calls);
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText("Iron and folic acid counselling: now done.");
    expect(post(calls)).toEqual({ action: "done" });
    expect(screen.queryByRole("dialog")).toBeNull();
    await waitFor(() => expect(refresh(calls)).toBeGreaterThan(before));
  });

  it("sends the date and a trimmed note, and says what an empty date means", async () => {
    const { calls } = await open(IFA_ROW);
    expect(dialog().getByText(/Left empty it is today/)).toBeTruthy();
    typeIn("Date done", addDays(today, -1));
    typeIn("Note", "  Counselled in Urdu.  ");
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now done\./);
    expect(post(calls)).toEqual({
      action: "done",
      done_on: addDays(today, -1),
      note: "Counselled in Urdu.",
    });
  });

  it("lets the diabetes screen point at one of her glucose results and no other reminder", async () => {
    const { calls } = await open(GDM_ROW);
    const lab = dialog().getByLabelText(
      "Lab result it rests on"
    ) as HTMLSelectElement;
    expect([...lab.options].map((o) => o.textContent)).toEqual([
      "None",
      "fasting glucose 5.1 mmol/L, 3 Dec 2026",
    ]);
    expect(dialog().queryByLabelText(/Which dose/)).toBeNull();
    typeIn("Lab result it rests on", "lab1");
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now done\./);
    expect(post(calls)).toEqual({ action: "done", lab_result: "lab1" });
  });

  it("does not offer a lab result or a dose on a reminder that takes neither", async () => {
    await open(IFA_ROW);
    expect(dialog().queryByLabelText("Lab result it rests on")).toBeNull();
    expect(dialog().queryByLabelText(/Which dose/)).toBeNull();
    expect(dialog().queryByLabelText("Date of the next dose")).toBeNull();
  });

  it("needs the dose of a tetanus series and sends it as a number with the next dose date", async () => {
    const { calls } = await open(TD_ROW);
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Say which dose of the series was given \(1 to 5\)/
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    typeIn(/Which dose/, "2");
    typeIn("Date of the next dose", addDays(today, 28));
    typeIn("Date done", addDays(today, -2));
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now done\./);
    expect(post(calls)).toEqual({
      action: "done",
      done_on: addDays(today, -2),
      dose_number: 2,
      next_due_on: addDays(today, 28),
    });
  });

  it.each(["0", "6", "1.5", "two", "  "])(
    "refuses %j as a dose number",
    async (dose) => {
      const { calls } = await open(TD_ROW);
      typeIn(/Which dose/, dose);
      fireEvent.click(dialog().getByRole("button", { name: "Record" }));
      expect((await screen.findByRole("alert")).textContent).toMatch(
        /Say which dose of the series was given/
      );
      expect(calls.some((c) => c.method === "POST")).toBe(false);
    }
  );

  it("refuses a next dose that is not after this one, and a date in the future", async () => {
    const { calls } = await open(TD_ROW);
    typeIn(/Which dose/, "1");
    typeIn("Date done", addDays(today, -3));
    typeIn("Date of the next dose", addDays(today, -3));
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /The next dose comes after this one/
    );

    typeIn("Date of the next dose", "");
    typeIn("Date done", addDays(today, 1));
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /cannot be done in the future/
      )
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("asks for a future date to come back on, and sends it without the 'done' fields", async () => {
    const { calls } = await open(IFA_ROW);
    typeIn("What happened", "deferred");
    // Dates typed under 'done' belong to a different answer and must not travel with a deferral.
    expect(dialog().queryByLabelText("Date done")).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Say until when it is deferred/
    );

    typeIn(/Come back to it on/, today);
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /A deferral ends in the future/
      )
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    typeIn(/Come back to it on/, addDays(today, 7));
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now done\./);
    expect(post(calls)).toEqual({
      action: "deferred",
      deferred_until: addDays(today, 7),
    });
  });

  it("drops what was typed for 'done' when the answer is changed", async () => {
    const { calls } = await open(TD_ROW);
    typeIn(/Which dose/, "1");
    typeIn("Date done", addDays(today, -1));
    typeIn("What happened", "declined");
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now done\./);
    expect(post(calls)).toEqual({ action: "declined" });
  });

  it("needs a reason before 'not indicated', and sends it", async () => {
    const { calls } = await open(ASPIRIN.label);
    typeIn("What happened", "not_indicated");
    expect(
      dialog().getByText("Say why it is not indicated.", { selector: "p" })
    ).toBeTruthy();
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Say why it is not indicated/
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    typeIn(/^Note/, "  No risk factor on her history.  ");
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    await screen.findByText(/now not indicated\./);
    expect(post(calls)).toEqual({
      action: "not_indicated",
      note: "No risk factor on her history.",
    });
  });

  it("shows the server's sentence once when it refuses, and keeps the form open", async () => {
    const sentence = "That date is before the pregnancy began.";
    const { calls } = await open(IFA_ROW, {
      [record(IFA.code)]: {
        status: 400,
        body: {
          detail: sentence,
          code: "before_pregnancy",
          done_on: [sentence],
        },
      },
    });
    typeIn("Date done", addDays(today, -400));
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe(sentence);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
    expect(screen.queryByText(/now done\./)).toBeNull();
  });

  it("says when the pregnancy has ended", async () => {
    await open(IFA_ROW, {
      [record(IFA.code)]: {
        status: 409,
        body: {
          detail: "The pregnancy has ended.",
          code: "pregnancy_not_active",
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The pregnancy has ended."
    );
  });

  it("shows the field's own message when the server names no sentence", async () => {
    await open(GDM_ROW, {
      [record(GDM.code)]: {
        status: 400,
        body: {
          lab_result: ["No glucose result of hers for this pregnancy."],
          code: "lab_result_not_found",
        },
      },
    });
    typeIn("Lab result it rests on", "lab1");
    fireEvent.click(dialog().getByRole("button", { name: "Record" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "No glucose result of hers for this pregnancy."
    );
  });

  it("closes on Cancel and sends nothing", async () => {
    const { calls } = await open(IFA_ROW);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });
});

describe("making a task from a reminder", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      "GET /api/staff/": {
        body: page([
          ...STAFF,
          {
            id: "st3",
            user_id: "u3",
            full_name: "Former Fatima",
            role_name: "Nurse",
            is_active: false,
            is_user_active: true,
          },
        ]),
      },
      [task(GDM.code)]: { status: 201, body: { id: "t9", title: GDM.label } },
      ...over,
    });
    panel();
    fireEvent.click(
      within(await rowOf(GDM_ROW)).getByRole("button", { name: "Make a task" })
    );
    await dialog().findByLabelText("Priority");
    return stub;
  };
  const post = (calls: { method: string; body: unknown }[]) =>
    calls.find((c) => c.method === "POST")?.body;

  it("sends only the priority when nothing else was chosen, and says a task was made", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Make the task" }));
    await screen.findByText(
      /A task was made from “Gestational diabetes screen \(24-28 weeks\)”\./
    );
    expect(post(calls)).toEqual({ priority: "routine" });
    expect(
      calls.some(
        (c) =>
          c.method === "POST" &&
          c.pathname.endsWith("/reminders/gdm_screen/task/")
      )
    ).toBe(true);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sends who, when and how urgent, with the due time on the hospital's clock", async () => {
    const { calls } = await open();
    typeIn("Priority", "urgent");
    typeIn("Due", "2099-02-03T09:30");
    typeIn("Assigned to", "st2");
    typeIn("Details", "  Before her next visit.  ");
    fireEvent.click(dialog().getByRole("button", { name: "Make the task" }));
    await screen.findByText(/A task was made from/);
    expect(post(calls)).toEqual({
      priority: "urgent",
      due_at: "2099-02-03T04:30:00.000Z",
      assigned_to: "st2",
      detail: "Before her next visit.",
    });
  });

  it("offers only people who can still sign in, and says whose clock the due time is on", async () => {
    await open();
    const who = dialog().getByLabelText("Assigned to") as HTMLSelectElement;
    await waitFor(() =>
      expect([...who.options].map((o) => o.textContent)).toEqual([
        "Nobody in particular",
        "Dr Sana Malik (Provider)",
        "Nurse Huma (Nurse)",
      ])
    );
    expect(dialog().getByText(`Clock: ${ZONE}`)).toBeTruthy();
  });

  it("refuses a due time already past and sends nothing", async () => {
    const { calls } = await open();
    typeIn("Due", "2020-01-01T09:00");
    fireEvent.click(dialog().getByRole("button", { name: "Make the task" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /due time cannot be in the past/
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("shows the server's one sentence when a task is already open for it", async () => {
    await open({
      [task(GDM.code)]: {
        status: 409,
        body: {
          detail: "This reminder already has an open task.",
          code: "task_exists",
          task: {
            id: "t1",
            title: "Gestational diabetes screen (24-28 weeks)",
            status: "open",
          },
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Make the task" }));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("This reminder already has an open task.");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("refreshes the reminders so the new task shows, and closes on Cancel without sending", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);

    fireEvent.click(
      within(await rowOf(GDM_ROW)).getByRole("button", { name: "Make a task" })
    );
    const before = refresh(calls);
    fireEvent.click(dialog().getByRole("button", { name: "Make the task" }));
    await screen.findByText(/A task was made from/);
    await waitFor(() => expect(refresh(calls)).toBeGreaterThan(before));
  });
});
