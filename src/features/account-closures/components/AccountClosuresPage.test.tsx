import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import {
  page,
  stubNgoApi,
  type StubCall,
  type StubRoute,
} from "@/features/ngo/testing/stubNgoApi";

import { BARE, COMPLETED, REJECTED, WAITING, ZONE } from "../testing/closures";
import { AccountClosuresPage } from "./AccountClosuresPage";

resetNgoTestState();
afterEach(() => vi.restoreAllMocks());

const BASE = "/api/account-closures/";
const view = (zone: string | null = ZONE) =>
  renderWithClient(<AccountClosuresPage zone={zone} />);
const dialog = () => within(screen.getByRole("dialog"));
const decisions = (calls: StubCall[]) =>
  calls.filter((c) => c.method === "POST");
const card = (name: string) =>
  screen.findByRole("article", { name: `Closure request from ${name}` });

describe("the list of requests", () => {
  it("opens on the requests that are waiting, newest first as the server sent them", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: { body: page([WAITING, BARE]) },
    });
    view();
    await card("Amina Khan");
    expect(
      screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))
    ).toEqual([
      "Closure request from Amina Khan",
      "Closure request from sara@example.com",
    ]);
    expect(calls.find((c) => c.pathname === BASE)?.search.get("status")).toBe(
      "pending"
    );
    expect((screen.getByLabelText("Show") as HTMLSelectElement).value).toBe(
      "pending"
    );
  });

  it("says who asked, when, why, and what record of hers the hospital keeps", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING]) } });
    view();
    const r = await card("Amina Khan");
    expect(within(r).getByText("Waiting")).toBeTruthy();
    expect(
      within(r).getByText(
        "amina@example.com · +923001234567 · asked Tue 8 Dec, 13:00"
      )
    ).toBeTruthy();
    expect(
      within(r).getByText("Her reason: I moved to another city.")
    ).toBeTruthy();
    expect(
      within(r).getByText(
        "Her record here: Amina Khan · MRN MRN-0042. It is kept whatever is decided."
      )
    ).toBeTruthy();
    expect(
      within(r).getByRole("link", { name: "Her record" }).getAttribute("href")
    ).toBe("/dashboard/patients/p1");
  });

  it("leaves out what is not there: no phone, no reason given, no record, no link", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([BARE]) } });
    view();
    const r = await card("sara@example.com");
    expect(
      within(r).getByText("sara@example.com · asked Tue 8 Dec, 13:00")
    ).toBeTruthy();
    expect(within(r).getByText("Her reason: none given")).toBeTruthy();
    expect(within(r).queryByText(/Her record here/)).toBeNull();
    expect(within(r).queryByRole("link")).toBeNull();
  });

  it("says a record with no number without a stray separator", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([
          { ...WAITING, patient: { id: "p1", name: "Amina Khan", mrn: "" } },
        ]),
      },
    });
    view();
    const r = await card("Amina Khan");
    expect(
      within(r).getByText(
        "Her record here: Amina Khan. It is kept whatever is decided."
      )
    ).toBeTruthy();
  });

  it("reads every time on the hospital's clock", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING]) } });
    view("Pacific/Auckland");
    const r = await card("Amina Khan");
    expect(within(r).getByText(/asked Tue 8 Dec, 21:00/)).toBeTruthy();
  });

  it("offers a decision only on a request that is waiting", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: { body: page([WAITING, COMPLETED, REJECTED]) },
    });
    view();
    const waiting = await card("Amina Khan");
    expect(
      within(waiting).getByRole("button", { name: "Close the account" })
    ).toBeTruthy();
    expect(
      within(waiting).getByRole("button", { name: "Keep it open" })
    ).toBeTruthy();
    for (const name of ["Hina Ali", "Zainab Rauf"]) {
      const r = screen.getByRole("article", {
        name: `Closure request from ${name}`,
      });
      expect(within(r).queryByRole("button")).toBeNull();
    }
    expect(
      screen.getAllByRole("button", { name: "Close the account" })
    ).toHaveLength(1);
    expect(
      screen.getAllByRole("button", { name: "Keep it open" })
    ).toHaveLength(1);
  });

  it("shows how a decided request ended: who, when, the note, and what was done to the account", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([COMPLETED]) } });
    view();
    const r = await card("Hina Ali");
    expect(within(r).getByText("Completed")).toBeTruthy();
    expect(
      within(r).getByText(
        "Decided Tue 8 Dec, 14:00 by Dr Noor · Confirmed with her by phone."
      )
    ).toBeTruthy();
    expect(
      within(r).getByText(
        "2 sign-in sessions ended · 9 account details cleared · Profile details cleared · 0 join requests withdrawn · 1 emergency contacts removed from the account · Medical record kept unchanged"
      )
    ).toBeTruthy();
  });

  it("says a decision with no note and no named person without a stray separator", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([
          { ...COMPLETED, decided_by: null, decision_note: "", summary: null },
        ]),
      },
    });
    view();
    const r = await card("Hina Ali");
    expect(within(r).getByText("Decided Tue 8 Dec, 14:00")).toBeTruthy();
    expect(within(r).queryByText(/sessions ended/)).toBeNull();
  });

  it("filters by state, and starts again from the first page", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: (c) =>
        c.search.get("status") === "completed"
          ? { body: page([COMPLETED]) }
          : { body: { ...page([WAITING]), count: 2, total_pages: 2 } },
    });
    view();
    await card("Amina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "completed" },
    });
    await card("Hina Ali");
    const last = calls.filter((c) => c.pathname === BASE).at(-1)!;
    expect(last.search.get("status")).toBe("completed");
    expect(last.search.get("page")).toBeNull();
    fireEvent.change(screen.getByLabelText("Show"), { target: { value: "" } });
    await waitFor(() =>
      expect(
        calls
          .filter((c) => c.pathname === BASE)
          .at(-1)!
          .search.get("status")
      ).toBeNull()
    );
  });

  it("pages through them", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: (c) =>
        c.search.get("page") === "2"
          ? { body: { ...page([BARE]), page: 2, count: 2, total_pages: 2 } }
          : { body: { ...page([WAITING]), count: 2, total_pages: 2 } },
    });
    view();
    await card("Amina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await card("sara@example.com");
    expect(
      calls.filter((c) => c.pathname === BASE).map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });

  it("says when there is nothing to decide", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([]) } });
    view();
    expect(await screen.findByText("No requests here")).toBeTruthy();
  });

  it("says why the list could not be read", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        status: 403,
        body: { detail: "Hospital administrators only." },
      },
    });
    view();
    expect(
      (await screen.findByText("Hospital administrators only.")).getAttribute(
        "role"
      )
    ).toBe("alert");
  });
});

