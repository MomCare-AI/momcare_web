import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  BARE_PLAN,
  CHANGED,
  FEATURE_OFF,
  MOVEMENT_REDUCED,
  MOVEMENT_REDUCED_NO_ALERT,
  MOVEMENT_USUAL,
  NO_PLAN,
  PLAN,
  PREGNANCY,
  REVIEWED,
  SESSION,
  SESSION_ONE,
  SESSION_PRETERM,
  ZONE,
} from "../testing/companion";
import { CompanionPanel } from "./CompanionPanel";

resetNgoTestState();

const P = `/api/pregnancies/${PREGNANCY}`;
const base = {
  [`GET ${P}/birth-plan/`]: { body: PLAN },
  [`GET ${P}/fetal-movements/`]: {
    body: page([MOVEMENT_USUAL, MOVEMENT_REDUCED]),
  },
  [`GET ${P}/contraction-sessions/`]: {
    body: page([SESSION, SESSION_PRETERM]),
  },
};

const view = (canReview = true) =>
  renderWithClient(
    <CompanionPanel pregnancyId={PREGNANCY} zone={ZONE} canReview={canReview} />
  );
const dialog = () => within(screen.getByRole("dialog"));
const part = (name: string) =>
  fireEvent.click(screen.getByRole("tab", { name }));
const posts = (calls: { method: string; pathname: string; body: unknown }[]) =>
  calls.filter((c) => c.method === "POST");

describe("the panel", () => {
  it("opens on the birth plan and asks only for what it shows", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    expect(
      screen
        .getByRole("tab", { name: "Birth plan" })
        .getAttribute("aria-selected")
    ).toBe("true");
    expect(calls.map((c) => c.pathname)).toEqual([`${P}/birth-plan/`]);
  });

  it("moves between the three parts, asking for each only when it is opened", async () => {
    const { calls } = stubNgoApi(base);
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    part("Baby movements");
    expect(
      await screen.findByRole("heading", { name: "Baby movements" })
    ).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "Birth plan" })).toBeNull();
    part("Contractions");
    expect(
      await screen.findByRole("heading", { name: "Contractions" })
    ).toBeTruthy();
    expect(
      screen
        .getByRole("tab", { name: "Contractions" })
        .getAttribute("aria-selected")
    ).toBe("true");
    expect(
      screen
        .getByRole("tab", { name: "Birth plan" })
        .getAttribute("aria-selected")
    ).toBe("false");
    expect(calls.map((c) => c.pathname)).toEqual([
      `${P}/birth-plan/`,
      `${P}/fetal-movements/`,
      `${P}/contraction-sessions/`,
    ]);
  });
});

