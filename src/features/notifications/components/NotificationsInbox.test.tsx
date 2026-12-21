import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import type { StaffNotification } from "../types";
import { TARGET_WORDS, targetHref } from "../words";
import { NotificationsInbox } from "./NotificationsInbox";

resetNgoTestState();

const LIST = "GET /api/notifications/";
const PREFS = "GET /api/notifications/preferences/";

const note = (over: Partial<StaffNotification>): StaffNotification => ({
  id: "n1",
  notification_type: "lab_review_pending",
  notification_type_display: "Lab report waiting",
  message: "A lab report from Ayesha Bibi is waiting for you.",
  target: { kind: "lab_review", id: "r1" },
  related_object_id: "r1",
  is_read: false,
  read_at: null,
  created_at: "2026-12-07T09:00:00Z",
  ...over,
});

const body = (
  results: StaffNotification[],
  unread = results.filter((r) => !r.is_read).length
) => ({
  count: results.length,
  page: 1,
  page_size: 20,
  total_pages: 1,
  next: null,
  previous: null,
  unread_count: unread,
  results,
});

const prefs = {
  email_critical_alerts: true,
  email_non_critical: true,
  updated_at: null,
};

describe("where a notification leads", () => {
  it("opens join requests, referrals, support and billing (review batch 43)", () => {
    expect(targetHref({ kind: "join_request", id: "j1" })).toBe(
      "/dashboard?tab=requests"
    );
    expect(targetHref({ kind: "community_referral", id: "c1" })).toBe(
      "/dashboard/community-referrals"
    );
    expect(targetHref({ kind: "support_ticket", id: "s1" })).toBe(
      "/dashboard/support"
    );
    expect(targetHref({ kind: "invoice", id: "i1" })).toBe(
      "/dashboard/billing"
    );
    expect(TARGET_WORDS.invoice).toBe("Open billing");
  });

  it("opens only what the portal can open", () => {
    expect(targetHref({ kind: "lab_review", id: "r1" })).toBe(
      "/dashboard/labs/r1"
    );
    expect(targetHref({ kind: "patient", id: "p1" })).toBe(
      "/dashboard/patients/p1"
    );
    expect(targetHref({ kind: "alert", id: "a1" })).toBe("/dashboard/alerts");
    expect(targetHref({ kind: "device", id: "d1" })).toBe("/dashboard/devices");
    expect(targetHref({ kind: "task", id: "t1" })).toBe("/dashboard/tasks");
    expect(targetHref({ kind: "handover", id: "h1" })).toBe(
      "/dashboard/tasks?tab=handovers"
    );
    expect(targetHref({ kind: "patient_transfer", id: "x1" })).toBe(
      "/dashboard/transfers"
    );
    expect(targetHref({ kind: "import_job", id: "j1" })).toBe(
      "/dashboard/bulk-import"
    );
    expect(TARGET_WORDS.import_job).toBe("Open bulk onboarding");
    expect(targetHref({ kind: "emergency", id: "e1" })).toBe(
      "/dashboard/emergencies?case=e1"
    );
    expect(TARGET_WORDS.emergency).toBe("Open the emergency");
    expect(targetHref({ kind: "appointment", id: "a1" })).toBe(
      "/dashboard/appointments"
    );
    expect(targetHref({ kind: "symptom_report", id: "s1" })).toBe(
      "/dashboard/symptoms"
    );
    expect(targetHref({ kind: "document_extraction", id: "x1" })).toBeNull();
    expect(targetHref({ kind: "care_plan", id: "c1" })).toBeNull();
    expect(targetHref(null)).toBeNull();
    // A care message notice opens her conversation; any other patient notice her record.
    expect(
      targetHref({ kind: "patient", id: "p1" }, "care_message_urgent")
    ).toBe("/dashboard/messages/p1");
    expect(targetHref({ kind: "patient", id: "p1" }, "alert_raised")).toBe(
      "/dashboard/patients/p1"
    );
  });
});

