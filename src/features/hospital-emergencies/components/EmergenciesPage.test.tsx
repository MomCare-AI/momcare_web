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

import {
  CANCELLED,
  CLOSED,
  EN_ROUTE,
  HANDED,
  NOTE_FROM_HOSPITAL,
  NOTE_FROM_NGO,
  NO_PATIENT,
  REQUESTED,
  UNANSWERED,
  ZONE,
} from "../testing/emergencies";
import type { HospitalCase } from "../types";
import { EmergenciesPage } from "./EmergenciesPage";

resetNgoTestState();
afterEach(() => vi.restoreAllMocks());

const BASE = "/api/emergencies/";
const NOTES = "/api/coordination-notes/";
const view = (
  zone: string | null = ZONE,
  initialCaseId: string | null = null
) =>
  renderWithClient(
    <EmergenciesPage zone={zone} initialCaseId={initialCaseId} />
  );
const dialog = () => within(screen.getByRole("dialog"));
const section = (name: string) =>
  within(dialog().getByRole("region", { name }));
const row = (name: string) =>
  screen.findByRole("article", { name: `Emergency for ${name}` });
const posts = (calls: StubCall[]) => calls.filter((c) => c.method === "POST");

describe("the list of cases", () => {
  it("opens on the cases that are open now", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: { body: page([REQUESTED, EN_ROUTE]) },
    });
    view();
    await row("Amina Khan");
    expect(calls.find((c) => c.pathname === BASE)?.search.get("open")).toBe(
      "true"
    );
    expect((screen.getByLabelText("Show") as HTMLSelectElement).value).toBe(
      "open"
    );
    expect(
      screen.getAllByRole("article").map((a) => a.getAttribute("aria-label"))
    ).toEqual(["Emergency for Amina Khan", "Emergency for Zainab Rauf"]);
  });

  it("says who, how serious, where it stands and since when, on the hospital's clock", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([REQUESTED]) } });
    view();
    const r = await row("Amina Khan");
    expect(within(r).getByText("Critical")).toBeTruthy();
    expect(within(r).getByText("Requested")).toBeTruthy();
    expect(
      within(r).getByText(
        "Requested Tue 8 Dec, 13:00 · Requested by this hospital"
      )
    ).toBeTruthy();
    expect(
      within(r).getByText("Waiting for an NGO to accept (offered to 3).")
    ).toBeTruthy();
    expect(
      within(r).getByRole("link", { name: "Her record" }).getAttribute("href")
    ).toBe("/dashboard/patients/p1");
  });

  it("reads the time on the hospital's clock, not the viewer's", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([REQUESTED]) } });
    view("Pacific/Auckland");
    const r = await row("Amina Khan");
    expect(within(r).getByText(/Requested Tue 8 Dec, 21:00/)).toBeTruthy();
  });

  it("says when no NGO accepted in time, and that the hospital must arrange transport", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([UNANSWERED]) } });
    view();
    const r = await row("Hina Ali");
    expect(within(r).getByText("Urgent")).toBeTruthy();
    expect(
      within(r).getByText(
        "No NGO accepted in time. Arrange transport yourselves."
      )
    ).toBeTruthy();
    expect(within(r).queryByText(/Waiting for an NGO/)).toBeNull();
  });

  it("names the responder and the vehicle once an NGO has taken it, with the arrival time", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([EN_ROUTE]) } });
    view();
    const r = await row("Zainab Rauf");
    expect(within(r).getByText("En route")).toBeTruthy();
    expect(
      within(r).getByText("Responder: Edhi Foundation · LEB-1234")
    ).toBeTruthy();
    expect(
      within(r).getByText(
        "About 12 min to reach her, 6.3 km away (an estimate in a straight line)."
      )
    ).toBeTruthy();
    expect(within(r).queryByText(/Waiting for an NGO/)).toBeNull();
  });

  it("names the responder without a vehicle when none is assigned yet", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([
          { ...EN_ROUTE, ambulance: null, eta: null, eta_minutes: null },
        ]),
      },
    });
    view();
    const r = await row("Zainab Rauf");
    expect(within(r).getByText("Responder: Edhi Foundation")).toBeTruthy();
  });

  it("shows no arrival time on a case that has ended, and no waiting line either", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([{ ...CLOSED, eta_minutes: 12 }, CANCELLED]),
      },
    });
    view();
    const closed = await row("Mehwish Noor");
    expect(within(closed).queryByText(/About 12 min/)).toBeNull();
    const cancelled = await row("Rubina Shah");
    expect(within(cancelled).queryByText(/Waiting for an NGO/)).toBeNull();
  });

  it("says a case with no patient of this hospital in plain words, and offers no record link", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([NO_PATIENT]) } });
    view();
    const r = await row("A woman not on this hospital's list");
    expect(within(r).queryByRole("link")).toBeNull();
    expect(
      within(r).getByText(/Opened by the NGO from a field referral/)
    ).toBeTruthy();
  });

  it("shows the finished ones, and everything, when asked", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: (c) => ({
        body: page(
          c.search.get("open") === "false"
            ? [CLOSED]
            : c.search.get("open") === "true"
              ? [REQUESTED]
              : [REQUESTED, CLOSED]
        ),
      }),
    });
    view();
    await row("Amina Khan");
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "finished" },
    });
    await row("Mehwish Noor");
    expect(
      calls
        .filter((c) => c.pathname === BASE)
        .at(-1)!
        .search.get("open")
    ).toBe("false");
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "all" },
    });
    await waitFor(() => expect(screen.getAllByRole("article")).toHaveLength(2));
    expect(
      calls
        .filter((c) => c.pathname === BASE)
        .at(-1)!
        .search.get("open")
    ).toBeNull();
  });

  it("starts again from the first page when the view changes", async () => {
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: {
        body: { ...page([REQUESTED]), count: 2, total_pages: 2 },
      },
    });
    view();
    await row("Amina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "finished" },
    });
    await waitFor(() =>
      expect(
        calls
          .filter((c) => c.pathname === BASE)
          .at(-1)!
          .search.get("open")
      ).toBe("false")
    );
    expect(
      calls
        .filter((c) => c.pathname === BASE)
        .at(-1)!
        .search.get("page")
    ).toBeNull();
  });

  it("says when nothing is open, and how a request is made", async () => {
    stubNgoApi({ [`GET ${BASE}`]: { body: page([]) } });
    view();
    expect(await screen.findByText("No emergency is open")).toBeTruthy();
    expect(
      screen.getByText(
        "To request an ambulance, open the patient's record and press Request an ambulance."
      )
    ).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "all" },
    });
    expect(await screen.findByText("No emergencies here")).toBeTruthy();
  });

  it("says why the list could not be read", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    view();
    expect(
      (await screen.findByText("The server could not answer.")).getAttribute(
        "role"
      )
    ).toBe("alert");
  });
});

