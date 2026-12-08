import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { PresencePage } from "./PresencePage";

const TOKEN = "tok-123";

interface Call {
  method: string;
  url: string;
  body: unknown;
  credentials?: RequestCredentials;
}

/** Scripts the two calls the page makes: the look (GET) and the use (POST). */
function stub(
  routes: Partial<
    Record<"GET" | "POST", () => { status: number; body: unknown } | "network">
  >
) {
  const calls: Call[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const method = (init.method ?? "GET").toUpperCase();
      calls.push({
        method,
        url: String(url),
        body: init.body ? JSON.parse(String(init.body)) : null,
        credentials: init.credentials,
      });
      const route = routes[method as "GET" | "POST"];
      if (!route) throw new Error(`No route for ${method} ${url}`);
      const answer = route();
      if (answer === "network") throw new TypeError("Failed to fetch");
      return new Response(JSON.stringify(answer.body), {
        status: answer.status,
        headers: { "Content-Type": "application/json" },
      });
    })
  );
  return calls;
}

const VALID = {
  status: "valid",
  patient_first_name: "Ayesha",
  hospital_name: "City Hospital",
  contact_name: "Bilal",
};

beforeEach(() => {
  vi.unstubAllGlobals();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the family link page", () => {
  it("looks at the link first and asks the question, without using the link", async () => {
    const calls = stub({ GET: () => ({ status: 200, body: VALID }) });
    render(<PresencePage token={TOKEN} />);

    expect(
      await screen.findByRole("heading", { name: "Are you with Ayesha?" })
    ).toBeTruthy();
    expect(screen.getByText("Hello Bilal.")).toBeTruthy();
    expect(screen.getByText(/City Hospital sent you this/)).toBeTruthy();
    // Only a look so far: nothing was posted, so the link is still unused.
    expect(calls.map((c) => c.method)).toEqual(["GET"]);
    expect(calls[0].url).toContain(
      "/api/public/acknowledge-presence/?token=tok-123"
    );
  });

  it("never sends cookies or a sign-in with either call", async () => {
    const calls = stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () => ({ status: 200, body: { status: "confirmed" } }),
    });
    render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );
    await screen.findByRole("heading", { name: "Thank you" });
    expect(calls.map((c) => c.credentials)).toEqual(["omit", "omit"]);
  });

  it("encodes the token in the address it looks at", async () => {
    const calls = stub({ GET: () => ({ status: 200, body: VALID }) });
    render(<PresencePage token="a b&c=d" />);
    await screen.findByRole("button", { name: "Yes, I am with her" });
    expect(calls[0].url).toContain("?token=a%20b%26c%3Dd");
  });

  it("never shows the link's token on the page", async () => {
    stub({ GET: () => ({ status: 200, body: VALID }) });
    const { container } = render(<PresencePage token={TOKEN} />);
    await screen.findByRole("button", { name: "Yes, I am with her" });
    expect(container.textContent).not.toContain(TOKEN);
  });

  it("uses the link once on the button and thanks them", async () => {
    const calls = stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () => ({
        status: 200,
        body: {
          status: "confirmed",
          detail: "Thank you. Her care team can see that you are with her.",
          confirmed_at: "2026-12-08T14:32:00Z",
        },
      }),
    });
    render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );

    expect(
      await screen.findByRole("heading", { name: "Thank you" })
    ).toBeTruthy();
    expect(
      screen.getByText(/Her care team can see that you are with her/)
    ).toBeTruthy();
    expect(screen.getByText(/^Recorded at \d\d:\d\d$/)).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Yes, I am with her" })
    ).toBeNull();
    const post = calls.filter((c) => c.method === "POST");
    expect(post).toHaveLength(1);
    expect(post[0].body).toEqual({ token: TOKEN });
  });

  it("cannot be pressed twice while the answer is on its way", async () => {
    let release: () => void = () => {};
    const gate = new Promise<void>((r) => (release = r));
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit = {}) => {
        const method = (init.method ?? "GET").toUpperCase();
        calls.push(method);
        if (method === "POST") await gate;
        return new Response(
          JSON.stringify(method === "GET" ? VALID : { status: "confirmed" }),
          { status: 200 }
        );
      })
    );
    render(<PresencePage token={TOKEN} />);
    const button = await screen.findByRole("button", {
      name: "Yes, I am with her",
    });
    fireEvent.click(button);
    const sending = await screen.findByRole("button", { name: "Sending…" });
    expect((sending as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(sending);
    release();
    await screen.findByRole("heading", { name: "Thank you" });
    expect(calls.filter((m) => m === "POST")).toHaveLength(1);
  });

  it("copes when the server names nobody", async () => {
    stub({ GET: () => ({ status: 200, body: { status: "valid" } }) });
    render(<PresencePage token={TOKEN} />);
    expect(
      await screen.findByRole("heading", { name: "Are you with her?" })
    ).toBeTruthy();
    expect(screen.getByText(/Her care team sent you this/)).toBeTruthy();
    expect(screen.queryByText(/^Hello/)).toBeNull();
  });

  it.each([
    [409, "Already confirmed", "This link has already been used. Thank you."],
    [
      410,
      "This link has expired",
      "This link has expired. Please contact her care team directly.",
    ],
    [404, "This link is not valid", "This link is not valid."],
  ])(
    "says so when the look finds a dead link (%i)",
    async (status, title, sentence) => {
      stub({
        GET: () => ({ status, body: { status: "x", detail: sentence } }),
      });
      render(<PresencePage token={TOKEN} />);
      expect(await screen.findByRole("heading", { name: title })).toBeTruthy();
      expect(screen.getByText(sentence)).toBeTruthy();
      expect(
        screen.queryByRole("button", { name: "Yes, I am with her" })
      ).toBeNull();
    }
  );

  it("shows the server's own sentence for a dead link, not its own words, when it sends one", async () => {
    stub({
      GET: () => ({
        status: 410,
        body: { detail: "Ask the ward for a fresh link." },
      }),
    });
    render(<PresencePage token={TOKEN} />);
    expect(
      await screen.findByText("Ask the ward for a fresh link.")
    ).toBeTruthy();
    expect(
      screen.queryByText(
        "This link has expired. Please contact her care team directly."
      )
    ).toBeNull();
  });

  it("uses its own words when the server's sentence is only spaces", async () => {
    stub({ GET: () => ({ status: 410, body: { detail: "   " } }) });
    render(<PresencePage token={TOKEN} />);
    expect(
      await screen.findByText(
        "This link has expired. Please contact her care team directly."
      )
    ).toBeTruthy();
  });

  it("thanks them in the server's words when it sends some, and in its own when it does not", async () => {
    stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () => ({
        status: 200,
        body: {
          status: "confirmed",
          detail: "Thank you, Bilal. The ward has been told.",
        },
      }),
    });
    const first = render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );
    expect(
      await screen.findByText("Thank you, Bilal. The ward has been told.")
    ).toBeTruthy();
    expect(
      screen.queryByText("Her care team can see that you are with her.")
    ).toBeNull();
    first.unmount();
    cleanup();

    stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () => ({
        status: 200,
        body: { status: "confirmed", detail: "  " },
      }),
    });
    render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );
    expect(
      await screen.findByText("Her care team can see that you are with her.")
    ).toBeTruthy();
  });

  it("uses its own words when a dead-link answer carries none", async () => {
    stub({ GET: () => ({ status: 410, body: {} }) });
    render(<PresencePage token={TOKEN} />);
    expect(
      await screen.findByText(
        "This link has expired. Please contact her care team directly."
      )
    ).toBeTruthy();
  });

  it("points an expired or invalid link to the emergency number, but not a used one", async () => {
    stub({ GET: () => ({ status: 410, body: {} }) });
    const { unmount } = render(<PresencePage token={TOKEN} />);
    await screen.findByRole("heading", { name: "This link has expired" });
    expect(screen.getByText(/call your local emergency number/)).toBeTruthy();
    unmount();
    cleanup();

    stub({ GET: () => ({ status: 409, body: {} }) });
    render(<PresencePage token={TOKEN} />);
    await screen.findByRole("heading", { name: "Already confirmed" });
    expect(screen.queryByText(/call your local emergency number/)).toBeNull();
  });

  it("makes no call at all when the address has no token", async () => {
    const calls = stub({ GET: () => ({ status: 200, body: VALID }) });
    render(<PresencePage token="" />);
    expect(
      await screen.findByRole("heading", { name: "This link is not valid" })
    ).toBeTruthy();
    expect(calls).toHaveLength(0);
  });

  it("shows the dead link when the button finds it used by someone else meanwhile", async () => {
    stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () => ({
        status: 409,
        body: {
          status: "used",
          detail: "This link has already been used. Thank you.",
        },
      }),
    });
    render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );
    expect(
      await screen.findByRole("heading", { name: "Already confirmed" })
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Yes, I am with her" })
    ).toBeNull();
  });

  it("lets them try the look again after a network failure", async () => {
    let attempts = 0;
    const calls = stub({
      GET: () => (++attempts === 1 ? "network" : { status: 200, body: VALID }),
    });
    render(<PresencePage token={TOKEN} />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByText(/could not reach MomCare/i)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(
      await screen.findByRole("heading", { name: "Are you with Ayesha?" })
    ).toBeTruthy();
    expect(calls.filter((c) => c.method === "GET")).toHaveLength(2);
  });

  it("keeps the question and the button when the press fails, so they can press again", async () => {
    let attempts = 0;
    const calls = stub({
      GET: () => ({ status: 200, body: VALID }),
      POST: () =>
        ++attempts === 1
          ? { status: 500, body: null }
          : { status: 200, body: { status: "confirmed" } },
    });
    render(<PresencePage token={TOKEN} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Yes, I am with her" })
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(
      screen.getByText("Something went wrong. Please try again.")
    ).toBeTruthy();
    const again = screen.getByRole("button", { name: "Yes, I am with her" });
    expect((again as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(again);
    await screen.findByRole("heading", { name: "Thank you" });
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(2);
  });

  it("asks them to wait when the server throttles", async () => {
    stub({
      GET: () => ({ status: 429, body: { detail: "Request was throttled." } }),
    });
    render(<PresencePage token={TOKEN} />);
    expect(await screen.findByText(/Too many tries/)).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("says nothing about her health", async () => {
    stub({ GET: () => ({ status: 200, body: VALID }) });
    const { container } = render(<PresencePage token={TOKEN} />);
    await screen.findByRole("button", { name: "Yes, I am with her" });
    await waitFor(() =>
      expect(container.textContent).not.toMatch(
        /blood pressure|risk|reading|alert|diagnos|high|critical/i
      )
    );
  });
});
