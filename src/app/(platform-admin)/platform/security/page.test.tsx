import { screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  IP_ENFORCED,
  OVERVIEW,
} from "@/features/platform-admin/testing/oversight";

import SecurityPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/security",
}));

resetNgoTestState();

const OVERVIEW_ROUTE = "GET /api/platform-admin/security/overview/";

describe("security overview", () => {
  it("shows the sign-in totals, the most targeted accounts and the unknown attempts", async () => {
    stubNgoApi({ [OVERVIEW_ROUTE]: { body: OVERVIEW } });
    renderWithClient(<SecurityPage />);

    expect(await screen.findByText("480")).toBeTruthy();
    expect(screen.getByText("42")).toBeTruthy();
    const amna = screen
      .getByText("Amna Khan")
      .closest(".mc-row") as HTMLElement;
    expect(
      within(amna).getByText(/Hospital admin · Noor Mother & Child Hospital/)
    ).toBeTruthy();
    expect(within(amna).getByText("12 failed")).toBeTruthy();
    const bilal = screen
      .getByText("Bilal Ahmed")
      .closest(".mc-row") as HTMLElement;
    expect(within(bilal).getByText("Inactive")).toBeTruthy();
    expect(
      screen.getByText(
        /Failed attempts at an address that matches no account: 17 \(from 9 distinct email addresses\)/
      )
    ).toBeTruthy();
  });

  it("never shows an email address", async () => {
    stubNgoApi({ [OVERVIEW_ROUTE]: { body: OVERVIEW } });
    const { container } = renderWithClient(<SecurityPage />);
    await screen.findByText("Amna Khan");
    expect(container.textContent).not.toMatch(/@/);
  });

  it("counts sessions by portal and says how far two-factor sign-in has got", async () => {
    stubNgoApi({ [OVERVIEW_ROUTE]: { body: OVERVIEW } });
    renderWithClient(<SecurityPage />);
    const hospital = (await screen.findByText("Hospital portal")).closest(
      ".mc-row"
    ) as HTMLElement;
    expect(
      within(hospital).getByText("20 on the web · 0 on a phone")
    ).toBeTruthy();
    const app = screen
      .getByText("Patient app")
      .closest(".mc-row") as HTMLElement;
    expect(within(app).getByText("130")).toBeTruthy();

    expect(
      screen.getByText("Optional for everyone, including platform admins.")
    ).toBeTruthy();
    const admins = screen
      .getByText("Hospital admins")
      .closest(".mc-row") as HTMLElement;
    expect(within(admins).getByText("3 of 14")).toBeTruthy();
  });

  it("says whether the network allow-list is enforced, and links to it", async () => {
    stubNgoApi({
      [OVERVIEW_ROUTE]: { body: { ...OVERVIEW, ip_allowlist: IP_ENFORCED } },
    });
    renderWithClient(<SecurityPage />);
    expect(await screen.findByText("Enforced by 1 active rule.")).toBeTruthy();
    expect(
      screen.getByRole("link", { name: "Manage" }).getAttribute("href")
    ).toBe("/platform/security/ip-rules");
  });

  it("says there is no restriction when no rule is active", async () => {
    stubNgoApi({ [OVERVIEW_ROUTE]: { body: OVERVIEW } });
    renderWithClient(<SecurityPage />);
    expect(
      await screen.findByText("No active rule, so there is no restriction.")
    ).toBeTruthy();
  });

  it("says plainly when it cannot be loaded", async () => {
    stubNgoApi({
      [OVERVIEW_ROUTE]: {
        status: 403,
        body: {
          detail: "The platform console cannot be used from this network.",
          code: "ip_not_allowed",
        },
      },
    });
    renderWithClient(<SecurityPage />);
    expect(
      await screen.findByText("Could not load the security overview")
    ).toBeTruthy();
    expect(
      screen.getByText("The platform console cannot be used from this network.")
    ).toBeTruthy();
  });
});
