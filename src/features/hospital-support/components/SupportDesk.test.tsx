import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  CLOSED,
  MINE,
  OPEN,
  REMOVED,
  TEAM,
  URGENT,
  ZONE,
  withThread,
} from "../testing/support";
import { SupportDesk } from "./SupportDesk";

resetNgoTestState();

const LIST = "/api/support/tickets/";
const NOTE = "Please do not write patient details in a request.";

const list = (rows = [OPEN, URGENT]) => ({ ...page(rows), notice: NOTE });
const base = {
  [`GET ${LIST}`]: { body: list() },
  [`GET ${LIST}t1/`]: { body: withThread(OPEN, [MINE, TEAM]) },
};

const desk = (zone: string | null = ZONE) =>
  renderWithClient(<SupportDesk zone={zone} />);
const dialog = () => within(screen.getByRole("dialog"));
/** The open request, beside the list (over it on a phone). */
const thread = () =>
  within(screen.getByRole("region", { name: /^Conversation/ }));
const show = (name: string) =>
  fireEvent.click(
    within(screen.getByRole("group", { name: "Show" })).getByRole("button", {
      name,
    })
  );
const posts = (calls: { method: string; pathname: string; body: unknown }[]) =>
  calls.filter((c) => c.method === "POST");

/** A zone far from the one the machine is in, so a time shown on the wrong clock cannot look right. */
const FAR_ZONE = "Pacific/Kiritimati";
const RESOLVED = {
  ...OPEN,
  id: "t4",
  reference: "SUP-0004",
  subject: "Slow reports",
  status: "resolved" as const,
  status_display: "Resolved",
};

/** Every write stays on its way for ever; reads are answered as before. */
const holdWrites = () => {
  const real = globalThis.fetch;
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) =>
      init?.method === "POST"
        ? new Promise<Response>(() => undefined)
        : real(url, init)
    )
  );
};

