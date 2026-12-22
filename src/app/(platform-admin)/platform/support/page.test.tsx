import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  NOTIFICATION,
  TICKET,
  TICKET_NGO,
} from "@/features/platform-admin/testing/desk";

import SupportQueuePage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/support/tickets/";
const FEED = "GET /api/platform-admin/notifications/";
const READ_ONE = "POST /api/platform-admin/notifications/pn1/mark-read/";
const READ_ALL = "POST /api/platform-admin/notifications/mark-all-read/";

const feed = (results = [NOTIFICATION]) => ({
  body: { ...page(results), unread_count: results.length },
});

describe("support queue", () => {
  it("opens on what needs MomCare, with who asked, where from and who has it", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([TICKET, TICKET_NGO]) },
      [FEED]: feed([]),
    });
    renderWithClient(<SupportQueuePage />);

    const first = await screen.findByRole("link", {
      name: /MC-SUP-00042 Report export fails/,
    });
    // The console says it in its own words, not the requester's "Waiting on MomCare".
    expect(within(first).getByText("Waiting on us")).toBeTruthy();
    expect(within(first).getByText("High")).toBeTruthy();
    expect(
      within(first).getByText(
        /MC-SUP-00042 · Noor Mother & Child Hospital \(hospital\) · Sara Noor/
      )
    ).toBeTruthy();
    expect(within(first).getByText(/Unassigned/)).toBeTruthy();
    expect(first.getAttribute("href")).toBe("/platform/support/t1");

    const second = screen.getByRole("link", {
      name: /MC-SUP-00043 Add a second coordinator/,
    });
    expect(within(second).getByText(/Helping Hands NGO \(NGO\)/)).toBeTruthy();
    expect(within(second).getByText(/Assigned to Root Admin/)).toBeTruthy();

    const ask = calls.find(
      (c) => c.pathname === "/api/platform-admin/support/tickets/"
    );
    expect(ask?.search.get("status")).toBe("open,waiting_on_platform");
  });

  it("narrows by owner, priority, topic and search words", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([TICKET]) },
      [FEED]: feed([]),
    });
    renderWithClient(<SupportQueuePage />);
    await screen.findByText("Report export fails");
    const lastAsk = () =>
      calls.filter((c) => c.pathname.endsWith("/support/tickets/")).at(-1)!;

    const owner = screen.getByLabelText("Filter by who it is assigned to");
    fireEvent.change(owner, { target: { value: "me" } });
    await waitFor(() => expect(lastAsk().search.get("assigned_to")).toBe("me"));
    fireEvent.change(owner, { target: { value: "none" } });
    await waitFor(() =>
      expect(lastAsk().search.get("assigned_to")).toBe("none")
    );

    fireEvent.change(screen.getByLabelText("Filter by priority"), {
      target: { value: "urgent" },
    });
    await waitFor(() =>
      expect(lastAsk().search.get("priority")).toBe("urgent")
    );
    fireEvent.change(screen.getByLabelText("Filter by topic"), {
      target: { value: "billing" },
    });
    await waitFor(() =>
      expect(lastAsk().search.get("category")).toBe("billing")
    );

    fireEvent.click(screen.getByRole("button", { name: "All" }));
    fireEvent.change(screen.getByLabelText("Search requests"), {
      target: { value: " MC-SUP-00042 " },
    });
    await waitFor(() => expect(lastAsk().search.get("q")).toBe("MC-SUP-00042"));
    expect(lastAsk().search.has("status")).toBe(false);
  });

  it("does not show a removed subject", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          { ...TICKET, subject: "[removed]", subject_redacted: true },
        ]),
      },
      [FEED]: feed([]),
    });
    renderWithClient(<SupportQueuePage />);
    expect(await screen.findByText("Subject removed")).toBeTruthy();
    expect(screen.queryByText("[removed]")).toBeNull();
  });

  it("shows what is new, opens the request and marks it read", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([TICKET]) },
      [FEED]: feed(),
      [READ_ONE]: { body: {} },
    });
    renderWithClient(<SupportQueuePage />);

    expect(
      await screen.findByText(/New support request MC-SUP-00042/)
    ).toBeTruthy();
    expect(screen.getByText("1 unread")).toBeTruthy();
    const open = screen.getByRole("link", { name: "Open" });
    expect(open.getAttribute("href")).toBe("/platform/support/t1");
    // jsdom cannot navigate; the click is what is under test.
    open.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(open);
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/pn1/mark-read/"))).toBe(
        true
      )
    );
    // Only unread ones are asked for.
    const ask = calls.find(
      (c) => c.pathname === "/api/platform-admin/notifications/"
    );
    expect(ask?.search.get("is_read")).toBe("false");
  });

  it("marks everything read in one go", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([TICKET]) },
      [FEED]: feed(),
      [READ_ALL]: { body: { marked: 1, unread_count: 0 } },
    });
    renderWithClient(<SupportQueuePage />);
    await screen.findByText(/New support request/);
    fireEvent.click(screen.getByRole("button", { name: "Mark all as read" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
  });

  it("says so when nothing matches, and shows the server's words on a failure", async () => {
    stubNgoApi({ [LIST]: { body: page([]) }, [FEED]: feed([]) });
    renderWithClient(<SupportQueuePage />);
    expect(await screen.findByText("No requests here")).toBeTruthy();
  });

  it("shows the server's words when the list cannot load", async () => {
    stubNgoApi({
      [LIST]: { status: 403, body: { detail: "Platform admins only." } },
      [FEED]: feed([]),
    });
    renderWithClient(<SupportQueuePage />);
    expect(await screen.findByText("Platform admins only.")).toBeTruthy();
  });
});
