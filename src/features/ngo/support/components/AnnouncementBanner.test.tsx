import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { AnnouncementBanner } from "./AnnouncementBanner";

resetNgoTestState();

const NOTICE = {
  id: "a1",
  title: "Planned maintenance",
  body: "The portal will be read-only for an hour.",
  severity: "maintenance",
  severity_display: "Planned maintenance",
  starts_at: "2026-12-12T01:00:00Z",
  ends_at: "2026-12-12T02:00:00Z",
  published_at: "2026-12-08T00:00:00Z",
};
const INFO = {
  ...NOTICE,
  id: "a2",
  title: "New report",
  body: "Impact reports can now be saved as PDF.",
  severity: "info",
  severity_display: "Information",
  starts_at: null,
  ends_at: null,
};

describe("Announcement banner", () => {
  it("shows each announcement with its kind, and the window of planned maintenance", async () => {
    stubNgoApi({ "GET /api/announcements/": { body: page([NOTICE, INFO]) } });
    renderWithClient(<AnnouncementBanner />);
    expect(
      await screen.findByText("Planned maintenance: Planned maintenance")
    ).toBeTruthy();
    expect(
      screen.getByText("The portal will be read-only for an hour.")
    ).toBeTruthy();
    expect(screen.getByText("Information: New report")).toBeTruthy();
    // Only maintenance carries a window.
    expect(screen.getAllByText(/ to /)).toHaveLength(1);
  });

  it("hides one for good when dismissed", async () => {
    const { calls } = stubNgoApi({
      "GET /api/announcements/": { body: page([INFO]) },
      "POST /api/announcements/a2/dismiss/": {
        body: { id: "a2", dismissed: true },
      },
    });
    renderWithClient(<AnnouncementBanner />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Dismiss New report" })
    );
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/a2/dismiss/"))).toBe(true)
    );
  });

  it("shows nothing when there is nothing to say, or when the notices cannot be read", async () => {
    stubNgoApi({ "GET /api/announcements/": { body: page([]) } });
    const { container, unmount } = renderWithClient(<AnnouncementBanner />);
    await waitFor(() => expect(container.querySelector("section")).toBeNull());
    unmount();
    stubNgoApi({
      "GET /api/announcements/": { status: 500, body: { detail: "Oops" } },
    });
    const second = renderWithClient(<AnnouncementBanner />);
    await new Promise((r) => setTimeout(r, 50));
    expect(second.container.querySelector("section")).toBeNull();
  });
});
