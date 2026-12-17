import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoEmergenciesPage from "./page";

resetNgoTestState();

const BASE = {
  id: "c1",
  source: "mother_sos",
  status: "requested",
  status_label: "Requested",
  severity: "critical",
  severity_label: "Critical",
  area: { label: "Attock, Punjab", province: "Punjab", district: "Attock" },
  destination_hospital: null,
  eta_at: null,
  eta_minutes: null,
  timings: { requested_at: new Date().toISOString() },
  is_owner: false,
  ambulance: null,
  access: { active: false, expires_at: null },
  location: null,
  callback_phone: null,
  eta: null,
  cancelled_by: null,
  cancel_reason: null,
  outcome_note: null,
};

const OWNED = {
  ...BASE,
  status: "accepted",
  status_label: "Accepted",
  is_owner: true,
  destination_hospital: { id: "h1", name: "City Women's Hospital" },
  access: { active: true, expires_at: "2026-12-09T12:00:00Z" },
  location: {
    latitude: 33.77,
    longitude: 72.36,
    accuracy_m: 25,
    address: "House 4, Attock",
    updated_at: null,
  },
  callback_phone: "+923001112222",
  events: [
    {
      id: "e1",
      at: "2026-12-08T10:00:00Z",
      type: "accepted",
      type_label: "Accepted",
      side: "ngo",
      note: "",
    },
  ],
};

describe("NGO emergencies page", () => {
  it("lists waiting requests with their urgency and area, and no patient details", async () => {
    stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([BASE]) },
    });
    renderWithClient(<NgoEmergenciesPage />);
    expect(await screen.findByText("Attock, Punjab")).toBeTruthy();
    expect(screen.getByText("Critical")).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/\+92|House 4/);
  });

  it("accepts a request that is waiting", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([BASE]) },
      "GET /api/ngo/emergencies/c1/": { body: BASE },
      "POST /api/ngo/emergencies/c1/accept/": { body: OWNED },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    // Before accepting, her location and phone are explained, never shown.
    expect(await screen.findByText(/shared only with the NGO/)).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", { name: "Accept this request" })
    );
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/emergencies/c1/accept/")
      ).toBe(true)
    );
  });

  it("shows her location and phone to the owning NGO while access is live, and asks a reason before cancelling", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([OWNED]) },
      "GET /api/ngo/emergencies/c1/": { body: OWNED },
      "GET /api/ngo/coordination-notes/": { body: page([]) },
      "POST /api/ngo/emergencies/c1/cancel/": {
        body: { ...OWNED, status: "cancelled" },
      },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "Our cases" }));
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    const dialog = await screen.findByRole("dialog", {
      name: "Emergency case",
    });
    expect(await within(dialog).findByText("House 4, Attock")).toBeTruthy();
    expect(
      within(dialog).getByRole("link", { name: "+923001112222" })
    ).toBeTruthy();

    fireEvent.click(
      within(dialog).getByRole("button", { name: "Cancel the case" })
    );
    const confirm = within(dialog).getByRole("button", { name: "Confirm" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(
      within(dialog).getByLabelText(/Why is the case being cancelled/),
      {
        target: { value: " Mother is safe " },
      }
    );
    fireEvent.click(confirm);
    await waitFor(() =>
      expect(calls.find((c) => c.pathname.endsWith("/cancel/"))?.body).toEqual({
        reason: "Mother is safe",
      })
    );
  });

  it("dispatches only an available ambulance", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([OWNED]) },
      "GET /api/ngo/emergencies/c1/": { body: OWNED },
      "GET /api/ngo/coordination-notes/": { body: page([]) },
      "GET /api/ngo/ambulances/": {
        body: page([
          {
            id: "a1",
            registration_number: "ISB-101",
            vehicle_type_label: "Basic life support",
            status: "available",
          },
          {
            id: "a2",
            registration_number: "ISB-202",
            vehicle_type_label: "Basic life support",
            status: "busy",
          },
        ]),
      },
      "POST /api/ngo/emergencies/c1/dispatch/": {
        body: { ...OWNED, status: "dispatched" },
      },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "Our cases" }));
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    const dialog = await screen.findByRole("dialog", {
      name: "Emergency case",
    });
    fireEvent.click(
      await within(dialog).findByRole("button", {
        name: "Dispatch an ambulance",
      })
    );
    await within(dialog).findByRole("option", { name: /ISB-101/ });
    expect(
      within(dialog).queryByRole("option", { name: /ISB-202/ })
    ).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Ambulance"), {
      target: { value: "a1" },
    });
    fireEvent.change(within(dialog).getByLabelText(/Expected arrival/), {
      target: { value: "12" },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Dispatch" }));
    await waitFor(() =>
      expect(
        calls.find((c) => c.pathname.endsWith("/dispatch/"))?.body
      ).toEqual({
        ambulance: "a1",
        eta_minutes: 12,
      })
    );
  });

  it("shows the server's refusal when a step is not allowed", async () => {
    stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([BASE]) },
      "GET /api/ngo/emergencies/c1/": { body: BASE },
      "POST /api/ngo/emergencies/c1/accept/": {
        status: 409,
        body: {
          detail: "Another NGO accepted this request first.",
          code: "already_accepted",
        },
      },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Accept this request" })
    );
    expect(
      await screen.findByText("Another NGO accepted this request first.")
    ).toBeTruthy();
  });

  it("reloads the case after a refused accept (review batch 43)", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([BASE]) },
      "GET /api/ngo/emergencies/c1/": { body: BASE },
      "POST /api/ngo/emergencies/c1/accept/": {
        status: 409,
        body: { detail: "Another NGO accepted this request first." },
      },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    fireEvent.click(
      await screen.findByRole("button", { name: "Accept this request" })
    );
    await screen.findByText("Another NGO accepted this request first.");
    const reads = () =>
      calls.filter(
        (c) => c.method === "GET" && c.pathname === "/api/ngo/emergencies/c1/"
      ).length;
    await waitFor(() => expect(reads()).toBeGreaterThanOrEqual(2));
  });

  it("offers no change of hospital once she is handed over (review batch 43)", async () => {
    const HANDED = {
      ...OWNED,
      status: "handed_to_hospital",
      status_label: "Handed to hospital",
    };
    stubNgoApi({
      "GET /api/ngo/emergencies/": { body: page([HANDED]) },
      "GET /api/ngo/emergencies/c1/": { body: HANDED },
      "GET /api/ngo/coordination-notes/": { body: page([]) },
      "GET /api/ngo/ambulances/": { body: page([]) },
    });
    renderWithClient(<NgoEmergenciesPage />);
    fireEvent.click(await screen.findByText("Attock, Punjab"));
    await screen.findByText("Next step");
    expect(
      screen.queryByRole("button", { name: "Change hospital" })
    ).toBeNull();
  });
});
