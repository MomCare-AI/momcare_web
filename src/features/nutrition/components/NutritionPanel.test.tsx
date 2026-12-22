import { fireEvent, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  ALL_MEALS_DAY,
  EMPTY_LOG,
  LOG,
  PRECISE_DAY,
  STATUS_DAY,
  ZONE,
} from "../testing/nutrition";
import type { DayScore } from "../types";
import { NutritionPanel } from "./NutritionPanel";

resetNgoTestState();

const URL = "/api/pregnancies/pg1/nutrition-log/";
const base = { [`GET ${URL}`]: { body: LOG } };

const panel = () =>
  renderWithClient(<NutritionPanel pregnancyId="pg1" zone={ZONE} />);
const day = (name: string) => screen.findByRole("article", { name });
const logOf = (d: DayScore) => ({ ...LOG, days: [d], days_logged: 1 });
/** The summary figures, each as she would read it. */
const figures = async () =>
  within(await screen.findByRole("list", { name: "Her food log in figures" }))
    .getAllByRole("listitem")
    .map((li) => li.textContent);

describe("the summary", () => {
  it("says the range, how many days were logged and the average score", async () => {
    stubNgoApi(base);
    panel();
    expect(await figures()).toEqual([
      "Average score36out of 100",
      "Days logged2 of 3",
      "FromTue 1 Dec 2026",
      "ToMon 7 Dec 2026",
    ]);
  });

  it("says there is no score yet rather than showing zero", async () => {
    stubNgoApi({
      [`GET ${URL}`]: { body: { ...LOG, average_score: null, days_logged: 1 } },
    });
    panel();
    const [average, logged] = await figures();
    expect(average).toBe("Average scoreNo score yet");
    expect(logged).toBe("Days logged1 of 3");
  });

  it("says how far on she is and which conditions were counted, each with its evidence", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText(/Scored for 28w 3d \(third trimester\)\./)
    ).toBeTruthy();
    const list = screen.getByRole("list", { name: "Conditions counted" });
    const items = within(list)
      .getAllByRole("listitem")
      .map((li) => li.textContent);
    expect(items).toEqual([
      "Low haemoglobin (anaemia): latest haemoglobin below 11 g/dL (WHO 2024, by trimester)",
      "High blood pressure: latest blood pressure above 140/90 mmHg",
    ]);
  });

  it("shows no conditions list when she has none", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: EMPTY_LOG } });
    panel();
    await screen.findByText("Nothing logged");
    expect(
      screen.queryByRole("list", { name: "Conditions counted" })
    ).toBeNull();
    expect(screen.queryByText(/Counted with her conditions/)).toBeNull();
  });

  it("says the figures are estimates nobody has reviewed, and that you cannot change her log", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText(/not reviewed by a dietitian or an obstetrician/)
    ).toBeTruthy();
    expect(
      screen.getByText("What she logged in her app. You cannot change her log.")
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /add|edit|delete|save/i })
    ).toBeNull();
  });
});

