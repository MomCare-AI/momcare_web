import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { MembersTab } from "./MembersTab";

resetNgoTestState();

const AREA = {
  country_code: "PK",
  admin1: { id: 5, name: "Punjab" },
  admin2: null,
  village: "Chak 12 GB",
};

const RABIA = {
  id: "m1",
  name: "Rabia Noor",
  phone: "+923001112233",
  area: AREA,
  age_years: 24,
  date_of_birth: null,
  expected_delivery_month: "2027-02",
  home_location: null,
  assigned_worker: null,
  app_linked: false,
  status: "active",
  deidentified: false,
  last_visit_at: "2026-12-01T09:00:00Z",
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
};
const GONE = {
  ...RABIA,
  id: "m2",
  name: "",
  phone: "",
  status: "withdrawn",
  deidentified: true,
  assigned_worker: null,
  last_visit_at: null,
};

const DETAIL = {
  ...RABIA,
  consents: {
    community_outreach: {
      status: "granted",
      text_version: "2026-12-04",
      method: "verbal",
      changed_at: "2026-11-01T00:00:00Z",
    },
    home_location: {
      status: "not_asked",
      text_version: null,
      method: null,
      changed_at: null,
    },
  },
  visits: [
    {
      id: "v1",
      member_id: "m1",
      worker: { id: "w1", name: "Imran Ali" },
      visited_at: "2026-12-01T09:00:00Z",
      danger_signs: [
        { code: "bleeding", label: "Bleeding", severity: "emergency" },
      ],
      danger_severity: "emergency",
    },
  ],
  referrals: [
    {
      id: "r1",
      hospital: { id: "h1", name: "City Hospital" },
      outcome: "Sent to City Hospital; not opened yet.",
    },
  ],
};

const TEAM = [
  {
    id: "w1",
    email: "imran@ngo.org",
    first_name: "Imran",
    last_name: "Ali",
    phone: null,
    role: "ngo_field_worker",
    role_name: "Field worker",
    is_active: true,
    invite_pending: false,
    last_login: null,
    created_at: "2026-01-01T00:00:00Z",
  },
];

const ROUTES = {
  "GET /api/ngo/community-members/": { body: page([RABIA, GONE]) },
  "GET /api/ngo/community-members/m1/": { body: DETAIL },
  "GET /api/ngo/members/": { body: page(TEAM) },
  "GET /api/meta/admin-areas/": { body: page([]) },
};

