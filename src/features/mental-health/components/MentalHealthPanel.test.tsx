import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { isoToZonedInput } from "@/shared/lib/zoned";

import {
  EPDS,
  EPDS_CALM,
  EPDS_POSITIVE,
  EPDS_SELF_HARM,
  INSTRUMENTS,
  LOCATION,
  PHQ9,
  PHQ_FOLLOWED,
  ZONE,
} from "../testing/mentalHealth";
import { MentalHealthPanel } from "./MentalHealthPanel";

resetNgoTestState();

const LIST = "/api/pregnancies/pg1/mental-health-screenings/";

const base = {
  [`GET ${LIST}`]: {
    body: page([EPDS_POSITIVE, EPDS_SELF_HARM, PHQ_FOLLOWED, EPDS_CALM]),
  },
  "GET /api/meta/screening-instruments/": { body: INSTRUMENTS },
  "GET /api/meta/screening-instruments/epds/": { body: EPDS },
  "GET /api/meta/screening-instruments/phq9/": { body: PHQ9 },
  "GET /api/locations/": { body: page([LOCATION]) },
};

const panel = (over: Partial<Parameters<typeof MentalHealthPanel>[0]> = {}) =>
  renderWithClient(
    <MentalHealthPanel
      pregnancyId="pg1"
      active
      locationName="Main Branch"
      hospitalZone="America/New_York"
      canRecord
      {...over}
    />
  );

