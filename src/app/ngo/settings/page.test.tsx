import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoSettingsPage from "./page";

resetNgoTestState();

const PROFILE = {
  id: "n1",
  name: "Sehat Trust",
  email: "info@sehat.org",
  phone: "+923001234567",
  website: "https://sehat.org",
  country_code: "PK",
  province: "Punjab",
  district: "Rawalpindi",
  address: "12 Mall Road",
  registration_number: "REG-1",
  status: "verified",
  status_label: "Verified",
  badge: "Verified by MomCare",
  verified_at: "2026-10-01T00:00:00Z",
};

const settings = (admin: boolean) => ({
  profile: PROFILE,
  profile_editable: admin,
  notification_preferences: {
    muted_in_app_types: ["band_low_battery"],
    mutable_types: [
      { type: "band_low_battery", label: "Band low battery" },
      { type: "band_offline", label: "Band offline" },
    ],
  },
  members: {
    active: 2,
    deactivated: 0,
    manage_url: "/api/ngo/members/",
    can_manage: admin,
  },
});

const MEMBER = {
  id: "m1",
  email: "coord@sehat.org",
  first_name: "Sana",
  last_name: "Iqbal",
  phone: null,
  role: "ngo_coordinator",
  role_name: "NGO Coordinator",
  is_active: true,
  invite_pending: true,
  last_login: null,
  created_at: "2026-11-01T00:00:00Z",
};

describe("NGO settings page", () => {
  it("shows the verified details and lets an admin save only what changed", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "PATCH /api/ngo/profile/": {
        body: { ...PROFILE, phone: "+923009999999" },
      },
    });
    renderWithClient(<NgoSettingsPage />);
    expect(await screen.findByText("REG-1")).toBeTruthy();
    expect(screen.getByText("Verified by MomCare")).toBeTruthy();

    const save = screen.getByRole("button", { name: "Save changes" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "+923009999999" },
    });
    fireEvent.click(save);
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        phone: "+923009999999",
      })
    );
    expect(await screen.findByText("Contact details saved.")).toBeTruthy();
  });

  it("offers a coordinator no way to edit contact details or manage the team", async () => {
    stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(false) },
      "GET /api/ngo/members/": { body: page([MEMBER]) },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(screen.getByText(/Only an NGO administrator/)).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Team" }));
    expect(await screen.findByText("Sana Iqbal")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Invite a member" })
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "Deactivate" })).toBeNull();
  });

  it("puts Invite a member on the same row as the tab names", async () => {
    stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/ngo/members/": { body: page([MEMBER]) },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Team" }));
    const invite = await screen.findByRole("button", {
      name: "Invite a member",
    });
    const tabRow = screen.getByRole("tablist").parentElement!;
    expect(tabRow.contains(invite)).toBe(true);
  });

  it("invites a member and says whether the email left", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/ngo/members/": { body: page([MEMBER]) },
      "POST /api/ngo/members/": {
        status: 201,
        body: {
          ...MEMBER,
          id: "m2",
          email_sent: false,
          email_status: "failed",
        },
      },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Team" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "Invite a member" })
    );
    fireEvent.change(screen.getByLabelText("First name"), {
      target: { value: "Zara" },
    });
    fireEvent.change(screen.getByLabelText("Email"), {
      target: { value: "zara@sehat.org" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send invitation" }));

    expect(await screen.findByText(/could not be sent/)).toBeTruthy();
    const posted = calls.find((c) => c.method === "POST")?.body as Record<
      string,
      unknown
    >;
    expect(posted).toMatchObject({
      first_name: "Zara",
      email: "zara@sehat.org",
      role: "ngo_coordinator",
    });
    // A blank phone is left out, never sent as an empty string.
    expect(posted.phone).toBeUndefined();
  });

  it("asks twice before deactivating a member", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/ngo/members/": {
        body: page([{ ...MEMBER, invite_pending: false }]),
      },
      "POST /api/ngo/members/m1/deactivate/": {
        body: { ...MEMBER, is_active: false, sessions_ended: 1 },
      },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Team" }));
    fireEvent.click(await screen.findByRole("button", { name: "Deactivate" }));
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    fireEvent.click(
      screen.getByRole("button", { name: /Confirm: sign them out/ })
    );
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/members/m1/deactivate/")
      ).toBe(true)
    );
  });

  it("saves the notices a member chooses to keep, as the muted list", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "PATCH /api/ngo/notification-preferences/": {
        body: settings(true).notification_preferences,
      },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Notifications" }));
    // "Band low battery" starts muted (unticked); untick "Band offline" too.
    fireEvent.click(screen.getByLabelText("Band offline"));
    fireEvent.click(screen.getByRole("button", { name: "Save preferences" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "PATCH")?.body).toEqual({
        muted_in_app_types: ["band_low_battery", "band_offline"],
      })
    );
  });

  it("adds a service area through the province and district pickers", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/ngo/service-areas/": { body: page([]) },
      "GET /api/meta/admin-areas/": (c) =>
        c.search.get("level") === "1"
          ? {
              body: page([
                {
                  id: 5,
                  name: "Punjab",
                  level: 1,
                  country_code: "PK",
                  parent_id: null,
                },
              ]),
            }
          : {
              body: page([
                {
                  id: 51,
                  name: "Attock",
                  level: 2,
                  country_code: "PK",
                  parent_id: 5,
                },
              ]),
            },
      "POST /api/ngo/service-areas/": {
        status: 201,
        body: { id: "s1", label: "Attock, Punjab", is_active: true },
      },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Service areas" }));
    await screen.findByText("No service areas yet.");
    const province = await screen.findByLabelText("Province");
    await screen.findByRole("option", { name: "Punjab" });
    fireEvent.change(province, { target: { value: "5" } });
    await screen.findByRole("option", { name: "Attock" });
    fireEvent.change(screen.getByLabelText("District"), {
      target: { value: "51" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add area" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        country_code: "PK",
        admin1: 5,
        admin2: 51,
      })
    );
  });
});

