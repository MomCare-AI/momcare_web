import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { DEACTIVATION } from "@/features/platform-admin/testing/fixtures";

import DeactivationRequestsPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/deactivation-requests/";
const APPROVE = "POST /api/platform-admin/deactivation-requests/dr1/approve/";
const DISMISS = "POST /api/platform-admin/deactivation-requests/dr1/dismiss/";

describe("deactivation requests", () => {
  it("asks for the waiting ones first and shows who asked, why and when", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([DEACTIVATION]) } });
    renderWithClient(<DeactivationRequestsPage />);
    expect(
      await screen.findByText("Noor Mother & Child Hospital")
    ).toBeTruthy();
    expect(calls[0].search.get("status")).toBe("pending");
    expect(screen.getByText(/by Dr Amna Khan/)).toBeTruthy();
    expect(screen.getByText(/We are closing this branch\./)).toBeTruthy();
    expect(
      screen
        .getByText("Noor Mother & Child Hospital")
        .closest("a")
        ?.getAttribute("href")
    ).toBe("/platform/applications/hospital/h1");
  });

  it("asks the server for another status when the chip changes", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<DeactivationRequestsPage />);
    await screen.findByText("No requests here");
    fireEvent.click(screen.getByRole("button", { name: "All" }));
    await waitFor(() => expect(calls.length).toBe(2));
    expect(calls[1].search.get("status")).toBeNull();
  });

  it("approves with an optional note, then says the hospital was deactivated", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([DEACTIVATION]) },
      [APPROVE]: { body: { ...DEACTIVATION, status: "approved" } },
    });
    renderWithClient(<DeactivationRequestsPage />);
    await screen.findByText("Noor Mother & Child Hospital");
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));

    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText(/signed out now/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText(/note/i), {
      target: { value: "  confirmed by phone  " },
    });
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Deactivate hospital" })
    );

    expect(
      await screen.findByText("Noor Mother & Child Hospital deactivated.")
    ).toBeTruthy();
    const post = calls.find((c) => c.method === "POST");
    expect(post?.pathname).toBe(
      "/api/platform-admin/deactivation-requests/dr1/approve/"
    );
    expect(post?.body).toEqual({ note: "confirmed by phone" });
  });

  it("dismisses without a note, leaving the hospital active", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([DEACTIVATION]) },
      [DISMISS]: { body: { ...DEACTIVATION, status: "dismissed" } },
    });
    renderWithClient(<DeactivationRequestsPage />);
    await screen.findByText("Noor Mother & Child Hospital");
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).getByText("The hospital stays active.")).toBeTruthy();
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Dismiss request" })
    );
    expect(await screen.findByText("Request dismissed.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({ note: "" });
  });

  it("keeps the dialog open and shows the server's refusal", async () => {
    stubNgoApi({
      [LIST]: { body: page([DEACTIVATION]) },
      [APPROVE]: {
        status: 409,
        body: { detail: "This request was already decided.", code: "conflict" },
      },
    });
    renderWithClient(<DeactivationRequestsPage />);
    await screen.findByText("Noor Mother & Child Hospital");
    fireEvent.click(screen.getByRole("button", { name: "Approve" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Deactivate hospital" })
    );
    expect(
      await within(dialog).findByText("This request was already decided.")
    ).toBeTruthy();
  });

  it("offers no buttons on a request that has been decided", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          {
            ...DEACTIVATION,
            status: "approved",
            status_display: "Approved",
            reviewed_at: "2026-12-06T09:00:00Z",
            reviewed_by: {
              id: "u1",
              name: "Sam Admin",
              email: "sam@momcare.example",
            },
            review_note: "Checked",
          },
        ]),
      },
    });
    renderWithClient(<DeactivationRequestsPage />);
    expect(await screen.findByText(/Note: Checked/)).toBeTruthy();
    expect(screen.getByText(/by Sam Admin/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Approve" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Dismiss" })).toBeNull();
  });

  it("shows an empty and a failed list plainly", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    const first = renderWithClient(<DeactivationRequestsPage />);
    expect(await screen.findByText("No requests here")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: {
        status: 500,
        body: { detail: "Something broke.", code: "error" },
      },
    });
    renderWithClient(<DeactivationRequestsPage />);
    expect(await screen.findByText("Could not load the requests")).toBeTruthy();
    expect(screen.getByText("Something broke.")).toBeTruthy();
  });
});
