import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  CONSENTS_HOSPITAL,
  CONSENTS_PLATFORM,
} from "@/features/platform-admin/testing/oversight";
import { DIRECTORY_ROW } from "@/features/platform-admin/testing/fixtures";

import CompliancePage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/compliance",
}));

resetNgoTestState();

const CONSENTS = "GET /api/platform-admin/compliance/consents/";
const DIRECTORY = "GET /api/platform-admin/organizations/";

describe("consent counts", () => {
  it("shows each purpose with how many granted and withdrew, platform-wide first", async () => {
    const { calls } = stubNgoApi({ [CONSENTS]: { body: CONSENTS_PLATFORM } });
    renderWithClient(<CompliancePage />);

    const table = await screen.findByRole("list", { name: "Consent answers" });
    const family = within(table)
      .getByText("Alerts to family")
      .closest("li") as HTMLElement;
    const cell = (label: string) =>
      family.querySelector(`[data-label="${label}"]`)?.textContent;
    expect(cell("Granted")).toBe("310");
    expect(cell("Withdrawn")).toBe("22");
    expect(
      within(family).getByText("40 answered before joining a hospital")
    ).toBeTruthy();
    // The same answers drawn, granted apart from withdrawn.
    expect(
      screen.getByRole("img", {
        name: "Alerts to family: 332 (Granted 310, Withdrawn 22)",
      })
    ).toBeTruthy();
    expect(screen.getByText("All hospitals")).toBeTruthy();
    expect(calls[0].search.get("organization")).toBeNull();
  });

  it("never offers a name: counts only", async () => {
    stubNgoApi({ [CONSENTS]: { body: CONSENTS_PLATFORM } });
    const { container } = renderWithClient(<CompliancePage />);
    await screen.findByRole("list", { name: "Consent answers" });
    expect(container.textContent).not.toMatch(/@/);
  });

  it("narrows to one hospital she picks, and can go back to all", async () => {
    const { calls } = stubNgoApi({
      [CONSENTS]: (req) =>
        req.search.get("organization") === "h1"
          ? { body: CONSENTS_HOSPITAL }
          : { body: CONSENTS_PLATFORM },
      [DIRECTORY]: { body: page([DIRECTORY_ROW]) },
    });
    renderWithClient(<CompliancePage />);
    await screen.findByRole("list", { name: "Consent answers" });

    fireEvent.click(
      screen.getByRole("button", { name: "Choose one hospital" })
    );
    fireEvent.click(await screen.findByText(DIRECTORY_ROW.name));

    await waitFor(() =>
      expect(
        screen
          .queryByRole("list", { name: "Consent answers" })
          ?.querySelector('[data-label="Granted"]')?.textContent
      ).toBe("31")
    );
    expect(screen.queryByText("Keeping uploaded documents")).toBeNull();
    expect(screen.queryByText(/answered before joining a hospital/)).toBeNull();
    expect(
      calls.some(
        (c) =>
          c.pathname.endsWith("/consents/") &&
          c.search.get("organization") === "h1"
      )
    ).toBe(true);

    fireEvent.click(screen.getByRole("button", { name: "All hospitals" }));
    expect(
      (await screen.findAllByText("Keeping uploaded documents")).length
    ).toBeGreaterThan(0);
  });

  it("says plainly when it cannot be loaded", async () => {
    stubNgoApi({
      [CONSENTS]: { status: 500, body: { detail: "Something went wrong." } },
    });
    renderWithClient(<CompliancePage />);
    expect(
      await screen.findByText("Could not load the consent counts")
    ).toBeTruthy();
  });
});
