import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";

import { describe, expect, it } from "vitest";

import {
  HUBS,
  hubKeyFor,
  hubNavItems,
  hubTabRowFor,
  visibleTabs,
  type HubContext,
  type HubCounts,
} from "./hubs";

const admin: HubContext = { isAdmin: true, managesBranch: false };
const clinician: HubContext = { isAdmin: false, managesBranch: false };
const branchManager: HubContext = { isAdmin: false, managesBranch: true };
const none: HubCounts = { unread: 0, referrals: 0 };

/** The 18 pages the old flat menu listed, with who could see each. */
const OLD_MENU: {
  href: string;
  who: "everyone" | "admin" | "admin+manager";
}[] = [
  { href: "/dashboard", who: "everyone" },
  { href: "/dashboard/lookup", who: "everyone" },
  { href: "/dashboard/devices", who: "everyone" },
  { href: "/dashboard/appointments", who: "everyone" },
  { href: "/dashboard/tasks", who: "everyone" },
  { href: "/dashboard/symptoms", who: "everyone" },
  { href: "/dashboard/emergencies", who: "everyone" },
  { href: "/dashboard/labs", who: "everyone" },
  { href: "/dashboard/transfers", who: "everyone" },
  { href: "/dashboard/community-referrals", who: "everyone" },
  { href: "/dashboard/notifications", who: "everyone" },
  { href: "/dashboard/support", who: "everyone" },
  { href: "/dashboard/account-insights", who: "everyone" },
  { href: "/dashboard/reports", who: "admin+manager" },
  { href: "/dashboard/governance", who: "admin" },
  { href: "/dashboard/billing", who: "admin" },
  { href: "/dashboard/bulk-import", who: "admin" },
  { href: "/dashboard/account-closures", who: "admin" },
];

const hrefsFor = (ctx: HubContext) =>
  HUBS.flatMap((hub) => visibleTabs(hub, ctx).map((tab) => tab.href));

