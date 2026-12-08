import { describe, expect, it } from "vitest";

import {
  checkPlanForm,
  emptyPlanForm,
  fromPlanForm,
  planChanges,
  toPlanForm,
} from "./planFields";
import { PLAN } from "@/features/platform-admin/testing/billing";

describe("plan form fields", () => {
  it("shows a saved plan with its limits and prices as typed text, blanks for the rest", () => {
    const v = toPlanForm(PLAN);
    expect(v.monthly_price).toBe("26000.00");
    expect(v.included.readings).toBe("20000");
    expect(v.included.emails).toBe("");
    expect(v.unit_prices.readings).toBe("0.40");
    expect(v.unit_prices.staff_seats).toBe("");
    expect(v.feature_keys).toEqual(["appointments", "nutrition"]);
  });

  it("leaves blank limits and prices out of what it sends", () => {
    const v = emptyPlanForm();
    v.code = " small-clinic ";
    v.name = " Small clinic ";
    v.monthly_price = "5000";
    v.included.readings = "1000";
    v.unit_prices.readings = "0.5";
    expect(fromPlanForm(v)).toEqual({
      code: "small-clinic",
      name: "Small clinic",
      description: "",
      currency: "PKR",
      monthly_price: "5000",
      included: { readings: 1000 },
      unit_prices: { readings: "0.5" },
      feature_keys: [],
      trial_days: 30,
      is_active: true,
    });
  });

  it("asks for a code, name and price when adding, and none of the code when changing", () => {
    const v = emptyPlanForm();
    expect(Object.keys(checkPlanForm(v, true)).sort()).toEqual([
      "code",
      "monthly_price",
      "name",
    ]);
    expect(Object.keys(checkPlanForm(v, false)).sort()).toEqual([
      "monthly_price",
      "name",
    ]);
  });

  it("refuses a price with three decimals, a unit price with five, a fractional limit and a long trial", () => {
    const v = {
      ...emptyPlanForm(),
      code: "x",
      name: "X",
      monthly_price: "1.234",
      trial_days: "400",
    };
    v.included = { ...v.included, readings: "1.5" };
    v.unit_prices = { ...v.unit_prices, readings: "0.12345" };
    expect(checkPlanForm(v, true)).toEqual({
      monthly_price: "A number with at most two decimals.",
      trial_days: "A whole number from 0 to 365.",
      "included.readings": "A whole number.",
      "unit_prices.readings": "A number with at most four decimals.",
    });
  });

  it("accepts a free plan", () => {
    const v = {
      ...emptyPlanForm(),
      code: "free",
      name: "Free",
      monthly_price: "0",
    };
    expect(checkPlanForm(v, true)).toEqual({});
  });

  it("sends nothing for an unchanged plan, even when a price is spelled differently", () => {
    const next = fromPlanForm({ ...toPlanForm(PLAN), monthly_price: "26000" });
    expect(planChanges(PLAN, next)).toEqual({});
  });

  it("sends only what changed, and a changed limit sends the whole map", () => {
    const v = toPlanForm(PLAN);
    v.name = "District Plus";
    v.included.readings = "30000";
    v.feature_keys = ["appointments"];
    const changes = planChanges(PLAN, fromPlanForm(v));
    expect(changes).toEqual({
      name: "District Plus",
      included: { active_pregnancies: 500, readings: 30000, staff_seats: 40 },
      feature_keys: ["appointments"],
    });
    expect(changes).not.toHaveProperty("code");
    expect(changes).not.toHaveProperty("unit_prices");
  });

  it("notices a limit or price that was removed", () => {
    const v = toPlanForm(PLAN);
    v.included.staff_seats = "";
    v.unit_prices.ai_calls = "";
    const changes = planChanges(PLAN, fromPlanForm(v));
    expect(changes.included).toEqual({
      active_pregnancies: 500,
      readings: 20000,
    });
    expect(changes.unit_prices).toEqual({ readings: "0.40" });
  });
});
