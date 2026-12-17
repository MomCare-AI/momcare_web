import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AccountInsightsPage from "./page";
import { usePortal } from "../portal";
import { useStaffAuditReport } from "@/features/staff-audit/hooks/useStaffAudit";

vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/staff-audit/hooks/useStaffAudit", () => ({
  useStaffAuditReport: vi.fn(() => ({ isPending: true })),
}));
vi.mock("@/features/locations/hooks/useLocations", () => ({
  useLocations: () => ({
    data: {
      results: [
        { id: "loc-a", location_manager: "u-nurse" },
        { id: "loc-b", location_manager: "u-other" },
      ],
    },
  }),
}));
vi.mock("@/features/staff/hooks/useStaff", () => ({
  useStaffList: () => ({
    isPending: false,
    isSuccess: true,
    data: [
      staff("s-admin", "u-admin", "hospital_admin", "Admin One", ["loc-a"]),
      staff("s-nurse", "u-nurse", "nurse", "Nurse Self", ["loc-a"]),
      staff("s-mine", "u-mine", "provider", "Provider Mine", ["loc-a"]),
      staff("s-far", "u-far", "provider", "Provider Far", ["loc-b"]),
    ],
  }),
}));

function staff(
  id: string,
  userId: string,
  role: string,
  name: string,
  locations: string[]
) {
  return {
    id,
    user_id: userId,
    role_code: role,
    role_name: role,
    full_name: name,
    email: `${id}@example.test`,
    phone: "",
    location_ids: locations,
  };
}

function as(userId: string, isHospitalAdmin: boolean) {
  vi.mocked(usePortal).mockReturnValue({
    user: { id: userId },
    isHospitalAdmin,
  } as unknown as ReturnType<typeof usePortal>);
}

afterEach(cleanup);

describe("Account Insights (review batch 43)", () => {
  it("opens on her own report and lists only the staff of the branch she manages", () => {
    as("u-nurse", false);
    render(<AccountInsightsPage />);
    expect(vi.mocked(useStaffAuditReport)).toHaveBeenLastCalledWith(
      "s-nurse",
      "month"
    );
    fireEvent.click(
      screen.getByRole("button", { name: "Choose a staff member" })
    );
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options.some((t) => t?.includes("Provider Mine"))).toBe(true);
    expect(options.some((t) => t?.includes("Provider Far"))).toBe(false);
    expect(options.some((t) => t?.includes("Admin One"))).toBe(false);
  });

  it("lets a hospital administrator choose anyone", () => {
    as("u-admin", true);
    render(<AccountInsightsPage />);
    fireEvent.click(
      screen.getByRole("button", { name: "Choose a staff member" })
    );
    const options = screen.getAllByRole("option").map((o) => o.textContent);
    expect(options.some((t) => t?.includes("Provider Far"))).toBe(true);
  });
});
