import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { ReferralsTab } from "./ReferralsTab";
import { VisitsTab } from "./VisitsTab";

resetNgoTestState();

const MEMBER = {
  id: "m1",
  name: "Rabia Noor",
  phone: "",
  area: {
    country_code: "PK",
    admin1: { id: 5, name: "Punjab" },
    admin2: null,
    village: "Chak 12",
  },
  age_years: null,
  date_of_birth: null,
  expected_delivery_month: null,
  home_location: null,
  assigned_worker: null,
  app_linked: false,
  status: "active",
  deidentified: false,
  last_visit_at: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-12-02T10:00:00Z",
};

const CHECKLIST = {
  id: "c1",
  name: "Antenatal home visit",
  description: "",
  phase: "antenatal",
  version: 2,
  status: "published",
  items: [
    {
      code: "iron_tablets",
      label: "Is she taking iron tablets?",
      type: "yes_no",
      required: true,
    },
  ],
  published_at: "2026-11-01T00:00:00Z",
  retired_at: null,
  created_at: "2026-11-01T00:00:00Z",
  updated_at: "2026-11-01T00:00:00Z",
};

const VISIT = {
  id: "v1",
  member_id: "m1",
  worker: { id: "w1", name: "Imran Ali" },
  visited_at: "2026-12-01T09:00:00Z",
  checkin: {
    method: "gps",
    latitude: "33.1",
    longitude: "72.7",
    accuracy_m: 10,
    captured_at: null,
    distance_from_home_m: 820,
    far_from_home: true,
  },
  checklist: { id: "c1", name: "Antenatal home visit", version: 2 },
  answers: { iron_tablets: true },
  phase: "antenatal",
  danger_signs: [
    { code: "bleeding", label: "Bleeding", severity: "emergency" },
  ],
  danger_severity: "emergency",
  advice: { en: "Go to the hospital now.", ur: "" },
  outcome: "referred",
  notes: "Family has a car.",
  screenings: [
    {
      id: "s1",
      context: "home_visit",
      home_visit_id: "v1",
      camp_id: null,
      measured_at: "2026-12-01T09:10:00Z",
      values: { systolic_bp: 150, diastolic_bp: 95, heart_rate: null },
      glucose_context: null,
      level: "high",
      reasons: [],
      suggested_referral: { urgency: "urgent", text: "Refer today." },
      evaluated_with: "platform table",
      created_at: "2026-12-01T09:10:00Z",
    },
  ],
  referral_ids: ["r1"],
  corrects: null,
  deidentified: false,
  created_at: "2026-12-01T09:11:00Z",
};

const REFERRAL = {
  id: "r1",
  member: { id: "m1", name: "Rabia Noor", deidentified: false },
  hospital: { id: "h1", name: "City Hospital" },
  location: null,
  urgency: "urgent",
  reasons: [],
  status: "sent",
  status_label: "Sent",
  outcome: "Sent to City Hospital; not opened yet.",
  outcome_reason: null,
  outcome_reason_label: null,
  sent_by: "Nadia Rauf",
  sent_at: "2026-12-01T10:00:00Z",
  received_at: null,
  outcome_at: null,
  cancelled_at: null,
  home_visit_id: "v1",
};

const COMMON = {
  "GET /api/ngo/members/": { body: page([]) },
  "GET /api/ngo/community-members/": { body: page([MEMBER]) },
};

/** The table row among the places a name appears. */
const rowOf = (found: HTMLElement[]) =>
  found.map((e) => e.closest("tr")).find(Boolean)!;

describe("Community: home visits", () => {
  it("lists visits with the woman's name, danger signs and the far-from-home flag", async () => {
    stubNgoApi({
      ...COMMON,
      "GET /api/ngo/home-visits/": { body: page([VISIT]) },
      "GET /api/ngo/visit-checklists/": { body: page([CHECKLIST]) },
    });
    renderWithClient(<VisitsTab />);
    // Her name is also in the danger-sign list beside the chart: read the row.
    const row = rowOf(await screen.findAllByText("Rabia Noor"));
    expect(within(row).getByText("Imran Ali")).toBeTruthy();
    expect(within(row).getByText("1 danger sign")).toBeTruthy();
    expect(within(row).getByText("Far from home")).toBeTruthy();
  });

  it("shows answers under the checklist's own question, and says the screening is not a diagnosis", async () => {
    stubNgoApi({
      ...COMMON,
      "GET /api/ngo/home-visits/": { body: page([VISIT]) },
      "GET /api/ngo/visit-checklists/": { body: page([CHECKLIST]) },
    });
    renderWithClient(<VisitsTab />);
    await screen.findAllByText("Rabia Noor");
    fireEvent.click(screen.getByRole("button", { name: "Details" }));
    expect(await screen.findByText("Is she taking iron tablets?")).toBeTruthy();
    expect(screen.getByText("Yes")).toBeTruthy();
    expect(screen.getByText("Go to the hospital now.")).toBeTruthy();
    expect(screen.getByText(/not a diagnosis/)).toBeTruthy();
    expect(screen.getByText(/820 m from her home/)).toBeTruthy();
  });

  it("filters on the server", async () => {
    const { calls } = stubNgoApi({
      ...COMMON,
      "GET /api/ngo/home-visits/": { body: page([]) },
      "GET /api/ngo/visit-checklists/": { body: page([]) },
    });
    renderWithClient(<VisitsTab />);
    await screen.findByText("No visits match.");
    fireEvent.click(screen.getByLabelText("With a danger sign"));
    fireEvent.change(screen.getByLabelText("From"), {
      target: { value: "2026-11-01" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/home-visits/" &&
            c.search.get("danger_signs") === "true" &&
            c.search.get("from") === "2026-11-01"
        )
      ).toBe(true)
    );
  });
});

