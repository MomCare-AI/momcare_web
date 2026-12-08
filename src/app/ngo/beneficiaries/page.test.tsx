import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoBeneficiariesPage from "./page";

resetNgoTestState();

const PROGRAMME = {
  id: "p1",
  name: "Safe Motherhood 2026",
  description: "",
  funder: "",
  starts_on: "2026-01-01",
  ends_on: null,
  targets: { beneficiaries: null, bands: null, camps: null },
  status: "active",
  status_label: "Active",
  closed_at: null,
};

const base = {
  programme: { id: "p1", name: "Safe Motherhood 2026" },
  band_application_id: "a2",
  eligibility: "eligible",
  eligibility_label: "Eligible",
  eligibility_notes: "",
  enrolled_at: "2026-11-01T00:00:00Z",
  is_active: true,
  exited_at: null,
  exit_reason: "",
};

const SHARING = {
  ...base,
  id: "b1",
  consent_active: true,
  name: "Rabia Noor",
  area: { label: "Attock, Punjab" },
  band_serial: "MCB-0004",
};
const WITHDRAWN = {
  ...base,
  id: "b2",
  consent_active: false,
  name: null,
  area: null,
  band_serial: null,
};

const ROUTES = {
  "GET /api/ngo/programmes/": { body: page([PROGRAMME]) },
  "GET /api/ngo/band-applications/": {
    body: page([
      {
        id: "a2",
        source: "hospital",
        status: "approved",
        requested_at: "2026-09-30T09:00:00Z",
        applicant_name: "Rabia Noor",
        area: { label: "Attock, Punjab" },
        allocated_band_serial: "MCB-0004",
      },
      {
        id: "a3",
        source: "mother_app",
        status: "pending",
        requested_at: "2026-10-01T09:00:00Z",
        applicant_name: "Sadia Khan",
        area: { label: "Jhelum, Punjab" },
        allocated_band_serial: null,
      },
    ]),
  },
};

describe("NGO beneficiaries page", () => {
  it("shows her name and area only while she shares them", async () => {
    stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/beneficiaries/": { body: page([SHARING, WITHDRAWN]) },
    });
    renderWithClient(<NgoBeneficiariesPage />);
    expect(await screen.findByText("Rabia Noor")).toBeTruthy();
    expect(screen.getByText("Attock, Punjab")).toBeTruthy();
    expect(screen.getByText("Name withheld (consent withdrawn)")).toBeTruthy();
  });

  it("asks the server for the chosen program and for current members only", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/beneficiaries/": { body: page([]) },
    });
    renderWithClient(<NgoBeneficiariesPage />);
    await screen.findByText("No one is enrolled yet.");
    expect(
      calls.some(
        (c) =>
          c.pathname === "/api/ngo/beneficiaries/" &&
          c.search.get("is_active") === "true"
      )
    ).toBe(true);
    fireEvent.change(screen.getByLabelText("Filter by program"), {
      target: { value: "p1" },
    });
    await waitFor(() =>
      expect(calls.some((c) => c.search.get("programme") === "p1")).toBe(true)
    );
  });

  it("enrols from an approved application only", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/beneficiaries/": { body: page([]) },
      "POST /api/ngo/beneficiaries/": { status: 201, body: SHARING },
    });
    renderWithClient(<NgoBeneficiariesPage />);
    await screen.findByText("No one is enrolled yet.");
    fireEvent.click(screen.getByRole("button", { name: "Enrol a mother" }));
    // The pending application is not offered.
    await screen.findByRole("option", { name: /Rabia Noor/ });
    expect(screen.queryByRole("option", { name: /Sadia Khan/ })).toBeNull();
    fireEvent.change(screen.getByLabelText("Program"), {
      target: { value: "p1" },
    });
    fireEvent.change(screen.getByLabelText("Approved band application"), {
      target: { value: "a2" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Enrol" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    expect(calls.find((c) => c.method === "POST")!.body).toEqual({
      programme: "p1",
      band_application: "a2",
      eligibility: "eligible",
      eligibility_notes: "",
    });
  });

  it("removes a mother from a program with the reason typed", async () => {
    const { calls } = stubNgoApi({
      ...ROUTES,
      "GET /api/ngo/beneficiaries/": { body: page([SHARING]) },
      "POST /api/ngo/beneficiaries/b1/exit/": {
        body: { ...SHARING, is_active: false },
      },
    });
    renderWithClient(<NgoBeneficiariesPage />);
    await screen.findByText("Rabia Noor");
    fireEvent.click(
      screen.getByRole("button", { name: "Remove from program" })
    );
    fireEvent.change(screen.getByLabelText(/Why is she leaving/), {
      target: { value: " Moved away " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Confirm" }));
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/beneficiaries/b1/exit/")
      ).toBe(true)
    );
    expect(
      calls.find((c) => c.pathname === "/api/ngo/beneficiaries/b1/exit/")!.body
    ).toEqual({ reason: "Moved away" });
  });
});