describe("a day", () => {
  it("shows the score and what she ate, by meal, with the amounts and where each came from", async () => {
    stubNgoApi(base);
    panel();
    const d = await day("Mon 7 Dec 2026");
    expect(within(d).getByText("Score 72 out of 100")).toBeTruthy();
    const breakfast = within(d).getByRole("region", { name: "Breakfast" });
    expect(within(breakfast).getByText("Roti (chapati)")).toBeTruthy();
    expect(within(breakfast).getByText("2 × 1 roti (40 g)")).toBeTruthy();
    expect(within(breakfast).getByText("Picked from food search")).toBeTruthy();
    expect(
      within(breakfast).getByText(/Energy 240 kcal, Protein 7\.5 g/)
    ).toBeTruthy();
    expect(within(breakfast).getByText("Her note: With tea.")).toBeTruthy();
    const dinner = within(d).getByRole("region", { name: "Dinner" });
    expect(within(dinner).getByText("1 × 1 bowl")).toBeTruthy();
    expect(
      within(dinner).getByText("From a meal photo she confirmed")
    ).toBeTruthy();
    expect(within(d).queryByRole("region", { name: "Lunch" })).toBeNull();
  });

  it("puts the meals in the order of the day, whatever order they were logged in", async () => {
    stubNgoApi(base);
    panel();
    const d = await day("Mon 7 Dec 2026");
    const order = within(d)
      .getAllByRole("region")
      .map((r) => r.getAttribute("aria-label"));
    expect(order).toEqual(["Breakfast", "Dinner"]);
  });

  it("says nothing was logged for a day with no food, and gives no score", async () => {
    stubNgoApi(base);
    panel();
    const d = await day("Sun 6 Dec 2026");
    expect(within(d).getByText("Nothing logged")).toBeTruthy();
    expect(
      within(d).getByText("Nothing logged for this day, so there is no score.")
    ).toBeTruthy();
    expect(within(d).queryByText(/Score/)).toBeNull();
    expect(within(d).queryByRole("button", { name: /scored/ })).toBeNull();
  });

  it("says a food with no data has none, and that the day may be better than its score", async () => {
    stubNgoApi(base);
    panel();
    const d = await day("Sat 5 Dec 2026");
    expect(within(d).getByText("Aunt's sweet")).toBeTruthy();
    expect(within(d).getByText("No nutrient data for this food")).toBeTruthy();
    expect(within(d).getByText("Typed by her")).toBeTruthy();
    expect(
      within(d).getByText(/the real day may be better than this/)
    ).toBeTruthy();
    expect(within(d).getByText("Score 0 out of 100")).toBeTruthy();
  });

  it("calls a day with food but no score 'No score'", async () => {
    const noScore = { ...LOG, days: [{ ...LOG.days[0], score: null }] };
    stubNgoApi({ [`GET ${URL}`]: { body: noScore } });
    panel();
    const d = await day("Mon 7 Dec 2026");
    expect(within(d).getByText("No score")).toBeTruthy();
    expect(within(d).queryByText(/^Score \d+ out of 100$/)).toBeNull();
  });

  it("shows how each nutrient counted only when asked, and can hide it again", async () => {
    stubNgoApi(base);
    panel();
    const d = await day("Mon 7 Dec 2026");
    expect(within(d).queryByLabelText("Protein")).toBeNull();
    fireEvent.click(
      within(d).getByRole("button", { name: "Show how it was scored" })
    );
    const protein = within(d).getByLabelText("Protein");
    expect(within(protein).getByText("Below the target")).toBeTruthy();
    expect(within(protein).getByText("19.5 of 71 g")).toBeTruthy();
    const iron = within(d).getByLabelText("Iron");
    expect(within(iron).getByText("Reached")).toBeTruthy();
    expect(
      within(iron).getByText(
        "Counts double: her haemoglobin is below the anaemia line."
      )
    ).toBeTruthy();
    fireEvent.click(
      within(d).getByRole("button", { name: "Hide how it was scored" })
    );
    expect(within(d).queryByLabelText("Protein")).toBeNull();
  });

  it("never calls an unreached limit safe, and shows one that was passed", async () => {
    stubNgoApi(base);
    panel();
    fireEvent.click(
      within(await day("Mon 7 Dec 2026")).getByRole("button", {
        name: "Show how it was scored",
      })
    );
    const sodium = screen.getAllByLabelText("Sodium")[0];
    expect(within(sodium).getByText("Not over the limit")).toBeTruthy();
    expect(
      within(sodium).getByText("8 mg counted, limit 2300 mg")
    ).toBeTruthy();
    expect(within(sodium).queryByText(/Reached|safe|good/i)).toBeNull();
    fireEvent.click(
      within(await day("Sat 5 Dec 2026")).getByRole("button", {
        name: "Show how it was scored",
      })
    );
    const over = within(await day("Sat 5 Dec 2026")).getByLabelText("Sodium");
    expect(within(over).getByText("Over the limit")).toBeTruthy();
    expect(
      within(over).getByText("At least 3100 mg counted, limit 2300 mg")
    ).toBeTruthy();
  });

  it("gives the carbohydrate share of energy when the server sent one", async () => {
    stubNgoApi(base);
    panel();
    fireEvent.click(
      within(await day("Mon 7 Dec 2026")).getByRole("button", {
        name: "Show how it was scored",
      })
    );
    expect(
      screen.getByText("Carbohydrate was 43.9% of the energy counted.")
    ).toBeTruthy();
    fireEvent.click(
      within(await day("Sat 5 Dec 2026")).getByRole("button", {
        name: "Show how it was scored",
      })
    );
    expect(screen.getAllByText(/Carbohydrate was/)).toHaveLength(1);
  });
});

