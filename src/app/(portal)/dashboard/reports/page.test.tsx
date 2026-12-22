import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { setAccessToken } from "@/core/api/authFetch";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { EXECUTIVE } from "@/features/reports/server/testing/reports";

import {
  PortalContext,
  type CurrentUser,
  type OrgSummary,
  type PortalValue,
} from "../portal";
import ReportsPage from "./page";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/dashboard/reports",
}));

resetNgoTestState();
beforeEach(() => replace.mockClear());

const LOCATIONS = "GET /api/locations/";
const EXEC = "GET /api/reports/executive/";

const loc = (
  id: string,
  name: string,
  manager: string | null,
  active = true
) => ({
  id,
  name,
  timezone: "Asia/Karachi",
  location_manager: manager,
  is_active: active,
});

function show(role: string, userId: string, isAdmin = false) {
  const user: CurrentUser = {
    id: userId,
    email: "x@example.test",
    first_name: "Test",
    last_name: "User",
    role_code: role,
    staff_id: isAdmin ? null : "st1",
  };
  const value: PortalValue = {
    org: {
      id: "org1",
      name: "City Hospital",
      timezone: "Asia/Karachi",
    } as unknown as OrgSummary,
    user,
    isHospitalAdmin: isAdmin,
    isClinician: !isAdmin,
    refresh: async () => {},
  };
  return renderWithClient(
    <PortalContext.Provider value={value}>
      <ReportsPage />
    </PortalContext.Provider>
  );
}

const tabNames = () => screen.getAllByRole("tab").map((t) => t.textContent);

describe("who reaches the reports page, and what they see", () => {
  it("shows a hospital administrator the three whole-roster tabs and the four the server builds", async () => {
    stubNgoApi({
      [LOCATIONS]: { body: page([loc("loc1", "Main Branch", null)]) },
      [EXEC]: { body: EXECUTIVE },
    });
    show("hospital_admin", "admin1", true);
    await screen.findAllByRole("tab");
    expect(tabNames()).toEqual([
      "Clinical overview",
      "Care team",
      "Alerts and escalation",
      "Executive report",
      "WHO ANC indicators",
      "Alert response",
      "Files",
    ]);
    expect(replace).not.toHaveBeenCalled();
  });

  it("gives a branch manager only the server's tabs, on the executive report, with only their own branch to pick", async () => {
    const { calls } = stubNgoApi({
      [LOCATIONS]: {
        body: page([
          loc("loc1", "Main Branch", "nurse1"),
          loc("loc2", "North Branch", "someone-else"),
          loc("loc3", "Old Branch", "nurse1", false),
        ]),
      },
      [EXEC]: { body: EXECUTIVE },
    });
    show("nurse", "nurse1");
    await screen.findByRole("heading", { name: "Risk" });
    expect(tabNames()).toEqual([
      "Executive report",
      "WHO ANC indicators",
      "Alert response",
      "Files",
    ]);
    // The period sits on the tab row as one button; its form opens under it.
    fireEvent.click(
      screen.getByRole("button", { name: "Last 6 months · All my branches" })
    );
    const branch = screen.getByLabelText("Branch") as HTMLSelectElement;
    expect(Array.from(branch.options).map((o) => o.textContent)).toEqual([
      "All my branches",
      "Main Branch",
    ]);
    // None of the whole-roster requests the administrator's tabs make.
    expect(calls.some((c) => c.pathname.startsWith("/api/patients"))).toBe(
      false
    );
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends anyone who manages no branch back to the dashboard and shows them nothing", async () => {
    const { calls } = stubNgoApi({
      [LOCATIONS]: { body: page([loc("loc1", "Main Branch", "someone-else")]) },
    });
    const { container } = show("nurse", "nurse2");
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(container.textContent).toBe("");
    expect(calls.some((c) => c.pathname.startsWith("/api/reports"))).toBe(
      false
    );
  });

  it("does not send a branch manager away while it is still finding out which branches they manage", async () => {
    setAccessToken("test-access-token");
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {}))
    ); // the branch list never answers
    const { container } = show("nurse", "nurse1");
    await new Promise((r) => setTimeout(r, 150));
    expect(replace).not.toHaveBeenCalled();
    expect(container.querySelector("[aria-busy='true']")).not.toBeNull();
  });

  it("lets an administrator pick any branch, marking one that is closed", async () => {
    stubNgoApi({
      [LOCATIONS]: {
        body: page([
          loc("loc1", "Main Branch", null),
          loc("loc3", "Old Branch", null, false),
        ]),
      },
      [EXEC]: { body: EXECUTIVE },
    });
    show("hospital_admin", "admin1", true);
    const tab = await screen.findByRole("tab", { name: "Executive report" });
    tab.click();
    fireEvent.click(
      await screen.findByRole("button", {
        name: "Last 6 months · All my branches",
      })
    );
    const branch = (await screen.findByLabelText(
      "Branch"
    )) as HTMLSelectElement;
    expect(Array.from(branch.options).map((o) => o.textContent)).toEqual([
      "All my branches",
      "Main Branch",
      "Old Branch (inactive)",
    ]);
    expect(
      within(screen.getByRole("tablist"))
        .getByRole("tab", { name: "Executive report" })
        .getAttribute("aria-selected")
    ).toBe("true");
  });
});

describe("a report whose numbers could not be loaded", () => {
  it("says the alerts could not be loaded, never 0 live and 0 unacknowledged", async () => {
    stubNgoApi({
      [LOCATIONS]: { body: page([loc("loc1", "Main Branch", null)]) },
      [EXEC]: { body: EXECUTIVE },
      "GET /api/alerts/": { status: 500, body: { detail: "Server error." } },
    });
    show("hospital_admin", "admin1", true);
    fireEvent.click(
      await screen.findByRole("tab", { name: "Alerts and escalation" })
    );
    expect(await screen.findByText("Alerts could not be loaded")).toBeTruthy();
  });

  it("says the care team could not be loaded, never a team of nobody", async () => {
    stubNgoApi({
      [LOCATIONS]: { body: page([loc("loc1", "Main Branch", null)]) },
      [EXEC]: { body: EXECUTIVE },
      "GET /api/staff/": { status: 500, body: { detail: "Server error." } },
    });
    show("hospital_admin", "admin1", true);
    fireEvent.click(await screen.findByRole("tab", { name: "Care team" }));
    expect(
      await screen.findByText("The care team could not be loaded")
    ).toBeTruthy();
  });
});
