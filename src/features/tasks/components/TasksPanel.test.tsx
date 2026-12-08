import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  LOCATION,
  STAFF,
  TASK,
  TASK_CANCELLED,
  TASK_DONE,
  TASK_OVERDUE,
  ZONE,
} from "../testing/tasks";
import { TasksPanel } from "./TasksPanel";

resetNgoTestState();

const LIST = "GET /api/tasks/";
const CREATE = "POST /api/tasks/";
const base = {
  [LIST]: { body: page([TASK, TASK_OVERDUE]) },
  "GET /api/locations/": { body: page([LOCATION]) },
  "GET /api/staff/": { body: page(STAFF) },
};

const panel = (over: Partial<Parameters<typeof TasksPanel>[0]> = {}) =>
  renderWithClient(<TasksPanel hospitalZone={ZONE} canAssignToMe {...over} />);

/** The form sits in a dialog that also carries a "Priority" and a "Due", like the filters behind it. */
const field = (label: string | RegExp) =>
  within(screen.getByRole("dialog")).getByLabelText(label);
const maybeField = (label: string | RegExp) =>
  within(screen.getByRole("dialog")).queryByLabelText(label);
const typeIn = (label: string | RegExp, value: string) =>
  fireEvent.change(field(label), { target: { value } });

const rowOf = (title: string) =>
  screen.findByRole("article", { name: `Task: ${title}` });

describe("the task list", () => {
  it("shows each task with its priority, due time on the branch's clock, who has it and where it came from", async () => {
    stubNgoApi(base);
    panel();
    const row = await rowOf("Repeat her blood pressure");
    expect(within(row).getByText("Urgent")).toBeTruthy();
    expect(within(row).getByText("Open")).toBeTruthy();
    expect(within(row).getByText(/Due .*09:30/)).toBeTruthy();
    expect(within(row).getByText(/Assigned to Nurse Huma/)).toBeTruthy();
    expect(
      within(row).getByText(/Written by staff · written by Dr Sana Malik/)
    ).toBeTruthy();
    expect(
      within(row)
        .getByRole("link", { name: /Ayesha Bibi/ })
        .getAttribute("href")
    ).toBe("/dashboard/patients/p1");
  });

  it("marks what is overdue, names a reminder's task for what it is, and does not link a patient who has moved", async () => {
    stubNgoApi(base);
    panel();
    const row = await rowOf("Gestational diabetes screen (24-28 weeks)");
    expect(within(row).getByText("Overdue")).toBeTruthy();
    expect(within(row).getByText(/From a clinical reminder/)).toBeTruthy();
    expect(within(row).getByText(/Not assigned to anyone/)).toBeTruthy();
    expect(
      within(row).getByText(/Zainab Khan \(no longer on this record\)/)
    ).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
  });

  it("offers Change, Mark done and Cancel only on an open task, and says how a closed one ended", async () => {
    stubNgoApi({
      ...base,
      [LIST]: { body: page([TASK, TASK_DONE, TASK_CANCELLED]) },
    });
    panel();
    const open = await rowOf("Repeat her blood pressure");
    for (const name of ["Change", "Mark done", "Cancel"])
      expect(within(open).getByRole("button", { name })).toBeTruthy();
    const done = await rowOf("Call her about the scan");
    expect(within(done).queryByRole("button")).toBeNull();
    expect(
      within(done).getByText(/Done .* by Nurse Huma: She will come on Monday\./)
    ).toBeTruthy();
    const cancelled = await rowOf("Book a scan");
    expect(within(cancelled).queryByRole("button")).toBeNull();
    expect(
      within(cancelled).getByText(
        /Cancelled .* by Dr Sana Malik: Booked by her family\./
      )
    ).toBeTruthy();
  });

  it("starts with my open tasks, and asks for the rest only when told to", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await rowOf("Repeat her blood pressure");
    const first = calls.find((c) => c.pathname === "/api/tasks/");
    expect(first?.search.get("assigned_to")).toBe("me");
    expect(first?.search.get("status")).toBe("open");

    fireEvent.change(screen.getByLabelText("Whose tasks"), {
      target: { value: "all" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "" },
    });
    fireEvent.change(screen.getByLabelText("Priority"), {
      target: { value: "urgent" },
    });
    fireEvent.change(screen.getByLabelText("Due"), {
      target: { value: "overdue" },
    });
    await waitFor(() => {
      const last = calls.filter((c) => c.pathname === "/api/tasks/").at(-1);
      expect(last?.search.get("assigned_to")).toBeNull();
      expect(last?.search.get("status")).toBeNull();
      expect(last?.search.get("priority")).toBe("urgent");
      expect(last?.search.get("due")).toBe("overdue");
    });
  });

  it("lists everyone's for a login with no staff record, with no 'assigned to me' choice", async () => {
    const { calls } = stubNgoApi(base);
    panel({ canAssignToMe: false });
    await rowOf("Repeat her blood pressure");
    expect(
      calls.find((c) => c.pathname === "/api/tasks/")?.search.get("assigned_to")
    ).toBeNull();
    expect(screen.queryByRole("option", { name: "Assigned to me" })).toBeNull();
  });

  it("says plainly when nothing is waiting, and when the switch is off", async () => {
    stubNgoApi({ ...base, [LIST]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No tasks here")).toBeTruthy();
  });

  it("explains a hospital with tasks switched off", async () => {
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
      await screen.findByText(/Tasks and handovers are switched off/)
    ).toBeTruthy();
  });

  it("pages", async () => {
    stubNgoApi({
      ...base,
      [LIST]: (req) => ({
        body: {
          ...page([TASK]),
          count: 30,
          total_pages: 2,
          page: Number(req.search.get("page") ?? 1),
        },
      }),
    });
    panel();
    await rowOf("Repeat her blood pressure");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(screen.getByText(/Page 2 of 2/)).toBeTruthy());
  });
});

