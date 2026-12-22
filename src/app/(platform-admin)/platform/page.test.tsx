import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { OVERVIEW } from "@/features/platform-admin/testing/fixtures";

import PlatformOverviewPage from "./page";

resetNgoTestState();

const URL = "GET /api/platform-admin/overview/";

describe("platform overview", () => {
  it("shows skeletons first, then the counts the server reports", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    const { container } = renderWithClient(<PlatformOverviewPage />);
    expect(
      container.querySelectorAll("[data-slot='skeleton']").length
    ).toBeGreaterThan(0);

    // The label shows at once; its number arrives with the data.
    const kpi = (label: string) => screen.getByText(label).parentElement;
    await waitFor(() =>
      expect(kpi("Hospitals approved")?.textContent).toContain("7")
    );
    expect(kpi("NGOs verified")?.textContent).toContain("3");
    expect(kpi("Active patients")?.textContent).toContain("120");
    expect(kpi("Open alerts")?.textContent).toContain("2");
  });

  it("adds the hospital and NGO applications into one waiting count, and links to them", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    renderWithClient(<PlatformOverviewPage />);
    const waiting = (await screen.findByText("Applications waiting")).closest(
      "a"
    );
    // 2 hospitals + 2 NGOs
    await waitFor(() => expect(waiting?.textContent).toContain("4"));
    expect(waiting?.getAttribute("href")).toBe(
      "/platform/applications?status=pending"
    );
    expect(
      screen
        .getByText("Deactivation requests")
        .closest("a")
        ?.getAttribute("href")
    ).toBe("/platform/deactivation-requests");
  });

  it("says which day 'today' means", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    renderWithClient(<PlatformOverviewPage />);
    expect(await screen.findByText(/means the UTC day/)).toBeTruthy();
  });

  it("lists the newest applications and the recent platform activity", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    renderWithClient(<PlatformOverviewPage />);
    const hospital = (
      await screen.findAllByText("Noor Mother & Child Hospital")
    )[0];
    expect(hospital.closest("a")?.getAttribute("href")).toBe(
      "/platform/applications/hospital/h1"
    );
    expect(screen.getByText("Care Foundation")).toBeTruthy();
    expect(screen.getByText(/Sam Admin/)).toBeTruthy();
    expect(
      screen.getByText("Hospitals registered, last 12 months")
    ).toBeTruthy();
    expect(
      screen.getByLabelText("December 2026: 4 (Approved 3, Not approved 1)")
    ).toBeTruthy();
  });

  it("splits the organizations by status, hospitals or NGOs", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    renderWithClient(<PlatformOverviewPage />);
    const hospitals = await screen.findByRole("group", {
      name: "Hospitals by status",
    });
    expect(hospitals.textContent).toContain("Approved764%");
    fireEvent.click(screen.getByRole("button", { name: "NGOs" }));
    expect(
      screen.getByRole("group", { name: "NGOs by status" }).textContent
    ).toContain("Verified360%");
  });

  it("shows empty lists plainly", async () => {
    stubNgoApi({
      [URL]: {
        body: { ...OVERVIEW, recent_applications: [], recent_activity: [] },
      },
    });
    renderWithClient(<PlatformOverviewPage />);
    expect(await screen.findByText("No applications yet")).toBeTruthy();
    expect(screen.getByText("No activity yet")).toBeTruthy();
  });

  it("shows the server's words when the overview cannot be loaded", async () => {
    stubNgoApi({
      [URL]: {
        status: 403,
        body: {
          detail: "You do not have permission.",
          code: "permission_denied",
        },
      },
    });
    renderWithClient(<PlatformOverviewPage />);
    expect((await screen.findByRole("alert")).textContent).toContain(
      "You do not have permission."
    );
  });

  it("carries no patient-level information", async () => {
    stubNgoApi({ [URL]: { body: OVERVIEW } });
    renderWithClient(<PlatformOverviewPage />);
    await screen.findByText("Hospitals approved");
    expect(
      screen.getByText(/no patient information is shown here/i)
    ).toBeTruthy();
  });
});