describe("one case", () => {
  const open = async (
    c: HospitalCase,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([c]) },
      [`GET ${BASE}${c.id}/`]: { body: c },
      [`GET ${NOTES}`]: { body: page([NOTE_FROM_NGO, NOTE_FROM_HOSPITAL]) },
      ...extra,
    });
    view();
    const r = await row(
      c.patient?.name ?? "A woman not on this hospital's list"
    );
    fireEvent.click(within(r).getByRole("button", { name: "Open" }));
    await dialog().findByRole("region", { name: "Where it stands" });
    return stub;
  };

  it("opens the case it was told to open, from a notification", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: { body: page([]) },
      [`GET ${BASE}e3/`]: { body: EN_ROUTE },
      [`GET ${NOTES}`]: { body: page([]) },
    });
    view(ZONE, "e3");
    expect(await dialog().findByText("Zainab Rauf")).toBeTruthy();
    expect(
      await dialog().findByRole("region", { name: "Where it stands" })
    ).toBeTruthy();
  });

  it("says where it stands: the responder, the vehicle, when, where to, and how fast they were", async () => {
    await open(EN_ROUTE);
    const s = section("Where it stands");
    expect(
      s.getByText("Responder: Edhi Foundation · LEB-1234 (Basic life support)")
    ).toBeTruthy();
    expect(
      s.getByText(
        "About 12 min to reach her, 6.3 km away (an estimate in a straight line)."
      )
    ).toBeTruthy();
    expect(s.getByText("Ambulance last seen 2 min ago.")).toBeTruthy();
    expect(s.getByText("Taking her to City Hospital.")).toBeTruthy();
    expect(
      s.getByText("Accepted after 4 min · dispatched after 7 min")
    ).toBeTruthy();
    expect(dialog().getByText("En route")).toBeTruthy();
    expect(dialog().getByText("Critical")).toBeTruthy();
    expect(dialog().getByText("Requested by this hospital")).toBeTruthy();
  });

  it("says nobody has accepted a new request, and how many NGOs were asked", async () => {
    await open(REQUESTED);
    expect(
      section("Where it stands").getByText(
        "No NGO has accepted yet. It was offered to 3 NGOs covering her area."
      )
    ).toBeTruthy();
  });

  it("says one NGO in the singular", async () => {
    await open({ ...REQUESTED, offered_to_ngos: 1 });
    expect(
      section("Where it stands").getByText(
        "No NGO has accepted yet. It was offered to 1 NGO covering her area."
      )
    ).toBeTruthy();
  });

  it("tells the hospital to arrange transport itself when nobody accepted in time", async () => {
    await open(UNANSWERED);
    expect(
      section("Where it stands").getByText(
        /No NGO accepted in time\. Please arrange transport yourselves/
      )
    ).toBeTruthy();
  });

  it("says the outcome once it ended", async () => {
    await open(CLOSED);
    expect(
      section("Where it stands").getByText(
        "Outcome: Admitted to the labour ward."
      )
    ).toBeTruthy();
  });

  it("says why a case was cancelled", async () => {
    await open(CANCELLED);
    expect(
      section("Where it stands").getByText(
        "Cancelled by this hospital: Family brought her in."
      )
    ).toBeTruthy();
  });

  it("says where she is: the address, the coordinates, how sure, when it was updated, and the number to call", async () => {
    await open(REQUESTED);
    const s = section("Where she is");
    expect(s.getByText("House 4, Gulberg, Lahore")).toBeTruthy();
    expect(
      s.getByText("31.5204, 74.3587 (within 20 m) · updated Tue 8 Dec, 13:00")
    ).toBeTruthy();
    expect(s.getByText("Call her on +923001234567")).toBeTruthy();
    expect(
      s.getByText("Sharing her location: Her standing consent.")
    ).toBeTruthy();
  });

  it("says when there are no coordinates, or no location at all", async () => {
    await open({
      ...REQUESTED,
      location: {
        latitude: null,
        longitude: null,
        accuracy_m: null,
        address: null,
        updated_at: null,
      },
      callback_phone: null,
    });
    const s = section("Where she is");
    expect(s.getByText("No coordinates were given.")).toBeTruthy();
    expect(s.queryByText(/Call her on/)).toBeNull();
  });

  it("says when the case has no location", async () => {
    await open({ ...REQUESTED, location: null });
    expect(
      section("Where she is").getByText("No location is on this case.")
    ).toBeTruthy();
  });

  it("lists every step, who took it and when, with the note", async () => {
    await open(EN_ROUTE);
    const accepted = within(
      section("Every step").getByRole("article", {
        name: "Accepted by the ambulance service",
      })
    );
    expect(accepted.getByText("NGO · Tue 8 Dec, 13:04")).toBeTruthy();
    expect(accepted.getByText("Crew of two")).toBeTruthy();
    expect(
      within(
        section("Every step").getByRole("article", { name: "Request sent" })
      ).getByText("Hospital · Tue 8 Dec, 13:00")
    ).toBeTruthy();
  });

  it("says when no steps are recorded yet", async () => {
    await open({ ...REQUESTED, events: [] });
    expect(
      section("Every step").getByText("No steps are recorded yet.")
    ).toBeTruthy();
  });

  it("links to her record", async () => {
    await open(EN_ROUTE);
    expect(
      dialog().getByRole("link", { name: "Her record" }).getAttribute("href")
    ).toBe("/dashboard/patients/p3");
  });

  it("offers no record link when the case has no patient of this hospital", async () => {
    await open(NO_PATIENT);
    expect(dialog().queryByRole("link", { name: "Her record" })).toBeNull();
    expect(
      dialog().getByText("A woman not on this hospital's list")
    ).toBeTruthy();
  });

  it("says why the case could not be read", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: { body: page([REQUESTED]) },
      [`GET ${BASE}e1/`]: {
        status: 404,
        body: { detail: "Emergency case not found." },
      },
    });
    view();
    fireEvent.click(
      within(await row("Amina Khan")).getByRole("button", { name: "Open" })
    );
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Emergency case not found."
    );
  });

  it("opens one case at a time and closes it", async () => {
    await open(REQUESTED);
    fireEvent.click(dialog().getByRole("button", { name: "Close" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("what the hospital may do", () => {
  const open = async (
    c: HospitalCase,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([c]) },
      [`GET ${BASE}${c.id}/`]: { body: c },
      [`GET ${NOTES}`]: { body: page([]) },
      [`POST ${BASE}${c.id}/cancel/`]: { body: { ...c, status: "cancelled" } },
      [`POST ${BASE}${c.id}/close/`]: { body: { ...c, status: "closed" } },
      ...extra,
    });
    view();
    fireEvent.click(
      within(await row(c.patient!.name)).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", { name: "Where it stands" });
    return stub;
  };
  const names = () =>
    dialog()
      .queryAllByRole("button")
      .map((b) => b.textContent);

  it("offers to cancel an open case, and to close it only after the handover", async () => {
    await open(EN_ROUTE);
    expect(names()).toContain("Cancel the case");
    expect(names()).not.toContain("Close the case");
  });

  it("offers both after the handover", async () => {
    await open(HANDED);
    expect(names()).toContain("Cancel the case");
    expect(names()).toContain("Close the case");
  });

  it("offers neither once the case has ended", async () => {
    await open(CLOSED);
    expect(names()).not.toContain("Cancel the case");
    expect(names()).not.toContain("Close the case");
  });

  it("asks why before cancelling, in place of the buttons, and sends nothing yet", async () => {
    const { calls } = await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect(
      await dialog().findByText("Cancel this emergency case")
    ).toBeTruthy();
    expect(
      dialog().getByText(
        /she are told\. The case ends here and cannot be restarted/
      )
    ).toBeTruthy();
    expect(
      dialog().getByText("Required. The ambulance service and she read it.")
    ).toBeTruthy();
    expect(screen.getAllByRole("dialog")).toHaveLength(1);
    expect(posts(calls)).toHaveLength(0);
  });

  it("can be put off without sending anything", async () => {
    const { calls } = await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.click(await dialog().findByRole("button", { name: "Not yet" }));
    expect(dialog().queryByText("Cancel this emergency case")).toBeNull();
    expect(
      dialog().getByRole("button", { name: "Cancel the case" })
    ).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("will not cancel without a reason", async () => {
    const { calls } = await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: "   " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give a reason for cancelling."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("cancels with the reason, trimmed, tells the page, and closes the dialog", async () => {
    const { calls } = await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: " Family brought her in. " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect(await screen.findByText("The case was cancelled.")).toBeTruthy();
    expect(posts(calls).map((c) => c.pathname)).toEqual([`${BASE}e3/cancel/`]);
    expect(posts(calls)[0].body).toEqual({ reason: "Family brought her in." });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("limits the reason to what the server takes", async () => {
    await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect(
      ((await dialog().findByLabelText("Reason")) as HTMLTextAreaElement)
        .maxLength
    ).toBe(500);
  });

  it("shows the server's sentence when it refuses, and keeps the question open", async () => {
    await open(EN_ROUTE, {
      [`POST ${BASE}e3/cancel/`]: {
        status: 409,
        body: {
          detail: "This case is already finished.",
          code: "already_finished",
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: "No longer needed." },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "This case is already finished."
    );
    expect(screen.queryByText("The case was cancelled.")).toBeNull();
  });

  it("holds the buttons while it saves", async () => {
    await open(EN_ROUTE);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: "No longer needed." },
    });
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    const busy = await dialog().findByRole("button", { name: "Cancelling…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(
      (dialog().getByRole("button", { name: "Not yet" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("closes a handed-over case with no note, or with one", async () => {
    const { calls } = await open(HANDED);
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    expect(await dialog().findByText("Close this case")).toBeTruthy();
    expect(
      dialog().getByText(/She has been handed over to this hospital/)
    ).toBeTruthy();
    expect(dialog().getByText("Optional. Kept with the case.")).toBeTruthy();
    fireEvent.change(dialog().getByLabelText("Note"), {
      target: { value: " Admitted to the ward. " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    expect(await screen.findByText("The case was closed.")).toBeTruthy();
    expect(posts(calls).map((c) => c.pathname)).toEqual([`${BASE}e4/close/`]);
    expect(posts(calls)[0].body).toEqual({ note: "Admitted to the ward." });
  });

  it("closes with an empty note when none was written", async () => {
    const { calls } = await open(HANDED);
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the case" })
    );
    await screen.findByText("The case was closed.");
    expect(posts(calls)[0].body).toEqual({ note: "" });
  });

  it("refuses a note over 500 characters before sending", async () => {
    const { calls } = await open(HANDED);
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    const note = (await dialog().findByLabelText(
      "Note"
    )) as HTMLTextAreaElement;
    expect(note.maxLength).toBe(500);
    fireEvent.change(note, { target: { value: "a".repeat(501) } });
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Keep it to 500 characters or fewer."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("shows the server's sentence when it will not close the case yet", async () => {
    await open(HANDED, {
      [`POST ${BASE}e4/close/`]: {
        status: 400,
        body: {
          detail: "This case cannot be closed yet.",
          code: "invalid_transition",
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the case" })
    );
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "This case cannot be closed yet."
    );
  });

  it("reads the list again after a decision", async () => {
    let reads = 0;
    await open(EN_ROUTE, {
      [`GET ${BASE}`]: () => {
        reads += 1;
        return { body: page(reads === 1 ? [EN_ROUTE] : []) };
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: "Not needed." },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    await screen.findByText("The case was cancelled.");
    expect(await screen.findByText("No emergency is open")).toBeTruthy();
  });
});

describe("notes with the ambulance service", () => {
  const open = async (
    c: HospitalCase,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([c]) },
      [`GET ${BASE}${c.id}/`]: { body: c },
      [`GET ${NOTES}`]: { body: page([NOTE_FROM_NGO, NOTE_FROM_HOSPITAL]) },
      [`POST ${NOTES}`]: { status: 201, body: NOTE_FROM_HOSPITAL },
      ...extra,
    });
    view();
    fireEvent.click(
      within(await row(c.patient!.name)).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", {
      name: "Notes with the ambulance service",
    });
    return stub;
  };

  it("says notes open once an NGO has accepted, and asks for none before", async () => {
    const { calls } = await open(REQUESTED);
    const s = section("Notes with the ambulance service");
    expect(
      s.getByText(/Notes open once an NGO has accepted the case/)
    ).toBeTruthy();
    expect(s.queryByLabelText(/Add a note/)).toBeNull();
    expect(calls.some((c) => c.pathname === NOTES)).toBe(false);
  });

  it("reads the notes of this case, each with who wrote it and for which side", async () => {
    const { calls } = await open(EN_ROUTE);
    const s = section("Notes with the ambulance service");
    const ngo = await s.findByRole("article", {
      name: "Note from Bilal Ahmed",
    });
    expect(
      within(ngo).getByText("Bilal Ahmed · NGO · Tue 8 Dec, 13:15")
    ).toBeTruthy();
    expect(within(ngo).getByText("We are at the main gate.")).toBeTruthy();
    expect(
      within(s.getByRole("article", { name: "Note from Dr Noor" })).getByText(
        "Dr Noor · Hospital · Tue 8 Dec, 13:16"
      )
    ).toBeTruthy();
    expect(calls.find((c) => c.pathname === NOTES)?.search.get("case")).toBe(
      "e3"
    );
  });

  it("says when there are none", async () => {
    await open(EN_ROUTE, { [`GET ${NOTES}`]: { body: page([]) } });
    expect(
      await section("Notes with the ambulance service").findByText(
        "No notes yet."
      )
    ).toBeTruthy();
  });

  it("sends a note for this case, trimmed, and empties the box", async () => {
    const { calls } = await open(EN_ROUTE);
    const s = section("Notes with the ambulance service");
    const box = (await s.findByLabelText(
      "Add a note for the ambulance service"
    )) as HTMLTextAreaElement;
    expect(box.maxLength).toBe(2000);
    fireEvent.change(box, {
      target: { value: "  Use the emergency entrance.  " },
    });
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(NOTES);
    expect(posts(calls)[0].body).toEqual({
      case: "e3",
      body: "Use the emergency entrance.",
    });
    await waitFor(() => expect(box.value).toBe(""));
  });

  it("reads the notes again after one is sent", async () => {
    let reads = 0;
    await open(EN_ROUTE, {
      [`GET ${NOTES}`]: () => {
        reads += 1;
        return { body: page([NOTE_FROM_NGO]) };
      },
    });
    const s = section("Notes with the ambulance service");
    await s.findByRole("article", { name: "Note from Bilal Ahmed" });
    fireEvent.change(s.getByLabelText("Add a note for the ambulance service"), {
      target: { value: "On our way." },
    });
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    await waitFor(() => expect(reads).toBe(2));
  });

  it("will not send a blank note", async () => {
    const { calls } = await open(EN_ROUTE);
    const s = section("Notes with the ambulance service");
    fireEvent.change(
      await s.findByLabelText("Add a note for the ambulance service"),
      { target: { value: "   " } }
    );
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    expect((await s.findByRole("alert")).textContent).toBe("Write the note.");
    expect(posts(calls)).toHaveLength(0);
  });

  it("shows the server's sentence when it refuses, and keeps what was written", async () => {
    await open(EN_ROUTE, {
      [`POST ${NOTES}`]: {
        status: 400,
        body: {
          detail: "No NGO has accepted this case yet.",
          code: "no_responder",
        },
      },
    });
    const s = section("Notes with the ambulance service");
    const box = (await s.findByLabelText(
      "Add a note for the ambulance service"
    )) as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "Hello" } });
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    expect((await s.findByRole("alert")).textContent).toBe(
      "No NGO has accepted this case yet."
    );
    expect(box.value).toBe("Hello");
  });

  it("holds the button while it sends", async () => {
    await open(EN_ROUTE);
    const s = section("Notes with the ambulance service");
    fireEvent.change(
      await s.findByLabelText("Add a note for the ambulance service"),
      { target: { value: "Hello" } }
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    const busy = await s.findByRole("button", { name: "Sending…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it("says why the notes could not be read", async () => {
    await open(EN_ROUTE, {
      [`GET ${NOTES}`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    expect(
      (await section("Notes with the ambulance service").findByRole("alert"))
        .textContent
    ).toBe("The server could not answer.");
  });
});

describe("the list, more closely", () => {
  it("shows no arrival time on a case that has ended, even when the server still sends one", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: page([
          { ...CLOSED, eta: EN_ROUTE.eta },
          { ...CANCELLED, eta: EN_ROUTE.eta },
        ]),
      },
    });
    view();
    await row("Mehwish Noor");
    expect(screen.queryByText(/About 12 min/)).toBeNull();
    expect(screen.queryByText(/to reach her/)).toBeNull();
  });

  it("keeps the rows on screen, dimmed, and holds the pager while the next page is read", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: {
        body: { ...page([REQUESTED]), count: 2, total_pages: 2 },
      },
    });
    view();
    const first = await row("Amina Khan");
    const rows = first.parentElement as HTMLElement;
    expect(rows.getAttribute("aria-busy")).toBe("false");
    expect(rows.style.opacity).toBe("1");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(rows.getAttribute("aria-busy")).toBe("true"));
    expect(rows.style.opacity).toBe("0.55");
    expect(
      screen.getByRole("article", { name: "Emergency for Amina Khan" })
    ).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Next" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
    expect(
      (screen.getByRole("button", { name: "Previous" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });
});

describe("one case, more closely", () => {
  const openIn = async (
    c: HospitalCase,
    zone: string | null = ZONE,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([c]) },
      [`GET ${BASE}${c.id}/`]: { body: c },
      [`GET ${NOTES}`]: { body: page([NOTE_FROM_NGO]) },
      ...extra,
    });
    view(zone);
    fireEvent.click(
      within(await row(c.patient!.name)).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", { name: "Where it stands" });
    return stub;
  };
  const AUCKLAND = "Pacific/Auckland"; // 13 hours ahead of UTC in December; this machine is not.

  it("says nothing about waiting for an NGO on a case that was cancelled before one accepted", async () => {
    await openIn(CANCELLED);
    expect(
      section("Where it stands").queryByText(/No NGO has accepted yet/)
    ).toBeNull();
  });

  it("gives the time the ambulance was last seen on the hospital's clock when no age is known", async () => {
    await openIn(
      { ...EN_ROUTE, eta: { ...EN_ROUTE.eta!, last_fix_age_seconds: null } },
      AUCKLAND
    );
    expect(
      section("Where it stands").getByText(
        "Ambulance last seen Tue 8 Dec, 21:08."
      )
    ).toBeTruthy();
  });

  it("gives when her location was updated on the hospital's clock", async () => {
    await openIn(REQUESTED, AUCKLAND);
    expect(
      section("Where she is").getByText(
        "31.5204, 74.3587 (within 20 m) · updated Tue 8 Dec, 21:00"
      )
    ).toBeTruthy();
  });

  it("gives each step on the hospital's clock", async () => {
    await openIn(EN_ROUTE, AUCKLAND);
    const accepted = within(
      section("Every step").getByRole("article", {
        name: "Accepted by the ambulance service",
      })
    );
    expect(accepted.getByText("NGO · Tue 8 Dec, 21:04")).toBeTruthy();
  });

  it("gives each note on the hospital's clock", async () => {
    await openIn(EN_ROUTE, AUCKLAND);
    const note = await section("Notes with the ambulance service").findByRole(
      "article",
      { name: "Note from Bilal Ahmed" }
    );
    expect(
      within(note).getByText("Bilal Ahmed · NGO · Tue 8 Dec, 21:15")
    ).toBeTruthy();
  });

  it("calls a step taken in her app by that name", async () => {
    const sent = REQUESTED.events?.[0];
    if (!sent) throw new Error("the fixture has no first step");
    await openIn({ ...REQUESTED, events: [{ ...sent, side: "mother" }] });
    expect(
      within(
        section("Every step").getByRole("article", { name: "Request sent" })
      ).getByText("Her app · Tue 8 Dec, 13:00")
    ).toBeTruthy();
  });

  it("opens a fresh page when another case is opened, never carrying a half-written question over", async () => {
    stubNgoApi({
      [`GET ${BASE}`]: { body: page([EN_ROUTE, HANDED]) },
      [`GET ${BASE}e3/`]: { body: EN_ROUTE },
      [`GET ${BASE}e4/`]: { body: HANDED },
      [`GET ${NOTES}`]: { body: page([]) },
    });
    view();
    fireEvent.click(
      within(await row("Zainab Rauf")).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", { name: "Where it stands" });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    fireEvent.change(await dialog().findByLabelText("Reason"), {
      target: { value: "Half written" },
    });
    fireEvent.click(
      within(await row("Sana Malik")).getByRole("button", { name: "Open" })
    );
    await waitFor(() => expect(dialog().getByText("Sana Malik")).toBeTruthy());
    await dialog().findByRole("region", { name: "Where it stands" });
    expect(dialog().queryByLabelText("Reason")).toBeNull();
    expect(dialog().queryByText("Cancel this emergency case")).toBeNull();
    expect(
      dialog().getByRole("button", { name: "Cancel the case" })
    ).toBeTruthy();
  });
});

describe("the question before a decision, more closely", () => {
  const openIn = async (
    c: HospitalCase,
    extra: Record<string, StubRoute> = {}
  ) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([c]) },
      [`GET ${BASE}${c.id}/`]: { body: c },
      [`GET ${NOTES}`]: { body: page([]) },
      [`POST ${BASE}${c.id}/cancel/`]: { body: { ...c, status: "cancelled" } },
      [`POST ${BASE}${c.id}/close/`]: { body: { ...c, status: "closed" } },
      ...extra,
    });
    view();
    fireEvent.click(
      within(await row(c.patient!.name)).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", { name: "Where it stands" });
    return stub;
  };

  it("marks the cancelling as the serious step, and closing as the ordinary one", async () => {
    await openIn(HANDED);
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    const cancel = await dialog().findByRole("button", {
      name: "Cancel the case",
    });
    expect(cancel.className).toContain("mc-btn-danger");
    fireEvent.click(dialog().getByRole("button", { name: "Not yet" }));
    fireEvent.click(
      await dialog().findByRole("button", { name: "Close the case" })
    );
    const close = await dialog().findByRole("button", {
      name: "Close the case",
    });
    expect(close.className).toContain("mc-btn-dark");
    expect(close.className).not.toContain("mc-btn-danger");
  });

  it("holds the buttons while a case is being closed, too", async () => {
    await openIn(HANDED);
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    await dialog().findByText("Close this case");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Close the case" }));
    const busy = await dialog().findByRole("button", { name: "Closing…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
    expect(
      (dialog().getByRole("button", { name: "Not yet" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("forgets the server's last refusal when it is tried again with something missing", async () => {
    await openIn(EN_ROUTE, {
      [`POST ${BASE}e3/cancel/`]: {
        status: 409,
        body: {
          detail: "This case is already finished.",
          code: "already_finished",
        },
      },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    const reason = await dialog().findByLabelText("Reason");
    fireEvent.change(reason, { target: { value: "No longer needed." } });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    await dialog().findByText("This case is already finished.");
    fireEvent.change(reason, { target: { value: "   " } });
    fireEvent.click(dialog().getByRole("button", { name: "Cancel the case" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Give a reason for cancelling."
    );
    expect(dialog().queryByText("This case is already finished.")).toBeNull();
  });
});

describe("notes, more closely", () => {
  const openIn = async (extra: Record<string, StubRoute> = {}) => {
    const stub = stubNgoApi({
      [`GET ${BASE}`]: { body: page([EN_ROUTE]) },
      [`GET ${BASE}e3/`]: { body: EN_ROUTE },
      [`GET ${NOTES}`]: { body: page([NOTE_FROM_NGO]) },
      [`POST ${NOTES}`]: { status: 201, body: NOTE_FROM_HOSPITAL },
      ...extra,
    });
    view();
    fireEvent.click(
      within(await row("Zainab Rauf")).getByRole("button", { name: "Open" })
    );
    await dialog().findByRole("region", {
      name: "Notes with the ambulance service",
    });
    return stub;
  };
  const noteCalls = (calls: StubCall[]) =>
    calls.filter((c) => c.method === "GET" && c.pathname === NOTES);

  it("asks for the first page of notes without naming a page", async () => {
    const { calls } = await openIn();
    await section("Notes with the ambulance service").findByRole("article", {
      name: "Note from Bilal Ahmed",
    });
    expect(noteCalls(calls)[0].search.has("page")).toBe(false);
  });

  it("opens on the newest page of notes, and turns back to an older one (review batch 43)", async () => {
    const { calls } = await openIn({
      [`GET ${NOTES}`]: (c) => ({
        body: {
          ...page([
            {
              ...NOTE_FROM_NGO,
              id: `n-${c.search.get("page") ?? "1"}`,
              body: `Page ${c.search.get("page") ?? "1"} note`,
            },
          ]),
          count: 2,
          total_pages: 2,
        },
      }),
    });
    const s = section("Notes with the ambulance service");
    // Oldest first on the server: the latest notes are on the last page.
    expect(await s.findByText("Page 2 note")).toBeTruthy();
    expect(noteCalls(calls).map((c) => c.search.get("page"))).toContain("2");
    expect(s.getByText(/Page 2 of 2/)).toBeTruthy();
    fireEvent.click(s.getByRole("button", { name: "Previous" }));
    expect(await s.findByText("Page 1 note")).toBeTruthy();
    expect(s.queryByText("Page 2 note")).toBeNull();
  });

  it("forgets the server's last refusal when it is tried again with nothing written", async () => {
    await openIn({
      [`POST ${NOTES}`]: {
        status: 400,
        body: {
          detail: "No NGO has accepted this case yet.",
          code: "no_responder",
        },
      },
    });
    const s = section("Notes with the ambulance service");
    const box = await s.findByLabelText("Add a note for the ambulance service");
    fireEvent.change(box, { target: { value: "Hello" } });
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    await s.findByText("No NGO has accepted this case yet.");
    fireEvent.change(box, { target: { value: "   " } });
    fireEvent.click(s.getByRole("button", { name: "Send the note" }));
    expect((await s.findByRole("alert")).textContent).toBe("Write the note.");
    expect(s.queryByText("No NGO has accepted this case yet.")).toBeNull();
  });
});
