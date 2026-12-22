import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  ALL_CONSENTS,
  DOCUMENTS,
  FAMILY,
  HISTORY,
  HUSBAND,
  LOCATION,
  NGO_BAND,
  SISTER,
  ZONE,
} from "../testing/record";
import { DeactivateButton, InactiveNotice } from "./ActiveControl";
import { ConsentsPanel } from "./ConsentsPanel";
import { ContactsPanel } from "./ContactsPanel";

resetNgoTestState();

const P = "/api/patients/p1";
const base = {
  [`GET ${P}/consents/`]: { body: { count: 5, results: ALL_CONSENTS } },
  [`GET ${P}/consents/history/`]: { body: page(HISTORY) },
  [`GET ${P}/emergency-contacts/`]: {
    body: { count: 2, results: [SISTER, HUSBAND] },
  },
};

const dialog = () => within(screen.getByRole("dialog"));

/** A zone far from the one the machine is in, so a time shown on the wrong clock cannot look right. */
const FAR_ZONE = "Pacific/Kiritimati";

/** Every write (anything but a read) stays on its way for ever; reads are answered as before. */
const holdWrites = () => {
  const real = globalThis.fetch;
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string, init?: RequestInit) =>
      init?.method && init.method !== "GET"
        ? new Promise<Response>(() => undefined)
        : real(url, init)
    )
  );
};
const posts = (
  calls: { method: string; pathname: string; body: unknown }[],
  method = "POST"
) => calls.filter((c) => c.method === method);

