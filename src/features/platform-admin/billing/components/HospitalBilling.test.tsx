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
  BILLING_NONE,
  BILLING_SUBSCRIBED,
  DRAFT_IN_LIST,
  FEATURE_DEFS,
  ISSUED,
  PLAN,
  PLAN_RETIRED,
} from "@/features/platform-admin/testing/billing";

import { HospitalBilling } from "./HospitalBilling";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  usePathname: () => "/platform/billing/hospitals/h1",
}));

resetNgoTestState();

const SUB = (id: string) => `/api/platform-admin/hospitals/${id}/subscription/`;

const stubs = (
  id: string,
  billing: unknown,
  extra: Record<string, StubRoute> = {}
) =>
  stubNgoApi({
    [`GET ${SUB(id)}`]: { body: billing },
    "GET /api/platform-admin/features/": {
      body: { count: FEATURE_DEFS.length, results: FEATURE_DEFS },
    },
    "GET /api/platform-admin/plans/": { body: page([PLAN, PLAN_RETIRED]) },
    "GET /api/platform-admin/invoices/": {
      body: page([ISSUED, DRAFT_IN_LIST]),
    },
    ...extra,
  });

describe("a subscribed hospital", () => {
  it("shows the plan, its price, the status and the console-only notes", async () => {
    stubs("h1", BILLING_SUBSCRIBED);
    renderWithClient(<HospitalBilling id="h1" />);

    expect(
      await screen.findByRole("heading", {
        name: "Noor Mother & Child Hospital",
      })
    ).toBeTruthy();
    expect(
      screen.getByText("District Standard (district-standard)")
    ).toBeTruthy();
    expect(screen.getByText("PKR 26,000.00 a month")).toBeTruthy();
    expect(screen.getByText("accounts@noor.example")).toBeTruthy();
    expect(
      screen.getByText("Converted after the December review.")
    ).toBeTruthy();
    expect(screen.getByText(/Billing never limits care/)).toBeTruthy();
  });

  it("shows this month's usage with the over-the-plan counter flagged, never blocked", async () => {
    stubs("h1", BILLING_SUBSCRIBED);
    renderWithClient(<HospitalBilling id="h1" />);
    expect(await screen.findByText("Usage in December 2026")).toBeTruthy();
    const row = screen
      .getByText("Active pregnancies", { selector: "p" })
      .closest("li") as HTMLElement;
    expect(within(row).getByText("Over the included amount")).toBeTruthy();
    expect(within(row).getByText("500 included")).toBeTruthy();
    expect(within(row).getByText("612 pregnancies")).toBeTruthy();
    const files = screen
      .getByText("Stored files", { selector: "p" })
      .closest("li") as HTMLElement;
    // The same counters drawn as a share of the plan, over it marked apart.
    expect(
      screen.getByRole("img", {
        name: "Active pregnancies: 122 (Within the plan 100, Over it 22)",
      })
    ).toBeTruthy();
    expect(
      within(files).getByText(/counted now, not for the month/)
    ).toBeTruthy();
  });

  it("names the plan's features and how the switches differ, with a way to the features page", async () => {
    stubs("h1", BILLING_SUBSCRIBED);
    renderWithClient(<HospitalBilling id="h1" />);
    await screen.findByText("Features and the plan");
    await waitFor(() =>
      expect(screen.getByText("Appointments, Nutrition log")).toBeTruthy()
    );
    // A key the catalogue does not name stays as it is.
    expect(screen.getByText("unknown_extra")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Features page" }).getAttribute("href")
    ).toBe("/platform/features?hospital=h1");
  });

  it("lists the hospital's invoices, a draft with no total", async () => {
    stubs("h1", BILLING_SUBSCRIBED);
    renderWithClient(<HospitalBilling id="h1" />);
    const issued = await screen.findByRole("link", { name: /MC-2026-00007/ });
    expect(issued.getAttribute("href")).toBe("/platform/billing/invoices/i2");
    expect(within(issued).getByText("PKR 26,400.00")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Draft November 2026/ })
    ).toBeTruthy();
  });

  it("asks only for this hospital's invoices", async () => {
    const { calls } = stubs("h1", BILLING_SUBSCRIBED);
    renderWithClient(<HospitalBilling id="h1" />);
    await screen.findByRole("link", { name: /MC-2026-00007/ });
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/platform-admin/invoices/" &&
          c.search.get("organization") === "h1"
      )
    ).toBe(true);
  });
});

