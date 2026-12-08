import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import AccountClosuresRoute from "./page";
import { usePortal } from "../portal";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/account-closures/components/AccountClosuresPage", () => ({
  AccountClosuresPage: ({ zone }: { zone: string | null }) => (
    <div>Closures on {zone ?? "no zone"}</div>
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

describe("the account closures page", () => {
  it("opens for a hospital administrator, on the hospital's clock", () => {
    portal(true);
    render(<AccountClosuresRoute />);
    expect(screen.getByText("Closures on Asia/Karachi")).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends anyone else back to the dashboard and shows them nothing", () => {
    portal(false);
    render(<AccountClosuresRoute />);
    expect(screen.queryByText(/Closures on/)).toBeNull();
    expect(replace).toHaveBeenCalledWith("/dashboard");
  });

  it("passes no zone when the hospital has none", () => {
    portal(true, "");
    render(<AccountClosuresRoute />);
    expect(screen.getByText("Closures on no zone")).toBeTruthy();
  });
});
