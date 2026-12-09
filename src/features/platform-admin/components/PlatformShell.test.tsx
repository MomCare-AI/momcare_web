import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { PlatformShell } from "./PlatformShell";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/applications",
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

resetNgoTestState();
beforeEach(() => localStorage.clear());

/** The two sidebar badges are counts the server reports. */
function stubBadges(pending = 3, deactivations = 0) {
  return stubNgoApi({
    "GET /api/platform-admin/applications/": {
      body: { ...page([]), count: pending },
    },
    "GET /api/platform-admin/deactivation-requests/": {
      body: { ...page([]), count: deactivations },
    },
  });
}

function renderShell() {
  return renderWithClient(
    <PlatformShell
      userLabel="Sam Admin · sam@momcare.example"
      onSignOut={vi.fn()}
    >
      <p>page body</p>
    </PlatformShell>
  );
}

/** Every console page the sidebar offers, in order. */
const LINKS = [
  "/platform",
  "/platform/applications",
  "/platform/organizations",
  "/platform/account-closures",
  "/platform/deactivation-requests",
  "/platform/support",
  "/platform/users",
  "/platform/activity",
  "/platform/security",
  "/platform/compliance",
  "/platform/features",
  "/platform/billing",
  "/platform/ai-usage",
  "/platform/announcements",
  "/platform/content",
  "/platform/device-models",
  "/platform/ai-templates",
  "/platform/system",
  "/platform/account",
];

const toggle = () => screen.getByRole("button", { name: /sidebar/i });

describe("Platform Admin shell", () => {
  it("lists the navigation and marks the current page", () => {
    stubBadges();
    renderShell();
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(
      Array.from(nav.querySelectorAll("a")).map((a) => a.getAttribute("href"))
    ).toEqual(LINKS);
    expect(
      nav.querySelector("a[aria-current='page']")?.getAttribute("href")
    ).toBe("/platform/applications");
    expect(screen.getByText("page body")).toBeTruthy();
  });

  it("collapses to a rail, keeps labels for screen readers, and remembers it", () => {
    stubBadges();
    renderShell();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");

    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(toggle().getAttribute("aria-label")).toBe("Expand sidebar");
    expect(localStorage.getItem("momcare_platform_sidebar_collapsed")).toBe(
      "1"
    );
    // Collapsed items are still named, and get a tooltip.
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(nav.querySelector("a[aria-label='Overview']")).toBeTruthy();
    expect(nav.querySelectorAll("[role='tooltip']").length).toBe(LINKS.length);

    fireEvent.click(toggle());
    expect(localStorage.getItem("momcare_platform_sidebar_collapsed")).toBe(
      "0"
    );
  });

  it("shows what is waiting, from the counts the server reports", async () => {
    stubBadges(3, 2);
    renderShell();
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(await screen.findAllByLabelText("3 pending")).toBeTruthy();
    expect(
      nav
        .querySelector("a[href='/platform/applications']")
        ?.querySelector("[aria-label='3 pending']")
    ).toBeTruthy();
    expect(
      nav
        .querySelector("a[href='/platform/deactivation-requests']")
        ?.querySelector("[aria-label='2 pending']")
    ).toBeTruthy();
    // No badge on the links that have nothing to wait for.
    expect(
      nav.querySelector("a[href='/platform/users'] [aria-label$='pending']")
    ).toBeNull();
  });

  it("hides a badge when nothing is waiting, and keeps the count in the collapsed label", async () => {
    stubBadges(0, 0);
    renderShell();
    await screen.findByText("page body");
    expect(screen.queryByLabelText("0 pending")).toBeNull();

    fireEvent.click(toggle());
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(nav.querySelector("a[aria-label='Applications']")).toBeTruthy();
  });

  it("starts collapsed when that was the saved choice", () => {
    localStorage.setItem("momcare_platform_sidebar_collapsed", "1");
    stubBadges();
    renderShell();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
  });

  it("toggles with Ctrl+B", () => {
    stubBadges();
    renderShell();
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
  });

  it("opens the mobile drawer, locks scroll, and closes on Escape", async () => {
    stubBadges();
    renderShell();
    // Shut, the drawer is not in the page at all.
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
    const drawer = await screen.findByRole("dialog", {
      name: "Main navigation",
    });
    expect(
      drawer.querySelector("a[href='/platform/applications']")
    ).toBeTruthy();
    expect(document.body.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.body.style.overflow).not.toBe("hidden");
  });

  it("shows the account under the menu, and the groups' headings", () => {
    stubBadges();
    renderShell();
    expect(screen.getByText("Sam Admin")).toBeTruthy();
    expect(screen.getByText("sam@momcare.example")).toBeTruthy();
    for (const heading of ["Review", "People and audit", "Platform", "You"]) {
      expect(screen.getByText(heading)).toBeTruthy();
    }
  });

  it("draws no scrollbar on the menu, and has no Settings link of its own", () => {
    stubBadges();
    const { container } = renderShell();
    expect(
      container.querySelector(".mc-sidebar")?.getAttribute("data-scrollbar")
    ).toBe("hidden");
    // "My security" is in the menu; the shared footer's Settings link is off.
    expect(screen.queryByRole("link", { name: "Settings" })).toBeNull();
  });
});
