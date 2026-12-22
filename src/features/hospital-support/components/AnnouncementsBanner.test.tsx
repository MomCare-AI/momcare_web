import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { INFO, NOTICE, WARNING, ZONE } from "../testing/support";
import { AnnouncementsBanner } from "./AnnouncementsBanner";

resetNgoTestState();

const banner = (zone: string | null = ZONE) =>
  renderWithClient(<AnnouncementsBanner zone={zone} />);

describe("the announcements banner", () => {
  it("shows each notice with its kind and words", async () => {
    stubNgoApi({
      "GET /api/announcements/": { body: page([NOTICE, INFO, WARNING]) },
    });
    banner();
    expect(
      await screen.findByText("Planned maintenance: Planned maintenance")
    ).toBeTruthy();
    expect(
      screen.getByText("The portal will be read-only for an hour.")
    ).toBeTruthy();
    expect(screen.getByText("Information: New report")).toBeTruthy();
    expect(screen.getByText("Warning: Slow sync")).toBeTruthy();
  });

  it("gives the window of planned maintenance on the hospital's clock, and no other kind has one", async () => {
    stubNgoApi({
      "GET /api/announcements/": {
        body: page([NOTICE, { ...INFO, starts_at: "2026-12-12T01:00:00Z" }]),
      },
    });
    banner();
    await screen.findByText("Planned maintenance: Planned maintenance");
    // 01:00Z and 02:00Z are 06:00 and 07:00 in Karachi.
    expect(
      screen.getAllByText("Sat 12 Dec, 06:00 to Sat 12 Dec, 07:00")
    ).toHaveLength(1);
  });

  it("gives no window to a notice of any other kind, even one that has dates", async () => {
    stubNgoApi({
      "GET /api/announcements/": {
        body: page([
          {
            ...INFO,
            starts_at: "2026-12-12T01:00:00Z",
            ends_at: "2026-12-12T02:00:00Z",
          },
        ]),
      },
    });
    banner();
    await screen.findByText("Information: New report");
    expect(screen.queryByText(/Sat 12 Dec/)).toBeNull();
  });

  it("writes both ends of the window on the hospital's own clock", async () => {
    stubNgoApi({ "GET /api/announcements/": { body: page([NOTICE]) } });
    // 01:00Z and 02:00Z are 06:00 and 07:00 in Karachi but 15:00 and 16:00 in Kiritimati.
    banner("Pacific/Kiritimati");
    expect(
      await screen.findByText("Sat 12 Dec, 15:00 to Sat 12 Dec, 16:00")
    ).toBeTruthy();
  });

  it("gives only the one end of a window when the other is missing", async () => {
    stubNgoApi({
      "GET /api/announcements/": {
        body: page([{ ...NOTICE, starts_at: null }]),
      },
    });
    banner();
    expect(await screen.findByText("Sat 12 Dec, 07:00")).toBeTruthy();
  });

  it("marks a warning as an error-looking notice and the others as ordinary notices", async () => {
    stubNgoApi({ "GET /api/announcements/": { body: page([WARNING, INFO]) } });
    banner();
    const warning = (await screen.findByText("Warning: Slow sync")).closest(
      ".mc-notice"
    );
    const info = screen
      .getByText("Information: New report")
      .closest(".mc-notice");
    // The severity colours the notice, and its icon turns red for a warning only.
    expect(warning?.getAttribute("data-severity")).toBe("warning");
    expect(warning?.querySelector(".mc-dot")?.getAttribute("data-tone")).toBe(
      "high"
    );
    expect(info?.getAttribute("data-severity")).toBe("info");
    expect(info?.querySelector(".mc-dot")?.getAttribute("data-tone")).toBe(
      "lime"
    );
  });

  it("hides one for good when dismissed, naming it in the request", async () => {
    const { calls } = stubNgoApi({
      "GET /api/announcements/": { body: page([INFO]) },
      "POST /api/announcements/a2/dismiss/": {
        body: { id: "a2", dismissed: true },
      },
    });
    banner();
    fireEvent.click(
      await screen.findByRole("button", { name: "Dismiss New report" })
    );
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.method === "POST" &&
            c.pathname === "/api/announcements/a2/dismiss/"
        )
      ).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({});
  });

  it("holds the button while a notice is being dismissed", async () => {
    stubNgoApi({ "GET /api/announcements/": { body: page([INFO]) } });
    const real = globalThis.fetch;
    vi.stubGlobal(
      "fetch",
      vi.fn((url: string, init?: RequestInit) =>
        init?.method === "POST"
          ? new Promise<Response>(() => undefined)
          : real(url, init)
      )
    );
    banner();
    const button = (await screen.findByRole("button", {
      name: "Dismiss New report",
    })) as HTMLButtonElement;
    fireEvent.click(button);
    await waitFor(() => expect(button.disabled).toBe(true));
  });

  it("shows nothing at all once it has heard that there is nothing to say", async () => {
    const { calls } = stubNgoApi({
      "GET /api/announcements/": { body: page([]) },
    });
    const view = banner();
    await waitFor(() =>
      expect(calls.some((c) => c.pathname === "/api/announcements/")).toBe(true)
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(view.container.querySelector("section")).toBeNull();
  });

  it("shows nothing when the notices cannot be read", async () => {
    const { calls } = stubNgoApi({
      "GET /api/announcements/": { status: 500, body: { detail: "Oops" } },
    });
    const view = banner();
    await waitFor(() =>
      expect(calls.some((c) => c.pathname === "/api/announcements/")).toBe(true)
    );
    await new Promise((r) => setTimeout(r, 50));
    expect(view.container.querySelector("section")).toBeNull();
  });
});
