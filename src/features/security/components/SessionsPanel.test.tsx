import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import type { AuthSession } from "../types";
import { SessionsPanel } from "./SessionsPanel";

resetNgoTestState();

const LIST = "GET /api/auth/sessions/";

const session = (over: Partial<AuthSession>): AuthSession => ({
  id: "s1",
  client_type: "web",
  device_name: "",
  platform: "web",
  app_version: "",
  user_agent: "Mozilla/5.0",
  created_at: "2026-12-06T08:00:00Z",
  last_used_at: "2026-12-08T09:30:00Z",
  expires_at: "2027-01-07T08:00:00Z",
  is_active: true,
  is_current: false,
  revoked_at: null,
  revoked_reason: "",
  ...over,
});

const THIS = session({ id: "s1", is_current: true });
const PHONE = session({
  id: "s2",
  client_type: "mobile",
  device_name: "Amna's Pixel",
  platform: "android",
  app_version: "1.4.0",
});
const OLD = session({
  id: "s3",
  is_active: false,
  revoked_at: "2026-12-05T10:00:00Z",
  revoked_reason: "password_changed",
});

const page = (results: AuthSession[], extra = {}) => ({
  count: results.length,
  page: 1,
  page_size: 20,
  total_pages: 1,
  next: null,
  previous: null,
  results,
  ...extra,
});

describe("sessions", () => {
  it("lists the devices, marks this one, and offers sign-out only for the others", async () => {
    stubNgoApi({ [LIST]: { body: page([THIS, PHONE]) } });
    renderWithClient(<SessionsPanel />);

    const here = (await screen.findByText("Web browser")).closest(
      ".mc-row"
    ) as HTMLElement;
    expect(within(here).getByText("This device")).toBeTruthy();
    expect(within(here).queryByRole("button")).toBeNull();

    const phone = screen
      .getByText("Amna's Pixel")
      .closest(".mc-row") as HTMLElement;
    expect(
      within(phone).getByText("Android phone · Mobile app · version 1.4.0")
    ).toBeTruthy();
    expect(
      within(phone).getByRole("button", { name: "Sign out Amna's Pixel" })
    ).toBeTruthy();
  });

  it("hides ended sessions until asked, and says why one ended", async () => {
    const { calls } = stubNgoApi({
      [LIST]: (req) =>
        req.search.get("include_revoked") === "true"
          ? { body: page([THIS, OLD]) }
          : { body: page([THIS]) },
    });
    renderWithClient(<SessionsPanel />);
    await screen.findByText("This device");
    expect(calls[0].search.has("include_revoked")).toBe(false);
    expect(screen.queryByText("Ended")).toBeNull();

    fireEvent.click(screen.getByLabelText("Show ended sessions"));
    const ended = (await screen.findByText("Ended")).closest(
      ".mc-row"
    ) as HTMLElement;
    expect(within(ended).getByText(/Password changed/)).toBeTruthy();
    expect(within(ended).queryByRole("button")).toBeNull();
  });

  it("signs out one other device", async () => {
    const { calls } = stubNgoApi({
      [LIST]: { body: page([THIS, PHONE]) },
      "POST /api/auth/sessions/s2/revoke/": {
        body: {
          detail: "Signed out.",
          session: { ...PHONE, is_active: false },
        },
      },
    });
    renderWithClient(<SessionsPanel />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Sign out Amna's Pixel" })
    );
    expect(
      await screen.findByText("Amna's Pixel was signed out.")
    ).toBeTruthy();
    expect(
      calls.some(
        (c) => c.method === "POST" && c.path === "/api/auth/sessions/s2/revoke/"
      )
    ).toBe(true);
  });

  it("signs out all other devices only after confirming, and stays signed in here", async () => {
    const leave = vi.fn();
    const { calls } = stubNgoApi({
      [LIST]: { body: page([THIS, PHONE]) },
      "POST /api/auth/sessions/revoke-all/": {
        body: { detail: "Done.", revoked: 1, kept_current: true },
      },
    });
    renderWithClient(<SessionsPanel onSignedOutEverywhere={leave} />);
    await screen.findByText("Amna's Pixel");
    fireEvent.click(
      screen.getByRole("button", { name: "Sign out of all other devices" })
    );
    expect(calls.filter((c) => c.method === "POST")).toHaveLength(0);

    fireEvent.click(
      await screen.findByRole("button", { name: "Sign them out" })
    );
    expect(
      await screen.findByText("Signed out of 1 other device.")
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      keep_current: true,
    });
    expect(leave).not.toHaveBeenCalled();
  });

  it("has nothing to sign out when no other device is signed in", async () => {
    stubNgoApi({ [LIST]: { body: page([THIS]) } });
    renderWithClient(<SessionsPanel />);
    await screen.findByText("This device");
    expect(
      (
        screen.getByRole("button", {
          name: "Sign out of all other devices",
        }) as HTMLButtonElement
      ).disabled
    ).toBe(true);
  });

  it("signs out everywhere, this device included, then leaves for the sign-in page", async () => {
    const leave = vi.fn();
    const { calls } = stubNgoApi({
      [LIST]: { body: page([THIS, PHONE]) },
      "POST /api/auth/sessions/revoke-all/": {
        body: { detail: "Done.", revoked: 2, kept_current: false },
      },
    });
    renderWithClient(
      <SessionsPanel
        signInPath="/login?portal=ngo"
        onSignedOutEverywhere={leave}
      />
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Sign out everywhere" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Sign out everywhere" })
    );

    expect(
      await screen.findByText(/You were signed out everywhere/)
    ).toBeTruthy();
    expect(calls.find((c) => c.method === "POST")?.body).toEqual({
      keep_current: false,
    });
    await waitFor(() =>
      expect(leave).toHaveBeenCalledWith("/login?portal=ngo")
    );
  });

  it("does not leave if the server refuses", async () => {
    const leave = vi.fn();
    stubNgoApi({
      [LIST]: { body: page([THIS, PHONE]) },
      "POST /api/auth/sessions/revoke-all/": {
        status: 400,
        body: { keep_current: ["Must be true or false."] },
      },
    });
    renderWithClient(<SessionsPanel onSignedOutEverywhere={leave} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Sign out everywhere" })
    );
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: "Sign out everywhere" })
    );
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(leave).not.toHaveBeenCalled();
  });

  it("says plainly when the list cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Something went wrong." } },
    });
    renderWithClient(<SessionsPanel />);
    expect(
      await screen.findByText("Could not load your sessions")
    ).toBeTruthy();
  });
});