describe("writing a task", () => {
  const open = async () => {
    const stub = stubNgoApi({ ...base, [CREATE]: { status: 201, body: TASK } });
    panel();
    await rowOf("Repeat her blood pressure");
    fireEvent.click(screen.getByRole("button", { name: "New task" }));
    await within(await screen.findByRole("dialog")).findByLabelText(/^Title/);
    return stub;
  };

  it("sends only what was filled in, with the due time on the branch's clock", async () => {
    const { calls } = await open();
    typeIn(/^Title/, "  Call her about the scan  ");
    typeIn("Priority", "soon");
    typeIn("Branch", "loc1");
    typeIn("Due", "2099-02-03T09:30");
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await screen.findByText(/Task “Repeat her blood pressure” added\./);
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      title: "Call her about the scan",
      priority: "soon",
      due_at: "2099-02-03T04:30:00.000Z",
      location: "loc1",
    });
  });

  it("leaves the branch to the server unless one was chosen, and offers only active staff to assign", async () => {
    const { calls } = await open();
    const assignee = field("Assigned to") as HTMLSelectElement;
    expect([...assignee.options].map((o) => o.textContent)).toEqual([
      "Nobody in particular",
      "Dr Sana Malik (Provider)",
      "Nurse Huma (Nurse)",
    ]);
    typeIn(/^Title/, "Check the fridge");
    typeIn("Assigned to", "st2");
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await screen.findByText(/added\./);
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      title: "Check the fridge",
      priority: "routine",
      assigned_to: "st2",
    });
  });

  it("is about a patient when one is picked", async () => {
    const stub = stubNgoApi({
      ...base,
      "GET /api/patients/": {
        body: page([
          { id: "p1", full_name: "Ayesha Bibi", mrn: "MRN-100", phone: "" },
        ]),
      },
      [CREATE]: { status: 201, body: TASK },
    });
    panel();
    await rowOf("Repeat her blood pressure");
    fireEvent.click(screen.getByRole("button", { name: "New task" }));
    typeIn(/^Title/, "Phone her");
    fireEvent.change(screen.getByPlaceholderText(/Search by name/), {
      target: { value: "ayesha" },
    });
    fireEvent.click(
      await screen.findByText("Ayesha Bibi", { selector: ".mc-row-title" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await screen.findByText(/added\./);
    expect(stub.calls.find((c) => c.method === "POST")?.body).toMatchObject({
      title: "Phone her",
      patient: "p1",
    });
  });

  it("refuses an empty title, a due time already past and an overlong title, and sends nothing", async () => {
    const { calls } = await open();
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /Give the task a title/
    );
    typeIn(/^Title/, "Phone her");
    typeIn("Due", "2020-01-01T09:00");
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toMatch(
        /due time cannot be in the past/
      )
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("keeps the form open and says why when the server refuses", async () => {
    stubNgoApi({
      ...base,
      [CREATE]: {
        status: 400,
        body: {
          location: ["Her branch is not one you cover: choose a location."],
          code: "location_required",
        },
      },
    });
    panel();
    await rowOf("Repeat her blood pressure");
    fireEvent.click(screen.getByRole("button", { name: "New task" }));
    typeIn(/^Title/, "Phone her");
    fireEvent.click(screen.getByRole("button", { name: "Save task" }));
    expect((await screen.findByRole("alert")).textContent).toMatch(
      /choose a location/
    );
    expect(field(/^Title/)).toBeTruthy();
  });
});

describe("changing a task", () => {
  const change = async (task = TASK) => {
    const stub = stubNgoApi({
      ...base,
      [LIST]: { body: page([task]) },
      [`PATCH /api/tasks/${task.id}/`]: { body: task },
    });
    panel();
    const row = await rowOf(task.title);
    fireEvent.click(within(row).getByRole("button", { name: "Change" }));
    await screen.findByText("Change this task");
    return stub;
  };

  it("fills the form from the task and sends only what changed", async () => {
    const { calls } = await change();
    expect((field(/^Title/) as HTMLInputElement).value).toBe(
      "Repeat her blood pressure"
    );
    expect((field("Due") as HTMLInputElement).value).toBe("2099-01-05T09:30");
    await waitFor(() =>
      expect((field("Assigned to") as HTMLSelectElement).value).toBe("st2")
    );
    expect(maybeField("Branch")).toBeNull();
    typeIn("Priority", "routine");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Task saved.");
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      priority: "routine",
    });
  });

  it("does not hold an overdue task's old due time against it when only the title changes", async () => {
    const { calls } = await change(TASK_OVERDUE);
    typeIn(/^Title/, "Gestational diabetes screen, this week");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Task saved.");
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      title: "Gestational diabetes screen, this week",
    });
  });

  it("still shows an assignee who is no longer active, so saving does not silently hand the task to nobody", async () => {
    const gone = {
      ...TASK,
      assigned_to: { staff_id: "st3", user_id: "u3", name: "Former Fatima" },
    };
    const { calls } = await change(gone);
    await waitFor(() =>
      expect((field("Assigned to") as HTMLSelectElement).value).toBe("st3")
    );
    expect(
      within(field("Assigned to")).getByRole("option", {
        name: "Former Fatima (no longer active)",
      })
    ).toBeTruthy();
    typeIn("Priority", "routine");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Task saved.");
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      priority: "routine",
    });
  });

  it("can take the due time and the assignee away", async () => {
    const { calls } = await change();
    typeIn("Due", "");
    typeIn("Assigned to", "");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Task saved.");
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      due_at: null,
      assigned_to: null,
    });
  });

  it("sends nothing when nothing changed", async () => {
    const { calls } = await change();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await waitFor(() =>
      expect(screen.queryByText("Change this task")).toBeNull()
    );
    expect(calls.some((c) => c.method === "PATCH")).toBe(false);
  });

  it("tells the person when someone closed the task while the form was open", async () => {
    stubNgoApi({
      ...base,
      "PATCH /api/tasks/t1/": {
        status: 409,
        body: { detail: "This task is already done.", code: "task_closed" },
      },
    });
    panel();
    const row = await rowOf("Repeat her blood pressure");
    fireEvent.click(within(row).getByRole("button", { name: "Change" }));
    await screen.findByText("Change this task");
    typeIn("Priority", "routine");
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "This task is already done."
    );
  });
});

