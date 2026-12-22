import { existsSync, statSync } from "node:fs";
import { join } from "node:path";

import { cleanup, fireEvent, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { forgetBorn, learnBorn } from "./born";
import { Face } from "./Face";
import { PATIENT_LOOKS, STAFF_MEN, STAFF_WOMEN } from "./looks";
import { Motion } from "./Motion";
import { faceRun, lookOf, patientFace, staffFace } from "./pickFace";

afterEach(() => {
  cleanup();
  forgetBorn();
});

const ids = Array.from(
  { length: 400 },
  (_, i) => `2f1c0a7e-0000-4000-8000-${String(i).padStart(12, "0")}`
);
const folder = join(process.cwd(), "public", "characters");
const drawing = (node: React.ReactElement) => {
  const { container } = render(node);
  return container.querySelector("svg") as SVGSVGElement;
};
/** A birth date that makes someone this old today: a birthday on 1 January. */
const bornAged = (age: number) => `${new Date().getFullYear() - age}-01-01`;

describe("the characters", () => {
  it("gives the same person the same character every time", () => {
    for (const id of ids.slice(0, 50)) {
      expect(patientFace(id, "1999-04-02")).toBe(patientFace(id, "1999-04-02"));
      expect(drawing(<Face id={id} born="1999-04-02" />).outerHTML).toBe(
        drawing(<Face id={id} born="1999-04-02" />).outerHTML
      );
    }
  });

  it("picks from her own age group, six faces in each, all of them used", () => {
    const groups = [
      [17, PATIENT_LOOKS.teen],
      [24, PATIENT_LOOKS.twenties],
      [35, PATIENT_LOOKS.thirties],
      [44, PATIENT_LOOKS.forties],
    ] as const;
    for (const [age, looks] of groups) {
      expect(looks).toHaveLength(6);
      const used = new Set(ids.map((id) => patientFace(id, bornAged(age))));
      for (const look of used) expect(looks).toContain(look);
      expect(used.size).toBe(6);
    }
  });

  it("never shows two patients next to each other with the same face", () => {
    const people = ids.map((id) => ({ id, born: bornAged(26) }));
    const run = faceRun(people);
    for (let i = 1; i < people.length; i++) {
      expect(lookOf(run.get(people[i].id)!)).not.toBe(
        lookOf(run.get(people[i - 1].id)!)
      );
    }
    // A patient keeps her own face unless the one above already has it.
    const kept = people.filter(
      (p) => lookOf(run.get(p.id)!) === patientFace(p.id, p.born)
    );
    expect(kept.length).toBeGreaterThan(people.length * 0.7);
  });

  it("finds her age from what the app has loaded when a row only has her id", () => {
    const id = ids[3];
    learnBorn({
      results: [{ id, full_name: "A", date_of_birth: bornAged(44) }],
    });
    expect(drawing(<Face id={id} />).outerHTML).toBe(
      drawing(<Face id={id} born={bornAged(44)} />).outerHTML
    );
  });

  it("follows a staff account's gender, and only then", () => {
    for (const id of ids) {
      expect(STAFF_WOMEN).toContain(staffFace(id, "female"));
      expect(STAFF_MEN).toContain(staffFace(id, "male"));
    }
    expect(new Set(ids.map((id) => staffFace(id))).size).toBe(12);
  });

  it("shows the NGO portal its own colours, without the hospital's blue", () => {
    for (const id of ids.slice(0, 60)) {
      const staff = drawing(<Face id={id} kind="staff" palette="ngo" />);
      expect(staff.innerHTML.toLowerCase()).not.toContain("#0358ff");
      expect(staff.innerHTML).not.toContain("#d6e3ff");
    }
  });

  it("draws a bust without a backdrop, at the size asked", () => {
    const svg = drawing(<Face id={ids[0]} crop="bust" size={160} />);
    expect(svg.querySelector("rect[width='200'][height='200']")).toBeNull();
    expect(svg.getAttribute("class")).toBe("mc-face mc-face-bust");
    expect(svg.getAttribute("width")).toBe("160");
    expect(svg.getAttribute("height")).toBe("160");
  });

  it("is decoration: hidden from screen readers", () => {
    const svg = drawing(<Face id={ids[0]} />);
    expect(svg.getAttribute("aria-hidden")).toBe("true");
  });
});

describe("the moving pictures", () => {
  const loops = {
    moves: ["walk", "breathe", "stretch", "squat", "tilt", "swim"],
    meals: ["breakfast", "lunch", "dinner", "snack", "water"],
  };

  it("has each loop and its still on disk", () => {
    for (const [kind, names] of Object.entries(loops))
      for (const name of names)
        for (const file of [`${name}.webp`, `${name}-still.webp`]) {
          const path = join(folder, kind, file);
          expect(existsSync(path), path).toBe(true);
          expect(statSync(path).size).toBeLessThan(230_000);
        }
  });

  it("stands still for people who ask for less motion, and hides from screen readers", () => {
    const { container } = render(<Motion kind="move" name="walk" />);
    const source = container.querySelector("source");
    expect(source?.getAttribute("media")).toBe(
      "(prefers-reduced-motion: reduce)"
    );
    expect(source?.getAttribute("srcset")).toBe(
      "/characters/moves/walk-still.webp"
    );
    const img = container.querySelector("img");
    expect(img?.getAttribute("alt")).toBe("");
    expect(img?.getAttribute("aria-hidden")).toBe("true");
  });

  it("shows the fallback when the picture cannot be loaded", () => {
    const { container, getByText } = render(
      <Motion kind="meal" name="lunch" fallback={<span>plate</span>} />
    );
    fireEvent.error(container.querySelector("img")!);
    expect(getByText("plate")).toBeTruthy();
    expect(container.querySelector("picture")).toBeNull();
  });
});
