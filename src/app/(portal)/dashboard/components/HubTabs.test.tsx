import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { hubNavItems, type HubContext } from "../hubs";
import { HubTabs } from "./HubTabs";
import { Sidebar } from "./Sidebar";

// vitest runs without globals, so RTL's automatic cleanup never registers.
afterEach(() => {
  cleanup();
});

const row = {
  label: "Care work",
  tabs: [
    { href: "/dashboard/alerts", label: "Alerts" },
    { href: "/dashboard/tasks", label: "Tasks & handovers", badge: 3 },
    { href: "/dashboard/labs", label: "Lab reports", badge: 150 },
  ],
};

describe("HubTabs", () => {
  it("is a navigation of real links, named for its hub", () => {
    render(<HubTabs row={row} pathname="/dashboard/tasks" />);
    const nav = screen.getByRole("navigation", { name: "Care work sections" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/dashboard/alerts",
      "/dashboard/tasks",
      "/dashboard/labs",
    ]);
  });

  it("marks only the page you are on", () => {
    render(<HubTabs row={row} pathname="/dashboard/tasks" />);
    const current = screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("aria-current") === "page");
    expect(current).toHaveLength(1);
    expect(current[0].textContent).toContain("Tasks & handovers");
  });

  it("shows a count beside a tab, capped at 99+, and none where there is none", () => {
    render(<HubTabs row={row} pathname="/dashboard/alerts" />);
    expect(screen.getByLabelText("3 waiting").textContent).toBe("3");
    expect(screen.getByLabelText("150 waiting").textContent).toBe("99+");
    expect(
      within(screen.getByRole("link", { name: "Alerts" })).queryByLabelText(
        /waiting/
      )
    ).toBeNull();
  });
});

describe("the sidebar's current section", () => {
  const ctx: HubContext = { isAdmin: true, managesBranch: false };
  const current = (pathname: string) => {
    render(
      <Sidebar
        variant="desktop"
        collapsed={false}
        navItems={hubNavItems(ctx, {
          unread: 0,
          referrals: 0,
          messages: 0,
          messagesUrgent: 0,
        })}
        pathname={pathname}
        onSignOut={() => {}}
        orgName="Test Hospital"
        userDisplayName="Sam Admin"
        roleLabel="Hospital admin"
        initials="SA"
        showLocationSwitcher={false}
      />
    );
    return screen
      .getAllByRole("link")
      .filter((l) => l.getAttribute("aria-current") === "page")
      .map((l) => l.textContent?.trim());
  };

  it("lights the hub for any page in it, including its sub-pages", () => {
    expect(current("/dashboard/labs/abc")).toEqual(["Care work"]);
  });

  it("lights Patients on a patient's record and on the overview", () => {
    expect(current("/dashboard/patients/abc")).toEqual(["Patients"]);
  });

  it("does not light Patients on every other page", () => {
    expect(current("/dashboard/devices/calibration")).toEqual(["Devices"]);
  });
});

describe("the care message counts", () => {
  const ctx: HubContext = { isAdmin: false, managesBranch: false };
  const counts = { unread: 0, referrals: 0, messages: 4, messagesUrgent: 2 };

  it("puts the urgent count in red beside the waiting count on the Messages tab", () => {
    render(
      <HubTabs
        row={{
          label: "Inbox & help",
          tabs: [
            {
              href: "/dashboard/messages",
              label: "Messages",
              badge: 4,
              badgeNoun: "waiting",
              urgentBadge: 2,
            },
          ],
        }}
        pathname="/dashboard/messages"
      />
    );
    expect(screen.getByLabelText("4 waiting").className).not.toContain(
      "mc-tab-count-urgent"
    );
    expect(screen.getByLabelText("2 urgent").className).toContain(
      "mc-tab-count-urgent"
    );
  });

  it("shows both on the sidebar's Inbox & help, the total stepping back beside the red one", () => {
    render(
      <Sidebar
        variant="desktop"
        collapsed={false}
        navItems={hubNavItems(ctx, counts)}
        pathname="/dashboard/messages"
        onSignOut={() => {}}
        orgName="Test Hospital"
        userDisplayName="Sam Nurse"
        roleLabel="Nurse"
        initials="SN"
        showLocationSwitcher={false}
      />
    );
    const urgent = screen.getByLabelText("2 urgent");
    expect(urgent.className).toContain("mc-sidebar-badge-urgent");
    const total = screen.getByLabelText("4 unread");
    expect(total.className).toContain("mc-sidebar-badge-quiet");
  });

  it("shows no red count when nothing urgent is open", () => {
    render(
      <Sidebar
        variant="desktop"
        collapsed={false}
        navItems={hubNavItems(ctx, { ...counts, messagesUrgent: 0 })}
        pathname="/dashboard/messages"
        onSignOut={() => {}}
        orgName="Test Hospital"
        userDisplayName="Sam Nurse"
        roleLabel="Nurse"
        initials="SN"
        showLocationSwitcher={false}
      />
    );
    expect(screen.queryByLabelText(/urgent/)).toBeNull();
    expect(screen.getByLabelText("4 unread").className).not.toContain(
      "mc-sidebar-badge-quiet"
    );
  });
});