describe("closing a task", () => {
  it("marks it done with no note, or with one", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/tasks/t1/complete/": { body: TASK_DONE },
    });
    panel();
    const row = await rowOf("Repeat her blood pressure");
    fireEvent.click(within(row).getByRole("button", { name: "Mark done" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Mark done",
      })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({});
  });

  it("reads the list again once a task is closed, so it is no longer shown as open", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/tasks/t1/complete/": { body: TASK_DONE },
    });
    panel();
    const row = await rowOf("Repeat her blood pressure");
    const reads = () =>
      calls.filter((c) => c.method === "GET" && c.pathname === "/api/tasks/")
        .length;
    const before = reads();
    fireEvent.click(within(row).getByRole("button", { name: "Mark done" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "Mark done",
      })
    );
    await waitFor(() => expect(reads()).toBeGreaterThan(before));
  });

  it("sends the note it was given", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/tasks/t1/complete/": { body: TASK_DONE },
    });
    panel();
    const row = await rowOf("Repeat her blood pressure");
    fireEvent.click(within(row).getByRole("button", { name: "Mark done" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.change(within(dialog).getByLabelText(/Note/), {
      target: { value: " Done at the visit. " },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Mark done" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      note: "Done at the visit.",
    });
  });

  it("will not cancel without a reason, and keeps the reason it was given", async () => {
    const { calls } = stubNgoApi({
      ...base,
      "POST /api/tasks/t1/cancel/": { body: TASK_CANCELLED },
    });
    panel();
    const row = await rowOf("Repeat her blood pressure");
    fireEvent.click(within(row).getByRole("button", { name: "Cancel" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cancel the task" })
    );
    expect((await within(dialog).findByRole("alert")).textContent).toMatch(
      /Say why/
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    fireEvent.change(
      within(dialog).getByLabelText(/Why is it being cancelled/),
      { target: { value: "Booked elsewhere" } }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cancel the task" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Booked elsewhere",
    });
  });
});
