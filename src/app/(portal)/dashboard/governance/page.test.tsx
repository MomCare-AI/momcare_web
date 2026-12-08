import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import GovernancePage from "./page";
import { usePortal } from "../portal";

const replace = vi.fn();
let query = "";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  useSearchParams: () => new URLSearchParams(query),
}));
vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/secondary-providers/hooks/useSecondaryProviders", () => ({
  useSecondaryProviders: () => ({ data: { count: 0 } }),
}));
vi.mock("@/features/governance/components/GovernanceStatsHeader", () => ({
  GovernanceStatsHeader: () => <div />,
}));
vi.mock("@/features/governance/components/LocationsTab", () => ({
  LocationsTab: () => <div>Locations panel</div>,
}));
vi.mock("@/features/governance/components/StaffTab", () => ({
  StaffTab: () => <div>Staff panel</div>,
}));
vi.mock("@/features/hospital-account/components/AccountTab", () => ({
  AccountTab: ({ zone }: { zone: string | null }) => (
    <div>Account panel on {zone ?? "no zone"}</div>
  ),
}));

const portal = (isHospitalAdmin: boolean, timezone = "Asia/Karachi") =>
  vi.mocked(usePortal).mockReturnValue({
    isHospitalAdmin,
    org: { timezone, location_count: 2, staff_count: 5 },
  } as unknown as ReturnType<typeof usePortal>);

afterEach(() => {
  cleanup();
  replace.mockReset();
  query = "";
});

describe("the governance page's Account tab", () => {
  it("is there for a hospital administrator, on the hospital's clock", () => {
    portal(true);
    render(<GovernancePage />);
    fireEvent.click(screen.getByRole("tab", { name: "Account" }));
    expect(screen.getByText("Account panel on Asia/Karachi")).toBeTruthy();
  });

  it("is not there for anyone else", () => {
    portal(false);
    render(<GovernancePage />);
    expect(screen.queryByRole("tab", { name: "Account" })).toBeNull();
  });

  it("is not opened for someone else who asks for it in the address", () => {
    portal(false);
    query = "tab=account";
    render(<GovernancePage />);
    expect(screen.queryByText(/Account panel/)).toBeNull();
    expect(screen.getByText("Locations panel")).toBeTruthy();
  });

  it("opens from the address for a hospital administrator", () => {
    portal(true);
    query = "tab=account";
    render(<GovernancePage />);
    expect(screen.getByText("Account panel on Asia/Karachi")).toBeTruthy();
  });
});
