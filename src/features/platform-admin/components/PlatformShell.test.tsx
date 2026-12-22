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

function renderShell(onSignOut = vi.fn()) {
  return renderWithClient(
    <PlatformShell
      userId="u1"
      userLabel="Sam Admin · sam@momcare.example"
      onSignOut={onSignOut}
    >
      <p>page body</p>
    </PlatformShell>
  );
}

/** The menu: one entry per group (hubs.ts), each opening its first page. */
const LINKS = [
  "/platform",
  "/platform/applications",
  "/platform/support",
  "/platform/users",
  "/platform/security",
  "/platform/billing",
  "/platform/ai-usage",
  "/platform/features",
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

  it("shows the open group's pages as tabs, each at its own address", () => {
    stubBadges();
    renderShell();
    const tabs = screen.getByRole("navigation", {
      name: "Organizations sections",
    });
    expect(
      Array.from(tabs.querySelectorAll("a")).map((a) => a.getAttribute("href"))
    ).toEqual([
      "/platform/applications",
      "/platform/organizations",
      "/platform/deactivation-requests",
      "/platform/account-closures",
    ]);
    expect(
      tabs.querySelector("a[aria-current='page']")?.getAttribute("href")
    ).toBe("/platform/applications");
  });

  it("starts as an icon menu, keeps labels for screen readers, and remembers being opened", () => {
    stubBadges();
    renderShell();
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
    expect(toggle().getAttribute("aria-label")).toBe("Expand sidebar");
    // Closed items are still named, and get a tooltip.
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(nav.querySelector("a[aria-label='Overview']")).toBeTruthy();
    expect(nav.querySelectorAll("[role='tooltip']").length).toBe(LINKS.length);

    fireEvent.click(toggle());
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    expect(localStorage.getItem("momcare_platform_menu_open")).toBe("1");

    fireEvent.click(toggle());
    expect(localStorage.getItem("momcare_platform_menu_open")).toBe("0");
  });

  it("shows what is waiting, from the counts the server reports", async () => {
    stubBadges(3, 2);
    renderShell();
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    // The group's own count, in its name while the menu shows icons only.
    await waitFor(() =>
      expect(
        nav.querySelector("a[aria-label='Organizations, 5 pending']")
      ).toBeTruthy()
    );
    // Each page's own count, on its tab.
    const tabs = screen.getByRole("navigation", {
      name: "Organizations sections",
    });
    expect(
      tabs
        .querySelector("a[href='/platform/applications']")
        ?.querySelector("[aria-label='3 pending']")
    ).toBeTruthy();
    expect(
      tabs
        .querySelector("a[href='/platform/deactivation-requests']")
        ?.querySelector("[aria-label='2 pending']")
    ).toBeTruthy();
    // No badge on the links that have nothing to wait for.
    expect(
      tabs.querySelector(
        "a[href='/platform/organizations'] [aria-label$='pending']"
      )
    ).toBeNull();
  });

  it("lists what is waiting under the bell, with a way to each", async () => {
    stubBadges(3, 0);
    renderShell();
    fireEvent.click(
      await screen.findByRole("button", { name: "Waiting for you: 3" })
    );
    const panel = screen.getByRole("dialog", { name: "Waiting for you" });
    expect(panel.textContent).toContain("3 to review");
    expect(panel.textContent).toContain("Nothing now");
    expect(
      panel.querySelector("a[href='/platform/applications?status=pending']")
        ?.textContent
    ).toContain("Applications");
    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("dialog", { name: "Waiting for you" })
    ).toBeNull();
  });

  it("hides a badge when nothing is waiting", async () => {
    stubBadges(0, 0);
    renderShell();
    await screen.findByText("page body");
    expect(screen.queryByLabelText("0 pending")).toBeNull();
    const nav = screen.getAllByRole("navigation", {
      name: "Platform admin",
    })[0];
    expect(nav.querySelector("a[aria-label='Organizations']")).toBeTruthy();
  });

  it("starts open when that was the saved choice", () => {
    localStorage.setItem("momcare_platform_menu_open", "1");
    stubBadges();
    renderShell();
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
  });

  it("toggles with Ctrl+B", () => {
    stubBadges();
    renderShell();
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(toggle().getAttribute("aria-expanded")).toBe("true");
    fireEvent.keyDown(window, { key: "b", ctrlKey: true });
    expect(toggle().getAttribute("aria-expanded")).toBe("false");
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

  it("shows who is signed in at the top, linking to their own security page", () => {
    stubBadges();
    renderShell();
    const person = screen.getByRole("link", { name: /^Sam Admin/ });
    expect(person.textContent).toContain("sam@momcare.example");
    expect(person.getAttribute("href")).toBe("/platform/account");
  });

  it("draws no scrollbar on the menu, and its Settings are the admin's own security page", () => {
    stubBadges();
    const { container } = renderShell();
    expect(
      container.querySelector(".mc-sidebar")?.getAttribute("data-scrollbar")
    ).toBe("hidden");
    expect(
      screen.getByRole("link", { name: "Settings" }).getAttribute("href")
    ).toBe("/platform/account");
  });

  it("signs out from the menu", () => {
    stubBadges();
    const signOut = vi.fn();
    renderShell(signOut);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