describe("NGO settings page: security", () => {
  const ON = {
    enabled: true,
    pending_setup: false,
    confirmed_at: "2026-12-01T09:00:00Z",
    recovery_codes_remaining: 10,
    required: false,
    this_session_verified: true,
  };
  const SESSIONS = {
    count: 0,
    page: 1,
    page_size: 20,
    total_pages: 1,
    next: null,
    previous: null,
    results: [],
  };

  it("shows an administrator where they are signed in and their two-step sign-in", async () => {
    stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/auth/sessions/": { body: SESSIONS },
      "GET /api/auth/mfa/": { body: ON },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Security" }));
    expect(await screen.findByText("Where you are signed in")).toBeTruthy();
    expect(await screen.findByText("Two-step sign-in")).toBeTruthy();
    expect(await screen.findByText(/Recovery codes left/)).toBeTruthy();
  });

  it("shows a coordinator their sessions but no two-step sign-in, and never asks for it", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(false) },
      "GET /api/auth/sessions/": { body: SESSIONS },
      "GET /api/auth/mfa/": { body: ON },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    fireEvent.click(screen.getByRole("tab", { name: "Security" }));
    expect(await screen.findByText("Where you are signed in")).toBeTruthy();
    expect(screen.queryByText("Two-step sign-in")).toBeNull();
    expect(calls.some((c) => c.pathname === "/api/auth/mfa/")).toBe(false);
  });

  it("asks for nothing about security until the tab is opened", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/settings/": { body: settings(true) },
      "GET /api/auth/sessions/": { body: SESSIONS },
      "GET /api/auth/mfa/": { body: ON },
    });
    renderWithClient(<NgoSettingsPage />);
    await screen.findByText("REG-1");
    // Who is signed in (the shell asks it anyway; the page shows the person at
    // the top) is not a security call. Sessions and two-step sign-in are.
    expect(
      calls.some(
        (c) =>
          c.pathname.startsWith("/api/auth/") && c.pathname !== "/api/auth/me/"
      )
    ).toBe(false);
  });
});
