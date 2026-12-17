import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { StaffMember } from "@/features/staff/hooks/useStaff";
import { StaffActionMenu } from "./StaffActionMenu";

const resend = vi.fn();
const idle = { mutate: vi.fn(), isPending: false, isError: false };

vi.mock("@/features/staff/hooks/useStaff", () => ({
  useDeactivateStaff: () => idle,
  useReactivateStaff: () => idle,
  useResendInvite: () => ({
    mutate: resend,
    isPending: false,
    isError: false,
    isSuccess: false,
  }),
  useStaffAssignmentStatus: () => ({ isPending: false, isSuccess: false }),
}));
vi.mock("./EditStaffModal", () => ({ EditStaffModal: () => null }));

afterEach(() => {
  cleanup();
  resend.mockReset();
});

function member(overrides: Partial<StaffMember>): StaffMember {
  return {
    id: "s-1",
    full_name: "Nadia Rauf",
    email: "nadia@example.test",
    is_active: true,
    has_activated: false,
    ...overrides,
  } as StaffMember;
}

describe("StaffActionMenu (review batch 43)", () => {
  it("offers a new invitation link to someone who never activated", () => {
    render(<StaffActionMenu member={member({})} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff actions" }));
    fireEvent.click(screen.getByText("Resend invitation"));
    expect(resend).toHaveBeenCalledWith("s-1");
  });

  it("does not offer it once their account is in use, or while deactivated", () => {
    const { unmount } = render(
      <StaffActionMenu member={member({ has_activated: true })} />
    );
    fireEvent.click(screen.getByRole("button", { name: "Staff actions" }));
    expect(screen.queryByText("Resend invitation")).toBeNull();
    unmount();
    render(<StaffActionMenu member={member({ is_active: false })} />);
    fireEvent.click(screen.getByRole("button", { name: "Staff actions" }));
    expect(screen.queryByText("Resend invitation")).toBeNull();
  });
});