describe("the range", () => {
  it("asks for the server's own week at first, with no dates", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await day("Mon 7 Dec 2026");
    expect(calls[0].search.get("from")).toBeNull();
    expect(calls[0].search.get("to")).toBeNull();
  });

  it("offers a week, two weeks and a month, and asks from the right day for a longer one", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await day("Mon 7 Dec 2026");
    const range = screen.getByRole("group", { name: "Show" });
    expect(
      within(range)
        .getAllByRole("button")
        .map((o) => o.textContent)
    ).toEqual(["Last 7 days", "Last 14 days", "Last 30 days"]);
    fireEvent.click(
      within(range).getByRole("button", { name: "Last 14 days" })
    );
    await screen.findByRole("article", { name: "Mon 7 Dec 2026" });
    const asked = calls.at(-1)?.search.get("from");
    expect(asked).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    // Fourteen days counting today: thirteen days back.
    const back =
      (Date.now() - new Date(`${asked}T00:00:00Z`).getTime()) / 86400000;
    expect(Math.round(back)).toBeGreaterThanOrEqual(13);
    expect(Math.round(back)).toBeLessThanOrEqual(14);
  });
});

describe("when nothing can be shown", () => {
  it("says she has logged nothing, and lists no days", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: EMPTY_LOG } });
    panel();
    expect(await screen.findByText("Nothing logged")).toBeTruthy();
    expect(
      screen.getByText("She has not logged any food in this time.")
    ).toBeTruthy();
    expect(screen.queryByRole("article")).toBeNull();
  });

  it("says the feature is off, in plain words, when the hospital has it switched off", async () => {
    stubNgoApi({
      [`GET ${URL}`]: {
        status: 403,
        body: {
          detail: "This feature is switched off.",
          code: "feature_disabled",
        },
      },
    });
    panel();
    // Said as a notice (a status), not as an alert or a load still running.
    expect(
      (await screen.findByText(/switched off for this hospital/)).getAttribute(
        "role"
      )
    ).toBe("status");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.queryByLabelText("Show")).toBeNull();
  });

  it("shows any other refusal as an alert, and keeps the range choice", async () => {
    stubNgoApi({
      [`GET ${URL}`]: { status: 404, body: { detail: "Pregnancy not found." } },
    });
    panel();
    expect((await screen.findByRole("alert")).textContent).toContain(
      "Pregnancy not found."
    );
    expect(screen.getByLabelText("Show")).toBeTruthy();
  });
});

describe("the meals of a day", () => {
  it("lists breakfast, lunch, dinner and snack in that order, whatever order they were logged in", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: logOf(ALL_MEALS_DAY) } });
    panel();
    const d = await day("Mon 7 Dec 2026");
    expect(
      within(d)
        .getAllByRole("region")
        .map((r) => r.getAttribute("aria-label"))
    ).toEqual(["Breakfast", "Lunch", "Dinner", "Snack"]);
    expect(
      within(within(d).getByRole("region", { name: "Snack" })).getByText(
        "Dates"
      )
    ).toBeTruthy();
    expect(
      within(within(d).getByRole("region", { name: "Lunch" })).getByText(
        "Sabzi"
      )
    ).toBeTruthy();
  });

  it("rounds a figure to one decimal and an amount of servings the same way", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: logOf(PRECISE_DAY) } });
    panel();
    const d = await day("Mon 7 Dec 2026");
    expect(within(d).getByText("2.3 servings")).toBeTruthy();
    expect(
      within(d).getByText(
        /Energy 123\.5 kcal, Protein 12\.3 g, Carbohydrate 40 g, Fat 0 g/
      )
    ).toBeTruthy();
  });
});

