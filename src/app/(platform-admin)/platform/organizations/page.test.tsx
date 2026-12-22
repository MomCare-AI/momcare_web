import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { DIRECTORY_ROW } from "@/features/platform-admin/testing/fixtures";

import OrganizationsPage from "./page";

resetNgoTestState();

const LIST = "GET /api/platform-admin/organizations/";

/** The hospital's row in the list (the chart above names it too). */
// The row in the list, not the same hospital under "Newest here" beside it.
const hospitalRow = async () =>
  within(await screen.findByRole("list", { name: "Hospitals" })).getByRole(
    "link",
    { name: /Noor Mother & Child Hospital/ }
  );

describe("organizations directory", () => {
  it("shows each hospital with its counts, owner and a link to its review page", async () => {
    stubNgoApi({ [LIST]: { body: page([DIRECTORY_ROW]) } });
    renderWithClient(<OrganizationsPage />);
    const row = await hospitalRow();
    expect(row.getAttribute("href")).toBe("/platform/applications/hospital/h1");
    // Each count stands under its own name.
    const value = (label: string) =>
      row.querySelector(`[data-label="${label}"]`)?.textContent;
    expect(value("Branches")).toBe("2");
    expect(value("Staff")).toBe("14");
    expect(value("Patients")).toBe("230");
    expect(value("Owner")).toBe("Dr Amna Khan");
    expect(within(row).getByText("Approved")).toBeTruthy();
  });

  it("draws the size of the listed hospitals, by the measure that is chosen", async () => {
    stubNgoApi({
      [LIST]: {
        body: page([
          DIRECTORY_ROW,
          {
            ...DIRECTORY_ROW,
            id: "h2",
            name: "Small Clinic",
            patient_total: 0,
            staff_total: 40,
          },
        ]),
      },
    });
    renderWithClient(<OrganizationsPage />);
    const card = (
      await screen.findByRole("heading", { name: "Largest hospitals" })
    ).closest("section") as HTMLElement;
    // No patients: not drawn as an empty bar.
    expect(within(card).queryByText("Small Clinic")).toBeNull();
    fireEvent.click(within(card).getByRole("button", { name: "Staff" }));
    const names = within(card)
      .getAllByText(/Small Clinic|Noor Mother/)
      .map((el) => el.textContent);
    expect(names).toEqual(["Small Clinic", "Noor Mother & Child Hospital"]);
  });

  it("marks a deactivated hospital", async () => {
    stubNgoApi({
      [LIST]: { body: page([{ ...DIRECTORY_ROW, is_active: false }]) },
    });
    renderWithClient(<OrganizationsPage />);
    expect(await screen.findByText("Deactivated")).toBeTruthy();
  });

  it("asks the server to filter and sort, never doing it locally", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page([DIRECTORY_ROW]) } });
    renderWithClient(<OrganizationsPage />);
    await hospitalRow();
    expect(calls[0].pathname).toBe("/api/platform-admin/organizations/");
    // Sorting is the server's job: the screen only names the order it wants.
    expect(calls[0].search.get("ordering")).toBeTruthy();

    fireEvent.change(screen.getByLabelText("Filter by status"), {
      target: { value: "suspended" },
    });
    fireEvent.change(screen.getByLabelText("Filter by access"), {
      target: { value: "false" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("is_active")).toBe("false")
    );
    expect(calls.at(-1)?.search.get("status")).toBe("suspended");

    fireEvent.change(screen.getByLabelText("Search organizations"), {
      target: { value: "lahore" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("search")).toBe("lahore")
    );
  });

  it("only lists hospitals that have been decided on", async () => {
    stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<OrganizationsPage />);
    expect(await screen.findByText("No organizations match")).toBeTruthy();
    expect(screen.getByText(/Approve an application/)).toBeTruthy();
    // The filter never offers pending or rejected: those are applications.
    const options = Array.from(
      (screen.getByLabelText("Filter by status") as HTMLSelectElement).options
    ).map((o) => o.textContent);
    expect(options).toEqual([
      "Approved and suspended",
      "Approved",
      "Suspended",
    ]);
  });

  it("says so, in the server's words, when it cannot load", async () => {
    stubNgoApi({
      [LIST]: { status: 500, body: { detail: "Try later.", code: "error" } },
    });
    renderWithClient(<OrganizationsPage />);
    expect(
      await screen.findByText("Could not load organizations")
    ).toBeTruthy();
    expect(screen.getByText("Try later.")).toBeTruthy();
  });
});
