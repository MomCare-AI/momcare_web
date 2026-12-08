import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoNotificationsPage from "./page";

resetNgoTestState();

const NOTE = {
  id: "n1",
  notification_type: "band_low_battery",
  notification_type_display: "Band low battery",
  message: "Band MCB-0002 is at 14%.",
  target: null,
  is_read: false,
  read_at: null,
  created_at: "2026-12-01T08:00:00Z",
};

describe("NGO notifications page", () => {
  it("lists notices and marks one as read", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/notifications/": {
        body: { ...page([NOTE]), unread_count: 1 },
      },
      "POST /api/ngo/notifications/n1/mark-read/": {
        body: { ...NOTE, is_read: true },
      },
    });
    renderWithClient(<NgoNotificationsPage />);
    expect(await screen.findByText("Band MCB-0002 is at 14%.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Mark read" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/notifications/n1/mark-read/")
      ).toBe(true)
    );
  });

  it("asks for unread only when that tab is chosen", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/notifications/": { body: { ...page([]), unread_count: 0 } },
    });
    renderWithClient(<NgoNotificationsPage />);
    await screen.findByText("No notifications yet.");
    fireEvent.click(screen.getByRole("button", { name: /^Unread/ }));
    expect(await screen.findByText("You are all caught up.")).toBeTruthy();
    expect(calls.some((c) => c.search.get("is_read") === "false")).toBe(true);
  });
});
