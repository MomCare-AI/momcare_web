import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  NOW,
  OVERDUE_ROW,
  SELF_HARM_ROW,
  URGENT_ROW,
  ZONE,
  inboxRow,
} from "../testing/messages";
import { EXPECTATION_TEXT } from "../words";
import { MessagesInbox } from "./MessagesInbox";

resetNgoTestState();
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});
afterEach(() => vi.useRealTimers());

const INBOX = "/api/care-messages/inbox/";
const ROWS = [URGENT_ROW, OVERDUE_ROW, inboxRow()];

/** The inbox answers by `?status=`, like the server. */
const byStatus =
  (rows: Record<string, unknown[]>) => (call: { search: URLSearchParams }) => ({
    body: page(rows[call.search.get("status") ?? "open"] ?? []),
  });

const routes = {
  [`GET ${INBOX}`]: byStatus({ open: ROWS, urgent: [URGENT_ROW] }),
};

const rowsShown = async () => {
  await screen.findByRole("article", { name: "Messages from Amna Bibi" });
  return screen
    .getAllByRole("article")
    .map((a) => a.getAttribute("aria-label"));
};

describe("the messages inbox", () => {
  it("keeps the server's order: urgent first, then overdue, then the oldest due", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    expect(await rowsShown()).toEqual([
      "Messages from Sana Parveen",
      "Messages from Rukhsana Kausar",
      "Messages from Amna Bibi",
    ]);
  });

  it("marks an urgent conversation in red with its count, and says nobody owns it yet", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    const row = await screen.findByRole("article", {
      name: "Messages from Sana Parveen",
    });
    const chip = within(row).getByText("Urgent (2)");
    expect(chip.className).toContain("mc-badge-critical");
    expect(within(row).getByText("2 waiting")).toBeTruthy();
    expect(within(row).getByText(/No owner yet/)).toBeTruthy();
    expect(
      within(row).getByText(/very bad headache and my vision is blurry/)
    ).toBeTruthy();
  });

  it("shows how long is left, in amber once the 24 hours have passed", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    const late = await screen.findByRole("article", {
      name: "Messages from Rukhsana Kausar",
    });
    const overdue = within(late).getByText("Overdue by 3 h");
    expect(overdue.className).toContain("mc-badge-medium");
    expect(within(late).getByText(/Owner: Bilal Ahmed/)).toBeTruthy();
    const fine = screen.getByRole("article", {
      name: "Messages from Amna Bibi",
    });
    // Due 05:00 UTC tomorrow, 19 hours from 10:00 UTC today.
    const due = within(fine).getByText("Due in 19 h");
    expect(due.className).not.toContain("mc-badge-medium");
    // The last message on the hospital's clock: 05:00 UTC is 10:00 in Karachi.
    expect(
      within(fine).getByText(/last message Mon 21 Dec, 10:00/)
    ).toBeTruthy();
  });

  it("opens her conversation from the row", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    const row = await screen.findByRole("article", {
      name: "Messages from Amna Bibi",
    });
    expect(
      within(row).getByRole("link", { name: "Open" }).getAttribute("href")
    ).toBe("/dashboard/messages/p1");
    expect(
      within(row).getByRole("link", { name: "Amna Bibi" }).getAttribute("href")
    ).toBe("/dashboard/messages/p1");
  });

  it("puts the urgent count in red on the Urgent filter, and filters by asking the server", async () => {
    const { calls } = stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    const badge = await screen.findByLabelText("1 urgent");
    expect(badge.className).toContain("mc-badge-critical");
    fireEvent.click(screen.getByRole("tab", { name: /Overdue/ }));
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("status") === "overdue")).toBe(true)
    );
    expect(await screen.findByText(EMPTY_OVERDUE)).toBeTruthy();
  });

  it("says plainly what replies mothers can expect", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    expect(await screen.findByText(EXPECTATION_TEXT)).toBeTruthy();
    expect(screen.queryByText(/24\/7|around the clock/i)).toBeNull();
  });

  it("gives the admin a branch filter that narrows the list on the server", async () => {
    const { calls } = stubNgoApi(routes);
    renderWithClient(
      <MessagesInbox
        zone={ZONE}
        branches={[
          { id: "loc1", name: "Main Branch" },
          { id: "loc2", name: "City Branch" },
        ]}
      />
    );
    await rowsShown();
    fireEvent.change(screen.getByLabelText("Branch"), {
      target: { value: "loc2" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("location") === "loc2")).toBe(true)
    );
  });

  it("has no branch filter for anyone else", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    await rowsShown();
    expect(screen.queryByLabelText("Branch")).toBeNull();
  });

  it("says when nothing is waiting", async () => {
    stubNgoApi({ [`GET ${INBOX}`]: { body: page([]) } });
    renderWithClient(<MessagesInbox zone={ZONE} />);
    expect(
      await screen.findByText("No message is waiting for an answer.")
    ).toBeTruthy();
  });

  it("says the switch is off, and who can turn it on", async () => {
    stubNgoApi({
      [`GET ${INBOX}`]: {
        status: 403,
        body: {
          detail: "This feature is switched off for your hospital.",
          code: "feature_disabled",
        },
      },
    });
    renderWithClient(<MessagesInbox zone={ZONE} />);
    expect(
      await screen.findByText(/Care messages are switched off/)
    ).toBeTruthy();
    expect(screen.getByText(/Only the platform administrator/)).toBeTruthy();
    expect(screen.queryByRole("tablist")).toBeNull();
  });
});

const EMPTY_OVERDUE = "No message is past its 24-hour target.";

describe("urgent rows", () => {
  it("shows the open danger signs as chips", async () => {
    stubNgoApi(routes);
    renderWithClient(<MessagesInbox zone={ZONE} />);
    const row = await screen.findByRole("article", {
      name: "Messages from Sana Parveen",
    });
    expect(within(row).getByText("Severe headache").className).toContain(
      "mc-badge-high"
    );
    expect(within(row).getByText("Blurred vision")).toBeTruthy();
    expect(within(row).queryByText("Needs a call now")).toBeNull();
  });

  it("marks possible self-harm 'Needs a call now' in red and keeps it at the top", async () => {
    // The server ranks every urgent row alike; here self-harm comes second.
    stubNgoApi({
      [`GET ${INBOX}`]: byStatus({
        open: [URGENT_ROW, SELF_HARM_ROW, OVERDUE_ROW, inboxRow()],
        urgent: [URGENT_ROW, SELF_HARM_ROW],
      }),
    });
    renderWithClient(<MessagesInbox zone={ZONE} />);
    expect(await rowsShown()).toEqual([
      "Messages from Nazia Akhtar",
      "Messages from Sana Parveen",
      "Messages from Rukhsana Kausar",
      "Messages from Amna Bibi",
    ]);
    const row = screen.getByRole("article", {
      name: "Messages from Nazia Akhtar",
    });
    expect(within(row).getByText("Needs a call now").className).toContain(
      "mc-badge-critical"
    );
  });
});