describe("her consents", () => {
  const panel = (canRecord = true) =>
    renderWithClient(
      <ConsentsPanel patientId="p1" zone={ZONE} canRecord={canRecord} />
    );

  it("shows her answer for each purpose, who recorded it and when, on the hospital's clock", async () => {
    stubNgoApi(base);
    panel();
    const family = await screen.findByRole("article", {
      name: "Family alerts",
    });
    expect(within(family).getByText("Agreed")).toBeTruthy();
    expect(
      within(family).getByText(
        "Recorded by Sana Malik (Nurse) · Tue 8 Dec, 12:00"
      )
    ).toBeTruthy();
    const band = screen.getByRole("article", { name: "NGO band programme" });
    expect(within(band).getByText("Withdrawn")).toBeTruthy();
    expect(
      within(band).getByText("She answered in her app · Mon 7 Dec, 11:00")
    ).toBeTruthy();
  });

  it("colours an agreement as settled, a withdrawal as a warning and an unasked one as neutral", async () => {
    stubNgoApi(base);
    panel();
    const badge = async (name: string) =>
      (await screen.findByRole("article", { name })).querySelector(".mc-badge")
        ?.className ?? "";
    expect(await badge("Family alerts")).toContain("mc-badge-stable");
    expect(await badge("NGO band programme")).toContain("mc-badge-high");
    expect(await badge("Emergency location")).toContain("mc-badge-neutral");
  });

  it("does not talk about wording for a withdrawal, even one made on older wording", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/consents/`]: {
        body: {
          count: 5,
          results: [
            { ...NGO_BAND, text_version: "2026-10-01" },
            ...ALL_CONSENTS.slice(2),
          ],
        },
      },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "NGO band programme",
    });
    expect(within(row).getByText("Withdrawn")).toBeTruthy();
    expect(within(row).queryByText(/She agreed to wording/)).toBeNull();
  });

  it("says that never asked counts as no, and shows nothing recorded for it", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Emergency location",
    });
    expect(within(row).getByText("Not asked yet")).toBeTruthy();
    expect(
      within(row).queryByText(/Recorded by|She answered in her app/)
    ).toBeNull();
    // Only the line saying what the consent lets happen: no empty line for who recorded it and when.
    expect(row.querySelectorAll("[data-line]")).toHaveLength(1);
    expect(
      within(await screen.findByRole("article", { name: "Family alerts" }))
        .getByText(/Recorded by/)
        .closest("article")
        ?.querySelectorAll("[data-line]")
    ).toHaveLength(2);
    expect(screen.getByText(/Never asked counts as no/)).toBeTruthy();
  });

  it("says what each consent lets happen", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", { name: "Family alerts" });
    expect(
      within(row).getByText(/one email go to her emergency contacts/)
    ).toBeTruthy();
  });

  it("points out an agreement given to older wording, and only then", async () => {
    stubNgoApi(base);
    panel();
    const old = await screen.findByRole("article", {
      name: "Document storage",
    });
    expect(
      within(old).getByText(
        "She agreed to wording 2026-10-01; the current wording is 2026-12-04."
      )
    ).toBeTruthy();
    expect(
      within(
        screen.getByRole("article", { name: "Family alerts" })
      ).queryByText(/She agreed to wording/)
    ).toBeNull();
    expect(DOCUMENTS.text_version).not.toBe(DOCUMENTS.current_text_version);
  });

  it("offers no way to record an answer to someone who may not", async () => {
    stubNgoApi(base);
    panel(false);
    await screen.findByRole("article", { name: "Family alerts" });
    expect(
      screen.queryByRole("button", { name: "Record her answer" })
    ).toBeNull();
  });

  it("shows the server's sentence when the consents cannot load", async () => {
    stubNgoApi({
      [`GET ${P}/consents/`]: {
        status: 404,
        body: { detail: "Patient not found." },
      },
    });
    panel();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Patient not found."
    );
  });
});

describe("recording her answer", () => {
  const panel = () =>
    renderWithClient(<ConsentsPanel patientId="p1" zone={ZONE} canRecord />);
  const open = async (label = "Emergency location") => {
    const row = await screen.findByRole("article", { name: label });
    fireEvent.click(
      within(row).getByRole("button", { name: "Record her answer" })
    );
    await screen.findByRole("dialog");
  };
  const save = () =>
    fireEvent.click(
      dialog().getByRole("button", { name: "Record her answer" })
    );

  it("sends the purpose and what she answered, and says it is on her record", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${P}/consents/`]: {
        status: 201,
        body: { ...LOCATION, status: "granted", granted: true, changed: true },
      },
    });
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    expect((await screen.findByRole("status")).textContent).toBe(
      "Emergency location: she agreed. It is now on her record."
    );
    expect(posts(calls)[0].body).toEqual({
      purpose: "emergency_location",
      status: "granted",
    });
  });

  it("sends a trimmed note with a withdrawal", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${P}/consents/`]: {
        status: 201,
        body: { ...FAMILY, status: "withdrawn", changed: true },
      },
    });
    panel();
    await open("Family alerts");
    fireEvent.click(dialog().getByLabelText("She withdrew"));
    fireEvent.change(dialog().getByLabelText("Note"), {
      target: { value: "  Told the nurse on the phone  " },
    });
    save();
    await screen.findByRole("status");
    expect(posts(calls)[0].body).toEqual({
      purpose: "family_alerts",
      status: "withdrawn",
      note: "Told the nurse on the phone",
    });
  });

  it("tells the person recording what the consent lets happen", async () => {
    stubNgoApi(base);
    panel();
    await open();
    expect(
      dialog().getByText(
        "Lets her location be shared with an ambulance team when a hospital asks for one."
      )
    ).toBeTruthy();
  });

  it("limits a note to 500 characters", async () => {
    stubNgoApi(base);
    panel();
    await open();
    expect(
      (dialog().getByLabelText("Note") as HTMLTextAreaElement).maxLength
    ).toBe(500);
  });

  it("sends nothing when the note is too long, whatever she answered", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    fireEvent.change(dialog().getByLabelText("Note"), {
      target: { value: "a".repeat(501) },
    });
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "The note is at most 500 characters."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("holds the button while her answer is being recorded", async () => {
    stubNgoApi(base);
    holdWrites();
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    const saving = (await dialog().findByRole("button", {
      name: "Saving…",
    })) as HTMLButtonElement;
    expect(saving.disabled).toBe(true);
  });

  it("drops an earlier refusal when it is tried again", async () => {
    stubNgoApi({
      ...base,
      [`POST ${P}/consents/`]: {
        status: 400,
        body: { detail: "Unknown consent wording.", code: "invalid" },
      },
    });
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Unknown consent wording."
    );
    fireEvent.change(dialog().getByLabelText("Note"), {
      target: { value: "a".repeat(501) },
    });
    save();
    await waitFor(() =>
      expect(dialog().getByRole("alert").textContent).toBe(
        "The note is at most 500 characters."
      )
    );
    expect(dialog().getAllByRole("alert")).toHaveLength(1);
  });

  it("asks what she answered, and sends nothing until it is chosen", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await open();
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Choose what she answered."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("says when the same answer was already on record", async () => {
    stubNgoApi({
      ...base,
      [`POST ${P}/consents/`]: {
        status: 200,
        body: { ...FAMILY, changed: false },
      },
    });
    panel();
    await open("Family alerts");
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    expect((await screen.findByRole("status")).textContent).toBe(
      "Family alerts: this was already recorded, so nothing changed."
    );
  });

  it("shows the server's sentence when it refuses, and keeps the form open", async () => {
    stubNgoApi({
      ...base,
      [`POST ${P}/consents/`]: {
        status: 400,
        body: { detail: "Unknown consent wording.", code: "invalid" },
      },
    });
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Unknown consent wording."
    );
  });

  it("closes the form and refreshes her consents after a change", async () => {
    let granted = false;
    stubNgoApi({
      ...base,
      [`GET ${P}/consents/`]: () => ({
        body: {
          count: 5,
          results: ALL_CONSENTS.map((c) =>
            c.purpose === "emergency_location" && granted
              ? { ...c, status: "granted", granted: true }
              : c
          ),
        },
      }),
      [`POST ${P}/consents/`]: () => {
        granted = true;
        return {
          status: 201,
          body: {
            ...LOCATION,
            status: "granted",
            granted: true,
            changed: true,
          },
        };
      },
    });
    panel();
    await open();
    fireEvent.click(dialog().getByLabelText("She agreed"));
    save();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    await waitFor(() =>
      expect(
        within(
          screen.getByRole("article", { name: "Emergency location" })
        ).getByText("Agreed")
      ).toBeTruthy()
    );
  });
});

describe("the history of her answers", () => {
  const panel = () =>
    renderWithClient(<ConsentsPanel patientId="p1" zone={ZONE} canRecord />);

  it("shows each change, who made it and the note, newest first", async () => {
    stubNgoApi(base);
    panel();
    const rows = await screen.findAllByRole("article", {
      name: /on (Tue 8 Dec|Mon 7 Dec)/,
    });
    expect(rows.map((r) => r.getAttribute("aria-label"))).toEqual([
      "Family alerts on Tue 8 Dec, 12:00",
      "NGO band programme on Mon 7 Dec, 11:00",
    ]);
    expect(within(rows[0]).getByText("Withdrawn → Agreed")).toBeTruthy();
    expect(
      within(rows[0]).getByText(
        "Recorded by Sana Malik (Nurse) · Tue 8 Dec, 12:00 · wording 2026-12-04"
      )
    ).toBeTruthy();
    expect(
      within(rows[0]).getByText("Signed form in the booking file.")
    ).toBeTruthy();
    expect(within(rows[1]).getByText("First answer: Withdrawn")).toBeTruthy();
  });

  it("asks for one purpose, and goes back to the first page", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${P}/consents/history/`]: {
        body: { ...page(HISTORY), count: 45, total_pages: 3 },
      },
    });
    panel();
    await screen.findByRole("article", { name: /Family alerts on/ });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("page") === "2")).toBe(true)
    );
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "family_alerts" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("purpose") === "family_alerts" &&
            c.search.get("page") === null
        )
      ).toBe(true)
    );
  });

  it("shows only the answers to the purpose picked, and all of them again when it is cleared", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/consents/history/`]: (c) => ({
        body: page(
          c.search.get("purpose") === "family_alerts" ? [HISTORY[0]] : HISTORY
        ),
      }),
    });
    panel();
    await screen.findByRole("article", { name: /NGO band programme on/ });
    fireEvent.change(screen.getByLabelText("Show"), {
      target: { value: "family_alerts" },
    });
    await waitFor(() =>
      expect(
        screen.queryByRole("article", { name: /NGO band programme on/ })
      ).toBeNull()
    );
    expect(
      await screen.findByRole("article", { name: /Family alerts on/ })
    ).toBeTruthy();
    expect(
      screen.queryByRole("article", { name: /NGO band programme on/ })
    ).toBeNull();
    fireEvent.change(screen.getByLabelText("Show"), { target: { value: "" } });
    expect(
      await screen.findByRole("article", { name: /NGO band programme on/ })
    ).toBeTruthy();
  });

  it("writes the time of each change on the hospital's own clock", async () => {
    stubNgoApi(base);
    renderWithClient(
      <ConsentsPanel patientId="p1" zone={FAR_ZONE} canRecord />
    );
    // 07:00Z is 12:00 in Karachi but 21:00 in Kiritimati.
    const row = await screen.findByRole("article", {
      name: "Family alerts on Tue 8 Dec, 21:00",
    });
    expect(
      within(row).getByText(
        "Recorded by Sana Malik (Nurse) · Tue 8 Dec, 21:00 · wording 2026-12-04"
      )
    ).toBeTruthy();
  });

  it("says why the history could not be read", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/consents/history/`]: {
        status: 404,
        body: { detail: "History not found." },
      },
    });
    panel();
    expect(await screen.findByText("History not found.")).toBeTruthy();
  });

  it("says so when nothing was recorded", async () => {
    stubNgoApi({ ...base, [`GET ${P}/consents/history/`]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No answers yet")).toBeTruthy();
  });
});

