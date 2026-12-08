import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  formatValue,
  labelFor,
} from "@/features/ngo/outreach/components/ReportTree";
import NgoReportsPage from "./page";

resetNgoTestState();

const ACTIVITY = {
  period: { from: "2026-11-09", to: "2026-12-08" },
  suppression: "Counts of 1 to 4 people are shown as “<5”.",
  bands: { total: 12, available: 3, offline_rate_percent: 8.3 },
  applications: { received: "<5", approved: 0 },
};

const IMPACT = {
  ngo_name: "Sehat Trust",
  ngo_badge: "Verified by MomCare",
  period: { from: "2026-11-09", to: "2026-12-08" },
  programme: null,
  suppression: "Small counts are hidden.",
  sdg_context: {
    goal: "Ensure healthy lives.",
    indicators: [
      {
        code: "3.1.1",
        title: "Maternal mortality ratio",
        status: "not_computable",
        reason: "MomCare does not record deaths.",
      },
    ],
  },
  reach: { scope: "ngo", women_reached: "<5" },
  camps: { scope: "programme", held: 2 },
};

const PROGRAMME = {
  id: "p1",
  name: "Safe Motherhood 2026",
  description: "",
  funder: "",
  starts_on: "2026-01-01",
  ends_on: null,
  targets: { beneficiaries: null, bands: null, camps: null },
  status: "active",
  status_label: "Active",
  closed_at: null,
};

const ROUTES = {
  "GET /api/ngo/programmes/": { body: page([PROGRAMME]) },
  "GET /api/ngo/reports/": { body: ACTIVITY },
  "GET /api/ngo/reports/impact/": { body: IMPACT },
};

describe("report text helpers", () => {
  it("turns keys into labels and keeps hidden counts as text", () => {
    expect(labelFor("from_mothers_app")).toBe("From mothers app");
    expect(labelFor("offline_rate_percent")).toBe("Offline rate");
    expect(formatValue("total", 1234)).toBe("1,234");
    expect(formatValue("offline_rate_percent", 8.3)).toBe("8.3%");
    expect(formatValue("received", "<5")).toBe("<5");
    expect(formatValue("x", null)).toBe("Not available");
  });
});

describe("NGO reports page", () => {
  it("asks for the last 30 days and shows counts, keeping '<5' as sent", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoReportsPage />);
    expect(await screen.findByText("Bands")).toBeTruthy();
    expect(screen.getByText("<5")).toBeTruthy();
    expect(screen.getByText("8.3%")).toBeTruthy();
    expect(
      screen.getByText("Counts of 1 to 4 people are shown as “<5”.")
    ).toBeTruthy();
    const call = calls.find((c) => c.pathname === "/api/ngo/reports/")!;
    const from = call.search.get("from")!;
    const to = call.search.get("to")!;
    expect(Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)).toBe(
      29
    );
  });

  it("refuses a range over 366 days without calling the server", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoReportsPage />);
    await screen.findByText("Bands");
    const before = calls.length;
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2024-01-01" },
    });
    expect(
      await screen.findByText("A report covers at most 366 days.")
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: "Download CSV",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    // Only the change of dates can add calls, and none is a report call.
    expect(
      calls.slice(before).some((c) => c.pathname === "/api/ngo/reports/")
    ).toBe(false);
  });

  it("refuses a start date after the end date", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoReportsPage />);
    await screen.findByText("Bands");
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2020-01-01" },
    });
    expect(
      await screen.findByText("The start date is after the end date.")
    ).toBeTruthy();
  });

  it("shows the impact report with its scope and the indicators it cannot compute", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoReportsPage />);
    await screen.findByText("Bands");
    fireEvent.click(screen.getByRole("tab", { name: /Impact/ }));
    expect(await screen.findByText("Maternal mortality ratio")).toBeTruthy();
    expect(screen.getByText("Not computable")).toBeTruthy();
    expect(screen.getByText("MomCare does not record deaths.")).toBeTruthy();
    // "Whole organisation" is also the program menu's first choice, so read the
    // scope from each section rather than from the whole page.
    expect(
      screen.getByRole("heading", { name: "Reach" }).closest("section")!
        .textContent
    ).toContain("Whole organisation");
    expect(
      screen.getByRole("heading", { name: "Camps" }).closest("section")!
        .textContent
    ).toContain("This program only");
    // Page furniture is not repeated as report sections.
    expect(screen.queryByText("Ngo name")).toBeNull();
    expect(calls.some((c) => c.pathname === "/api/ngo/reports/impact/")).toBe(
      true
    );
  });

  it("narrows the impact report to one program", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<NgoReportsPage />);
    await screen.findByText("Bands");
    fireEvent.click(screen.getByRole("tab", { name: /Impact/ }));
    await screen.findByText("Maternal mortality ratio");
    await screen.findByRole("option", { name: "Safe Motherhood 2026" });
    fireEvent.change(screen.getByLabelText("Program"), {
      target: { value: "p1" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/reports/impact/" &&
            c.search.get("programme") === "p1"
        )
      ).toBe(true)
    );
  });

  it("shows the server's message when a report cannot be built", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/reports/": {
        status: 400,
        body: { detail: "A report covers at most 366 days." },
      },
    });
    renderWithClient(<NgoReportsPage />);
    expect(
      await screen.findByText("A report covers at most 366 days.")
    ).toBeTruthy();
  });
});