describe("closing an account", () => {
  const open = async (
    request = WAITING,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([request]) },
      [`POST ${BASE}${request.id}/complete/`]: {
        body: { ...request, status: "completed" },
      },
      [`POST ${BASE}${request.id}/reject/`]: {
        body: { ...request, status: "rejected" },
      },
      ...extra,
    });
    view();
    const r = await card(request.account.name || request.account.email);
    return { ...stub, r };
  };

  it("asks first, says it cannot be undone and that her record stays, and sends nothing until confirmed", async () => {
    const { calls, r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    expect(
      await dialog().findByText("Close Amina Khan's account")
    ).toBeTruthy();
    expect(dialog().getByText(/cannot be restored/)).toBeTruthy();
    expect(
      dialog().getByText(
        /medical record at this hospital is kept exactly as it is/
      )
    ).toBeTruthy();
    expect(
      dialog().getByText("Optional. Kept with the decision.")
    ).toBeTruthy();
    expect(decisions(calls)).toHaveLength(0);
  });

  it("can be put off without sending anything", async () => {
    const { calls, r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.click(await dialog().findByRole("button", { name: "Not yet" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(decisions(calls)).toHaveLength(0);
  });

  it("closes the account with no note, trimmed when there is one, and says so", async () => {
    const { calls, r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.change(await dialog().findByLabelText("Note"), {
      target: { value: "  Confirmed by phone.  " },
    });
    fireEvent.click(
      dialog().getByRole("button", { name: "Close the account" })
    );
    expect(
      await screen.findByText("Account closed. Her medical record was kept.")
    ).toBeTruthy();
    const sent = decisions(calls);
    expect(sent.map((c) => c.pathname)).toEqual([`${BASE}c1/complete/`]);
    expect(sent[0].body).toEqual({ note: "Confirmed by phone." });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("closes with an empty note when none was written", async () => {
    const { calls, r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the account" })
    );
    await screen.findByText("Account closed. Her medical record was kept.");
    expect(decisions(calls)[0].body).toEqual({ note: "" });
  });

  it("refuses a note over 500 characters before sending", async () => {
    const { calls, r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    const note = (await dialog().findByLabelText(
      "Note"
    )) as HTMLTextAreaElement;
    expect(note.maxLength).toBe(500);
    // The box stops typing at 500; a pasted longer one is caught here.
    fireEvent.change(note, { target: { value: "a".repeat(501) } });
    fireEvent.click(
      dialog().getByRole("button", { name: "Close the account" })
    );
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Keep it to 500 characters or fewer."
    );
    expect(decisions(calls)).toHaveLength(0);
  });

  it("shows the server's sentence when it refuses, keeps the question open, and reads the list again", async () => {
    let reads = 0;
    const { r } = await open(WAITING, {
      [`GET ${BASE}`]: () => {
        reads += 1;
        return { body: page([WAITING]) };
      },
      [`POST ${BASE}c1/complete/`]: {
        status: 409,
        body: {
          detail: "This request has already been decided.",
          code: "already_decided",
        },
      },
    });
    await waitFor(() => expect(reads).toBe(1));
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the account" })
    );
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "This request has already been decided."
    );
    expect(screen.queryByText(/Account closed/)).toBeNull();
    await waitFor(() => expect(reads).toBe(2));
  });

  it("forgets an earlier refusal when it is tried again", async () => {
    let tries = 0;
    const { r } = await open(WAITING, {
      [`POST ${BASE}c1/complete/`]: () => {
        tries += 1;
        return tries === 1
          ? { status: 500, body: { detail: "The server could not answer." } }
          : { body: { ...WAITING, status: "completed" } };
      },
    });
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the account" })
    );
    await dialog().findByText("The server could not answer.");
    fireEvent.click(
      dialog().getByRole("button", { name: "Close the account" })
    );
    await screen.findByText("Account closed. Her medical record was kept.");
  });

  it("holds both buttons while it saves", async () => {
    const { r } = await open();
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    const confirm = await dialog().findByRole("button", {
      name: "Close the account",
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(confirm);
    const busy = await dialog().findByRole("button", { name: "Closing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(
      (dialog().getByRole("button", { name: "Not yet" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("reads the list again after it was closed", async () => {
    let reads = 0;
    const { r } = await open(WAITING, {
      [`GET ${BASE}`]: () => {
        reads += 1;
        return { body: page(reads === 1 ? [WAITING] : []) };
      },
    });
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the account" })
    );
    await screen.findByText("Account closed. Her medical record was kept.");
    expect(await screen.findByText("No requests here")).toBeTruthy();
    expect(reads).toBe(2);
  });
});

describe("keeping an account open", () => {
  const open = async (extra: Record<string, StubRoute> = {}) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([WAITING]) },
      [`POST ${BASE}c1/reject/`]: { body: { ...WAITING, status: "rejected" } },
      ...extra,
    });
    view();
    const r = await card("Amina Khan");
    fireEvent.click(within(r).getByRole("button", { name: "Keep it open" }));
    await dialog().findByText("Keep Amina Khan's account open");
    return stub;
  };

  it("asks for the reason she will read, and says the account stays open", async () => {
    await open();
    expect(
      dialog().getByText(/She reads your reason in the app\./)
    ).toBeTruthy();
    expect(dialog().getByText("Required. She will read this.")).toBeTruthy();
    expect(dialog().getByLabelText("Reason")).toBeTruthy();
  });

  it("will not send a blank reason", async () => {
    const { calls } = await open();
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: "   " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give a reason: she reads it in the app."
    );
    expect(decisions(calls)).toHaveLength(0);
  });

  it("sends the reason trimmed and says her account stays open", async () => {
    const { calls } = await open();
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: " Please call us first. " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    expect(
      await screen.findByText(
        "Request rejected. Her account stays open; she reads your reason in the app."
      )
    ).toBeTruthy();
    const sent = decisions(calls);
    expect(sent.map((c) => c.pathname)).toEqual([`${BASE}c1/reject/`]);
    expect(sent[0].body).toEqual({ reason: "Please call us first." });
  });

  it("limits the reason to 500 characters", async () => {
    await open();
    expect(
      (dialog().getByLabelText("Reason") as HTMLTextAreaElement).maxLength
    ).toBe(500);
  });

  it("shows the server's sentence when it refuses", async () => {
    await open({
      [`POST ${BASE}c1/reject/`]: {
        status: 400,
        body: { reason: ["Give a reason: she reads it in the app."] },
      },
    });
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: "x" },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give a reason: she reads it in the app."
    );
  });

  it("holds the buttons while it saves", async () => {
    await open();
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: "Please call us." },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    const busy = await dialog().findByRole("button", { name: "Saving…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("the requests, more closely", () => {
  it("says none were ended in words when there were none, rather than leaving the line out", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([
          {
            ...COMPLETED,
            summary: { ...COMPLETED.summary!, sessions_ended: 0 },
          },
        ]),
      },
    });
    view();
    const r = await card("Hina Ali");
    expect(
      within(r).getByText(
        /^0 sign-in sessions ended · 9 account details cleared/
      )
    ).toBeTruthy();
  });

  it("gives when a decision was made on the hospital's clock, not the viewer's", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([COMPLETED]) } });
    view("Pacific/Auckland");
    const r = await card("Hina Ali");
    expect(
      within(r).getByText(
        "Decided Tue 8 Dec, 22:00 by Dr Noor · Confirmed with her by phone."
      )
    ).toBeTruthy();
  });

  it("marks closing an account as the serious step, and keeping it open as the ordinary one", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING]) } });
    view();
    const r = await card("Amina Khan");
    expect(
      within(r).getByRole("button", { name: "Close the account" }).className
    ).toContain("mc-btn-danger");
    expect(
      within(r).getByRole("button", { name: "Keep it open" }).className
    ).not.toContain("mc-btn-danger");
  });

  it("starts a clean question when another request is chosen, never carrying a half-written note over", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING, BARE]) } });
    view();
    const amina = await card("Amina Khan");
    const sara = await card("sara@example.com");
    fireEvent.click(
      within(amina).getByRole("button", { name: "Close the account" })
    );
    fireEvent.change(await dialog().findByLabelText("Note"), {
      target: { value: "Half written note" },
    });
    fireEvent.click(
      within(sara).getByRole("button", { name: "Close the account" })
    );
    await waitFor(() =>
      expect(
        dialog().getByText("Close sara@example.com's account")
      ).toBeTruthy()
    );
    expect((dialog().getByLabelText("Note") as HTMLTextAreaElement).value).toBe(
      ""
    );
  });

  it("starts a clean question when the other decision is chosen for the same request", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING]) } });
    view();
    const r = await card("Amina Khan");
    fireEvent.click(
      within(r).getByRole("button", { name: "Close the account" })
    );
    fireEvent.change(await dialog().findByLabelText("Note"), {
      target: { value: "Half written note" },
    });
    fireEvent.click(within(r).getByRole("button", { name: "Keep it open" }));
    await waitFor(() =>
      expect(dialog().getByText("Keep Amina Khan's account open")).toBeTruthy()
    );
    expect(
      (dialog().getByLabelText("Reason") as HTMLTextAreaElement).value
    ).toBe("");
  });

  it("says which page it is on, and lets her go back", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: (c) =>
        c.search.get("page") === "2"
          ? { body: { ...page([BARE]), page: 2, count: 2, total_pages: 2 } }
          : { body: { ...page([WAITING]), count: 2, total_pages: 2 } },
    });
    view();
    await card("Amina Khan");
    screen.getByText(/Page 1 of 2/);
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await card("sara@example.com");
    screen.getByText(/Page 2 of 2/);
    expect(
      (screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement)
        .disabled
    ).toBe(false);
    expect(
      (screen.getByRole("button", { name: "Next" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("forgets the server's last refusal when it is tried again with something missing", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: { body: page([WAITING]) },
      [`POST ${BASE}c1/reject/`]: {
        status: 409,
        body: {
          detail: "This request has already been decided.",
          code: "already_decided",
        },
      },
    });
    view();
    fireEvent.click(
      within(await card("Amina Khan")).getByRole("button", {
        name: "Keep it open",
      })
    );
    const reason = await dialog().findByLabelText("Reason");
    fireEvent.change(reason, { target: { value: "Please call us." } });
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    await dialog().findByText("This request has already been decided.");
    fireEvent.change(reason, { target: { value: "   " } });
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give a reason: she reads it in the app."
    );
    expect(
      dialog().queryByText("This request has already been decided.")
    ).toBeNull();
  });

  it("marks the box that is wrong, and only then", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([WAITING]) } });
    view();
    fireEvent.click(
      within(await card("Amina Khan")).getByRole("button", {
        name: "Keep it open",
      })
    );
    const reason = await dialog().findByLabelText("Reason");
    expect(reason.getAttribute("aria-invalid")).toBe("false");
    fireEvent.click(dialog().getByRole("button", { name: "Keep it open" }));
    await dialog().findByRole("alert");
    expect(reason.getAttribute("aria-invalid")).toBe("true");
  });
});
