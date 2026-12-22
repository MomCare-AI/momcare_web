import { fireEvent, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { APPLICATIONS, row } from "@/features/platform-admin/testing/fixtures";

import ApplicationsPage from "./page";

const replace = vi.fn();
let search = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn(), back: vi.fn() }),
  usePathname: () => "/platform/applications",
  useSearchParams: () => new URLSearchParams(search),
}));

const LIST = "GET /api/platform-admin/applications/";

resetNgoTestState();

// The rows of the list, not the same names in "Waiting longest" beside the chart.
const LISTED = { ignore: "script, style, ul[aria-label='Waiting longest'] *" };
beforeEach(() => {
  replace.mockClear();
  search = "";
});

describe("applications inbox", () => {
  it("shows skeletons first, then hospitals and NGOs together", async () => {
    stubNgoApi({ [LIST]: { body: page(APPLICATIONS) } });
    const { container } = renderWithClient(<ApplicationsPage />);
    expect(
      container.querySelectorAll("[data-slot='skeleton']").length
    ).toBeGreaterThan(0);

    expect(
      await screen.findByText("Noor Mother & Child Hospital", LISTED)
    ).toBeTruthy();
    expect(screen.getByText("Care Foundation", LISTED)).toBeTruthy();
  });

  it("asks the server with no filters when none are chosen", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page(APPLICATIONS) } });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);
    expect(calls[0].path).toBe("/api/platform-admin/applications/");
  });

  it("sends the type tab and the status chip to the server", async () => {
    const { calls } = stubNgoApi({
      [LIST]: (req) => ({
        body: page(
          req.search.get("type") === "ngo"
            ? [
                row({
                  type: "ngo",
                  id: "n2",
                  name: "MotherCare Foundation",
                  group: "suspended",
                  status: "suspended",
                  status_label: "Suspended",
                }),
              ]
            : APPLICATIONS
        ),
      }),
    });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);

    fireEvent.click(screen.getByRole("tab", { name: "NGOs" }));
    expect(
      await screen.findByText("MotherCare Foundation", LISTED)
    ).toBeTruthy();
    expect(
      screen.queryByText("Noor Mother & Child Hospital", LISTED)
    ).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Suspended" }));
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("group")).toBe("suspended")
    );
    expect(calls.at(-1)?.search.get("type")).toBe("ngo");
  });

  it("sends the search words once typing pauses", async () => {
    const { calls } = stubNgoApi({ [LIST]: { body: page(APPLICATIONS) } });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);

    fireEvent.change(screen.getByLabelText("Search applications"), {
      target: { value: "swd-1234" },
    });
    await waitFor(() =>
      expect(calls.at(-1)?.search.get("search")).toBe("swd-1234")
    );
  });

  it("links each row to its review page", async () => {
    stubNgoApi({ [LIST]: { body: page(APPLICATIONS) } });
    renderWithClient(<ApplicationsPage />);
    const hospital = await screen.findByText(
      "Noor Mother & Child Hospital",
      LISTED
    );
    expect(hospital.closest("a")?.getAttribute("href")).toBe(
      "/platform/applications/hospital/h1"
    );
    expect(
      screen
        .getByText("Care Foundation", LISTED)
        .closest("a")
        ?.getAttribute("href")
    ).toBe("/platform/applications/ngo/n1");
  });

  it("starts from the filters in the URL", async () => {
    search = "type=ngo&status=suspended";
    const { calls } = stubNgoApi({ [LIST]: { body: page([]) } });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("No applications match");
    expect(calls[0].search.get("type")).toBe("ngo");
    expect(calls[0].search.get("group")).toBe("suspended");
    expect(
      screen.getByRole("tab", { name: "NGOs" }).getAttribute("aria-selected")
    ).toBe("true");
  });

  it("writes the filters back to the URL as they change", async () => {
    stubNgoApi({ [LIST]: { body: page(APPLICATIONS) } });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);

    fireEvent.click(screen.getByRole("tab", { name: "Hospitals" }));
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith(
        "/platform/applications?type=hospital",
        { scroll: false }
      )
    );
  });

  it("offers to clear filters when nothing matches", async () => {
    stubNgoApi({
      [LIST]: (req) => ({
        body: page(req.search.get("search") ? [] : APPLICATIONS),
      }),
    });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);
    fireEvent.change(screen.getByLabelText("Search applications"), {
      target: { value: "nothing-matches-this" },
    });
    fireEvent.click(
      await screen.findByRole("button", { name: "Clear filters" })
    );
    expect(await screen.findByText("Care Foundation", LISTED)).toBeTruthy();
    expect(
      (screen.getByLabelText("Search applications") as HTMLInputElement).value
    ).toBe("");
  });

  it("keeps the old rows on screen while a new filter loads", async () => {
    stubNgoApi({
      [LIST]: (req) =>
        req.search.get("type") === "hospital"
          ? { status: 200, body: page([APPLICATIONS[0]]) }
          : { body: page(APPLICATIONS) },
    });
    const { container } = renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);

    fireEvent.click(screen.getByRole("tab", { name: "Hospitals" }));
    // No skeleton flash: the previous rows stay (dimmed) until the new ones arrive.
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBe(0);
    expect(screen.getByText("Care Foundation", LISTED)).toBeTruthy();
    await waitFor(() =>
      expect(screen.queryByText("Care Foundation", LISTED)).toBeNull()
    );
  });

  it("moves to the next page and back to the first when a filter changes", async () => {
    const { calls } = stubNgoApi({
      [LIST]: {
        body: {
          ...page(APPLICATIONS),
          count: 45,
          total_pages: 2,
          next: "?page=2",
        },
      },
    });
    renderWithClient(<ApplicationsPage />);
    await screen.findByText("Care Foundation", LISTED);
    expect(screen.getByText(/Page 1 of 2 · 45 in total/)).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    await waitFor(() => expect(calls.at(-1)?.search.get("page")).toBe("2"));

    fireEvent.click(screen.getByRole("tab", { name: "NGOs" }));
    await waitFor(() => expect(calls.at(-1)?.search.get("type")).toBe("ngo"));
    expect(calls.at(-1)?.search.get("page")).toBeNull();
  });

  it("says so, in the server's words, when the list cannot be loaded", async () => {
    stubNgoApi({
      [LIST]: {
        status: 403,
        body: {
          detail: "You do not have permission.",
          code: "permission_denied",
        },
      },
    });
    renderWithClient(<ApplicationsPage />);
    expect(await screen.findByText("Could not load applications")).toBeTruthy();
    expect(screen.getByText("You do not have permission.")).toBeTruthy();
  });
});
