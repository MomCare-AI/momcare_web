import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import {
  page,
  stubNgoApi,
  type StubRoute,
} from "@/features/ngo/testing/stubNgoApi";
import {
  FEATURE_DEFS,
  PLAN,
  PLAN_RETIRED,
} from "@/features/platform-admin/testing/billing";

import PlansPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/billing/plans",
}));

resetNgoTestState();

const PLANS = "/api/platform-admin/plans/";
const FEATURES = "GET /api/platform-admin/features/";

const stubs = (extra: Record<string, StubRoute> = {}) =>
  stubNgoApi({
    [`GET ${PLANS}`]: { body: page([PLAN, PLAN_RETIRED]) },
    [FEATURES]: { body: { count: FEATURE_DEFS.length, results: FEATURE_DEFS } },
    ...extra,
  });

const body = (calls: { method: string; body: unknown }[], method: string) =>
  calls.find((c) => c.method === method)?.body;

describe("plan list", () => {
  it("shows price, trial, what is included and whether it is offered", async () => {
    stubs();
    renderWithClient(<PlansPage />);

    const card = await screen.findByRole("article", {
      name: "District Standard",
    });
    expect(within(card).getByText("district-standard")).toBeTruthy();
    expect(within(card).getByText("Offered")).toBeTruthy();
    const said = (card.textContent ?? "").replace(/\s+/g, " ");
    expect(said).toContain("PKR 26,000.00 a month");
    expect(said).toContain("30-day free trial");
    expect(said).toContain("500 active pregnancies");
    expect(said).toContain("20,000 readings received, then PKR 0.40 each");
    expect(said).toContain("40 active staff accounts");
    expect(said).toContain("2 features");

    const old = screen.getByRole("article", { name: "Legacy" });
    expect(within(old).getByText("Retired")).toBeTruthy();
    expect(within(old).getByText("No free trial")).toBeTruthy();
    expect(within(old).getByText("No included limits")).toBeTruthy();
  });

  it("asks the server for only offered or only retired plans", async () => {
    const { calls } = stubs();
    renderWithClient(<PlansPage />);
    await screen.findByText("District Standard");
    fireEvent.click(screen.getByRole("button", { name: "Retired" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("is_active") === "false")).toBe(
        true
      )
    );
  });

  it("says plainly when there are none or they cannot be loaded", async () => {
    stubNgoApi({ [`GET ${PLANS}`]: { body: page([]) } });
    const first = renderWithClient(<PlansPage />);
    expect(await screen.findByText("No plans")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [`GET ${PLANS}`]: {
        status: 500,
        body: { detail: "The console is unavailable." },
      },
    });
    renderWithClient(<PlansPage />);
    expect(await screen.findByText("Could not load the plans")).toBeTruthy();
  });
});

