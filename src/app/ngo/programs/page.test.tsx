import { fireEvent, screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  ngoUser,
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoProgramsPage from "./page";

resetNgoTestState();

const PROGRAMME = {
  id: "p1",
  name: "Safe Motherhood 2026",
  description: "Bands for mothers in remote union councils.",
  funder: "Aman Foundation",
  starts_on: "2026-01-01",
  ends_on: null,
  targets: { beneficiaries: 100, bands: 50, camps: null },
  status: "active",
  status_label: "Active",
  closed_at: null,
  progress: {
    beneficiaries_active: 40,
    beneficiaries_ever: 45,
    bands_held: 25,
    camps_held: 3,
    camps_scheduled: 1,
  },
};

describe("NGO programs page", () => {
  it("shows progress against each target, and no bar where there is no target", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/programmes/": { body: page([PROGRAMME]) },
    });
    renderWithClient(<NgoProgramsPage />);
    expect(await screen.findByText("Safe Motherhood 2026")).toBeTruthy();
    expect(screen.getByText(/Aman Foundation/)).toBeTruthy();
    // 40 of 100 mothers is 40%; the camps target is unset, so it has no bar.
    const bars = screen.getAllByRole("progressbar");
    expect(bars).toHaveLength(2);
    expect(bars[0].getAttribute("aria-valuenow")).toBe("40");
    expect(screen.getByText("1 camp(s) scheduled.")).toBeTruthy();
  });

  it("creates a program with the typed targets, leaving blank ones null", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/programmes/": { body: page([]) },
      "POST /api/ngo/programmes/": { status: 201, body: PROGRAMME },
    });
    renderWithClient(<NgoProgramsPage />);
    await screen.findByText("No programs yet.");
    fireEvent.click(await screen.findByRole("button", { name: "New program" }));
    fireEvent.change(screen.getByLabelText("Name"), {
      target: { value: "  Safe Motherhood 2026 " },
    });
    fireEvent.change(screen.getByLabelText("Starts on"), {
      target: { value: "2026-01-01" },
    });
    fireEvent.change(screen.getByLabelText(/Mothers to reach/), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    await waitFor(() =>
      expect(calls.some((c) => c.method === "POST")).toBe(true)
    );
    const post = calls.find((c) => c.method === "POST")!;
    expect(post.body).toMatchObject({
      name: "Safe Motherhood 2026",
      starts_on: "2026-01-01",
      ends_on: null,
      target_beneficiaries: 100,
      target_bands: null,
      target_camps: null,
    });
  });

  it("asks for a second click before closing a program", async () => {
    const { calls } = stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser() },
      "GET /api/ngo/programmes/": { body: page([PROGRAMME]) },
      "POST /api/ngo/programmes/p1/close/": {
        body: { ...PROGRAMME, status: "closed" },
      },
    });
    renderWithClient(<NgoProgramsPage />);
    await screen.findByText("Safe Motherhood 2026");
    fireEvent.click(await screen.findByRole("button", { name: "Close" }));
    expect(calls.some((c) => c.method === "POST")).toBe(false);
    fireEvent.click(
      screen.getByRole("button", { name: "Confirm: close this program" })
    );
    await waitFor(() =>
      expect(
        calls.some((c) => c.pathname === "/api/ngo/programmes/p1/close/")
      ).toBe(true)
    );
  });

  it("gives a coordinator no create, edit or close buttons", async () => {
    stubNgoApi({
      "GET /api/auth/me/": { body: ngoUser("ngo_coordinator") },
      "GET /api/ngo/programmes/": { body: page([PROGRAMME]) },
    });
    renderWithClient(<NgoProgramsPage />);
    await screen.findByText("Safe Motherhood 2026");
    expect(screen.queryByRole("button", { name: "New program" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Close" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  });
});
