import { readdirSync, statSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { NGO_HUBS, ngoHubFor, ngoNavItems, ngoTabRowFor } from "./ngoHubs";

const NONE = { unread: 0, waiting: 0 };

/** Every NGO page on disk (a folder under app/ngo with a page.tsx). */
function ngoPages(): string[] {
  const root = path.join(process.cwd(), "src", "app", "ngo");
  return readdirSync(root)
    .filter((name) => statSync(path.join(root, name)).isDirectory())
    .filter((name) => {
      try {
        return statSync(path.join(root, name, "page.tsx")).isFile();
      } catch {
        return false;
      }
    })
    .map((name) => `/ngo/${name}`);
}

describe("the NGO menu's sections", () => {
  it("puts every NGO page in exactly one section (Settings sits under the account)", () => {
    const tabs = NGO_HUBS.flatMap((hub) => hub.tabs.map((tab) => tab.href));
    expect(new Set(tabs).size).toBe(tabs.length);
    for (const page of ngoPages()) {
      if (page === "/ngo/settings") continue;
      expect(tabs, page).toContain(page);
    }
  });

  it("lists seven sections in the sidebar instead of fourteen pages", () => {
    expect(ngoNavItems(NONE).map((item) => item.label)).toEqual([
      "Dashboard",
      "Bands",
      "Emergencies",
      "Outreach",
      "Tasks & supplies",
      "Reports",
      "Inbox",
    ]);
  });

  it("adds up a section's counts on its sidebar entry", () => {
    const items = ngoNavItems({ unread: 2, waiting: 1 });
    expect(items.find((i) => i.label === "Inbox")?.badge).toBe(2);
    expect(items.find((i) => i.label === "Emergencies")?.badge).toBe(1);
    expect(items.find((i) => i.label === "Bands")?.badge).toBeUndefined();
  });

  it("shows a section's pages as tabs on each of its pages", () => {
    const row = ngoTabRowFor("/ngo/fleet", NONE);
    expect(row?.tabs.map((t) => t.label)).toEqual(["Emergencies", "Fleet"]);
    expect(ngoTabRowFor("/ngo/camps", NONE)?.label).toBe("Outreach");
  });

  it("shows no tab row for a one-page section or a detail page", () => {
    expect(ngoTabRowFor("/ngo/dashboard", NONE)).toBeNull();
    expect(ngoTabRowFor("/ngo/emergencies/abc", NONE)).toBeNull();
  });

  it("keeps a section lit on its detail pages", () => {
    expect(ngoHubFor("/ngo/emergencies/abc")?.key).toBe("emergencies");
    expect(ngoHubFor("/ngo/settings")).toBeNull();
  });
});