describe("a hospital with more than one page of invoices", () => {
  it("can turn to its older invoices", async () => {
    // Review batch 46: only the newest 25 were ever shown, with no pager.
    const { calls } = stubs("h1", BILLING_SUBSCRIBED, {
      "GET /api/platform-admin/invoices/": (req) => ({
        body: {
          ...page(req.search.get("page") === "2" ? [DRAFT_IN_LIST] : [ISSUED]),
          count: 26,
          total_pages: 2,
          page: Number(req.search.get("page") ?? "1"),
        },
      }),
    });
    renderWithClient(<HospitalBilling id="h1" />);
    await screen.findByRole("link", { name: /MC-2026-00007/ });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(
      await screen.findByRole("link", { name: /Draft November 2026/ })
    ).toBeTruthy();
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/platform-admin/invoices/" &&
          c.search.get("page") === "2"
      )
    ).toBe(true);
  });
});

describe("changing the subscription", () => {
  const open = async () => {
    fireEvent.click(
      await screen.findByRole("button", { name: "Change the subscription" })
    );
    return screen.findByRole("dialog");
  };

  it("starts from what is saved and sends every field, so a cleared date is cleared", async () => {
    const { calls } = stubs("h1", BILLING_SUBSCRIBED, {
      [`PUT ${SUB("h1")}`]: {
        body: {
          ...BILLING_SUBSCRIBED,
          status: "past_due",
          status_label: "Past due",
        },
      },
    });
    renderWithClient(<HospitalBilling id="h1" />);
    const dialog = await open();
    await within(dialog).findByRole("option", { name: "District Standard" });

    expect(
      (within(dialog).getByLabelText("Plan") as HTMLSelectElement).value
    ).toBe("district-standard");
    expect(
      (within(dialog).getByLabelText("Trial ends") as HTMLInputElement).value
    ).toBe("2026-11-30");

    fireEvent.change(within(dialog).getByLabelText("Status"), {
      target: { value: "past_due" },
    });
    fireEvent.change(within(dialog).getByLabelText("Trial ends"), {
      target: { value: "" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));

    expect(await screen.findByText("Subscription saved.")).toBeTruthy();
    expect(calls.find((c) => c.method === "PUT")?.body).toEqual({
      plan: "district-standard",
      status: "past_due",
      trial_ends_on: null,
      current_period_start: "2026-12-01",
      current_period_end: "2026-12-31",
      billing_email: "accounts@noor.example",
      notes: "Converted after the December review.",
    });
  });

  it("keeps a retired plan only for a hospital already on it", async () => {
    stubs("h1", { ...BILLING_SUBSCRIBED, plan: PLAN_RETIRED });
    renderWithClient(<HospitalBilling id="h1" />);
    const dialog = await open();
    await within(dialog).findByRole("option", { name: "District Standard" });
    expect(
      within(dialog).getByRole("option", { name: "Legacy (retired)" })
    ).toBeTruthy();
  });

  it("shows the server's complaint beside the field it names", async () => {
    stubs("h1", BILLING_SUBSCRIBED, {
      [`PUT ${SUB("h1")}`]: {
        status: 400,
        body: {
          current_period_end: ["The period cannot end before it starts."],
        },
      },
    });
    renderWithClient(<HospitalBilling id="h1" />);
    const dialog = await open();
    fireEvent.change(within(dialog).getByLabelText("Period ends"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(
      await within(dialog).findByText("The period cannot end before it starts.")
    ).toBeTruthy();
    expect(
      within(dialog).getByText("Some fields need another look.")
    ).toBeTruthy();
  });
});

describe("a hospital with no subscription", () => {
  it("says so, and offers a retired plan nowhere", async () => {
    const { calls } = stubs("h2", BILLING_NONE, {
      [`PUT ${SUB("h2")}`]: {
        body: { ...BILLING_SUBSCRIBED, organization_id: "h2" },
      },
    });
    renderWithClient(<HospitalBilling id="h2" />);
    expect(await screen.findByText("No subscription yet")).toBeTruthy();
    expect(screen.queryByText("Features and the plan")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Give a plan" }));
    const dialog = await screen.findByRole("dialog");
    await within(dialog).findByRole("option", { name: "District Standard" });
    expect(within(dialog).queryByRole("option", { name: /Legacy/ })).toBeNull();

    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect(await within(dialog).findByText("Choose a plan.")).toBeTruthy();
    expect(calls.filter((c) => c.method === "PUT")).toHaveLength(0);

    fireEvent.change(within(dialog).getByLabelText("Plan"), {
      target: { value: "district-standard" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await screen.findByText("Subscription saved.");
    expect(calls.find((c) => c.method === "PUT")?.body).toMatchObject({
      plan: "district-standard",
      status: "trialing",
      trial_ends_on: null,
    });
  });
});

describe("loading", () => {
  it("says so when the hospital is not found", async () => {
    stubNgoApi({
      [`GET ${SUB("zz")}`]: {
        status: 404,
        body: { detail: "Hospital not found." },
      },
    });
    renderWithClient(<HospitalBilling id="zz" />);
    expect(await screen.findByText("Hospital not found")).toBeTruthy();
  });
});
