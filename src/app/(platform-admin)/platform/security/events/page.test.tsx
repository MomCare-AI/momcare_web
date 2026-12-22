import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { EVENTS } from "@/features/platform-admin/testing/oversight";

import AuthEventsPage from "./page";

vi.mock("next/navigation", () => ({
  usePathname: () => "/platform/security/events",
}));

resetNgoTestState();

const LIST = "GET /api/platform-admin/security/auth-events/";

describe("sign-in events", () => {
  it("shows what happened, to which kind of account, where from and why", async () => {
    stubNgoApi({ [LIST]: { body: EVENTS } });
    renderWithClient(<AuthEventsPage />);

    const table = await screen.findByRole("list", { name: "Sign-in events" });
    const failed = within(table)
      .getByText("Login failed")
      .closest("li") as HTMLElement;
    expect(within(failed).getByText("bad_password")).toBeTruthy();
    expect(
      within(failed).getByText(
        "Hospital admin · Hospital portal · Web · Network 203.0.113.0/24"
      )
    ).toBeTruthy();

    const mfa = within(table)
      .getByText("Two-factor code failed")
      .closest("li") as HTMLElement;
    expect(within(mfa).getByText("Unknown account · Phone")).toBeTruthy();
  });

  it("never shows an email address or a full network address", async () => {
    stubNgoApi({ [LIST]: { body: EVENTS } });
    const { container } = renderWithClient(<AuthEventsPage />);
    await screen.findByRole("list", { name: "Sign-in events" });
    expect(container.textContent).not.toMatch(/@/);
    expect(container.textContent).not.toMatch(/\b\d+\.\d+\.\d+\.\d+(?!\/)\b/);
  });

  it("asks for the kinds and dates she picks, from the first page", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: EVENTS } });
    renderWithClient(<AuthEventsPage />);
    await screen.findByRole("list", { name: "Sign-in events" });

    fireEvent.change(screen.getByLabelText("Kind"), {
      target: { value: "login_failed,login_locked_out" },
    });
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-12-01" },
    });
    fireEvent.change(screen.getByLabelText("To"), {
      target: { value: "2026-12-07" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("kind") === "login_failed,login_locked_out" &&
            c.search.get("from") === "2026-12-01" &&
            c.search.get("to") === "2026-12-07"
        )
      ).toBe(true)
    );
  });

  it("says plainly when nothing matches or the period is refused", async () => {
    stubNgoApi({ [LIST]: { body: { ...EVENTS, count: 0, results: [] } } });
    const first = renderWithClient(<AuthEventsPage />);
    expect(await screen.findByText("No events")).toBeTruthy();
    first.unmount();

    stubNgoApi({
      [LIST]: {
        status: 400,
        body: { to: ["The period cannot end in the future."] },
      },
    });
    renderWithClient(<AuthEventsPage />);
    expect(await screen.findByText("Could not load the events")).toBeTruthy();
    expect(
      screen.getByText("The period cannot end in the future.")
    ).toBeTruthy();
  });
});
