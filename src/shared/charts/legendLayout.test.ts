import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// jsdom does no layout, so the overlap this guards against (a long legend
// name such as "Hospital administrator" running under its bar) is pinned at
// the rule: one shared grid whose label column fits the longest name.
const css = readFileSync(join(process.cwd(), "src/app/portal.css"), "utf8");

function rule(selector: string): string {
  const at = css.lastIndexOf(`\n${selector} {`);
  expect(at).toBeGreaterThan(-1);
  return css.slice(at, css.indexOf("}", at));
}

describe("donut legend layout", () => {
  it("sizes the label column to the longest name, shared by every row", () => {
    expect(rule(".mc-riskbars")).toMatch(
      /grid-template-columns:\s*fit-content\(\d+px\)/
    );
    expect(rule(".mc-riskbar-row")).toMatch(/display:\s*contents/);
  });

  it("cuts a name that is too long instead of running under its bar", () => {
    expect(rule(".mc-riskbar-name")).toMatch(/text-overflow:\s*ellipsis/);
  });

  it("has no fixed-width label column left for a phone to squeeze", () => {
    expect(css).not.toMatch(/grid-template-columns:\s*80px 1fr 26px/);
    expect(css).not.toMatch(/grid-template-columns:\s*124px 1fr 26px/);
  });
});