const dialog = () => within(screen.getByRole("dialog"));
/** How a screening was asked, as its row lists it. */
const asked = (row: HTMLElement) =>
  within(within(row).getByRole("list", { name: "How it was asked" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);
const click = (name: string | RegExp) =>
  fireEvent.click(dialog().getByRole("button", { name }));
const alertText = async () => (await screen.findByRole("alert")).textContent;
const posted = (calls: { method: string; body: unknown }[]) =>
  calls.find((c) => c.method === "POST")?.body;
const at = (ms: number) =>
  isoToZonedInput(new Date(Date.now() + ms).toISOString(), ZONE);
const answer = (n: number, text: string) =>
  fireEvent.click(
    within(
      dialog().getByRole("group", { name: `Question ${n}` })
    ).getByLabelText(text)
  );
const typeIn = (label: string | RegExp, value: string) =>
  fireEvent.change(dialog().getByLabelText(label), { target: { value } });

describe("the screenings", () => {
  it("lists each screening on the branch's clock with its score against the line", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: "EPDS screening on Mon 7 Dec, 11:00",
    });
    expect(within(row).getByRole("heading", { name: "EPDS" })).toBeTruthy();
    expect(within(row).getByText("Mon 7 Dec, 11:00")).toBeTruthy();
    expect(asked(row)).toEqual([
      "Asked at a visit",
      "After the birth",
      "Dr Sana Malik",
    ]);
    expect(within(row).getByText("Score 14 of 30")).toBeTruthy();
    expect(
      within(row).getByText("At or above the follow-up line (13)")
    ).toBeTruthy();
  });

  it("shows her latest score large, and one questionnaire at a time on the chart", async () => {
    stubNgoApi(base);
    panel();
    const latest = await screen.findByRole("region", {
      name: "Her latest screening",
    });
    expect(latest.textContent).toContain("EPDS, Mon 7 Dec, 11:00");
    expect(latest.textContent).toContain("14of 30");
    expect(within(latest).getByText("Follow-up needed")).toBeTruthy();
    expect(
      screen.getByRole("img", { name: /^EPDS scores over time, out of 30/ })
    ).toBeTruthy();
    fireEvent.click(
      within(screen.getByRole("group", { name: "Questionnaire" })).getByRole(
        "button",
        { name: "PHQ-9" }
      )
    );
    expect(
      screen.getByRole("img", {
        name: "PHQ-9 scores over time, out of 27, with the follow-up line at 10",
      })
    ).toBeTruthy();
  });

  it("says whether a follow-up is needed, done or not needed", async () => {
    stubNgoApi(base);
    panel();
    expect(
      within(
        await screen.findByRole("article", {
          name: /EPDS screening on Mon 7 Dec/,
        })
      ).getByText("Follow-up needed")
    ).toBeTruthy();
    expect(
      within(
        await screen.findByRole("article", { name: /PHQ-9 screening/ })
      ).getByText("Followed up")
    ).toBeTruthy();
    expect(
      within(
        await screen.findByRole("article", {
          name: /EPDS screening on Fri 20 Nov/,
        })
      ).getByText("No follow-up needed")
    ).toBeTruthy();
  });

  it("shows the PHQ-9 severity band and says it was completed in her app", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", { name: /PHQ-9 screening/ });
    expect(asked(row)).toEqual([
      "Completed in her app",
      "During the pregnancy",
      "Dr Sana Malik",
    ]);
    expect(within(row).getByText("Score 12 of 27")).toBeTruthy();
    expect(
      within(row).getByText("At or above the follow-up line (10)")
    ).toBeTruthy();
    expect(within(row).getByText("Moderate")).toBeTruthy();
  });

  it("shows a score below the line as below it, and no band for the EPDS", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: /EPDS screening on Fri 20 Nov/,
    });
    expect(within(row).getByText("Score 4 of 30")).toBeTruthy();
    expect(within(row).getByText("Below the follow-up line (13)")).toBeTruthy();
    expect(within(row).queryByText(/Minimal|Mild|Moderate|Severe/)).toBeNull();
  });

  it("says a self-harm answer raised a High alert, and links to the alerts", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: /EPDS screening on Sun 6 Dec/,
    });
    expect(
      within(row).getByText(/A High alert was raised for her care team\./)
    ).toBeTruthy();
    expect(
      within(row)
        .getByRole("link", { name: "Open the alerts" })
        .getAttribute("href")
    ).toBe("/dashboard/alerts");
    const other = await screen.findByRole("article", {
      name: /EPDS screening on Mon 7 Dec/,
    });
    expect(within(other).queryByText(/High alert was raised/)).toBeNull();
  });

  it("lists her answers with what each was worth, and the one that is not scored", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", { name: /PHQ-9 screening/ });
    expect(
      within(row).getByText(/Little interest or pleasure in doing things:/)
    ).toBeTruthy();
    expect(within(row).getByText("Several days")).toBeTruthy();
    expect(within(row).getByText(/\(not scored\)/)).toBeTruthy();
    expect(within(row).getByText(PHQ9.threshold_note)).toBeTruthy();
  });

  it("shows what was done, who did it and when", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", { name: /PHQ-9 screening/ });
    expect(
      within(row).getByText(
        /Follow-up: She was referred\. Referred to the hospital psychologist\./
      )
    ).toBeTruthy();
    expect(
      within(row).getByText("Dr Sana Malik, Wed 2 Dec, 11:00")
    ).toBeTruthy();
  });

  it("says every score is a screening result and not a diagnosis", async () => {
    stubNgoApi(base);
    panel();
    const row = await screen.findByRole("article", {
      name: /EPDS screening on Mon 7 Dec/,
    });
    expect(
      within(row).getByText(
        /A screening result, not a diagnosis\. Not reviewed by an obstetrician or a psychiatrist\./
      )
    ).toBeTruthy();
  });

  it("says plainly when none has been recorded", async () => {
    stubNgoApi({ ...base, [`GET ${LIST}`]: { body: page([]) } });
    panel();
    expect(await screen.findByText("No screenings")).toBeTruthy();
  });

  it("tells a switched-off feature from a failure", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}`]: {
        status: 403,
        body: {
          detail: "This feature is switched off.",
          code: "feature_disabled",
        },
      },
    });
    panel();
    expect(
      await screen.findByText(
        /Mental health screening is switched off for this hospital/
      )
    ).toBeTruthy();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("shows a failure to load as an alert", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}`]: {
        status: 500,
        body: { detail: "The server could not answer." },
      },
    });
    panel();
    expect(await alertText()).toMatch(/server could not answer/);
  });

  it("pages", async () => {
    stubNgoApi({
      ...base,
      [`GET ${LIST}`]: (req) => ({
        body: {
          ...page([EPDS_POSITIVE]),
          count: 30,
          total_pages: 2,
          page: Number(req.search.get("page") ?? 1),
        },
      }),
    });
    const { calls } = stubNgoApi({
      ...base,
      [`GET ${LIST}`]: (req) => ({
        body: {
          ...page([EPDS_POSITIVE]),
          count: 30,
          total_pages: 2,
          page: Number(req.search.get("page") ?? 1),
        },
      }),
    });
    panel();
    await screen.findByRole("article", { name: /EPDS screening/ });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === LIST && c.search.get("page") === "2")
      ).toBe(true)
    );
  });
});