describe("the birth plan", () => {
  it("shows what she wrote, in her words and the server's labels", async () => {
    stubNgoApi(base);
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    const text = document.body.textContent ?? "";
    for (const expected of [
      "A hospital on MomCare, City General Hospital",
      "Midwife, Rukhsana",
      "Own vehicle, Imran, 0300 1112223",
      "Partly",
      "Her mother, 0300 9998887",
      "Bilal, 0300 5556667",
      "She read them Sat 5 Dec, 10:00.",
      "Imran, Husband, 0300 1112223",
      "A neighbour will mind the older children.",
      "She last changed it Sun 6 Dec, 12:00.",
    ]) {
      expect(text).toContain(expected);
    }
    // What is ready and what is still to get, each thing on its own.
    const ready = within(screen.getByRole("list", { name: "Ready" }))
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(ready).toEqual([
      "Her pregnancy record or antenatal card",
      "Her identity card",
    ]);
    expect(
      within(screen.getByRole("list", { name: "Still to get" })).getByText(
        "Clean cloths to dry and wrap the baby"
      )
    ).toBeTruthy();
  });

  it("says the server's note about the blood donor, and only when she named one", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: PLAN } });
    const first = view();
    expect(
      await screen.findByText(
        "Blood group compatibility is not checked by MomCare."
      )
    ).toBeTruthy();
    first.unmount();
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        body: { ...PLAN, blood_donor_name: "", blood_donor_phone: "" },
      },
    });
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    expect(
      screen.queryByText("Blood group compatibility is not checked by MomCare.")
    ).toBeNull();
  });

  it("says the ambulance sentence for yes, no and not known", async () => {
    for (const [cover, expected] of [
      [true, "An ambulance from a verified NGO covers her area."],
      [false, "No verified NGO ambulance is known to cover her area."],
      [null, "Not known: her area is not on file."],
    ] as const) {
      stubNgoApi({
        ...base,
        [`GET ${P}/birth-plan/`]: { body: { ...PLAN, ambulance_cover: cover } },
      });
      const v = view();
      expect(await screen.findByText(expected)).toBeTruthy();
      v.unmount();
    }
  });

  it("says plainly what she left empty, and never invents an answer", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: BARE_PLAN } });
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    expect(screen.getAllByText("Not decided yet")).toHaveLength(3);
    expect(screen.getByText("Not said")).toBeTruthy();
    expect(screen.getAllByText("Not given")).toHaveLength(2);
    expect(
      screen.getByText("She has not said she has read them.")
    ).toBeTruthy();
    expect(screen.getByText("Nothing marked ready yet.")).toBeTruthy();
    expect(
      screen.getByText("She has not chosen any for the plan.")
    ).toBeTruthy();
    expect(
      screen.getByText("She has not changed it since she first saved it.")
    ).toBeTruthy();
    expect(screen.queryByText(/Anything else she wrote/)).toBeNull();
    expect(screen.queryByText(/Based on:/)).toBeNull();
  });

  it("says everything on the list is ready when nothing is missing", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: { body: { ...PLAN, items_missing: [] } },
    });
    view();
    expect(
      await screen.findByText("Everything on the list is ready.")
    ).toBeTruthy();
  });

  it("names the sources the server gave", async () => {
    stubNgoApi(base);
    view();
    expect(
      await screen.findByText(
        "Based on: JHPIEGO Birth Preparedness and Complication Readiness (2001, revised 2004); WHO PCPNC 3rd ed. (2015), C14."
      )
    ).toBeTruthy();
  });

  it("says no plan has been written, as an answer and not as an error", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: NO_PLAN });
    view();
    expect(await screen.findByText("No birth plan yet")).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Mark as reviewed" })
    ).toBeNull();
  });

  it("shows any other 404 as a failure, not as 'no plan'", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        status: 404,
        body: { detail: "Pregnancy not found." },
      },
    });
    view();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Pregnancy not found."
    );
    expect(screen.queryByText("No birth plan yet")).toBeNull();
  });

  it("says it is switched off, in its own words", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: FEATURE_OFF });
    view();
    expect(
      await screen.findByText("Birth plans are switched off")
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows another failure as it is", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    view();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The server could not answer."
    );
  });
});

describe("the review state", () => {
  it("says a new plan has not been reviewed and offers the first review", async () => {
    stubNgoApi(base);
    view();
    expect(await screen.findByText("Not reviewed yet.")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Mark as reviewed" })
    ).toBeTruthy();
    expect(
      screen.queryByText("She changed her plan after the last review.")
    ).toBeNull();
  });

  it("says who reviewed it and when, with their note, and offers another review", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: REVIEWED } });
    view();
    expect(
      await screen.findByText("Reviewed Mon 7 Dec, 11:00 by Dr Sana Malik.")
    ).toBeTruthy();
    expect(
      screen.getByText("Review note: Discussed the transport at her visit.")
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Review again" })).toBeTruthy();
    expect(
      screen.queryByText("She changed her plan after the last review.")
    ).toBeNull();
  });

  it("says when she has changed the plan since it was reviewed", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: CHANGED } });
    view();
    expect(
      await screen.findByText("She changed her plan after the last review.")
    ).toBeTruthy();
    expect(
      screen.getByText("Reviewed Mon 7 Dec, 11:00 by Dr Sana Malik.")
    ).toBeTruthy();
  });

  it("offers a review to a clinician only, and shows the state to everyone", async () => {
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: REVIEWED } });
    view(false);
    expect(
      await screen.findByText("Reviewed Mon 7 Dec, 11:00 by Dr Sana Malik.")
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Review again" })).toBeNull();
    expect(
      screen.queryByRole("button", { name: "Mark as reviewed" })
    ).toBeNull();
  });
});

