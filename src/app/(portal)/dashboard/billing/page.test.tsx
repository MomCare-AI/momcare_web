import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import BillingRoute from "./page";
import { usePortal } from "../portal";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/hospital-billing/components/BillingPage", () => ({
  BillingPage: ({ zone }: { zone: string | null }) => (
    <div>Billing page on {zone ?? "no zone"}</div>
  ),
}));

const portal = (isHospitalAdmin: boolean, timezone = "Asia/Karachi") =>
  vi.mocked(usePortal).mockReturnValue({
    isHospitalAdmin,
    org: { timezone },
  } as unknown as ReturnType<typeof usePortal>);

afterEach(() => {
  cleanup();
  replace.mockReset();
});

describe("the plan and billing page", () => {
  it("opens for a hospital administrator, on the hospital's clock", () => {
    portal(true);
    render(<BillingRoute />);
    expect(screen.getByText("Billing page on Asia/Karachi")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends anyone else back to the dashboard and shows them nothing", () => {
    portal(false);
    render(<BillingRoute />);
    expect(screen.queryByText(/Billing page/)).toBeNull();
    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("passes no zone when the hospital has none", () => {
    portal(true, "");
    render(<BillingRoute />);
    expect(screen.getByText("Billing page on no zone")).toBeTruthy();
  });
});
