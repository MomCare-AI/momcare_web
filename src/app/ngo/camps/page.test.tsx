import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoCampsPage from "./page";

resetNgoTestState();

const CAMP = {
  id: "c1",
  title: "Antenatal camp, Attock",
  description: "",
  services: ["Blood pressure", "Haemoglobin"],
  starts_at: "2026-12-10T09:00:00Z",
  ends_at: "2026-12-10T15:00:00Z",
  area: { country_code: "PK", admin1: 5, admin2: null, label: "Punjab" },
  address: "BHU Hazro",
  latitude: null,
  longitude: null,
  resources: [{ item: "BP cuffs", quantity: 4 }],
  expected_attendance: 60,
  actual_attendance: null,
  status: "scheduled",
  status_label: "Scheduled",
  status_note: "",
  programme_id: null,
  coordinators: [{ id: "m1", name: "Nadia Rauf" }],
};

const MEMBERS = [
  {
    id: "m1",
    email: "nadia@ngo.org",
    first_name: "Nadia",
    last_name: "Rauf",
    phone: null,
    role: "ngo_admin",
    role_name: "NGO administrator",
    is_active: true,
    invite_pending: false,
    last_login: null,
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "m2",
    email: "field@ngo.org",
    first_name: "Field",
    last_name: "Worker",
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
  "GET /api/ngo/camps/": { body: page([CAMP]) },
  "GET /api/ngo/camps/c1/": { body: CAMP },
  "GET /api/ngo/settings/": {
    body: {
      profile: { country_code: "PK" },
      members: {},
      notification_preferences: {},
    },
  },
  "GET /api/ngo/members/": { body: page(MEMBERS) },
  "GET /api/ngo/programmes/": { body: page([]) },
  "GET /api/meta/admin-areas/": (c: { search: URLSearchParams }) =>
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
      : { body: page([]) },
};

/** Row actions sit in a menu: open the row's menu, then pick one. */
async function chooseAction(name: string) {
  fireEvent.click(await screen.findByRole("button", { name: /^Actions for/ }));
  fireEvent.click(await screen.findByRole("menuitem", { name }));
}

describe("NGO camps page", () => {
  it("lists camps with their place, status and expected people", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoCampsPage />);
    expect(await screen.findByText(CAMP.title)).toBeTruthy();
    expect(screen.getByText("Blood pressure, Haemoglobin")).toBeTruthy();
    expect(screen.getByText("60 expected")).toBeTruthy();
    expect(screen.getByText("Scheduled")).toBeTruthy();
  });

  it("schedules a camp, converting the local times to ISO and offering only office staff as coordinators", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/": { status: 201, body: CAMP },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    fireEvent.click(screen.getByRole("button", { name: "Schedule a camp" }));
    expect(await screen.findByLabelText("Nadia Rauf")).toBeTruthy();
    // A field worker has no portal access, so she is not a coordinator choice.
    expect(screen.queryByLabelText("Field Worker")).toBeNull();

    fireEvent.change(screen.getByLabelText("Title"), {
      target: { value: "  Camp at Hazro " },
    });
    fireEvent.change(screen.getByLabelText("Starts"), {
      target: { value: "2026-12-10T09:00" },
    });
    fireEvent.change(screen.getByLabelText("Ends"), {
      target: { value: "2026-12-10T15:00" },
    });
    await screen.findByRole("option", { name: "Punjab" });
    fireEvent.change(screen.getByLabelText("Province"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Address"), {
      target: { value: "BHU Hazro" },
    });
    fireEvent.change(
      screen.getByLabelText("Services offered (separate with commas)"),
      {
        target: { value: "Blood pressure, , Haemoglobin " },
      }
    );
    fireEvent.click(screen.getByLabelText("Nadia Rauf"));
    fireEvent.click(screen.getByRole("button", { name: "Add a resource" }));
    fireEvent.change(screen.getByLabelText("Resource 1"), {
      target: { value: "BP cuffs" },
    });
    fireEvent.change(screen.getByLabelText("Quantity 1"), {
      target: { value: "4" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      title: "Camp at Hazro",
      services: ["Blood pressure", "Haemoglobin"],
      starts_at: new Date("2026-12-10T09:00").toISOString(),
      ends_at: new Date("2026-12-10T15:00").toISOString(),
      country_code: "PK",
      admin1: 5,
      admin2: null,
      address: "BHU Hazro",
      latitude: null,
      resources: [{ item: "BP cuffs", quantity: 4 }],
      coordinators: ["m1"],
      programme: null,
    });
  });

  it("rounds pasted map coordinates to the 6 places the server keeps (review batch 43)", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/": { status: 201, body: CAMP },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    fireEvent.click(screen.getByRole("button", { name: "Schedule a camp" }));
    fireEvent.change(await screen.findByLabelText("Title"), {
      target: { value: "Camp" },
    });
    fireEvent.change(screen.getByLabelText("Starts"), {
      target: { value: "2026-12-10T09:00" },
    });
    fireEvent.change(screen.getByLabelText("Ends"), {
      target: { value: "2026-12-10T15:00" },
    });
    await screen.findByRole("option", { name: "Punjab" });
    fireEvent.change(screen.getByLabelText("Province"), {
      target: { value: "5" },
    });
    fireEvent.change(screen.getByLabelText("Address"), {
      target: { value: "BHU Hazro" },
    });
    fireEvent.change(screen.getByLabelText(/Latitude/), {
      target: { value: "31.52036974914366" },
    });
    fireEvent.change(screen.getByLabelText(/Longitude/), {
      target: { value: "74.35874652862549" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toMatchObject({
      latitude: 31.52037,
      longitude: 74.358747,
    });
  });

  it("will not save until a province and both times are chosen", async () => {
    stubNgoApi(ROUTES);
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    fireEvent.click(screen.getByRole("button", { name: "Schedule a camp" }));
    await screen.findByLabelText("Title");
    expect(
      (screen.getByRole("button", { name: "Save" }) as HTMLButtonElement)
        .disabled
    ).toBe(true);
  });

  it("opens a camp for editing with its coordinators loaded from the detail call", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "PATCH /api/ngo/camps/c1/": { body: CAMP },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    await chooseAction("Edit");
    await waitFor(() =>
      expect(
        (screen.getByLabelText("Nadia Rauf") as HTMLInputElement).checked
      ).toBe(true)
    );
    expect((screen.getByLabelText("Title") as HTMLInputElement).value).toBe(
      CAMP.title
    );
    fireEvent.change(screen.getByLabelText("Expected people"), {
      target: { value: "80" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "PATCH")).toBe(true)
    );
    expect(calls.find((c) => c.method === "PATCH")!.body).toMatchObject({
      expected_attendance: 80,
      coordinators: ["m1"],
      admin1: 5,
    });
  });

  it("records how many people came when a camp is marked held", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/complete/": {
        body: { ...CAMP, status: "completed", actual_attendance: 42 },
      },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    await chooseAction("Mark held");
    fireEvent.change(screen.getByLabelText("How many people came?"), {
      target: { value: "42" },
    });
    fireEvent.change(screen.getByLabelText("Note (optional)"), {
      target: { value: " Good turnout " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/camps/c1/complete/")
      ).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname === "/api/ngo/camps/c1/complete/")!.body
    ).toEqual({ actual_attendance: 42, note: "Good turnout" });
  });

  it("cancels with the reason typed", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/cancel/": {
        body: { ...CAMP, status: "cancelled" },
      },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    await chooseAction("Cancel");
    fireEvent.change(screen.getByLabelText("Why is it cancelled?"), {
      target: { value: "Flood on the road" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/camps/c1/cancel/")
      ).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname === "/api/ngo/camps/c1/cancel/")!.body
    ).toEqual({ reason: "Flood on the road" });
  });

  it("shows the server's refusal in words", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/camps/c1/complete/": {
        status: 409,
        body: { detail: "A camp can be marked held only after it starts." },
      },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    await chooseAction("Mark held");
    fireEvent.change(screen.getByLabelText("How many people came?"), {
      target: { value: "10" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    expect(
      await screen.findByText("A camp can be marked held only after it starts.")
    ).toBeTruthy();
  });

  it("opens the camp's screenings with its figures", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/camps/c1/screenings/": { body: page([]) },
      "GET /api/ngo/camps/c1/screenings/summary/": {
        body: {
          camp: {
            id: "c1",
            title: CAMP.title,
            status: "scheduled",
            starts_at: CAMP.starts_at,
          },
          screened: 7,
          registered_women: 7,
          walk_ins: 0,
          out_of_range: "<5",
          refer_today: 0,
          referred: 0,
          enrolled: 0,
          evaluated_with: "platform rules",
        },
      },
      "GET /api/ngo/community-members/": { body: page([]) },
    });
    renderWithClient(<NgoCampsPage />);
    await screen.findByText(CAMP.title);
    fireEvent.click(
      screen.getByRole("button", { name: `Actions for ${CAMP.title}` })
    );
    fireEvent.click(
      await screen.findByRole("menuitem", { name: "Screenings" })
    );
    const dialog = await screen.findByRole("dialog", {
      name: "Camp screenings",
    });
    expect(await within(dialog).findByText("Nobody matches.")).toBeTruthy();
    const screened = within(dialog).getByText("Screened").parentElement!;
    expect(within(screened).getByText("7")).toBeTruthy();
    expect(
      calls.some((c) => c.pathname === "/api/ngo/camps/c1/screenings/summary/")
    ).toBe(true);
  });
});
