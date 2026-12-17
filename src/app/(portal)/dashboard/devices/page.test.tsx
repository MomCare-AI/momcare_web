import { fireEvent, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import {
  FAULTY,
  IN_STOCK,
  NGO_BAND,
  WORN,
} from "@/features/device-inventory/testing/devices";
import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import DevicesPage from "./page";

vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));

resetNgoTestState();

const ALL = {
  "GET /api/devices/": { body: page([IN_STOCK, WORN, FAULTY, NGO_BAND]) },
};
const rowOf = (serial: string) =>
  screen.getByText(serial).closest(".mc-alertrow") as HTMLElement;

describe("the stock list's actions", () => {
  it("lets a worn band of the hospital's own be changed and its days with data be seen", async () => {
    stubNgoApi(ALL);
    renderWithClient(<DevicesPage />);
    await screen.findByText("MC-2026-0500");
    const row = within(rowOf("MC-2026-0500"));
    expect(row.getByRole("button", { name: "Change status" })).toBeTruthy();
    expect(row.getByRole("button", { name: "Days with data" })).toBeTruthy();
  });

  it("opens her patient record, not the pregnancy id, from a worn band (local e2e, 17 Dec)", async () => {
    // The link used `assigned_pregnancy` (a Pregnancy id) on a page keyed by
    // the Patient id, so it always landed on "not found".
    stubNgoApi(ALL);
    renderWithClient(<DevicesPage />);
    await screen.findByText("MC-2026-0500");
    const link = within(rowOf("MC-2026-0500")).getByRole("link", {
      name: "Open patient",
    });
    expect(link.getAttribute("href")).toBe("/dashboard/patients/pat-1");
  });

  it("does not let an NGO's band be changed, but still shows its days with data", async () => {
    stubNgoApi(ALL);
    renderWithClient(<DevicesPage />);
    await screen.findByText("NGO-0042");
    const row = within(rowOf("NGO-0042"));
    expect(row.queryByRole("button", { name: "Change status" })).toBeNull();
    expect(row.getByRole("button", { name: "Days with data" })).toBeTruthy();
  });

  it("offers the decision on a band that needs one", async () => {
    stubNgoApi(ALL);
    renderWithClient(<DevicesPage />);
    await screen.findByText("MC-2026-0500");
    fireEvent.click(screen.getByRole("tab", { name: /Needs attention/ }));
    const row = within(rowOf("MC-2026-0777"));
    fireEvent.click(row.getByRole("button", { name: "Change status" }));
    expect(screen.getByRole("radio", { name: "Back in stock" })).toBeTruthy();
  });

  it("offers the change on a band in stock", async () => {
    stubNgoApi(ALL);
    renderWithClient(<DevicesPage />);
    await screen.findByText("MC-2026-0500");
    fireEvent.click(screen.getByRole("tab", { name: /In stock/ }));
    expect(
      within(rowOf("MC-2026-0413")).getByRole("button", {
        name: "Change status",
      })
    ).toBeTruthy();
  });
});