describe("the request list", () => {
  it("shows each request with its reference, kind, state and who opened it", async () => {
    stubNgoApi(base);
    desk();
    const mine = await screen.findByRole("article", {
      name: "Request SUP-0001",
    });
    expect(within(mine).getByText("Alert emails are late")).toBeTruthy();
    expect(mine.querySelector(".mc-badge")?.textContent).toBe("Open");
    expect(
      within(mine).getByText(
        "SUP-0001 · Something is not working · opened by you"
      )
    ).toBeTruthy();
    expect(
      within(mine).getByText("Last message Mon 7 Dec, 11:00")
    ).toBeTruthy();
    const theirs = screen.getByRole("article", { name: "Request SUP-0002" });
    expect(
      within(theirs).getByText(
        "SUP-0002 · Account or sign-in · opened by Sana Iqbal"
      )
    ).toBeTruthy();
  });

  it("names the priority only when it is not the ordinary one", async () => {
    stubNgoApi(base);
    desk();
    const mine = await screen.findByRole("article", {
      name: "Request SUP-0001",
    });
    expect(within(mine).queryByText("Normal")).toBeNull();
    const urgent = screen.getByRole("article", { name: "Request SUP-0002" });
    expect(within(urgent).getByText("Urgent")).toBeTruthy();
    expect(within(urgent).getByText("Waiting for you")).toBeTruthy();
  });

  it("names a low priority too, since only the ordinary one is left out", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}`]: {
        body: list([{ ...OPEN, priority: "low", priority_display: "Low" }]),
      },
    });
    desk();
    const row = await screen.findByRole("article", {
      name: "Request SUP-0001",
    });
    expect(within(row).getByText("Low")).toBeTruthy();
  });

  it("shows when the last message came on the hospital's own clock", async () => {
    stubNgoApi(base);
    desk(FAR_ZONE);
    const row = await screen.findByRole("article", {
      name: "Request SUP-0001",
    });
    // 06:00Z is 11:00 in Karachi but 20:00 in Kiritimati.
    expect(within(row).getByText("Last message Mon 7 Dec, 20:00")).toBeTruthy();
  });

  it("shows the server's reminder about patient details", async () => {
    stubNgoApi(base);
    desk();
    expect(await screen.findByText(NOTE)).toBeTruthy();
  });

  it("asks only for the requests still being worked on, until told otherwise", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await screen.findByRole("article", { name: "Request SUP-0001" });
    const first = calls.find((c) => c.pathname === LIST);
    expect(first?.search.get("status")).toBe(
      "open,waiting_on_customer,waiting_on_platform"
    );
    expect(first?.search.get("mine")).toBeNull();
  });

  it("asks for the finished ones, then for all of them", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${LIST}`]: (c) => ({
        body: list(
          c.search.get("status") === "resolved,closed"
            ? [CLOSED]
            : [OPEN, URGENT]
        ),
      }),
    });
    desk();
    await screen.findByRole("article", { name: "Request SUP-0001" });
    show("Finished");
    await screen.findByRole("article", { name: "Request SUP-0003" });
    expect(
      calls.some(
        (c) =>
          c.pathname === LIST && c.search.get("status") === "resolved,closed"
      )
    ).toBe(true);
    show("All");
    await screen.findByRole("article", { name: "Request SUP-0001" });
    const last = calls.filter((c) => c.pathname === LIST).at(-1);
    expect(last?.search.get("status")).toBeNull();
  });

  it("can show only the ones I opened", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await screen.findByRole("article", { name: "Request SUP-0001" });
    fireEvent.click(screen.getByLabelText("Only the ones I opened"));
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.pathname === LIST && c.search.get("mine") === "true"
        )
      ).toBe(true)
    );
  });

  it("keeps the state when only the ones I opened are switched on, and the other way round", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await screen.findByRole("article", { name: "Request SUP-0001" });
    const last = () => calls.filter((c) => c.pathname === LIST).at(-1);
    show("Finished");
    await waitFor(() =>
      expect(last()?.search.get("status")).toBe("resolved,closed")
    );
    fireEvent.click(screen.getByLabelText("Only the ones I opened"));
    await waitFor(() => expect(last()?.search.get("mine")).toBe("true"));
    expect(last()?.search.get("status")).toBe("resolved,closed");
    show("All");
    await waitFor(() => expect(last()?.search.get("status")).toBeNull());
    expect(last()?.search.get("mine")).toBe("true");
  });

  it("says so when nothing matches", async () => {
    stubNgoApi({ [`GET ${LIST}`]: { body: list([]) } });
    desk();
    expect(await screen.findByText("No requests here")).toBeTruthy();
  });

  it("says why the list could not be read", async () => {
    stubNgoApi({
      [`GET ${LIST}`]: { status: 500, body: { detail: "The desk is down." } },
    });
    desk();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "The desk is down."
    );
  });

  it("reads past the first page", async () => {
    const { calls } = stubNgoApi({
      [`GET ${LIST}`]: (c) => ({
        body:
          c.search.get("page") === "1"
            ? { ...page([OPEN], "next"), notice: NOTE }
            : page([URGENT]),
      }),
    });
    desk();
    await screen.findByRole("article", { name: "Request SUP-0002" });
    expect(
      screen.getByRole("article", { name: "Request SUP-0001" })
    ).toBeTruthy();
    expect(
      calls.filter((c) => c.pathname === LIST).map((c) => c.search.get("page"))
    ).toEqual(["1", "2"]);
  });
});

