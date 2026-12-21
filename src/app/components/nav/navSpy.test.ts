import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SPY } from "./SiteNav";

/** Every literal `id="…"` written in the marketing page's sections. */
function sectionIds() {
  const root = join(__dirname, "..");
  const ids = new Set<string>();
  for (const folder of ["site", "hero"]) {
    for (const file of readdirSync(join(root, folder))) {
      if (!file.endsWith(".tsx") || file.includes(".test.")) continue;
      const code = readFileSync(join(root, folder, file), "utf8");
      for (const match of code.matchAll(/\bid="([a-z-]+)"/g)) ids.add(match[1]);
    }
  }
  return ids;
}

describe("the menu's you-are-here highlight", () => {
  it("follows only sections that exist on the page", () => {
    const ids = sectionIds();
    const missing = SPY.map(([id]) => id).filter((id) => !ids.has(id));
    expect(missing).toEqual([]);
  });

  it("lists the sections in the order they appear", () => {
    const page = readFileSync(
      join(__dirname, "..", "LandingPageClient.tsx"),
      "utf8"
    );
    const order = [...page.matchAll(/<([A-Z]\w+) \/>/g)].map((m) => m[1]);
    // The section each id lives in, by component name.
    const owner: Record<string, string> = {
      about: "About",
      band: "BandFilm",
      engine: "Engine",
      ladder: "Ladder",
      compare: "Compare",
      platform: "Platform",
      voices: "Voices",
      sources: "Sources",
      faq: "Faq",
      built: "Team",
      cta: "Closing",
    };
    const positions = SPY.map(([id]) => order.indexOf(owner[id]));
    expect(positions.every((p) => p >= 0)).toBe(true);
    expect(positions).toEqual([...positions].sort((a, b) => a - b));
  });
});
