import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// jsdom does no layout, so the bug this guards against is pinned at the rule.
// An entry animation that keeps its last keyframe applied (`both` or
// `forwards`) leaves a `transform` on the element for good, even
// `transform: none`-equivalent, and that makes it the containing block of every
// position:fixed dialog inside it. A modal opened on a long patient page was
// then centred in the whole page, not the window, and its buttons ran off the
// bottom of the screen.
const css = readFileSync(join(process.cwd(), "src/app/portal.css"), "utf8");

const animations = [
  ...css.matchAll(/animation:\s*(mc(?:PageIn|Rise|RowIn))\b([^;]*);/g),
];

describe("page entry animations", () => {
  it("finds the three entry animations the page wrapper uses", () => {
    expect(animations.map((m) => m[1]).sort()).toEqual([
      "mcPageIn",
      "mcRise",
      "mcRowIn",
    ]);
  });

  it("never keep their last keyframe applied once they finish", () => {
    for (const [, name, rest] of animations) {
      expect(rest, `${name} must not use fill-mode both/forwards`).not.toMatch(
        /\b(both|forwards)\b/
      );
    }
  });
});
