import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { lookAt, watchForm } from "./watchForm";

const box = (left: number, top: number, w: number, h: number) => ({
  left,
  top,
  right: left + w,
  bottom: top + h,
});

describe("lookAt", () => {
  const card = box(1000, 0, 600, 800);
  const heads = box(100, 300, 300, 400);
  const email = box(1060, 300, 480, 50);
  const password = box(1060, 400, 480, 50);

  it("looks up at the first box and down at the last", () => {
    const at = (b: typeof email) => lookAt(b, [email, password], card, heads);
    expect(at(email).x).toBeGreaterThan(0.5);
    expect(at(email).y).toBeLessThan(-0.5);
    expect(at(password).y).toBeGreaterThan(0.5);
  });

  it("looks straight across at the only box", () => {
    expect(lookAt(email, [email], card, heads).y).toBe(0);
  });

  it("always looks down when the form is below, further for the last box", () => {
    const below = box(0, 500, 400, 700);
    const a = box(20, 600, 360, 50);
    const b = box(20, 700, 360, 50);
    const first = lookAt(a, [a, b], below, heads).y;
    const last = lookAt(b, [a, b], below, heads).y;
    expect(first).toBeGreaterThan(0);
    expect(last).toBeGreaterThan(first + 0.4);
  });
});

describe("watchForm", () => {
  let stage: HTMLElement;
  let stop: () => void;
  const byId = (id: string) => document.getElementById(id) as HTMLInputElement;
  const open = () => Number(stage.style.getPropertyValue("--open"));

  beforeEach(() => {
    document.body.innerHTML = `
      <div id="stage">
        <div data-part="pair"></div>
        <section id="card">
          <form>
            <input id="email" type="email" autocomplete="username" />
            <input id="password" type="password" autocomplete="current-password" />
            <button id="show" type="button">Show password</button>
            <input id="remember" type="checkbox" />
          </form>
        </section>
      </div>`;
    stage = byId("stage");
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      ...box(0, 0, 10, 10),
      width: 10,
      height: 10,
    } as DOMRect);
    stop = watchForm(stage, byId("card"), false);
  });

  afterEach(() => {
    stop();
    vi.restoreAllMocks();
    document.body.innerHTML = "";
  });

  it("opens their eyes when a box is selected and rests when it is left", () => {
    const resting = open();
    byId("email").focus();
    expect(stage.dataset.mood).toBe("look");
    expect(open()).toBeGreaterThan(resting);
    byId("email").blur();
    expect(stage.dataset.mood).toBeUndefined();
    expect(open()).toBe(resting);
  });

  it("closes their eyes and turns left, away from a password", () => {
    byId("email").focus();
    expect(stage.dataset.mood).toBe("look");
    byId("password").focus();
    expect(stage.dataset.mood).toBe("shy");
    expect(Number(stage.style.getPropertyValue("--ex"))).toBeLessThan(-1);
    expect(Number(stage.style.getPropertyValue("--lean"))).toBeLessThan(0);

    byId("email").focus();
    expect(stage.dataset.mood).toBe("look");
  });

  it("keeps them closed when the password is shown", () => {
    byId("password").focus();
    byId("show").focus();
    byId("password").type = "text";
    expect(stage.dataset.mood).toBe("shy");
  });

  it("does not react to a checkbox", () => {
    byId("remember").focus();
    expect(stage.dataset.mood).toBeUndefined();
  });

  it("stops watching when the page is left", () => {
    stop();
    byId("email").focus();
    expect(stage.dataset.mood).toBeUndefined();
  });
});