describe("notifications inbox", () => {
  it("opens on what is unread, with its count, link and kind", async () => {
    const { calls } = stubNgoApi({
      [LIST]: {
        body: body(
          [
            note({}),
            note({ id: "n2", message: "Read already", is_read: true }),
          ],
          1
        ),
      },
      [PREFS]: { body: prefs },
    });
    renderWithClient(<NotificationsInbox />);

    const row = (
      await screen.findByText(
        "A lab report from Ayesha Bibi is waiting for you."
      )
    ).closest(".mc-row") as HTMLElement;
    expect(within(row).getByText(/Lab report waiting/)).toBeTruthy();
    expect(
      within(row)
        .getByRole("link", { name: "Open the lab report" })
        .getAttribute("href")
    ).toBe("/dashboard/labs/r1");
    expect(screen.getByRole("button", { name: "Unread (1)" })).toBeTruthy();
    expect(
      calls
        .find((c) => c.pathname === "/api/notifications/")
        ?.search.get("is_read")
    ).toBe("false");
  });

  it("asks for read ones, or for all, when she picks that", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: body([note({})]) },
      [PREFS]: { body: prefs },
    });
    renderWithClient(<NotificationsInbox />);
    await screen.findByText(/waiting for you/);
    fireEvent.click(screen.getByRole("button", { name: "Read" }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("is_read") === "true")).toBe(true)
    );
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/notifications/" && !c.search.has("is_read")
        )
      ).toBe(true)
    );
  });

  it("marks one read", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: body([note({})]) },
      [PREFS]: { body: prefs },
      "POST /api/notifications/n1/mark-read/": {
        body: note({ is_read: true }),
      },
    });
    renderWithClient(<NotificationsInbox />);
    fireEvent.click(
      await screen.findByRole("button", { name: /Mark as read: A lab report/ })
    );
    await waitFor(() =>
      expect(
        calls.some(
          (c) => c.method === "POST" && c.path.endsWith("/n1/mark-read/")
        )
      ).toBe(true)
    );
  });

  it("marks everything read, and only offers it when something is unread", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: body([note({})]) },
      [PREFS]: { body: prefs },
      "POST /api/notifications/mark-all-read/": {
        body: { marked: 1, unread_count: 0 },
      },
    });
    renderWithClient(<NotificationsInbox />);
    const all = (await screen.findByRole("button", {
      name: "Mark all as read",
    })) as HTMLButtonElement;
    await waitFor(() => expect(all.disabled).toBe(false));
    fireEvent.click(all);
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/mark-all-read/"))).toBe(true)
    );
  });

  it("disables mark-all when nothing is unread", async () => {
    stubNgoApi({
      [LIST]: { body: body([note({ is_read: true })], 0) },
      [PREFS]: { body: prefs },
    });
    renderWithClient(<NotificationsInbox />);
    await screen.findByText(/waiting for you/);
    expect(
      (
        screen.getByRole("button", {
          name: "Mark all as read",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("leaves a notification with nowhere to go as plain text", async () => {
    stubNgoApi({
      [LIST]: {
        body: body([note({ target: { kind: "care_plan", id: "c1" } })]),
      },
      [PREFS]: { body: prefs },
    });
    renderWithClient(<NotificationsInbox />);
    const row = (await screen.findByText(/waiting for you/)).closest(
      ".mc-row"
    ) as HTMLElement;
    expect(within(row).queryByRole("link")).toBeNull();
  });

  it("says it is all caught up, and never reads a failure as silence", async () => {
    stubNgoApi({ [LIST]: { body: body([], 0) }, [PREFS]: { body: prefs } });
    const first = renderWithClient(<NotificationsInbox />);
    expect(await screen.findByText("You are all caught up")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Something went wrong." } },
      [PREFS]: { body: prefs },
    });
    renderWithClient(<NotificationsInbox />);
    expect(
      await screen.findByText("Could not load your notifications")
    ).toBeTruthy();
  });
});

describe("email choices", () => {
  it("keeps critical alerts on and lets the rest be muted", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: body([]) },
      [PREFS]: { body: prefs },
      "PATCH /api/notifications/preferences/": {
        body: { ...prefs, email_non_critical: false },
      },
    });
    renderWithClient(<NotificationsInbox />);
    const critical = (await screen.findByLabelText(
      /Critical alerts/
    )) as HTMLInputElement;
    expect(critical.checked).toBe(true);
    expect(critical.disabled).toBe(true);

    const other = (await screen.findByLabelText(
      /Other alerts when they are escalated/
    )) as HTMLInputElement;
    await waitFor(() => expect(other.checked).toBe(true));
    fireEvent.click(other);
    await waitFor(() => expect(other.checked).toBe(false));
    expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
      email_non_critical: false,
    });
  });
});
