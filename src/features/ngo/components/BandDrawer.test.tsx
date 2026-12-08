import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import type { NgoBand } from "../types";
import { BandDrawer } from "./BandDrawer";

resetNgoTestState();

const BAND: NgoBand = {
  id: "b1",
  serial: "MCB-0001",
  batch: "2026-A",
  status: "in_stock",
  batteryPercent: null,
  lastSyncAt: null,
  holderName: null,
  hospitalName: null,
  events: [],
};

const API_BAND = {
  id: "b1",
  serial: "MCB-0001",
  batch: "2026-A",
  status: "in_stock",
  battery_percent: null,
  last_sync_at: null,
  holder_name: null,
  hospital_name: null,
  events: [
    {
      id: "e1",
      at: "2026-12-01T09:00:00Z",
      type: "loaned",
      type_label: "Loaned",
      note: "Lent to City Hospital",
    },
  ],
};

const ROUTES = {
  "GET /api/ngo/bands/b1/": { body: API_BAND },
  "GET /api/ngo/hospitals/": {
    body: {
      count: 2,
      results: [
        { id: "h1", name: "City Hospital", city: "Rawalpindi" },
        { id: "h2", name: "Hazro BHU", city: "" },
      ],
    },
  },
};

const render = (band: NgoBand = BAND) =>
  renderWithClient(<BandDrawer band={band} onClose={() => {}} />);

describe("Band drawer: lend to a hospital", () => {
  it("offers lending only for a band in stock", async () => {
    stubNgoApi(ROUTES);
    render({ ...BAND, status: "deployed" });
    await screen.findByText("History");
    expect(
      screen.queryByRole("button", { name: "Lend to a hospital" })
    ).toBeNull();
  });

  it("lends to a hospital with the cost level, due date and note", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/bands/b1/lend/": { body: API_BAND },
    });
    render();
    fireEvent.click(
      await screen.findByRole("button", { name: "Lend to a hospital" })
    );
    const hospital = screen.getByLabelText("Hospital") as HTMLSelectElement;
    await waitFor(() =>
      expect(
        within(hospital).getByRole("option", { name: /City Hospital/ })
      ).toBeTruthy()
    );
    const lend = screen.getByRole("button", {
      name: "Lend band",
    }) as HTMLButtonElement;
    // No hospital chosen, nothing to send.
    expect(lend.disabled).toBe(true);
    fireEvent.change(hospital, { target: { value: "h1" } });
    fireEvent.change(screen.getByLabelText("Cost to the hospital"), {
      target: { value: "partial" },
    });
    fireEvent.change(screen.getByLabelText("Due back on (optional)"), {
      target: { value: "2027-06-30" },
    });
    fireEvent.change(screen.getByLabelText("Note (optional)"), {
      target: { value: "  For the antenatal ward " },
    });
    expect(screen.getByText(/No money moves through MomCare/)).toBeTruthy();
    fireEvent.click(lend);
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/lend/"))).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/lend/"))!.body).toEqual({
      organization: "h1",
      subsidy_level: "partial",
      due_back_on: "2027-06-30",
      note: "For the antenatal ward",
    });
  });

  it("searches hospitals by what is typed and sends no due date when none is set", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/bands/b1/lend/": { body: API_BAND },
    });
    render();
    fireEvent.click(
      await screen.findByRole("button", { name: "Lend to a hospital" })
    );
    fireEvent.change(screen.getByLabelText("Find a hospital"), {
      target: { value: "haz" },
    });
    await waitFor(() =>
      expect(
        calls.some(
          (c) =>
            c.pathname === "/api/ngo/hospitals/" &&
            c.search.get("search") === "haz"
        )
      ).toBe(true)
    );
    await screen.findByRole("option", { name: "Hazro BHU" });
    fireEvent.change(screen.getByLabelText("Hospital"), {
      target: { value: "h2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lend band" }));
    await waitFor(() =>
      expect(calls.some((c) => c.path.endsWith("/lend/"))).toBe(true)
    );
    expect(calls.find((c) => c.path.endsWith("/lend/"))!.body).toMatchObject({
      organization: "h2",
      subsidy_level: "standard",
      due_back_on: null,
    });
  });

  it("shows the server's refusal", async () => {
    stubNgoApi({
      ...ROUTES,
      "POST /api/ngo/bands/b1/lend/": {
        status: 409,
        body: {
          detail: "Only a band in stock can be lent.",
          code: "invalid_state",
        },
      },
    });
    render();
    fireEvent.click(
      await screen.findByRole("button", { name: "Lend to a hospital" })
    );
    await screen.findByRole("option", { name: /City Hospital/ });
    fireEvent.change(screen.getByLabelText("Hospital"), {
      target: { value: "h1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Lend band" }));
    expect(
      await screen.findByText("Only a band in stock can be lent.")
    ).toBeTruthy();
  });

  it("labels the loan in the band's history", async () => {
    stubNgoApi(ROUTES);
    render();
    expect(await screen.findByText("Lent to a hospital")).toBeTruthy();
    expect(screen.getByText("Lent to City Hospital")).toBeTruthy();
  });
});