describe("the grouping keeps what the flat menu had", () => {
  it("opens every page the old menu listed, for the people who could open it", () => {
    for (const { href, who } of OLD_MENU) {
      expect(hrefsFor(admin), `admin: ${href}`).toContain(href);
      const forClinician = hrefsFor(clinician).includes(href);
      const forManager = hrefsFor(branchManager).includes(href);
      expect(forClinician, `clinician: ${href}`).toBe(who === "everyone");
      expect(forManager, `branch manager: ${href}`).toBe(who !== "admin");
    }
  });

  it("reaches every page of the portal through some hub (Settings is the one exception)", () => {
    const root = join(__dirname);
    const routes: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        if (statSync(full).isDirectory()) walk(full);
        else if (name === "page.tsx") {
          const rel = relative(root, dir).split(sep).join("/");
          routes.push(rel ? `/dashboard/${rel}` : "/dashboard");
        }
      }
    };
    walk(root);
    expect(routes.length).toBeGreaterThan(20);

    const outside = routes
      // a dynamic segment stands for any value
      .map((route) => route.replace(/\[[^\]]+\]/g, "x"))
      .filter((route) => hubKeyFor(route) === null);
    expect(outside).toEqual(["/dashboard/settings"]);
  });

  it("never lists one address twice", () => {
    const all = HUBS.flatMap((hub) => hub.tabs.map((tab) => tab.href));
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("the sidebar", () => {
  it("shows eight entries to an admin instead of eighteen", () => {
    const items = hubNavItems(admin, none);
    expect(items.map((i) => i.label)).toEqual([
      "Patients",
      "Quick lookup",
      "Care work",
      "Transfers & referrals",
      "Devices",
      "Inbox & help",
      "Reports & insights",
      "Administration",
    ]);
  });

  it("leaves Administration out for everyone but the admin, and the reports hub stays for all", () => {
    const labels = (ctx: HubContext) =>
      hubNavItems(ctx, none).map((i) => i.label);
    expect(labels(clinician)).not.toContain("Administration");
    expect(labels(branchManager)).not.toContain("Administration");
    expect(labels(clinician)).toContain("Reports & insights");
  });

  it("links each hub to its first page the person may open", () => {
    const byLabel = Object.fromEntries(
      hubNavItems(admin, none).map((i) => [i.label, i.href])
    );
    expect(byLabel["Patients"]).toBe("/dashboard");
    expect(byLabel["Quick lookup"]).toBe("/dashboard/lookup");
    expect(byLabel["Care work"]).toBe("/dashboard/alerts");
    expect(byLabel["Administration"]).toBe("/dashboard/governance");
    // A clinician has no executive dashboard, so the hub opens on insights.
    const clinicianReports = hubNavItems(clinician, none).find(
      (i) => i.label === "Reports & insights"
    );
    expect(clinicianReports?.href).toBe("/dashboard/account-insights");
  });

  it("adds up a hub's counts, and names what they count", () => {
    const items = hubNavItems(admin, { unread: 4, referrals: 3 });
    const inbox = items.find((i) => i.label === "Inbox & help");
    const transfers = items.find((i) => i.label === "Transfers & referrals");
    expect(inbox?.badge).toBe(4);
    expect(inbox?.badgeNoun).toBeUndefined();
    expect(transfers?.badge).toBe(3);
    expect(transfers?.badgeNoun).toBe("waiting");
    expect(hubNavItems(admin, none).every((i) => i.badge === undefined)).toBe(
      true
    );
  });
});

describe("the tab row above a page", () => {
  it("lists the hub's pages on any of them", () => {
    const row = hubTabRowFor("/dashboard/tasks", admin, none);
    expect(row?.label).toBe("Care work");
    expect(row?.tabs.map((t) => t.label)).toEqual([
      "Alerts",
      "Tasks & handovers",
      "Symptom reports",
      "Lab reports",
      "Appointments",
    ]);
  });

  it("is not drawn on a page one level down, which has its own way back", () => {
    expect(hubTabRowFor("/dashboard/labs/abc", admin, none)).toBeNull();
    expect(hubTabRowFor("/dashboard/patients/abc", admin, none)).toBeNull();
    expect(hubTabRowFor("/dashboard/settings", admin, none)).toBeNull();
    // Overview and Quick lookup are separate sidebar entries, each one page.
    expect(hubTabRowFor("/dashboard", admin, none)).toBeNull();
    expect(hubTabRowFor("/dashboard/lookup", admin, none)).toBeNull();
  });

  it("is not drawn when the person can open only one page of the hub", () => {
    expect(
      hubTabRowFor("/dashboard/account-insights", clinician, none)
    ).toBeNull();
    // The same page, for someone who can also open the executive dashboard.
    expect(
      hubTabRowFor("/dashboard/account-insights", admin, none)?.tabs
    ).toHaveLength(2);
  });

  it("hides the tabs a person may not open, never greys them out", () => {
    const row = hubTabRowFor("/dashboard/reports", branchManager, none);
    expect(row?.tabs.map((t) => t.href)).toEqual([
      "/dashboard/reports",
      "/dashboard/account-insights",
    ]);
    const adminRow = hubTabRowFor("/dashboard/billing", admin, none);
    expect(adminRow?.tabs).toHaveLength(4);
  });

  it("puts a count only on the tab it belongs to, and none when it is zero", () => {
    const row = hubTabRowFor("/dashboard/notifications", admin, {
      unread: 7,
      referrals: 0,
    });
    expect(row?.tabs.find((t) => t.label === "Notifications")?.badge).toBe(7);
    expect(row?.tabs.find((t) => t.label === "Support")?.badge).toBeUndefined();
    const quiet = hubTabRowFor("/dashboard/notifications", admin, none);
    expect(quiet?.tabs.every((t) => t.badge === undefined)).toBe(true);
  });
});
