import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { USAGE_PAGE } from "@/features/platform-admin/testing/billing";

import UsagePage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/billing/usage",
}));

resetNgoTestState();

const USAGE = "GET /api/platform-admin/usage/";

describe("usage", () => {
  it("shows each hospital's counters beside its plan and flags the ones over it", async () => {
    stubNgoApi({ [USAGE]: { body: USAGE_PAGE } });
    renderWithClient(<UsagePage />);

    const noor = await screen.findByRole("link", {
      name: "Noor Mother & Child Hospital",
    });
    expect(noor.getAttribute("href")).toBe("/platform/billing/hospitals/h1");
    const cell = (row: HTMLElement, label: string) =>
      row.querySelector(`[data-label="${label}"]`)?.textContent;
    expect(within(noor).getByText("district-standard")).toBeTruthy();
    expect(within(noor).getByText("Active")).toBeTruthy();
    // Over the plan is flagged, never blocked.
    expect(cell(noor, "Pregnancies")).toBe("612Over 500");
    expect(cell(noor, "Readings")).toBe("18,000of 20,000");
    expect(cell(noor, "Files, MB")).toBe("84.5");
    expect(
      within(noor).getByText(
        "AI cost reported by the provider: US$ 1.2300 (12 calls reported none)"
      )
    ).toBeTruthy();

    const rahma = screen.getByRole("link", { name: "Rahma Clinic" });
    expect(within(rahma).getByText("No subscription")).toBeTruthy();
    expect(within(rahma).getByText("Suspended")).toBeTruthy();
    expect(
      within(rahma).getByText("The provider reported no AI cost.")
    ).toBeTruthy();
  });

  it("compares the hospitals by the counter she picks", async () => {
    stubNgoApi({ [USAGE]: { body: USAGE_PAGE } });
    renderWithClient(<UsagePage />);
    const chart = await screen.findByRole("group", {
      name: "Readings received by hospital",
    });
    expect(within(chart).getAllByRole("listitem")).toHaveLength(2);
    fireEvent.change(screen.getByLabelText("Compare by"), {
      target: { value: "ai_calls" },
    });
    const ai = screen.getByRole("group", { name: "AI calls by hospital" });
    expect(
      within(ai)
        .getAllByRole("listitem")
        .map((li) => li.textContent)
    ).toEqual(["Noor Mother & Child Hospital900", "Rahma Clinic50"]);
  });

  it("names the month and says which counters are counted now", async () => {
    stubNgoApi({ [USAGE]: { body: USAGE_PAGE } });
    renderWithClient(<UsagePage />);
    expect(
      await screen.findByText(/December 2026 \(UTC calendar month\)/)
    ).toBeTruthy();
    expect(
      screen.getByText(/Stored files and staff accounts are counted now/)
    ).toBeTruthy();
    expect((screen.getByLabelText("Month") as HTMLInputElement).value).toBe(
      "2026-12"
    );
  });

  it("asks for the month she picks", async () => {
    const { calls } = stubNgoApi({ [USAGE]: { body: USAGE_PAGE } });
    renderWithClient(<UsagePage />);
    await screen.findByRole("link", { name: "Rahma Clinic" });
    fireEvent.change(screen.getByLabelText("Month"), {
      target: { value: "2026-11" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("month") === "2026-11")).toBe(true)
    );
  });

  it("says plainly when it cannot be loaded", async () => {
    stubNgoApi({
      [USAGE]: { status: 400, body: { month: ["That month has not begun."] } },
    });
    renderWithClient(<UsagePage />);
    expect(await screen.findByText("Could not load the usage")).toBeTruthy();
  });
});