describe("Community: women", () => {
  it("lists women, and shows no name for one who withdrew consent", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<MembersTab />);
    expect(await screen.findByText("Rabia Noor")).toBeTruthy();
    expect(screen.getByText("Details removed")).toBeTruthy();
    // "Consent withdrawn" is also a filter choice, so read the woman's own row.
    const row = screen.getByText("Details removed").closest("tr")!;
    expect(row.textContent).toContain("Consent withdrawn");
    expect(row.textContent).toContain("Never");
  });

  it("searches and filters on the server", async () => {
    const { calls } = stubNgoApi(ROUTES);
    renderWithClient(<MembersTab />);
    await screen.findByText("Rabia Noor");
    fireEvent.change(screen.getByLabelText("Search"), {
      target: { value: "chak" },
    });
    fireEvent.change(screen.getByLabelText("Status"), {
      target: { value: "active" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.search.get("search") === "chak" &&
            c.search.get("status") === "active"
        )
      ).toBe(true)
    );
  });

  it("opens her record with consent, visits and referrals", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    const dialog = await screen.findByRole("dialog");
    // The panel opens on "Loading…" and fills in when her record arrives.
    await within(dialog).findByText("Keep her details and record home visits");
    expect(dialog.textContent).toContain("Agreed");
    expect(dialog.textContent).toContain("Not asked");
    expect(dialog.textContent).toContain("1 danger sign");
    expect(dialog.textContent).toContain("City Hospital");
  });

  it("saves an edit on the copy it was opened from", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/community-members/m1/": { body: DETAIL },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit details" })
    );
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "+923004445566" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")!.body).toMatchObject({
      name: "Rabia Noor",
      phone: "+923004445566",
      village: "Chak 12 GB",
      admin1: 5,
      country_code: "PK",
      base_updated_at: RABIA.updated_at,
    });
  });

  it("shows the server's words when someone else changed the record first", async () => {
    stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/community-members/m1/": {
        status: 409,
        body: {
          detail: "Someone changed this record since you opened it.",
          code: "conflict",
        },
      },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit details" })
    );
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(
      await screen.findByText(
        "Someone changed this record since you opened it."
      )
    ).toBeTruthy();
  });

  it("reloads her record after a conflict and keeps the typed edit (review batch 43)", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/community-members/m1/": {
        status: 409,
        body: {
          detail: "Someone changed this record since you opened it.",
          code: "conflict",
        },
      },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit details" })
    );
    const reads = () =>
      calls.filter(
        (c) =>
          c.method === "GET" && c.pathname.endsWith("/community-members/m1/")
      ).length;
    const before = reads();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await screen.findByText("Someone changed this record since you opened it.");
    await waitFor(() => expect(reads()).toBeGreaterThan(before));
    // Still editing: the Save button of the open form is there to try again.
    expect(screen.getByRole("button", { name: "Save" })).toBeTruthy();
  });

  it("drops the typed copy of her details once she is de-identified (review batch 46)", async () => {
    let withdrawn = false;
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/community-members/m1/": () => ({
        body: withdrawn
          ? {
              ...DETAIL,
              name: "",
              phone: "",
              deidentified: true,
              status: "withdrawn",
            }
          : DETAIL,
      }),
      "PATCH /api/ngo/community-members/m1/": () => {
        withdrawn = true;
        return {
          status: 409,
          body: {
            detail: "Her details were removed.",
            code: "member_deidentified",
          },
        };
      },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "Edit details" })
    );
    expect(screen.getByDisplayValue("Rabia Noor")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(screen.queryByDisplayValue("Rabia Noor")).toBeNull()
    );
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });

  it("assigns her to a person, or to nobody", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/community-members/m1/assign/": { body: RABIA },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    const select = await screen.findByLabelText("Assigned to");
    // The list's own "Looked after by" filter also names her, so look inside the panel.
    await within(screen.getByRole("dialog")).findByRole("option", {
      name: "Imran Ali",
    });
    fireEvent.change(select, { target: { value: "w1" } });
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/assign/"))).toBe(true)
    );
    expect(calls.find((c) => c.pathname.endsWith("/assign/"))!.body).toEqual({
      worker: "w1",
    });
  });

  it("records a consent change with the wording version", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/community-members/m1/consent/": { body: RABIA },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Record a change she told you about",
      })
    );
    fireEvent.change(screen.getByLabelText("About"), {
      target: { value: "home_location" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Record" }));
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/consent/"))).toBe(true)
    );
    expect(calls.find((c) => c.pathname.endsWith("/consent/"))!.body).toEqual({
      purpose: "home_location",
      status: "granted",
      method: "verbal",
      text_version: "2026-12-04",
    });
  });

  it("will not withdraw her main consent until the loss of her details is acknowledged", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/community-members/m1/consent/": { body: RABIA },
    });
    renderWithClient(<MembersTab />);
    fireEvent.click(
      await screen.findByRole("button", { name: "Open Rabia Noor" })
    );
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Record a change she told you about",
      })
    );
    fireEvent.change(screen.getByLabelText("She now"), {
      target: { value: "withdrawn" },
    });
    const record = screen.getByRole("button", {
      name: "Record",
    }) as HTMLButtonElement;
    expect(record.disabled).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    expect(record.disabled).toBe(false);
    fireEvent.click(record);
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/consent/"))).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname.endsWith("/consent/"))!.body
    ).toMatchObject({
      purpose: "community_outreach",
      status: "withdrawn",
    });
  });
});