describe("her emergency contacts", () => {
  const panel = (canEdit = true) =>
    renderWithClient(<ContactsPanel patientId="p1" canEdit={canEdit} />);
  const fill = (label: RegExp, value: string) =>
    fireEvent.change(dialog().getByLabelText(label), { target: { value } });
  const save = () =>
    fireEvent.click(dialog().getByRole("button", { name: "Save the contact" }));

  it("lists them with the first person to call marked", async () => {
    stubNgoApi(base);
    panel();
    const first = await screen.findByRole("article", {
      name: "Contact Amna Bibi",
    });
    expect(within(first).getByText("First to call")).toBeTruthy();
    expect(
      within(first).getByText("Sister · 03007654399 · amna@example.com")
    ).toBeTruthy();
    const second = screen.getByRole("article", { name: "Contact Imran Khan" });
    expect(within(second).queryByText("First to call")).toBeNull();
    expect(within(second).getByText("Husband · 03001112223")).toBeTruthy();
  });

  it("says nothing about a limit while there is room for more", async () => {
    stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    expect(screen.queryByText(/the most a record can hold/)).toBeNull();
  });

  it("offers no changes to someone who may not make them", async () => {
    stubNgoApi(base);
    panel(false);
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    for (const name of [
      "Add a contact",
      "Change",
      "Remove",
      "Make first to call",
    ])
      expect(screen.queryByRole("button", { name })).toBeNull();
  });

  it("says why a contact could not be made the first person to call", async () => {
    stubNgoApi({
      ...base,
      [`PATCH ${P}/emergency-contacts/c2/`]: {
        status: 400,
        body: { detail: "That contact cannot be first.", code: "invalid" },
      },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Imran Khan",
    });
    fireEvent.click(
      within(row).getByRole("button", { name: "Make first to call" })
    );
    expect((await screen.findByRole("alert")).textContent).toBe(
      "That contact cannot be first."
    );
  });

  it("makes another contact the first person to call", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`PATCH ${P}/emergency-contacts/c2/`]: {
        body: { ...HUSBAND, is_primary: true },
      },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Imran Khan",
    });
    fireEvent.click(
      within(row).getByRole("button", { name: "Make first to call" })
    );
    expect((await screen.findByRole("status")).textContent).toBe(
      "Imran Khan is now the first person to call."
    );
    expect(posts(calls, "PATCH")[0].body).toEqual({ is_primary: true });
    expect(
      within(
        screen.getByRole("article", { name: "Contact Amna Bibi" })
      ).queryByRole("button", { name: "Make first to call" })
    ).toBeNull();
  });

  it("names the dialog for what it does: adding a new contact, changing an old one", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Amna Bibi",
    });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    expect(screen.getByRole("dialog", { name: "Add a contact" })).toBeTruthy();
    fireEvent.click(dialog().getByRole("button", { name: "Cancel" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(within(row).getByRole("button", { name: "Change" }));
    expect(
      screen.getByRole("dialog", { name: "Change a contact" })
    ).toBeTruthy();
  });

  it("asks for an email address in the form of one, and marks each field that has a problem", async () => {
    stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    expect((dialog().getByLabelText(/^Email/) as HTMLInputElement).type).toBe(
      "email"
    );
    fill(/^Relation/, "Aunt");
    fill(/^Phone number/, "03001234567");
    save();
    await dialog().findByText("Name is required.");
    expect(dialog().getByLabelText(/^Name/).getAttribute("aria-invalid")).toBe(
      "true"
    );
    expect(
      dialog()
        .getByLabelText(/^Relation/)
        .getAttribute("aria-invalid")
    ).toBe("false");
  });

  it("asks for the name, relation and phone before adding", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    save();
    expect(await dialog().findByText("Name is required.")).toBeTruthy();
    expect(dialog().getByText("Relation is required.")).toBeTruthy();
    expect(dialog().getByText("Phone number is required.")).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
  });

  it("adds a contact with what was typed, keeping digits out of names and letters out of phones", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${P}/emergency-contacts/`]: {
        status: 201,
        body: { ...HUSBAND, id: "c3" },
      },
    });
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    fill(/^Name/, "Zara 2Ali");
    fill(/^Relation/, "Aunt");
    fill(/^Phone number/, "0300-abc1234567");
    fill(/^Email/, " zara@example.com ");
    save();
    expect((await screen.findByRole("status")).textContent).toBe(
      "The contact was added."
    );
    expect(posts(calls)[0].body).toEqual({
      name: "Zara Ali",
      relation: "Aunt",
      phone: "0300-1234567",
      email: "zara@example.com",
    });
  });

  it("says why a changed contact could not be saved", async () => {
    stubNgoApi({
      ...base,
      [`PATCH ${P}/emergency-contacts/c1/`]: {
        status: 400,
        body: { detail: "That phone number is already used.", code: "invalid" },
      },
    });
    panel();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Contact Amna Bibi" })
      ).getByRole("button", { name: "Change" })
    );
    fill(/^Phone number/, "03009998887");
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "That phone number is already used."
    );
  });

  it("drops an earlier refusal when the form is sent again", async () => {
    stubNgoApi({
      ...base,
      [`PATCH ${P}/emergency-contacts/c1/`]: {
        status: 400,
        body: { detail: "That phone number is already used.", code: "invalid" },
      },
    });
    panel();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Contact Amna Bibi" })
      ).getByRole("button", { name: "Change" })
    );
    fill(/^Phone number/, "03009998887");
    save();
    await dialog().findByRole("alert");
    fill(/^Name/, "");
    save();
    await dialog().findByText("Name is required.");
    expect(dialog().queryByRole("alert")).toBeNull();
  });

  it("holds the button while a contact is being saved", async () => {
    stubNgoApi(base);
    holdWrites();
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    fill(/^Name/, "Zara Ali");
    fill(/^Relation/, "Aunt");
    fill(/^Phone number/, "03001234567");
    save();
    const saving = (await dialog().findByRole("button", {
      name: "Saving…",
    })) as HTMLButtonElement;
    expect(saving.disabled).toBe(true);
  });

  it("sends only what changed when a contact is edited, and nothing when it was not", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`PATCH ${P}/emergency-contacts/c1/`]: { body: SISTER },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Amna Bibi",
    });
    fireEvent.click(within(row).getByRole("button", { name: "Change" }));
    save();
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls, "PATCH")).toHaveLength(0);
    fireEvent.click(
      within(
        screen.getByRole("article", { name: "Contact Amna Bibi" })
      ).getByRole("button", { name: "Change" })
    );
    fill(/^Phone number/, "03009998887");
    save();
    expect((await screen.findByRole("status")).textContent).toBe(
      "The contact was saved."
    );
    expect(posts(calls, "PATCH")[0].body).toEqual({ phone: "03009998887" });
  });

  it("does not let the first person to call give the mark up, and says how to change it", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Amna Bibi",
    });
    fireEvent.click(within(row).getByRole("button", { name: "Change" }));
    expect(
      (dialog().getByLabelText("The first person to call") as HTMLInputElement)
        .disabled
    ).toBe(true);
    expect(
      dialog().getByText(/mark another contact as the first person to call/)
    ).toBeTruthy();
  });

  it("lets a new contact take the mark when she already has others", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`POST ${P}/emergency-contacts/`]: { status: 201, body: HUSBAND },
    });
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    fill(/^Name/, "Zara Ali");
    fill(/^Relation/, "Aunt");
    fill(/^Phone number/, "03001234567");
    fireEvent.click(dialog().getByLabelText("The first person to call"));
    save();
    await screen.findByRole("status");
    expect(posts(calls)[0].body).toMatchObject({ is_primary: true });
  });

  it("makes her first contact the first person to call without a choice", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/emergency-contacts/`]: { body: { count: 0, results: [] } },
    });
    panel();
    expect(await screen.findByText("No emergency contacts")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    const box = dialog().getByLabelText(
      "The first person to call"
    ) as HTMLInputElement;
    expect(box.disabled).toBe(true);
  });

  it("removes a contact after asking, and says it was removed", async () => {
    const { calls } = stubNgoApi({
      ...base,
      [`DELETE ${P}/emergency-contacts/c2/`]: { status: 204 },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Imran Khan",
    });
    fireEvent.click(within(row).getByRole("button", { name: "Remove" }));
    expect(posts(calls, "DELETE")).toHaveLength(0);
    fireEvent.click(
      dialog().getByRole("button", { name: "Remove the contact" })
    );
    expect((await screen.findByRole("status")).textContent).toBe(
      "The contact was removed."
    );
    expect(posts(calls, "DELETE")).toHaveLength(1);
  });

  it("says the next contact takes over only when the first one is being removed", async () => {
    stubNgoApi(base);
    panel();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Contact Imran Khan" })
      ).getByRole("button", { name: "Remove" })
    );
    expect(
      dialog().queryByText(/The next contact becomes the first person to call/)
    ).toBeNull();
    fireEvent.click(dialog().getByRole("button", { name: "Keep the contact" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(
      within(
        screen.getByRole("article", { name: "Contact Amna Bibi" })
      ).getByRole("button", { name: "Remove" })
    );
    expect(
      dialog().getByText(/The next contact becomes the first person to call/)
    ).toBeTruthy();
  });

  it("holds the button while a contact is being removed", async () => {
    stubNgoApi(base);
    holdWrites();
    panel();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Contact Imran Khan" })
      ).getByRole("button", { name: "Remove" })
    );
    fireEvent.click(
      dialog().getByRole("button", { name: "Remove the contact" })
    );
    const removing = (await dialog().findByRole("button", {
      name: "Removing…",
    })) as HTMLButtonElement;
    expect(removing.disabled).toBe(true);
  });

  it("keeps the contact when she changes her mind", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Imran Khan",
    });
    fireEvent.click(within(row).getByRole("button", { name: "Remove" }));
    fireEvent.click(dialog().getByRole("button", { name: "Keep the contact" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls, "DELETE")).toHaveLength(0);
  });

  it("does not offer to remove her last contact", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/emergency-contacts/`]: {
        body: { count: 1, results: [SISTER] },
      },
    });
    panel();
    const row = await screen.findByRole("article", {
      name: "Contact Amna Bibi",
    });
    expect(within(row).queryByRole("button", { name: "Remove" })).toBeNull();
  });

  it("stops at five contacts and says why", async () => {
    const five = Array.from({ length: 5 }, (_, i) => ({
      ...HUSBAND,
      id: `c${i}`,
      name: `Person ${String.fromCharCode(65 + i)}`,
      is_primary: i === 0,
    }));
    stubNgoApi({
      ...base,
      [`GET ${P}/emergency-contacts/`]: { body: { count: 5, results: five } },
    });
    panel();
    await screen.findByRole("article", { name: "Contact Person A" });
    expect(
      (
        screen.getByRole("button", {
          name: "Add a contact",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(screen.getByText(/the most a record can hold/)).toBeTruthy();
  });

  it("shows the server's sentence when it refuses a contact", async () => {
    stubNgoApi({
      ...base,
      [`POST ${P}/emergency-contacts/`]: {
        status: 400,
        body: {
          detail: "A patient can have at most 5 contacts.",
          code: "too_many",
        },
      },
    });
    panel();
    await screen.findByRole("article", { name: "Contact Amna Bibi" });
    fireEvent.click(screen.getByRole("button", { name: "Add a contact" }));
    fill(/^Name/, "Zara Ali");
    fill(/^Relation/, "Aunt");
    fill(/^Phone number/, "03001234567");
    save();
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "A patient can have at most 5 contacts."
    );
  });

  it("shows the server's sentence when a contact cannot be removed", async () => {
    stubNgoApi({
      ...base,
      [`DELETE ${P}/emergency-contacts/c2/`]: {
        status: 400,
        body: {
          detail: "A patient must keep at least one emergency contact.",
          code: "last_contact",
        },
      },
    });
    panel();
    fireEvent.click(
      within(
        await screen.findByRole("article", { name: "Contact Imran Khan" })
      ).getByRole("button", { name: "Remove" })
    );
    fireEvent.click(
      dialog().getByRole("button", { name: "Remove the contact" })
    );
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "A patient must keep at least one emergency contact."
    );
  });

  it("says so when there are none", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/emergency-contacts/`]: { body: { count: 0, results: [] } },
    });
    panel();
    expect(await screen.findByText("No emergency contacts")).toBeTruthy();
  });
});