describe("one request", () => {
  const open = async () => {
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    await thread().findByText("Alert emails arrive ten minutes late.");
  };

  it("shows the thread: who wrote, when on the hospital's clock, and the team's answers marked", async () => {
    stubNgoApi(base);
    desk();
    await open();
    const mine = thread().getByRole("article", {
      name: "Dr Hina Malik on Mon 7 Dec, 11:00",
    });
    expect(
      within(mine).getByText("Alert emails arrive ten minutes late.")
    ).toBeTruthy();
    const team = thread().getByRole("article", {
      name: "MomCare team on Mon 7 Dec, 12:30",
    });
    expect(within(team).getByText("We are looking into it.")).toBeTruthy();
    expect(
      thread().getByText(
        /Something is not working · Normal priority · opened by you on Mon 7 Dec, 11:00/
      )
    ).toBeTruthy();
    expect(thread().getByText(NOTE)).toBeTruthy();
  });

  it("puts every time in the thread on the hospital's own clock", async () => {
    stubNgoApi(base);
    desk(FAR_ZONE);
    await open();
    // 06:00Z and 07:30Z are 20:00 and 21:30 in Kiritimati.
    const mine = thread().getByRole("article", {
      name: "Dr Hina Malik on Mon 7 Dec, 20:00",
    });
    expect(within(mine).getByText("20:00")).toBeTruthy();
    const team = thread().getByRole("article", {
      name: "MomCare team on Mon 7 Dec, 21:30",
    });
    expect(within(team).getByText("21:30")).toBeTruthy();
    expect(thread().getByText("Mon 7 Dec")).toBeTruthy();
    expect(
      thread().getByText(/opened by you on Mon 7 Dec, 20:00/)
    ).toBeTruthy();
  });

  it("signs the team's answers 'MomCare team', not with the name of whoever wrote them", async () => {
    stubNgoApi(base);
    desk();
    await open();
    const team = thread().getByRole("article", {
      name: "MomCare team on Mon 7 Dec, 12:30",
    });
    expect(within(team).getByText("MomCare team")).toBeTruthy();
    expect(thread().queryByText("MomCare support")).toBeNull();
    const mine = thread().getByRole("article", {
      name: "Dr Hina Malik on Mon 7 Dec, 11:00",
    });
    expect(within(mine).getByText("Dr Hina Malik")).toBeTruthy();
  });

  it("limits a reply to what the server accepts", async () => {
    stubNgoApi(base);
    desk();
    await open();
    expect(
      (thread().getByLabelText("Add a message") as HTMLTextAreaElement)
        .maxLength
    ).toBe(5000);
  });

  it("still offers a reply and a close on a request that is only resolved", async () => {
    stubNgoApi({
      [`GET ${LIST}`]: { body: list([RESOLVED]) },
      [`GET ${LIST}t4/`]: { body: withThread(RESOLVED, [MINE]) },
    });
    desk();
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0004" })
    );
    await thread().findByLabelText("Add a message");
    expect(
      thread().getByRole("button", { name: "Close this request" })
    ).toBeTruthy();
    expect(thread().queryByText(/This request is closed/)).toBeNull();
  });

  it("holds Send while a reply is on its way", async () => {
    stubNgoApi(base);
    holdWrites();
    desk();
    await open();
    fireEvent.change(thread().getByLabelText("Add a message"), {
      target: { value: "Still late." },
    });
    fireEvent.click(thread().getByRole("button", { name: "Send" }));
    const sending = await thread().findByRole("button", { name: "Sending…" });
    expect((sending as HTMLButtonElement).disabled).toBe(true);
  });

  it("holds the close button while the request is being closed", async () => {
    stubNgoApi(base);
    holdWrites();
    desk();
    await open();
    fireEvent.click(
      thread().getByRole("button", { name: "Close this request" })
    );
    const yes = thread().getByRole("button", {
      name: "Yes, close it",
    }) as HTMLButtonElement;
    fireEvent.click(yes);
    await waitFor(() => expect(yes.disabled).toBe(true));
  });

  it("says why a request could not be closed, and keeps the question", async () => {
    stubNgoApi({
      ...base,
      [`POST ${LIST}t1/close/`]: {
        status: 409,
        body: { detail: "Someone else just closed it." },
      },
    });
    desk();
    await open();
    fireEvent.click(
      thread().getByRole("button", { name: "Close this request" })
    );
    fireEvent.click(thread().getByRole("button", { name: "Yes, close it" }));
    expect((await thread().findByRole("alert")).textContent).toContain(
      "Someone else just closed it."
    );
    expect(thread().getByRole("button", { name: "Keep it open" })).toBeTruthy();
  });

  it("shows a removed message as removed, never its text", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}t1/`]: {
        body: withThread(OPEN, [MINE, { ...REMOVED, body: "SECRET" }]),
      },
    });
    desk();
    await open();
    expect(
      thread().getByText("The MomCare team removed this text.")
    ).toBeTruthy();
    expect(screen.queryByText("SECRET")).toBeNull();
  });

  it("sends a reply, trimmed, and clears the box", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}t1/messages/`]: {
        status: 201,
        body: withThread(OPEN, [MINE, TEAM]),
      },
    });
    desk();
    await open();
    const box = thread().getByLabelText("Add a message") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "  Still late today.  " } });
    fireEvent.click(thread().getByRole("button", { name: "Send" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${LIST}t1/messages/`);
    expect(posts(calls)[0].body).toEqual({ body: "Still late today." });
    await waitFor(() => expect(box.value).toBe(""));
  });

  it("will not send an empty reply", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await open();
    fireEvent.change(thread().getByLabelText("Add a message"), {
      target: { value: "   " },
    });
    fireEvent.click(thread().getByRole("button", { name: "Send" }));
    expect((await thread().findByRole("alert")).textContent).toBe(
      "Write a message first."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("keeps the words and says why when the reply is refused", async () => {
    stubNgoApi({
      ...base,
      [`POST ${LIST}t1/messages/`]: {
        status: 400,
        body: { detail: "That looks like a national ID number." },
      },
    });
    desk();
    await open();
    const box = thread().getByLabelText("Add a message") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "ID 12345-1234567-1" } });
    fireEvent.click(thread().getByRole("button", { name: "Send" }));
    expect((await thread().findByRole("alert")).textContent).toContain(
      "That looks like a national ID number."
    );
    expect(box.value).toBe("ID 12345-1234567-1");
  });

  it("closes only after being asked twice, and the first answer can be no", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}t1/close/`]: {
        body: { ...OPEN, status: "closed", status_display: "Closed" },
      },
    });
    desk();
    await open();
    fireEvent.click(
      thread().getByRole("button", { name: "Close this request" })
    );
    expect(thread().getByText(/this one cannot be reopened/)).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
    fireEvent.click(thread().getByRole("button", { name: "Keep it open" }));
    expect(
      thread().getByRole("button", { name: "Close this request" })
    ).toBeTruthy();
    fireEvent.click(
      thread().getByRole("button", { name: "Close this request" })
    );
    fireEvent.click(thread().getByRole("button", { name: "Yes, close it" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${LIST}t1/close/`);
    expect(posts(calls)[0].body).toEqual({});
  });

  it("offers neither a reply nor a close on a request that is already closed", async () => {
    stubNgoApi({
      [`GET ${LIST}`]: { body: list([CLOSED]) },
      [`GET ${LIST}t3/`]: { body: withThread(CLOSED, [MINE]) },
    });
    desk();
    await screen.findByRole("group", { name: "Show" });
    show("All");
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0003" })
    );
    await thread().findByText(
      "This request is closed. Open a new one if you need more help."
    );
    expect(thread().queryByLabelText("Add a message")).toBeNull();
    expect(
      thread().queryByRole("button", { name: "Close this request" })
    ).toBeNull();
  });

  it("says why a request could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}t1/`]: { status: 404, body: { detail: "Not found." } },
    });
    desk();
    fireEvent.click(
      await screen.findByRole("button", { name: "Open SUP-0001" })
    );
    expect((await thread().findByRole("alert")).textContent).toContain(
      "Not found."
    );
  });
});

