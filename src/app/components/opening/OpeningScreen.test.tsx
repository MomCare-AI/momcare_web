import { act, fireEvent, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OpeningScreen } from "./OpeningScreen";
import { OPENING_ID, OPENING_SCRIPT, OPENING_SEEN_KEY } from "./openingScript";

const screenEl = () => document.getElementById(OPENING_ID);

function stubMotion(reduced: boolean) {
  vi.stubGlobal(
    "matchMedia",
    vi.fn(() => ({ matches: reduced }))
  );
}

/** Runs the pre-paint script against a bare element, as the browser does. */
function decide(url: string) {
  window.history.replaceState(null, "", url);
  document.body.innerHTML = `<div id="${OPENING_ID}"></div>`;
  new Function(OPENING_SCRIPT)();
  return screenEl()!.dataset.state;
}

beforeEach(() => {
  vi.useFakeTimers();
  sessionStorage.clear();
  stubMotion(false);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  window.history.replaceState(null, "", "/");
});

describe("deciding whether the opening screen plays", () => {
  it("plays once, then stays out of the way for the rest of the visit", () => {
    expect(decide("/")).toBe("play");
    expect(sessionStorage.getItem(OPENING_SEEN_KEY)).toBe("1");
    expect(decide("/")).toBe("skip");
  });

  it("does not stand between someone and the section they linked to", () => {
    expect(decide("/#about")).toBe("skip");
  });

  it("is skipped for people who ask for less motion", () => {
    stubMotion(true);
    expect(decide("/")).toBe("skip");
  });

  it("can always be replayed with ?opening=1", () => {
    sessionStorage.setItem(OPENING_SEEN_KEY, "1");
    expect(decide("/?opening=1")).toBe("play");
  });

  it("goes away by itself if the page's code never arrives", () => {
    expect(decide("/")).toBe("play");
    vi.advanceTimersByTime(8000);
    expect(screenEl()!.dataset.state).toBe("skip");
  });
});

describe("playing and leaving", () => {
  /** The server's HTML, with the script's decision already on it. */
  function hydrate(state?: "play" | "skip") {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const view = render(<div data-testid="slot" />, { container: host });
    if (state) {
      const original = HTMLDivElement.prototype.setAttribute;
      vi.spyOn(HTMLDivElement.prototype, "setAttribute").mockImplementation(
        function (this: HTMLDivElement, name, value) {
          original.call(this, name, value);
          if (name === "id" && value === OPENING_ID) {
            original.call(this, "data-state", state);
            original.call(this, "data-started", String(performance.now()));
          }
        }
      );
    }
    view.rerender(<OpeningScreen />);
    vi.restoreAllMocks();
    return view;
  }

  it("is never shown to someone arriving from another page of the site", async () => {
    hydrate();
    expect(screenEl()!.dataset.state).toBeUndefined();
    await act(() => vi.advanceTimersByTimeAsync(10));
    expect(screenEl()).toBeNull();
  });

  it("opens into the page by itself once the page is ready", async () => {
    hydrate("play");
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(screenEl()!.dataset.state).toBe("play");
    await act(() => vi.advanceTimersByTimeAsync(100));
    expect(screenEl()!.dataset.state).toBe("act");
    await act(() => vi.advanceTimersByTimeAsync(1000));
    expect(screenEl()!.dataset.state).toBe("open");
    await act(() => vi.advanceTimersByTimeAsync(1500));
    expect(screenEl()).toBeNull();
  });

  it.each(["pointerDown", "keyDown", "wheel", "touchMove"] as const)(
    "hurries into the page on %s",
    async (event) => {
      hydrate("play");
      await act(() => vi.advanceTimersByTimeAsync(300));
      fireEvent[event](window);
      expect(screenEl()!.dataset.state).toBe("act");
      expect(screenEl()!.dataset.pace).toBe("quick");
      await act(() => vi.advanceTimersByTimeAsync(400));
      expect(screenEl()!.dataset.state).toBe("open");
      await act(() => vi.advanceTimersByTimeAsync(1000));
      expect(screenEl()).toBeNull();
    }
  );
});