describe("deactivating and reactivating her", () => {
  const deactivate = () =>
    renderWithClient(
      <DeactivateButton patientId="p1" name="Rukhsana Kausar" />
    );

  it("shows no dialog until it is asked for, and names the patient in it", () => {
    stubNgoApi({});
    deactivate();
    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    expect(dialog().getByText("Rukhsana Kausar")).toBeTruthy();
  });

  it("limits the reason to 500 characters and sends nothing when it is longer", async () => {
    const { calls } = stubNgoApi({ [`POST ${P}/deactivate/`]: { body: {} } });
    deactivate();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    const reason = dialog().getByLabelText("Reason") as HTMLTextAreaElement;
    expect(reason.maxLength).toBe(500);
    fireEvent.change(reason, { target: { value: "a".repeat(501) } });
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "The reason is at most 500 characters."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("holds the button while she is being deactivated", async () => {
    stubNgoApi({});
    holdWrites();
    deactivate();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    const working = (await dialog().findByRole("button", {
      name: "Deactivating…",
    })) as HTMLButtonElement;
    expect(working.disabled).toBe(true);
  });

  it("starts the next time with an empty reason and no old refusal", async () => {
    stubNgoApi({
      [`POST ${P}/deactivate/`]: {
        status: 403,
        body: {
          detail: "Only a hospital admin or care manager can do this.",
          code: "permission_denied",
        },
      },
    });
    deactivate();
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: "Moved away" },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    await dialog().findByRole("alert");
    fireEvent.click(dialog().getByRole("button", { name: "Keep her active" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    expect(
      (dialog().getByLabelText("Reason") as HTMLTextAreaElement).value
    ).toBe("");
    expect(dialog().queryByRole("alert")).toBeNull();
  });

  it("asks first, says nothing is deleted, and sends the reason", async () => {
    const { calls } = stubNgoApi({ [`POST ${P}/deactivate/`]: { body: {} } });
    renderWithClient(
      <DeactivateButton patientId="p1" name="Rukhsana Kausar" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    expect(dialog().getByText(/Nothing is deleted/)).toBeTruthy();
    expect(posts(calls)).toHaveLength(0);
    fireEvent.change(dialog().getByLabelText("Reason"), {
      target: { value: "  Moved out of the area  " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls)[0].pathname).toBe(`${P}/deactivate/`);
    expect(posts(calls)[0].body).toEqual({ reason: "Moved out of the area" });
  });

  it("sends no reason when none was given", async () => {
    const { calls } = stubNgoApi({ [`POST ${P}/deactivate/`]: { body: {} } });
    renderWithClient(
      <DeactivateButton patientId="p1" name="Rukhsana Kausar" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({});
  });

  it("keeps her active when the dialog is dismissed", async () => {
    const { calls } = stubNgoApi({});
    renderWithClient(
      <DeactivateButton patientId="p1" name="Rukhsana Kausar" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    fireEvent.click(dialog().getByRole("button", { name: "Keep her active" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(posts(calls)).toHaveLength(0);
  });

  it("shows the server's sentence when it refuses", async () => {
    stubNgoApi({
      [`POST ${P}/deactivate/`]: {
        status: 403,
        body: {
          detail: "Only a hospital admin or care manager can do this.",
          code: "permission_denied",
        },
      },
    });
    renderWithClient(
      <DeactivateButton patientId="p1" name="Rukhsana Kausar" />
    );
    fireEvent.click(screen.getByRole("button", { name: "Deactivate" }));
    fireEvent.click(dialog().getByRole("button", { name: "Deactivate her" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Only a hospital admin or care manager can do this."
    );
  });

  it("says that her record is kept, never that it is removed", () => {
    stubNgoApi({});
    renderWithClient(<InactiveNotice patientId="p1" canManage={false} />);
    expect(
      screen.getByText(
        /her record, readings, notes and consent history are all kept/
      )
    ).toBeTruthy();
    expect(screen.queryByText(/removed/)).toBeNull();
  });

  it("holds the button while she is being reactivated", async () => {
    stubNgoApi({});
    holdWrites();
    renderWithClient(<InactiveNotice patientId="p1" canManage />);
    fireEvent.click(screen.getByRole("button", { name: "Reactivate her" }));
    const working = (await screen.findByRole("button", {
      name: "Reactivating…",
    })) as HTMLButtonElement;
    expect(working.disabled).toBe(true);
  });

  it("drops an earlier refusal when she is reactivated again", async () => {
    stubNgoApi({
      [`POST ${P}/reactivate/`]: {
        status: 403,
        body: {
          detail: "Only a hospital admin can do this.",
          code: "permission_denied",
        },
      },
    });
    renderWithClient(<InactiveNotice patientId="p1" canManage />);
    fireEvent.click(screen.getByRole("button", { name: "Reactivate her" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Only a hospital admin can do this."
    );
    // The second try stays on its way, so nothing is left of the first answer.
    const real = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) =>
        init?.method === "POST"
          ? new Promise<Response>(() => undefined)
          : real(url, init)
      )
    );
    fireEvent.click(screen.getByRole("button", { name: "Reactivate her" }));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("tells every staff member she is deactivated, and lets the right ones bring her back", async () => {
    const { calls } = stubNgoApi({ [`POST ${P}/reactivate/`]: { body: {} } });
    renderWithClient(<InactiveNotice patientId="p1" canManage />);
    expect(screen.getByText(/has been deactivated/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reactivate her" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${P}/reactivate/`);
    expect(posts(calls)[0].body).toEqual({});
  });

  it("offers no way back to someone who may not use it", () => {
    stubNgoApi({});
    renderWithClient(<InactiveNotice patientId="p1" canManage={false} />);
    expect(screen.getByText(/has been deactivated/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Reactivate her" })).toBeNull();
  });

  it("shows the server's sentence when she cannot be reactivated", async () => {
    stubNgoApi({
      [`POST ${P}/reactivate/`]: {
        status: 403,
        body: { detail: "Not allowed.", code: "permission_denied" },
      },
    });
    renderWithClient(<InactiveNotice patientId="p1" canManage />);
    fireEvent.click(screen.getByRole("button", { name: "Reactivate her" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Not allowed.");
  });
});