describe("a new request", () => {
  const openForm = async () => {
    fireEvent.click(await screen.findByRole("button", { name: "New request" }));
    await screen.findByRole("dialog");
  };
  const fill = (
    subject = "Printer offline",
    body = "The ward printer does not respond."
  ) => {
    fireEvent.change(dialog().getByLabelText(/Subject/), {
      target: { value: subject },
    });
    fireEvent.change(dialog().getByLabelText(/Tell us what happened/), {
      target: { value: body },
    });
  };

  it("offers the categories and urgencies in plain words, defaulting to Other and Normal", async () => {
    stubNgoApi(base);
    desk();
    await openForm();
    const category = dialog().getByLabelText(
      "What is it about"
    ) as HTMLSelectElement;
    expect(category.value).toBe("other");
    expect(
      within(category)
        .getAllByRole("option")
        .map((o) => o.textContent)
    ).toEqual([
      "Account or sign-in",
      "Billing",
      "Something is not working",
      "Data correction",
      "Feature request",
      "Other",
    ]);
    const urgency = dialog().getByLabelText("How urgent") as HTMLSelectElement;
    expect(urgency.value).toBe("normal");
    expect(
      within(urgency)
        .getAllByRole("option")
        .map((o) => o.textContent)
    ).toEqual(["Low", "Normal", "High", "Urgent"]);
  });

  it("limits the subject to 150 characters and the message to 5000, as the server does", async () => {
    stubNgoApi(base);
    desk();
    await openForm();
    expect(
      (dialog().getByLabelText(/Subject/) as HTMLInputElement).maxLength
    ).toBe(150);
    expect(
      (dialog().getByLabelText(/Tell us what happened/) as HTMLTextAreaElement)
        .maxLength
    ).toBe(5000);
  });

  it("will not send without the confirmation, and says so", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await openForm();
    fill();
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Confirm that the request has no patient details."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("will not send without a subject or a message", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await openForm();
    fireEvent.click(dialog().getByLabelText(/no patient details/));
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Write a one-line subject."
    );
    fill("Printer offline", "");
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Tell us what happened."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("sends the request with the confirmation, then opens it", async () => {
    const created = {
      ...OPEN,
      id: "t9",
      reference: "SUP-0009",
      subject: "Printer offline",
    };
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${LIST}`]: { status: 201, body: created },
      [`GET ${LIST}t9/`]: {
        body: withThread(created, [
          { ...MINE, body: "The ward printer does not respond." },
        ]),
      },
    });
    desk();
    await openForm();
    fill();
    fireEvent.change(dialog().getByLabelText("What is it about"), {
      target: { value: "bug" },
    });
    fireEvent.change(dialog().getByLabelText("How urgent"), {
      target: { value: "high" },
    });
    fireEvent.click(dialog().getByLabelText(/no patient details/));
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({
      subject: "Printer offline",
      category: "bug",
      priority: "high",
      body: "The ward printer does not respond.",
      confirm_no_patient_details: true,
    });
    expect(
      await screen.findByRole("region", { name: "Conversation SUP-0009" })
    ).toBeTruthy();
    expect(
      await thread().findByText("The ward printer does not respond.")
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Send request" })).toBeNull();
  });

  it("shows the server's reason and keeps the form when it refuses", async () => {
    stubNgoApi({
      ...base,
      [`POST ${LIST}`]: {
        status: 400,
        body: { detail: "That looks like a national ID number." },
      },
    });
    desk();
    await openForm();
    fill("Fix ID 12345-1234567-1", "Please fix it.");
    fireEvent.click(dialog().getByLabelText(/no patient details/));
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    expect((await dialog().findByRole("alert")).textContent).toContain(
      "That looks like a national ID number."
    );
    expect((dialog().getByLabelText(/Subject/) as HTMLInputElement).value).toBe(
      "Fix ID 12345-1234567-1"
    );
  });

  it("holds the button while the request is on its way", async () => {
    stubNgoApi(base);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    desk();
    await openForm();
    fill();
    fireEvent.click(dialog().getByLabelText(/no patient details/));
    fireEvent.click(dialog().getByRole("button", { name: "Send request" }));
    const sending = await dialog().findByRole("button", { name: "Sending…" });
    expect((sending as HTMLButtonElement).disabled).toBe(true);
  });

  it("closes with Cancel and sends nothing", async () => {
    const { calls } = stubNgoApi(base);
    desk();
    await openForm();
    fireEvent.click(dialog().getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls)).toHaveLength(0);
  });
});