describe("Community: referrals", () => {
  const HOSPITAL = {
    id: "h1",
    name: "City Hospital",
    city: "Rawalpindi",
    locations: [{ id: "l1", name: "Main branch" }],
  };

  it("lists referrals with urgency and status", async () => {
    stubNgoApi({
      ...COMMON,
      "GET /api/ngo/referrals/": { body: page([REFERRAL]) },
    });
    renderWithClient(<ReferralsTab />);
    // The hospital is also in the chart of where women were sent: read the row.
    const row = rowOf(await screen.findAllByText("City Hospital"));
    expect(screen.getAllByText("Urgent").length).toBeGreaterThan(0);
    // "Sent" is also a filter choice, so read the referral's own row.
    expect(row.textContent).toContain("Sent");
  });

  it("shows the history and the note that nothing clinical comes back", async () => {
    stubNgoApi({
      ...COMMON,
      "GET /api/ngo/referrals/": { body: page([REFERRAL]) },
      "GET /api/ngo/referrals/r1/": {
        body: {
          ...REFERRAL,
          note: "She feels dizzy.",
          events: [
            {
              type: "sent",
              label: "Sent",
              side: "ngo",
              reason: null,
              reason_label: null,
              by: "Nadia Rauf",
              at: "2026-12-01T10:00:00Z",
            },
          ],
        },
      },
    });
    renderWithClient(<ReferralsTab />);
    await screen.findAllByText("City Hospital");
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    expect(await screen.findByText(/She feels dizzy/)).toBeTruthy();
    expect(screen.getByText(/Nothing clinical comes back/)).toBeTruthy();
  });

  it("cancels only with a reason, and only while the hospital has not acted", async () => {
    const { calls } = stubNgoApi({
      ...COMMON,
      "GET /api/ngo/referrals/": {
        body: page([
          REFERRAL,
          {
            ...REFERRAL,
            id: "r2",
            status: "enrolled",
            status_label: "Enrolled",
          },
        ]),
      },
      "POST /api/ngo/referrals/r1/cancel/": {
        body: { ...REFERRAL, status: "cancelled" },
      },
    });
    renderWithClient(<ReferralsTab />);
    await screen.findAllByText("City Hospital");
    // Only the sent one offers it.
    expect(screen.getAllByRole("button", { name: "Cancel" })).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    fireEvent.change(screen.getByLabelText("Why cancel?"), {
      target: { value: "went_elsewhere" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm cancel" }));
    await waitFor(() =>
      expect(calls.some((c) => c.pathname.endsWith("/cancel/"))).toBe(true)
    );
    expect(calls.find((c) => c.pathname.endsWith("/cancel/"))!.body).toEqual({
      reason: "went_elsewhere",
    });
  });

  it("sends a referral only after her agreement is confirmed", async () => {
    const { calls } = stubNgoApi({
      ...COMMON,
      "GET /api/ngo/referrals/": { body: page([]) },
      "GET /api/ngo/hospitals/": { body: { results: [HOSPITAL] } },
      "POST /api/ngo/referrals/": { status: 201, body: REFERRAL },
    });
    renderWithClient(<ReferralsTab />);
    await screen.findByText("No referrals match.");
    fireEvent.click(screen.getByRole("button", { name: "New referral" }));
    await screen.findByRole("option", { name: /City Hospital/ });
    await screen.findByRole("option", { name: /Rabia Noor/ });
    fireEvent.change(screen.getByLabelText("Woman"), {
      target: { value: "m1" },
    });
    fireEvent.change(screen.getByLabelText("Hospital"), {
      target: { value: "h1" },
    });
    fireEvent.change(screen.getByLabelText("Branch (optional)"), {
      target: { value: "l1" },
    });
    fireEvent.change(screen.getByLabelText("How urgent"), {
      target: { value: "urgent" },
    });
    const send = screen.getByRole("button", {
      name: "Send referral",
    }) as HTMLButtonElement;
    expect(send.disabled).toBe(true);
    fireEvent.click(screen.getByLabelText(/she agrees to this referral/));
    expect(send.disabled).toBe(false);
    fireEvent.click(send);
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      member: "m1",
      to_organization: "h1",
      to_location: "l1",
      urgency: "urgent",
      note: "",
      consent: {
        acknowledged: true,
        method: "verbal",
        text_version: "2026-12-04",
      },
    });
    // The hospital list asked only for hospitals that accept community referrals.
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/ngo/hospitals/" &&
          c.search.get("purpose") === "referral"
      )
    ).toBe(true);
  });

  it("shows the server's refusal when a hospital will not take referrals", async () => {
    stubNgoApi({
      ...COMMON,
      "GET /api/ngo/referrals/": { body: page([]) },
      "GET /api/ngo/hospitals/": { body: { results: [HOSPITAL] } },
      "POST /api/ngo/referrals/": {
        status: 409,
        body: {
          detail: "This hospital is not taking community referrals.",
          code: "hospital_not_accepting",
        },
      },
    });
    renderWithClient(<ReferralsTab />);
    await screen.findByText("No referrals match.");
    fireEvent.click(screen.getByRole("button", { name: "New referral" }));
    await screen.findByRole("option", { name: /City Hospital/ });
    await screen.findByRole("option", { name: /Rabia Noor/ });
    fireEvent.change(screen.getByLabelText("Woman"), {
      target: { value: "m1" },
    });
    fireEvent.change(screen.getByLabelText("Hospital"), {
      target: { value: "h1" },
    });
    fireEvent.click(screen.getByLabelText(/she agrees to this referral/));
    fireEvent.click(screen.getByRole("button", { name: "Send referral" }));
    expect(
      await screen.findByText(
        "This hospital is not taking community referrals."
      )
    ).toBeTruthy();
  });
});