describe("how each nutrient counted", () => {
  const open = async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: logOf(STATUS_DAY) } });
    panel();
    const d = await day("Mon 7 Dec 2026");
    fireEvent.click(
      within(d).getByRole("button", { name: "Show how it was scored" })
    );
    return d;
  };
  const badge = (d: HTMLElement, nutrient: string, text: string) =>
    within(within(d).getByLabelText(nutrient)).getByText(text);

  it("says each state in words, with a colour that matches how much it matters", async () => {
    const d = await open();
    expect(badge(d, "Iron", "Reached").dataset.tone).toBe("ok");
    expect(badge(d, "Protein", "Below the target").dataset.tone).toBe("medium");
    expect(badge(d, "Sodium", "Over the limit").dataset.tone).toBe("high");
    expect(
      badge(d, "Carbohydrate", "Above the advised share of energy").dataset.tone
    ).toBe("high");
    expect(badge(d, "Fibre", "Not over the limit").dataset.tone).toBe("none");
  });

  it("shows no state for a nutrient the server did not judge", async () => {
    const d = await open();
    const calcium = within(d).getByLabelText("Calcium");
    expect(calcium.querySelector("[data-tone]")).toBeNull();
    expect(within(calcium).getByText("Target 1000 mg")).toBeTruthy();
  });

  it("says a share of zero, instead of leaving it out", async () => {
    await open();
    expect(
      screen.getByText("Carbohydrate was 0% of the energy counted.")
    ).toBeTruthy();
  });

  it("tells a screen reader whether the explanation is open", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: logOf(STATUS_DAY) } });
    panel();
    const d = await day("Mon 7 Dec 2026");
    const toggle = within(d).getByRole("button", {
      name: "Show how it was scored",
    });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    expect(
      within(d)
        .getByRole("button", { name: "Hide how it was scored" })
        .getAttribute("aria-expanded")
    ).toBe("true");
  });
});

describe("the summary, more closely", () => {
  it("says an average of zero, which is a score, and not 'no score yet'", async () => {
    stubNgoApi({ [`GET ${URL}`]: { body: { ...LOG, average_score: 0 } } });
    panel();
    const [average] = await figures();
    expect(average).toBe("Average score0out of 100");
    expect(screen.queryByText(/no score yet/i)).toBeNull();
  });

  it("leads into the list of conditions it counted", async () => {
    stubNgoApi(base);
    panel();
    expect(
      await screen.findByText(/Counted with her conditions:/)
    ).toBeTruthy();
  });
});

describe("the range and the pregnancy, more closely", () => {
  it("goes back to the server's own week, with no dates, when seven days is chosen again", async () => {
    const { calls } = stubNgoApi(base);
    panel();
    await day("Mon 7 Dec 2026");
    const range = screen.getByRole("group", { name: "Show" });
    fireEvent.click(
      within(range).getByRole("button", { name: "Last 14 days" })
    );
    await screen.findByRole("article", { name: "Mon 7 Dec 2026" });
    expect(calls.at(-1)?.search.get("from")).not.toBeNull();
    fireEvent.click(within(range).getByRole("button", { name: "Last 7 days" }));
    await screen.findByRole("article", { name: "Mon 7 Dec 2026" });
    expect(calls.at(-1)?.search.get("from")).toBeNull();
  });

  it("reads the other pregnancy's log when the pregnancy changes, not the first one's", async () => {
    const other = { ...LOG, pregnancy_id: "pg2", average_score: 91 };
    stubNgoApi({
      ...base,
      "GET /api/pregnancies/pg2/nutrition-log/": { body: other },
    });
    function Switch() {
      const [id, setId] = useState("pg1");
      return (
        <>
          <button type="button" onClick={() => setId("pg2")}>
            Switch
          </button>
          <NutritionPanel pregnancyId={id} zone={ZONE} />
        </>
      );
    }
    renderWithClient(<Switch />);
    expect((await figures())[0]).toBe("Average score36out of 100");
    fireEvent.click(screen.getByRole("button", { name: "Switch" }));
    expect(await screen.findByText("91")).toBeTruthy();
    expect((await figures())[0]).toBe("Average score91out of 100");
  });
});