describe("adding a plan", () => {
  const open = async () => {
    fireEvent.click(await screen.findByRole("button", { name: "Add a plan" }));
    return screen.findByRole("dialog");
  };

  it("sends the whole plan, leaves blank limits out, and never offers a locked safety feature", async () => {
    const { calls } = stubs({
      [`POST ${PLANS}`]: {
        status: 201,
        body: { ...PLAN, id: "p9", name: "Small clinic" },
      },
    });
    renderWithClient(<PlansPage />);
    const dialog = await open();

    expect(await within(dialog).findByLabelText("Appointments")).toBeTruthy();
    expect(within(dialog).queryByLabelText("Alerts")).toBeNull();

    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: " Small clinic " },
    });
    fireEvent.change(within(dialog).getByLabelText("Code"), {
      target: { value: "small-clinic" },
    });
    fireEvent.change(within(dialog).getByLabelText("Monthly price"), {
      target: { value: "5000" },
    });
    fireEvent.change(
      within(dialog).getByLabelText("Included Readings received"),
      { target: { value: "1000" } }
    );
    fireEvent.change(
      within(dialog).getByLabelText(
        "Price per extra unit of Readings received"
      ),
      {
        target: { value: "0.5" },
      }
    );
    fireEvent.click(await within(dialog).findByLabelText("Appointments"));
    fireEvent.click(within(dialog).getByRole("button", { name: "Add plan" }));

    expect(await screen.findByText("Small clinic added.")).toBeTruthy();
    expect(body(calls, "POST")).toEqual({
      code: "small-clinic",
      name: "Small clinic",
      description: "",
      monthly_price: "5000",
      currency: "PKR",
      included: { readings: 1000 },
      unit_prices: { readings: "0.5" },
      feature_keys: ["appointments"],
      trial_days: 30,
      is_active: true,
    });
  });

  it("asks for what is missing without calling the server", async () => {
    const { calls } = stubs();
    renderWithClient(<PlansPage />);
    const dialog = await open();
    fireEvent.click(within(dialog).getByRole("button", { name: "Add plan" }));

    expect(
      await within(dialog).findByText("Give the plan a name.")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Give the plan a short code.")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Enter the monthly price (0 for a free plan).")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Some fields need another look.")
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);
  });

  it("shows the server's complaint under the field it names", async () => {
    stubs({
      [`POST ${PLANS}`]: {
        status: 400,
        body: { code: ["A plan with this code already exists."] },
      },
    });
    renderWithClient(<PlansPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Name"), {
      target: { value: "Dup" },
    });
    fireEvent.change(within(dialog).getByLabelText("Code"), {
      target: { value: "district-standard" },
    });
    fireEvent.change(within(dialog).getByLabelText("Monthly price"), {
      target: { value: "1" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Add plan" }));
    expect(
      await within(dialog).findByText("A plan with this code already exists.")
    ).toBeTruthy();
  });
});

describe("changing a plan", () => {
  const open = async () => {
    fireEvent.click(
      await screen.findByRole("button", { name: "Change District Standard" })
    );
    return screen.findByRole("dialog");
  };

  it("keeps the code fixed, and wants a change before it saves", async () => {
    const { calls } = stubs();
    renderWithClient(<PlansPage />);
    const dialog = await open();
    expect(
      (within(dialog).getByLabelText("Code") as HTMLInputElement).disabled
    ).toBe(true);
    expect(
      (within(dialog).getByLabelText("Name") as HTMLInputElement).value
    ).toBe("District Standard");

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );
    expect(
      await within(dialog).findByText("Change something first.")
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "PATCH")).toHaveLength(0);
  });

  it("sends only the price that changed", async () => {
    const { calls } = stubs({
      [`PATCH ${PLANS}p1/`]: { body: { ...PLAN, monthly_price: "28000.00" } },
    });
    renderWithClient(<PlansPage />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Monthly price"), {
      target: { value: "28000" },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );

    expect(await screen.findByText("District Standard saved.")).toBeTruthy();
    expect(body(calls, "PATCH")).toEqual({ monthly_price: "28000" });
  });

  it("retires a plan by unticking it, and sends nothing else", async () => {
    const { calls } = stubs({
      [`PATCH ${PLANS}p1/`]: { body: { ...PLAN, is_active: false } },
    });
    renderWithClient(<PlansPage />);
    const dialog = await open();
    fireEvent.click(within(dialog).getByLabelText("Offered to hospitals"));
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );
    await screen.findByText("District Standard saved.");
    expect(body(calls, "PATCH")).toEqual({ is_active: false });
  });

  it("shows an unknown-counter refusal beside the limits", async () => {
    stubs({
      [`PATCH ${PLANS}p1/`]: {
        status: 400,
        body: {
          included: ["Unknown usage counter(s): bogus. Known: readings."],
        },
      },
    });
    renderWithClient(<PlansPage />);
    const dialog = await open();
    fireEvent.change(
      within(dialog).getByLabelText("Included Readings received"),
      { target: { value: "30000" } }
    );
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Save changes" })
    );
    expect(
      await within(dialog).findByText(/Unknown usage counter\(s\): bogus/)
    ).toBeTruthy();
  });
});