describe("who may record", () => {
  it("offers recording and follow-ups to a clinician while her care is open", async () => {
    stubNgoApi(base);
    panel();
    await screen.findByRole("article", { name: /EPDS screening on Mon 7 Dec/ });
    expect(
      screen.getByRole("button", { name: "Record a screening" })
    ).toBeTruthy();
    expect(
      screen.getAllByRole("button", { name: /follow-up/i }).length
    ).toBeGreaterThan(0);
  });

  it("offers neither to anyone else", async () => {
    stubNgoApi(base);
    panel({ canRecord: false });
    await screen.findByRole("article", { name: /EPDS screening on Mon 7 Dec/ });
    expect(
      screen.queryByRole("button", { name: "Record a screening" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /follow-up/i })).toBeNull();
  });

  it("offers no new screening once her care has ended, but still a follow-up", async () => {
    stubNgoApi(base);
    panel({ active: false });
    await screen.findByRole("article", { name: /EPDS screening on Mon 7 Dec/ });
    expect(
      screen.queryByRole("button", { name: "Record a screening" })
    ).toBeNull();
    expect(
      screen.getAllByRole("button", { name: /follow-up/i }).length
    ).toBeGreaterThan(0);
  });

  it("offers a follow-up only on a screening that needs one, and 'add' when one is recorded", async () => {
    stubNgoApi(base);
    panel();
    const needs = await screen.findByRole("article", {
      name: /EPDS screening on Mon 7 Dec/,
    });
    expect(
      within(needs).getByRole("button", { name: "Record the follow-up" })
    ).toBeTruthy();
    const done = await screen.findByRole("article", {
      name: /PHQ-9 screening/,
    });
    expect(
      within(done).getByRole("button", { name: "Add a follow-up" })
    ).toBeTruthy();
    const calm = await screen.findByRole("article", {
      name: /EPDS screening on Fri 20 Nov/,
    });
    expect(within(calm).queryByRole("button")).toBeNull();
  });
});

