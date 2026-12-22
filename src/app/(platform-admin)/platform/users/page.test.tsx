import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import {
  ACCOUNT,
  ACCOUNT_DETAIL,
} from "@/features/platform-admin/testing/fixtures";

import UsersPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/users/";
const DETAIL = "GET /api/platform-admin/users/acc1/";

async function openAccount() {
  fireEvent.click(
    await screen.findByRole("button", { name: "Open Hina Shah" })
  );
  return screen.findByRole("dialog", { name: "Hina Shah" });
}

describe("accounts", () => {
  it("lists accounts with role, hospital and last sign-in", async () => {
    stubNgoApi({ [LIST]: { body: page([ACCOUNT]) } });
    renderWithClient(<UsersPage />);
    const row = await screen.findByRole("button", { name: "Open Hina Shah" });
    expect(within(row).getByText("nurse@noor.example")).toBeTruthy();
    expect(within(row).getByText("Nurse")).toBeTruthy();
    expect(within(row).getByText(/Noor Mother/)).toBeTruthy();
    expect(
      row.querySelector('[data-label="Last sign-in"]')?.textContent
    ).toContain("7 Dec 2026");
    expect(within(row).getByText("Active")).toBeTruthy();
  });

  it("sends the filters it was given, and nothing else", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<UsersPage />);
    await screen.findByText("No accounts match");
    expect(calls[0].path).toBe("/api/platform-admin/users/");

    fireEvent.change(screen.getByLabelText("Filter by role"), {
      target: { value: "nurse" },
    });
    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "false" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("is_active")).toBe("false")
    );
    expect(calls.at(-1)?.search.get("role")).toBe("nurse");

    fireEvent.change(screen.getByLabelText("Search accounts"), {
      target: { value: "hina" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("search")).toBe("hina")
    );
  });

  it("filters by a role picked on the chart, on the server", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([ACCOUNT]) } });
    renderWithClient(<UsersPage />);
    const roles = await screen.findByRole("group", {
      name: "Accounts by role",
    });
    fireEvent.click(within(roles).getByRole("button", { name: /Nurse/ }));
    await waitFor(() => expect(calls.at(-1)?.search.get("role")).toBe("nurse"));
  });

  it("opens an account with its sessions and two-step status", async () => {
    stubNgoApi({
      [LIST]: { body: page([ACCOUNT]) },
      [DETAIL]: { body: ACCOUNT_DETAIL },
    });
    renderWithClient(<UsersPage />);
    const dialog = await openAccount();
    expect(await within(dialog).findByText("Open sessions")).toBeTruthy();
    expect(within(dialog).getByText("2")).toBeTruthy();
    expect(within(dialog).getByText("Off")).toBeTruthy();
  });

  it("will not suspend without a reason, then sends it", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([ACCOUNT]) },
      [DETAIL]: { body: ACCOUNT_DETAIL },
      "POST /api/platform-admin/users/acc1/suspend/": {
        body: { ...ACCOUNT_DETAIL, is_active: false },
      },
    });
    renderWithClient(<UsersPage />);
    const dialog = await openAccount();
    fireEvent.click(
      await within(dialog).findByRole("button", { name: "Suspend" })
    );

    const decision = await screen.findByRole("dialog", {
      name: "Suspend this account",
    });
    const confirm = within(decision).getByRole("button", {
      name: "Suspend account",
    }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);

    fireEvent.change(within(decision).getByLabelText(/reason/i), {
      target: { value: "left the hospital" },
    });
    expect(confirm.disabled).toBe(false);
    fireEvent.click(confirm);

    expect(await screen.findByText("Account suspended.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      reason: "left the hospital",
    });
  });

  it("sends a reset link without ever asking for a password", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([ACCOUNT]) },
      [DETAIL]: { body: ACCOUNT_DETAIL },
      "POST /api/platform-admin/users/acc1/force-password-reset/": {
        body: ACCOUNT_DETAIL,
      },
    });
    renderWithClient(<UsersPage />);
    const dialog = await openAccount();
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Force password reset",
      })
    );
    const decision = await screen.findByRole("dialog", {
      name: "Force a password reset",
    });
    expect(within(decision).queryByLabelText(/password/i)).toBeNull();
    fireEvent.click(
      within(decision).getByRole("button", { name: "Send reset link" })
    );
    expect(await screen.findByText("Reset link sent.")).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.pathname).toBe(
      "/api/platform-admin/users/acc1/force-password-reset/"
    );
  });

  it("offers Reactivate, not Suspend, for a suspended account, and no reset", async () => {
    stubNgoApi({
      [LIST]: { body: page([{ ...ACCOUNT, is_active: false }]) },
      [DETAIL]: {
        body: { ...ACCOUNT_DETAIL, is_active: false, active_sessions: 0 },
      },
    });
    renderWithClient(<UsersPage />);
    const dialog = await openAccount();
    expect(
      await within(dialog).findByRole("button", { name: "Reactivate" })
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Suspend" })
    ).toBeNull();
    expect(
      (
        within(dialog).getByRole("button", {
          name: "Force password reset",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
    expect(
      (
        within(dialog).getByRole("button", {
          name: "Revoke sessions",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("offers no action at all on a platform administrator", async () => {
    stubNgoApi({
      [LIST]: { body: page([ACCOUNT]) },
      [DETAIL]: { body: { ...ACCOUNT_DETAIL, is_platform_admin: true } },
    });
    renderWithClient(<UsersPage />);
    const dialog = await openAccount();
    expect(
      await within(dialog).findByText(/cannot be changed from the console/)
    ).toBeTruthy();
    expect(
      within(dialog).queryByRole("button", { name: "Suspend" })
    ).toBeNull();
    expect(
      within(dialog).queryByRole("button", { name: "Force password reset" })
    ).toBeNull();
  });

  it("says why an account could not be opened", async () => {
    stubNgoApi({
      [LIST]: { body: page([ACCOUNT]) },
      [DETAIL]: {
        status: 404,
        body: { detail: "Not found.", code: "not_found" },
      },
    });
    renderWithClient(<UsersPage />);
    const dialog = await screen.findByRole("button", {
      name: "Open Hina Shah",
    });
    fireEvent.click(dialog);
    expect(await screen.findByText("Not found.")).toBeTruthy();
  });
});
