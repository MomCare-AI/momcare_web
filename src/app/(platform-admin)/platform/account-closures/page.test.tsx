import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import type { ClosureRequest } from "@/features/platform-admin/closures/types";

import AccountClosuresPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/account-closures/";
const COMPLETE = "POST /api/platform-admin/account-closures/c1/complete/";
const REJECT = "POST /api/platform-admin/account-closures/c1/reject/";

const PENDING: ClosureRequest = {
  id: "c1",
  status: "pending",
  reason: "I moved abroad.",
  created_at: "2026-12-05T09:00:00Z",
  account: {
    id: "u1",
    email: "mina@example.com",
    name: "Mina Khan",
    phone: "03001234567",
    is_active: true,
  },
  patient: null,
  decided_by: null,
  decided_at: null,
  decision_note: "",
  summary: null,
};

describe("account closures", () => {
  it("asks for the waiting ones first and shows her own reason", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([PENDING]) } });
    renderWithClient(<AccountClosuresPage />);
    expect(await screen.findByText("Mina Khan")).toBeTruthy();
    expect(calls[0].search.get("status")).toBe("pending");
    expect(screen.getByText(/Her reason: I moved abroad\./)).toBeTruthy();
    expect(screen.getByText(/mina@example\.com · 03001234567/)).toBeTruthy();
  });

  it("completes a closure and says the medical record was kept", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([PENDING]) },
      [COMPLETE]: { body: { ...PENDING, status: "completed" } },
    });
    renderWithClient(<AccountClosuresPage />);
    await screen.findByText("Mina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Complete" }));

    const dialog = await screen.findByRole("dialog");
    // The consequences are said before the button is pressed.
    expect(within(dialog).getByText(/cannot be restored/)).toBeTruthy();
    expect(
      within(dialog).getByText(/medical record is kept unchanged/i)
    ).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(/note/i), {
      target: { value: " requested in the app " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close account" })
    );

    expect(
      await screen.findByText("Account closed. The medical record was kept.")
    ).toBeTruthy();
    const post = calls.find((c) => c.method === "POST");
    expect(post?.pathname).toBe(
      "/api/platform-admin/account-closures/c1/complete/"
    );
    expect(post?.body).toEqual({ note: "requested in the app" });
  });

  it("will not reject without a reason she can read, then sends it", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([PENDING]) },
      [REJECT]: { body: { ...PENDING, status: "rejected" } },
    });
    renderWithClient(<AccountClosuresPage />);
    await screen.findByText("Mina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Reject" }));

    const dialog = await screen.findByRole("dialog");
    const confirm = within(dialog).getByRole("button", {
      name: "Reject request",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(within(dialog).getByLabelText(/reason/i), {
      target: { value: "Please write to support." },
    });
    fireEvent.click(confirm);

    expect(
      await screen.findByText("Request rejected. The account stays open.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "Please write to support.",
    });
  });

  it("shows the server's refusal when it was already decided", async () => {
    stubNgoApi({
      [LIST]: { body: page([PENDING]) },
      [COMPLETE]: {
        status: 409,
        body: {
          detail: "This request was already decided.",
          code: "already_decided",
        },
      },
    });
    renderWithClient(<AccountClosuresPage />);
    await screen.findByText("Mina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Complete" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Close account" })
    );
    expect(
      await within(dialog).findByText("This request was already decided.")
    ).toBeTruthy();
  });

  it("shows what was done on a completed request, with no buttons", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          {
            ...PENDING,
            status: "completed",
            account: {
              ...PENDING.account,
              name: "",
              phone: "",
              email: "closed-u1@invalid",
            },
            decided_at: "2026-12-06T10:00:00Z",
            decided_by: { id: "a1", name: "Sam Admin" },
            decision_note: "Requested in the app",
            summary: {
              sessions_ended: 2,
              account_fields_cleared: [
                "first_name",
                "last_name",
                "phone",
                "city",
                "email_replaced",
              ],
              profile_cleared: true,
              join_requests_withdrawn: 1,
              account_contacts_deactivated: 1,
              clinical_record: "retained",
            },
          },
        ]),
      },
    });
    renderWithClient(<AccountClosuresPage />);
    expect(await screen.findByText(/2 sign-in sessions ended/)).toBeTruthy();
    // The server lists the cleared fields; the page counts them, never prints them.
    expect(screen.getByText(/5 account details cleared/)).toBeTruthy();
    expect(screen.queryByText(/first_name/)).toBeNull();
    expect(screen.getByText(/Medical record kept unchanged/)).toBeTruthy();
    expect(screen.getByText(/by Sam Admin/)).toBeTruthy();
    expect(screen.getByText("Note: Requested in the app")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Complete" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Reject" })).toBeNull();
  });

  it("changes the status it asks the server for", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<AccountClosuresPage />);
    await screen.findByText("No requests here");
    fireEvent.click(screen.getByRole("button", { name: "Completed" }));
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("status")).toBe("completed")
    );
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    await waitFor(() => expect(calls.at(-1)?.search.get("status")).toBeNull());
  });

  it("says plainly when the list cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: {
        status: 403,
        body: { detail: "Not allowed.", code: "permission_denied" },
      },
    });
    renderWithClient(<AccountClosuresPage />);
    expect(await screen.findByText("Could not load the requests")).toBeTruthy();
    expect(screen.getByText("Not allowed.")).toBeTruthy();
  });

  it("goes back to the first page when the page it was on is gone", async () => {
    // Review batch 46: deciding the only request on page 2 emptied it; the
    // refetch got "Invalid page." and the screen had no way back.
    const { calls } = stubNgoApi({
      [LIST]: (req) =>
        req.search.get("page") === "2"
          ? { status: 404, body: { detail: "Invalid page." } }
          : {
              body: {
                ...page([PENDING], "next"),
                count: 26,
                total_pages: 2,
              },
            },
    });
    renderWithClient(<AccountClosuresPage />);
    await screen.findByText("Mina Khan");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => {
      const asked = calls.map((c) => c.search.get("page") ?? "1");
      const second = asked.indexOf("2");
      expect(second).toBeGreaterThan(-1);
      expect(asked.slice(second + 1)).toContain("1");
    });
    expect(await screen.findByText("Mina Khan")).toBeTruthy();
    expect(screen.queryByText(/Invalid page/)).toBeNull();
  });
});
