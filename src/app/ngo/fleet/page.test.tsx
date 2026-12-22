import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoFleetPage from "./page";

resetNgoTestState();

const AMBULANCE = {
  id: "a1",
  registration_number: "ISB-101",
  vehicle_type: "bls",
  vehicle_type_label: "Basic life support",
  capacity: 1,
  status: "busy",
  base_area: {
    country_code: "PK",
    admin1: 5,
    province: "Punjab",
    admin2: null,
    district: null,
  },
  base_address: "",
  remarks: "",
  is_active: true,
  crew: [{ id: "k1", name: "Imran", is_active: true }],
};

const ROUTES = {
  "GET /api/ngo/settings/": {
    body: {
      profile: { country_code: "PK" },
      members: {},
      notification_preferences: {},
    },
  },
  "GET /api/ngo/ambulances/": { body: page([AMBULANCE]) },
  "GET /api/ngo/crew/": {
    body: page([
      {
        id: "k1",
        name: "Imran",
        role: "driver",
        role_label: "Driver",
        phone: "+923001112233",
        ambulance_id: "a1",
        user: null,
        is_active: true,
      },
    ]),
  },
  "GET /api/ngo/members/": { body: page([]) },
  "GET /api/meta/admin-areas/": { body: page([]) },
};

describe("NGO fleet page", () => {
  it("shows a busy ambulance with its crew, and will not offer to remove it", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoFleetPage />);
    // The fleet chart's key says "On a case" too: read it from the ambulance.
    const card = (await screen.findByText("ISB-101")).closest("li")!;
    expect(within(card).getByText("On a case")).toBeTruthy();
    expect(within(card).getByText("Imran")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "Remove" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("adds an ambulance with the details typed", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/ambulances/": { status: 201, body: AMBULANCE },
    });
    renderWithClient(<NgoFleetPage />);
    await screen.findByText("ISB-101");
    fireEvent.click(screen.getByRole("button", { name: "Add an ambulance" }));
    fireEvent.change(screen.getByLabelText("Registration number"), {
      target: { value: " ISB-303 " },
    });
    fireEvent.change(screen.getByLabelText("Patients it can carry"), {
      target: { value: "2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toMatchObject({
        registration_number: "ISB-303",
        vehicle_type: "bls",
        capacity: 2,
        status: "available",
        country_code: "PK",
      })
    );
  });

  it("shows the crew and links an ambulance when one is added", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/crew/": { status: 201, body: {} },
    });
    renderWithClient(<NgoFleetPage />);
    fireEvent.click(await screen.findByRole("tab", { name: "Crew" }));
    expect(await screen.findByText("+923001112233")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Add a crew member" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "Bilal" },
    });
    fireEvent.change(screen.getByLabelText("Phone"), {
      target: { value: "+923004445566" },
    });
    fireEvent.change(screen.getByLabelText("Ambulance"), {
      target: { value: "a1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.find((c) => c.method === "POST")?.body).toEqual({
        name: "Bilal",
        role: "driver",
        phone: "+923004445566",
        ambulance: "a1",
        user: null,
      })
    );
  });
});