describe("reviewing the plan", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${P}/birth-plan/review/`]: { body: REVIEWED },
      ...over,
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as reviewed" })
    );
    await dialog().findByLabelText(/^Note/);
    return stub;
  };

  it("says what a review is and is not", async () => {
    await open();
    expect(
      dialog().getByText(
        "This records that you have read her plan. It does not change it, and she is not sent anything."
      )
    ).toBeTruthy();
  });

  it("sends an empty review when there is no note", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Mark as reviewed" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].pathname).toBe(`${P}/birth-plan/review/`);
    expect(posts(calls)[0].body).toEqual({});
  });

  it("sends the note trimmed, then shows the plan as reviewed with a notice", async () => {
    const { calls } = await open();
    fireEvent.change(dialog().getByLabelText(/^Note/), {
      target: { value: "  Discussed the transport at her visit.  " },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Mark as reviewed" }));
    await waitFor(() => expect(posts(calls)).toHaveLength(1));
    expect(posts(calls)[0].body).toEqual({
      note: "Discussed the transport at her visit.",
    });
    expect(
      await screen.findByText("The plan is marked as reviewed.")
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    // The card now shows the answer the server sent, without another request for the plan.
    expect(
      screen.getByText("Reviewed Mon 7 Dec, 11:00 by Dr Sana Malik.")
    ).toBeTruthy();
    expect(screen.getByRole("button", { name: "Review again" })).toBeTruthy();
    expect(
      calls.filter(
        (c) => c.method === "GET" && c.pathname === `${P}/birth-plan/`
      )
    ).toHaveLength(1);
  });

  it("refuses a note over the limit before sending anything", async () => {
    const { calls } = await open();
    fireEvent.change(dialog().getByLabelText(/^Note/), {
      target: { value: "x".repeat(1001) },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Mark as reviewed" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "The note must be 1000 characters or fewer."
    );
    expect(posts(calls)).toHaveLength(0);
  });

  it("shows the server's sentence when it refuses, and keeps the note", async () => {
    await open({
      [`POST ${P}/birth-plan/review/`]: {
        status: 403,
        body: { detail: "Only clinicians can review a plan." },
      },
    });
    fireEvent.change(dialog().getByLabelText(/^Note/), {
      target: { value: "Read." },
    });
    fireEvent.click(dialog().getByRole("button", { name: "Mark as reviewed" }));
    expect((await dialog().findByRole("alert")).textContent).toBe(
      "Only clinicians can review a plan."
    );
    expect(
      (dialog().getByLabelText(/^Note/) as HTMLTextAreaElement).value
    ).toBe("Read.");
  });

  it("holds the button while the review is on its way", async () => {
    await open();
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => undefined))
    );
    fireEvent.click(dialog().getByRole("button", { name: "Mark as reviewed" }));
    const busy = await dialog().findByRole("button", { name: "Saving…" });
    expect((busy as HTMLButtonElement).disabled).toBe(true);
  });

  it("can be given up without sending anything", async () => {
    const { calls } = await open();
    fireEvent.click(dialog().getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(posts(calls)).toHaveLength(0);
  });
});

describe("the baby movements", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({ ...base, ...over });
    view();
    part("Baby movements");
    await screen.findByRole("heading", { name: "Baby movements" });
    return stub;
  };

  it("shows each log with the time on the hospital's clock, the pattern, how long, her count and the gestation", async () => {
    await open();
    const usual = await screen.findByRole("article", {
      name: "Movement log on Mon 7 Dec, 12:00",
    });
    expect(within(usual).getByText("As usual").dataset.tone).toBe("ok");
    expect(within(usual).getByText("30w 2d")).toBeTruthy();
    expect(
      Array.from(within(usual).getAllByRole("listitem"), (li) => li.textContent)
    ).toEqual(["Watched for30 minutes", "Movements she counted10"]);
    expect(within(usual).queryByText(/Filed as a danger sign/)).toBeNull();
  });

  it("marks a reduced pattern as a concern, with her note and the danger sign it filed", async () => {
    await open();
    const reduced = await screen.findByRole("article", {
      name: "Movement log on Sun 6 Dec, 11:00",
    });
    expect(within(reduced).getByText("Less than usual").dataset.tone).toBe(
      "concern"
    );
    expect(
      within(reduced).getByText("Her note: Quieter since the morning.")
    ).toBeTruthy();
    expect(within(reduced).getByText(/Filed as a danger sign\./)).toBeTruthy();
    expect(
      within(reduced)
        .getByRole("link", { name: "Open the alerts" })
        .getAttribute("href")
    ).toBe("/dashboard/alerts");
  });

  it("offers no link when no alert is attached", async () => {
    await open({
      [`GET ${P}/fetal-movements/`]: {
        body: page([MOVEMENT_REDUCED_NO_ALERT]),
      },
    });
    const row = await screen.findByRole("article", {
      name: "Movement log on Sat 5 Dec, 11:00",
    });
    expect(within(row).getByText(/Filed as a danger sign\./)).toBeTruthy();
    expect(within(row).queryByRole("link")).toBeNull();
    expect(within(row).queryByText(/watched for/i)).toBeNull();
  });

  it("says there is no number to judge a log by", async () => {
    await open();
    expect(
      screen.getByText(/There is no number to judge a log by/)
    ).toBeTruthy();
  });

  it("says when there are none", async () => {
    await open({ [`GET ${P}/fetal-movements/`]: { body: page([]) } });
    expect(await screen.findByText("No movement logs")).toBeTruthy();
  });

  it("says it is switched off", async () => {
    await open({ [`GET ${P}/fetal-movements/`]: FEATURE_OFF });
    expect(
      await screen.findByText("The baby-movement log is switched off")
    ).toBeTruthy();
  });

  it("shows another failure as it is", async () => {
    await open({
      [`GET ${P}/fetal-movements/`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The server could not answer."
    );
  });

  it("pages through them", async () => {
    const { calls } = await open({
      [`GET ${P}/fetal-movements/`]: (c: { search: URLSearchParams }) =>
        c.search.get("page") === "2"
          ? {
              body: {
                ...page([MOVEMENT_REDUCED]),
                page: 2,
                count: 2,
                total_pages: 2,
              },
            }
          : { body: { ...page([MOVEMENT_USUAL]), count: 2, total_pages: 2 } },
    });
    await screen.findByRole("article", {
      name: "Movement log on Mon 7 Dec, 12:00",
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("article", {
        name: "Movement log on Sun 6 Dec, 11:00",
      })
    ).toBeTruthy();
    expect(
      calls
        .filter((c) => c.pathname === `${P}/fetal-movements/`)
        .map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });
});

describe("the contractions", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({ ...base, ...over });
    view();
    part("Contractions");
    await screen.findByRole("heading", { name: "Contractions" });
    return stub;
  };

  it("shows each session with its numbers only, on the hospital's clock", async () => {
    await open();
    const row = await screen.findByRole("article", {
      name: "Contraction session on Mon 7 Dec, 20:00",
    });
    expect(
      within(row).getByText(
        "3 contractions over 20 minutes, on average 1 min 2 s long, starting every 9 min 30 s."
      )
    ).toBeTruthy();
    expect(within(row).getByText("39w 0d")).toBeTruthy();
    expect(within(row).queryByText("Before 37 weeks")).toBeNull();
  });

  it("marks a session before 37 weeks, and shows her note", async () => {
    await open();
    const row = await screen.findByRole("article", {
      name: "Contraction session on Fri 4 Dec, 20:00",
    });
    expect(within(row).getByText("Before 37 weeks")).toBeTruthy();
    expect(
      within(row).getByText("Her note: Tightening, no pain.")
    ).toBeTruthy();
  });

  it("says the server's own line that the numbers draw no conclusion, once", async () => {
    await open();
    await screen.findByRole("article", {
      name: "Contraction session on Mon 7 Dec, 20:00",
    });
    expect(screen.getAllByText(SESSION.numbers_note)).toHaveLength(1);
  });

  it("says a single contraction without inventing an interval", async () => {
    await open({
      [`GET ${P}/contraction-sessions/`]: { body: page([SESSION_ONE]) },
    });
    expect(await screen.findByText("1 contraction, 45 s long.")).toBeTruthy();
  });

  it("says when there are none", async () => {
    await open({ [`GET ${P}/contraction-sessions/`]: { body: page([]) } });
    expect(await screen.findByText("No contraction sessions")).toBeTruthy();
  });

  it("says it is switched off", async () => {
    await open({ [`GET ${P}/contraction-sessions/`]: FEATURE_OFF });
    expect(
      await screen.findByText("The contraction timer is switched off")
    ).toBeTruthy();
  });

  it("shows another failure as it is", async () => {
    await open({
      [`GET ${P}/contraction-sessions/`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    expect((await screen.findByRole("alert")).textContent).toBe(
      "The server could not answer."
    );
  });

  it("pages through them", async () => {
    const { calls } = await open({
      [`GET ${P}/contraction-sessions/`]: (c: { search: URLSearchParams }) =>
        c.search.get("page") === "2"
          ? {
              body: {
                ...page([SESSION_PRETERM]),
                page: 2,
                count: 2,
                total_pages: 2,
              },
            }
          : { body: { ...page([SESSION]), count: 2, total_pages: 2 } },
    });
    await screen.findByRole("article", {
      name: "Contraction session on Mon 7 Dec, 20:00",
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("article", {
        name: "Contraction session on Fri 4 Dec, 20:00",
      })
    ).toBeTruthy();
    expect(
      calls
        .filter((c) => c.pathname === `${P}/contraction-sessions/`)
        .map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
  });
});

describe("on the hospital's clock, never the viewer's", () => {
  const AUCKLAND = "Pacific/Auckland"; // 13 hours ahead of UTC in December; this machine is not.
  const inAuckland = () =>
    renderWithClient(
      <CompanionPanel pregnancyId={PREGNANCY} zone={AUCKLAND} canReview />
    );

  it("gives when she last changed the plan, and when she read the danger signs", async () => {
    stubNgoApi(base);
    inAuckland();
    await screen.findByRole("heading", { name: "Birth plan" });
    const text = document.body.textContent ?? "";
    expect(text).toContain("She last changed it Sun 6 Dec, 20:00.");
    expect(text).toContain("She read them Sat 5 Dec, 18:00.");
  });

  it("gives each baby-movement log's time in its title as well as its label", async () => {
    stubNgoApi(base);
    inAuckland();
    await screen.findByRole("heading", { name: "Birth plan" });
    part("Baby movements");
    const row = await screen.findByRole("article", {
      name: "Movement log on Mon 7 Dec, 20:00",
    });
    expect(within(row).getByText("Mon 7 Dec, 20:00")).toBeTruthy();
  });
});

describe("the birth plan, more closely", () => {
  it("marks a plan nobody has reviewed as unremarkable, and a reviewed one as settled", async () => {
    stubNgoApi(base);
    const first = view();
    // No tone for a plan nobody has reviewed: grey, with the words beside it.
    expect(
      (await screen.findByText("Not reviewed yet.")).dataset.tone
    ).toBeUndefined();
    first.unmount();
    stubNgoApi({ ...base, [`GET ${P}/birth-plan/`]: { body: REVIEWED } });
    view();
    expect(
      (await screen.findByText(/^Reviewed Mon 7 Dec, 11:00/)).dataset.tone
    ).toBe("ok");
  });

  it("names the attendant by the server's label alone when she gave no name, even a blank one", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: { body: { ...PLAN, attendant_name: "   " } },
    });
    view();
    await screen.findByRole("heading", { name: "Birth plan" });
    expect(screen.getByText("Midwife")).toBeTruthy();
  });

  it("does not say she read the danger signs without saying when", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        body: { ...PLAN, danger_signs_read: true, danger_signs_read_at: null },
      },
    });
    view();
    expect(
      await screen.findByText("She has not said she has read them.")
    ).toBeTruthy();
  });

  it("lists what is still to get, each on its own", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        body: {
          ...PLAN,
          items_missing: [
            {
              code: "baby_cloths",
              label: "Clean cloths to dry and wrap the baby",
            },
            { code: "id_document", label: "Her identity card" },
          ],
        },
      },
    });
    view();
    const missing = await screen.findByRole("list", { name: "Still to get" });
    expect(
      within(missing)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["Clean cloths to dry and wrap the baby", "Her identity card"]);
  });

  it("treats only a 404 with the plan's own code as 'no plan yet'", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/birth-plan/`]: {
        status: 400,
        body: { detail: "Something else went wrong.", code: "no_birth_plan" },
      },
    });
    view();
    expect((await screen.findByRole("alert")).textContent).toBe(
      "Something else went wrong."
    );
    expect(screen.queryByText("No birth plan yet")).toBeNull();
  });

  it("limits the review note to what the server takes", async () => {
    stubNgoApi({
      ...base,
      [`POST ${P}/birth-plan/review/`]: { body: REVIEWED },
    });
    view();
    fireEvent.click(
      await screen.findByRole("button", { name: "Mark as reviewed" })
    );
    expect(
      ((await dialog().findByLabelText(/^Note/)) as HTMLTextAreaElement)
        .maxLength
    ).toBe(1000);
  });
});

describe("the contractions, more closely", () => {
  it("says the server's note about the numbers from the newest session", async () => {
    stubNgoApi({
      ...base,
      [`GET ${P}/contraction-sessions/`]: {
        body: page([
          SESSION,
          { ...SESSION_PRETERM, numbers_note: "An older session's note." },
        ]),
      },
    });
    view();
    part("Contractions");
    await screen.findByRole("article", {
      name: "Contraction session on Mon 7 Dec, 20:00",
    });
    expect(screen.getByText(SESSION.numbers_note)).toBeTruthy();
    expect(screen.queryByText("An older session's note.")).toBeNull();
  });
});