describe("recording a screening", () => {
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${LIST}`]: { status: 201, body: EPDS_POSITIVE },
      ...over,
    });
    panel();
    fireEvent.click(
      await screen.findByRole("button", { name: "Record a screening" })
    );
    await dialog().findByLabelText(/^Questionnaire/);
    await waitFor(() =>
      expect(dialog().getAllByRole("option").length).toBeGreaterThan(1)
    );
    return stub;
  };
  const chooseEpds = async () => {
    typeIn(/^Questionnaire/, "epds");
    await dialog().findByRole("group", { name: "Question 1" });
  };

  it("lists the questionnaires the server offers and shows no question until one is chosen", async () => {
    await open();
    expect(
      dialog().getByRole("option", {
        name: "EPDS: Edinburgh Postnatal Depression Scale",
      })
    ).toBeTruthy();
    expect(
      dialog().getByRole("option", {
        name: "PHQ-9: Patient Health Questionnaire-9",
      })
    ).toBeTruthy();
    expect(dialog().queryByRole("group", { name: "Question 1" })).toBeNull();
  });

  it("shows the instructions, every question with its options, and the licence notice", async () => {
    await open();
    await chooseEpds();
    expect(dialog().getByText(/IN THE PAST 7 DAYS/)).toBeTruthy();
    const q1 = dialog().getByRole("group", { name: "Question 1" });
    expect(within(q1).getAllByRole("radio")).toHaveLength(4);
    expect(within(q1).getByLabelText("As much as I always could")).toBeTruthy();
    expect(dialog().getByText(EPDS.notice)).toBeTruthy();
    expect(
      dialog().getByText(
        /English only in this phase\. A screening result, not a diagnosis\./
      )
    ).toBeTruthy();
  });

  it("shows no scores while the questions are asked", async () => {
    await open();
    await chooseEpds();
    // The subtitle says nothing is scored until saved; what must not appear is a score, a total or points.
    expect(dialog().queryByText(/score|total|points?|\d+ of \d+/i)).toBeNull();
  });

  it("makes each required question be answered, naming the first one missing", async () => {
    const { calls } = await open();
    await chooseEpds();
    click("Save the screening");
    expect(await alertText()).toBe("Answer question 1.");
    answer(1, "Not at all");
    click("Save the screening");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe("Answer question 2.")
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("needs a questionnaire first", async () => {
    await open();
    click("Save the screening");
    expect(await alertText()).toBe("Choose the questionnaire.");
  });

  it("sends the option indexes in question order, not the scores or the words", async () => {
    const { calls } = await open();
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "Yes, most of the time");
    answer(3, "Never");
    click("Save the screening");
    await screen.findByText(/EPDS saved: score 14 of 30/);
    const body = posted(calls) as {
      instrument: string;
      answers: number[];
      language: string;
      completed_at: string;
    };
    expect(body.instrument).toBe("epds");
    expect(body.answers).toEqual([3, 0, 3]);
    expect(body.language).toBe("en");
    expect(Math.abs(Date.parse(body.completed_at) - Date.now())).toBeLessThan(
      120_000
    );
  });

  it("sends the time as the clinician entered it, on the branch's clock", async () => {
    const { calls } = await open();
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "No, never");
    answer(3, "Never");
    const entered = at(-2 * 86_400_000);
    typeIn(/^When it was asked/, entered);
    click("Save the screening");
    await screen.findByText(/saved: score/);
    const sent = (posted(calls) as { completed_at: string }).completed_at;
    expect(isoToZonedInput(sent, ZONE)).toBe(entered);
  });

  it("leaves the PHQ-9's optional last question out when it was not asked, and sends it when it was", async () => {
    const { calls } = await open();
    typeIn(/^Questionnaire/, "phq9");
    await dialog().findByRole("group", { name: "Question 1" });
    expect(dialog().getByText("(optional)")).toBeTruthy();
    answer(1, "Several days");
    answer(2, "Not at all");
    answer(3, "Not at all");
    click("Save the screening");
    await screen.findByText(/saved: score/);
    expect((posted(calls) as { answers: number[] }).answers).toEqual([1, 0, 0]);
  });

  it("sends the optional answer after the required ones when it was given", async () => {
    const { calls } = await open();
    typeIn(/^Questionnaire/, "phq9");
    await dialog().findByRole("group", { name: "Question 1" });
    answer(1, "Several days");
    answer(2, "Not at all");
    answer(3, "Not at all");
    answer(4, "Very difficult");
    click("Save the screening");
    await screen.findByText(/saved: score/);
    expect((posted(calls) as { answers: number[] }).answers).toEqual([
      1, 0, 0, 2,
    ]);
  });

  it("clears the answers when another questionnaire is chosen", async () => {
    await open();
    await chooseEpds();
    answer(1, "Not at all");
    typeIn(/^Questionnaire/, "phq9");
    await dialog().findByRole("group", { name: "Question 1" });
    expect(
      dialog()
        .getAllByRole("radio")
        .filter((r) => (r as HTMLInputElement).checked)
    ).toHaveLength(0);
    typeIn(/^Questionnaire/, "epds");
    await dialog().findByLabelText("As much as I always could");
    expect(
      (dialog().getByLabelText("Not at all") as HTMLInputElement).checked
    ).toBe(false);
  });

  it("refuses a time in the future and one more than 30 days back", async () => {
    const { calls } = await open();
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "No, never");
    answer(3, "Never");
    typeIn(/^When it was asked/, at(3_600_000));
    click("Save the screening");
    expect(await alertText()).toBe(
      "The time it was asked cannot be in the future."
    );
    typeIn(/^When it was asked/, at(-31 * 86_400_000));
    click("Save the screening");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe(
        "A screening can be recorded up to 30 days after it was asked."
      )
    );
    typeIn(/^When it was asked/, "");
    click("Save the screening");
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toBe(
        "Say when it was asked."
      )
    );
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("says the score, the line and that it is not a diagnosis, once it is saved", async () => {
    await open();
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "Yes, most of the time");
    answer(3, "Never");
    click("Save the screening");
    expect(
      await screen.findByText(
        "EPDS saved: score 14 of 30. At or above the follow-up line (13). A screening result, not a diagnosis."
      )
    ).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("says at once when a self-harm answer raised an alert, with a way to it", async () => {
    await open({ [`POST ${LIST}`]: { status: 201, body: EPDS_SELF_HARM } });
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "No, never");
    answer(3, "Sometimes");
    click("Save the screening");
    const notice = await screen.findByText(
      /Her answer to the question about harming herself raised a High alert\./
    );
    expect(
      within(notice.closest("p") as HTMLElement).getByRole("link", {
        name: "Open the alerts",
      })
    ).toBeTruthy();
  });

  it("shows the server's one sentence when it refuses, and keeps the form", async () => {
    const sentence =
      "This pregnancy episode has ended; nothing can be added to it.";
    const { calls } = await open({
      [`POST ${LIST}`]: {
        status: 409,
        body: { detail: sentence, code: "pregnancy_not_active" },
      },
    });
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "No, never");
    answer(3, "Never");
    click("Save the screening");
    expect(await alertText()).toBe(sentence);
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(1);
  });

  it("shows a failure to load the questions", async () => {
    await open({
      "GET /api/meta/screening-instruments/epds/": {
        status: 500,
        body: { detail: "x" },
      },
    });
    typeIn(/^Questionnaire/, "epds");
    expect(
      await dialog().findByText("Could not load the questions.")
    ).toBeTruthy();
  });

  it("closes on Cancel and sends nothing", async () => {
    const { calls } = await open();
    click("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("refreshes the list after saving", async () => {
    const { calls } = await open();
    const count = () =>
      calls.filter((c) => c.method === "GET" && c.pathname === LIST).length;
    const before = count();
    await chooseEpds();
    answer(1, "Not at all");
    answer(2, "No, never");
    answer(3, "Never");
    click("Save the screening");
    await screen.findByText(/saved: score/);
    await waitFor(() => expect(count()).toBeGreaterThan(before));
  });
});

describe("recording a follow-up", () => {
  const FOLLOW = "/api/mental-health-screenings/s1/follow-ups/";
  const open = async (over: Record<string, unknown> = {}) => {
    const stub = stubNgoApi({
      ...base,
      [`POST ${FOLLOW}`]: { status: 201, body: PHQ_FOLLOWED },
      ...over,
    });
    panel();
    const row = await screen.findByRole("article", {
      name: /EPDS screening on Mon 7 Dec/,
    });
    fireEvent.click(
      within(row).getByRole("button", { name: "Record the follow-up" })
    );
    await dialog().findByLabelText(/^What was done/);
    return stub;
  };

  it("needs an outcome", async () => {
    const { calls } = await open();
    click("Save the follow-up");
    expect(await alertText()).toBe("Choose what was done.");
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });

  it("offers the five outcomes the server knows", async () => {
    await open();
    const values = dialog()
      .getAllByRole("option")
      .map((o) => (o as HTMLOptionElement).value)
      .filter(Boolean);
    expect(values).toEqual([
      "contacted",
      "referred",
      "already_in_care",
      "declined",
      "no_further_action",
    ]);
  });

  it("sends the outcome and a trimmed note", async () => {
    const { calls } = await open();
    typeIn(/^What was done/, "contacted");
    typeIn("Note", "  Called the same day.  ");
    click("Save the follow-up");
    await screen.findByText("The follow-up was recorded.");
    expect(posted(calls)).toEqual({
      outcome: "contacted",
      note: "Called the same day.",
    });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("leaves the note out when it is blank", async () => {
    const { calls } = await open();
    typeIn(/^What was done/, "no_further_action");
    typeIn("Note", "   ");
    click("Save the follow-up");
    await screen.findByText("The follow-up was recorded.");
    expect(posted(calls)).toEqual({ outcome: "no_further_action" });
  });

  it("shows the server's sentence when it refuses", async () => {
    await open({
      [`POST ${FOLLOW}`]: {
        status: 400,
        body: { detail: "Choose one of the listed outcomes.", code: "invalid" },
      },
    });
    typeIn(/^What was done/, "referred");
    click("Save the follow-up");
    expect(await alertText()).toBe("Choose one of the listed outcomes.");
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("closes on Cancel and sends nothing", async () => {
    const { calls } = await open();
    click("Cancel");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(calls.some((c) => c.method === "POST")).toBe(false);
  });
});
