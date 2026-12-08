/**
 * Every `mc-*` class a component uses has to have a real style behind it.
 *
 * jsdom does not compute CSS, so no other test can tell a class that styles
 * something from one that styles nothing. Two things went wrong this way and
 * were only seen by looking at the screen:
 *
 *  - `mc-btn-danger` had a `:hover` rule and nothing else, so every button that
 *    used it on its own (cancel a case, close an account, void a check) drew as
 *    bare text, including "Request the ambulance";
 *  - `mc-main`, `mc-title` and `mc-meta` were used on dozens of list rows but
 *    never defined, so row titles were not bold and detail lines were body-sized.
 *
 * A class is styled when some rule names it other than only as `:hover`,
 * `:focus`, `:active` or `:disabled`. A class that has only those is a
 * *modifier* (`mc-sidebar-navitem-danger` turns a nav item red when pointed at):
 * fine beside another class, wrong on its own. `mc-*` words that are not classes
 * at all (storage keys, an id) are listed below with the reason.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SRC = join(__dirname, "..");

function walk(dir: string, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      if (name === "node_modules" || name === ".next") continue;
      walk(path, out);
    } else out.push(path);
  }
  return out;
}

/** `mc-` words that look like classes but are keys or ids, not styles. */
const NOT_CLASSES: Record<string, string> = {
  "mc-sidebar-collapsed": "localStorage key",
  "mc-selected-location": "localStorage key",
  "mc-patient-queue": "sessionStorage key and event name",
  "mc-last-activity": "localStorage key",
  "mc-menu-trigger": "element id the drawer returns focus to",
  "mc-select-root":
    "marker class on the Select wrapper; its position is inline",
};

const files = walk(SRC);

/**
 * Which classes have a rule of their own (`base`), and which only ever appear
 * narrowed: beside another class, in a state (`:hover`), or on an attribute
 * (`modifier`). A modifier changes something a base class already draws.
 */
function classifySelectors(css: string): {
  base: Set<string>;
  modifier: Set<string>;
} {
  const base = new Set<string>();
  const seen = new Set<string>();
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, "");
  // Every selector list that opens a rule block, however deeply nested in @media.
  for (const block of clean.matchAll(/([^{}@;][^{}]*)\{/g)) {
    for (const selector of block[1].split(",")) {
      // A compound is the part between combinators: `.a.b:hover` in `.x > .a.b:hover`.
      for (const compound of selector.trim().split(/[\s>+~]+/)) {
        const classes = [...compound.matchAll(/\.(mc-[\w-]+)(?!-)/g)].map(
          (m) => m[1]
        );
        const narrowed =
          classes.length > 1 ||
          /:(hover|focus|focus-visible|active|disabled)\b|\[/.test(compound);
        for (const name of classes) {
          seen.add(name);
          if (!narrowed) base.add(name);
        }
      }
    }
  }
  return { base, modifier: new Set([...seen].filter((c) => !base.has(c))) };
}

/** How many `mc-*` words share the quoted string that holds the one at `index`. */
function companions(line: string, index: number): number {
  for (const quoted of line.matchAll(/(["'`])((?:(?!\1).)*)\1/g)) {
    const start = quoted.index ?? 0;
    if (index > start && index < start + quoted[0].length) {
      return [...quoted[2].matchAll(/(?<![\w-])mc-[\w-]+(?!-)/g)].length - 1;
    }
  }
  return 0;
}

interface Use {
  firstFile: string;
  alone: boolean;
}

function usedClasses(): Map<string, Use> {
  const used = new Map<string, Use>();
  for (const f of files) {
    if (!/\.(ts|tsx)$/.test(f) || /\.test\.|[\\/]testing[\\/]/.test(f))
      continue;
    const file = f.slice(SRC.length + 1).replaceAll("\\", "/");
    for (const line of readFileSync(f, "utf8").split(/\r?\n/)) {
      for (const m of line.matchAll(/(?<![\w-])(mc-[\w-]+)/g)) {
        // `mc-badge-${tone}`: the prefix is not a class, its values are literals elsewhere.
        if (m[1].endsWith("-")) continue;
        const alone = companions(line, m.index ?? 0) === 0;
        const known = used.get(m[1]);
        if (!known) used.set(m[1], { firstFile: file, alone });
        else if (alone) known.alone = true;
      }
    }
  }
  return used;
}

describe("the portal stylesheet", () => {
  const css = files
    .filter((f) => f.endsWith(".css"))
    .map((f) => readFileSync(f, "utf8"))
    .join("\n");
  const { base, modifier } = classifySelectors(css);
  const used = usedClasses();

  it("styles every mc-* class that a component uses", () => {
    const unstyled = [...used]
      .filter(
        ([name]) =>
          !base.has(name) && !modifier.has(name) && !(name in NOT_CLASSES)
      )
      .map(([name, use]) => `${name} (first used in ${use.firstFile})`)
      .sort();
    expect(unstyled).toEqual([]);
  });

  it("never uses a modifier class on its own", () => {
    // A class with no rule of its own draws nothing unless it rides on another one.
    const bare = [...used]
      .filter(([name, use]) => modifier.has(name) && use.alone)
      .map(([name, use]) => `${name} (in ${use.firstFile})`)
      .sort();
    expect(bare).toEqual([]);
  });

  it("keeps the not-a-class list honest", () => {
    // Delete an entry here once that word becomes a styled class.
    expect(Object.keys(NOT_CLASSES).filter((name) => base.has(name))).toEqual(
      []
    );
  });

  describe("the checks themselves", () => {
    it("treats a class with only a hover rule as a modifier, not a style", () => {
      const { base: b, modifier: m } = classifySelectors(
        ".mc-demo:hover { color: red; } .mc-real { color: blue; }"
      );
      expect([...b]).toEqual(["mc-real"]);
      expect([...m]).toEqual(["mc-demo"]);
    });

    it("treats a class that only appears beside another class or on an attribute as a modifier", () => {
      const { base: b, modifier: m } = classifySelectors(
        '.mc-ghost { a: 1; } .mc-ghost.mc-danger { b: 2; } .mc-nav[data-active="true"] { c: 3; }'
      );
      expect([...b]).toEqual(["mc-ghost"]);
      expect([...m].sort()).toEqual(["mc-danger", "mc-nav"]);
    });

    it("counts a class styled in context, with or without a state, by the part that is alone", () => {
      const { base: b, modifier: m } = classifySelectors(
        ".mc-row .mc-main { x: 1; } .mc-c > .mc-d:hover:not(:disabled) { y: 2; }"
      );
      expect([...b].sort()).toEqual(["mc-c", "mc-main", "mc-row"]);
      expect([...m]).toEqual(["mc-d"]);
    });

    it("reads rules inside a media query", () => {
      const { base: b } = classifySelectors(
        "@media (max-width: 700px) { .mc-small { x: 1; } }"
      );
      expect([...b]).toEqual(["mc-small"]);
    });

    it("sees a class beside others versus on its own", () => {
      const line = `<a className="mc-x mc-x-danger" /> <b className="mc-x-danger" />`;
      expect(companions(line, line.indexOf("mc-x-danger"))).toBe(1);
      expect(companions(line, line.lastIndexOf("mc-x-danger"))).toBe(0);
    });
  });
});
