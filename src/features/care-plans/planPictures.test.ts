import { describe, expect, it } from "vitest";

import { mealFor, moveFor, weeklyMinutes } from "./planPictures";

describe("the pictures on a care plan", () => {
  it("shows the exercise the plan asks for", () => {
    expect(moveFor("A gentle walk at an easy pace")).toBe("walk");
    expect(moveFor("Swimming in a cool pool")).toBe("swim");
    expect(moveFor("Prenatal yoga")).toBe("stretch");
  });

  it("shows no picture rather than the wrong one", () => {
    expect(moveFor("Stationary cycling")).toBeNull();
    expect(mealFor("supper")).toBeNull();
    expect(mealFor(undefined)).toBeNull();
    expect(mealFor("Lunch")).toBe("lunch");
  });

  it("adds up only activities with a length and a number of days", () => {
    expect(
      weeklyMinutes([
        { text: "Walk", duration_minutes: 20, frequency_per_week: 5 },
        { text: "Rest" },
      ])
    ).toEqual([{ text: "Walk", minutes: 100 }]);
  });
});
