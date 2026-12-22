import { readdirSync, statSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import {
  CONSOLE_HUBS,
  consoleBackFor,
  consoleNavItems,
  consoleTabRowFor,
} from "./hubs";

const NONE = { applications: 0, deactivations: 0, support: 0 };
const ROOT = join(process.cwd(), "src/app/(platform-admin)/platform");

/** Every address with a page.tsx under /platform, without the detail pages. */
function routes(dir = ROOT, at = "/platform"): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory())
      return name.startsWith("[") ? [] : routes(path, `${at}/${name}`);
    return name === "page.tsx" ? [at] : [];
  });
}

describe("the console's groups", () => {
  const listed = CONSOLE_HUBS.flatMap((hub) => hub.pages.map((p) => p.href));

  it("lists every console page exactly once", () => {
    expect([...listed].sort()).toEqual(routes().sort());
    expect(new Set(listed).size).toBe(listed.length);
  });

  it("marks one group as current on every page and its detail pages", () => {
    const items = consoleNavItems(NONE);
    const current = (path: string) =>
      items
        .filter((item) =>
          item.matches
            ? item.matches.some((m) => path === m || path.startsWith(`${m}/`))
            : path === item.href
        )
        .map((item) => item.label);
    for (const href of listed) expect(current(href)).toHaveLength(1);
    expect(current("/platform/applications/hospital/h1")).toEqual([
      "Organizations",
    ]);
    expect(current("/platform/billing/hospitals/h1")).toEqual(["Billing"]);
  });

  it("adds a group's counts up in the menu and shows each on its own tab", () => {
    const counts = { applications: 3, deactivations: 2, support: 0 };
    const items = consoleNavItems(counts);
    expect(items.find((i) => i.label === "Organizations")?.badge).toBe(5);
    expect(items.find((i) => i.label === "Support")?.badge).toBeUndefined();
    const row = consoleTabRowFor("/platform/organizations", counts);
    expect(row?.tabs.map((t) => t.badge)).toEqual([3, undefined, 2, undefined]);
  });

  it("shows tabs on a page and the way back one level down", () => {
    expect(consoleTabRowFor("/platform", NONE)).toBeNull();
    expect(consoleBackFor("/platform/support")).toBeUndefined();
    expect(consoleBackFor("/platform/security/events")).toBeUndefined();
    expect(consoleTabRowFor("/platform/support/t1", NONE)).toBeNull();
    expect(consoleBackFor("/platform/support/t1")).toEqual({
      href: "/platform/support",
      label: "Support",
    });
    expect(consoleBackFor("/platform/billing/hospitals/h1")?.href).toBe(
      "/platform/billing"
    );
  });
});
