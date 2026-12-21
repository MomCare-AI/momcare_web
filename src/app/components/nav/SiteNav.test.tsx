import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SiteNav, SPY } from "./SiteNav";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));

const WINDOW = 800;
const PART = 1000;
let scroll = 0;
let observers: FakeObserver[] = [];

/** Where a part of the page is in the window: they follow one another. */
function rectOf(el: Element) {
  const i = SPY.findIndex(([id]) => id === el.id);
  const top = (i < 0 ? 0 : (i + 1) * PART) - scroll;
  return { top, bottom: top + (i < 0 ? 24 : PART) };
}

/**
 * Reports like a browser does: once at the start, and after that only when a
 * part goes in or out of the root box between two frames.
 */
class FakeObserver {
  targets = new Map<Element, boolean | undefined>();
  top: number;
  bottom: number;
  constructor(
    private report: IntersectionObserverCallback,
    options: IntersectionObserverInit = {}
  ) {
    const px = (v = "0px") =>
      (parseFloat(v) * (v.endsWith("%") ? WINDOW : 100)) / 100;
    const [top, , bottom] = (options.rootMargin ?? "0px 0px 0px 0px").split(
      " "
    );
    this.top = -px(top);
    this.bottom = WINDOW + px(bottom);
    observers.push(this);
  }
  observe(el: Element) {
    this.targets.set(el, undefined);
  }
  unobserve(el: Element) {
    this.targets.delete(el);
  }
  disconnect() {
    this.targets.clear();
  }
  frame() {
    const entries: Partial<IntersectionObserverEntry>[] = [];
    for (const [target, before] of this.targets) {
      const r = rectOf(target);
      const isIntersecting = r.bottom >= this.top && r.top <= this.bottom;
      if (isIntersecting === before) continue;
      this.targets.set(target, isIntersecting);
      entries.push({
        target,
        isIntersecting,
        intersectionRatio: isIntersecting ? 1 : 0,
        boundingClientRect: r as DOMRectReadOnly,
        rootBounds: { top: this.top, bottom: this.bottom } as DOMRectReadOnly,
      });
    }
    if (entries.length) {
      this.report(
        entries as IntersectionObserverEntry[],
        this as unknown as IntersectionObserver
      );
    }
  }
}

/** One frame with the page at this position. */
function jumpTo(y: number) {
  scroll = y;
  act(() => observers.forEach((o) => o.frame()));
}
/** Empty while Platform or Resources is marked: those are menus, not links. */
const marked = () =>
  screen
    .queryAllByRole("link", { current: "location" })
    .map((el) => el.textContent);

describe("the menu's highlight after a fast scroll", () => {
  beforeEach(() => {
    scroll = 0;
    observers = [];
    vi.stubGlobal("IntersectionObserver", FakeObserver);
    render(
      <>
        <SiteNav />
        {SPY.map(([id]) => (
          <section key={id} id={id} />
        ))}
      </>
    );
    jumpTo(0);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("goes back to Home when the page jumps to the top", () => {
    // Read down to the Platform part, then the Home key: every part passed on
    // the way goes from above the window to below it in one frame.
    for (let y = 0; y <= 6200; y += 200) jumpTo(y);
    expect(marked()).not.toContain("Home");
    jumpTo(0);
    expect(marked()).toContain("Home");
  });

  it("follows a jump down past several parts at once", () => {
    jumpTo(10_000);
    expect(marked()).toContain("Team");
    jumpTo(1000);
    expect(marked()).toContain("About");
  });
});
