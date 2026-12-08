import { fireEvent, screen, waitFor } from "@testing-library/react";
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

describe("organizations directory", () => {
  it("shows each hospital with its counts, owner and a link to its review page", async () => {
    stubNgoApi({ [LIST]: { body: page([DIRECTORY_ROW]) } });
    renderWithClient(<OrganizationsPage />);
    const name = await screen.findByText("Noor Mother & Child Hospital");
    expect(name.closest("a")?.getAttribute("href")).toBe(
      "/platform/applications/hospital/h1"
    );
    expect(
      screen.getByText(/2 branches · 14 staff · 230 patients/)
    ).toBeTruthy();
    expect(screen.getByText(/Owner Dr Amna Khan/)).toBeTruthy();
    expect(name.closest("a")?.textContent).toContain("Approved");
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
    await screen.findByText("Noor Mother & Child Hospital");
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
