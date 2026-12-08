import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import CalibrationRoute from "./page";
import { usePortal } from "../../portal";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }) }));
vi.mock("../../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/device-calibration/components/CalibrationPage", () => ({
  CalibrationPage: ({
    zone,
    canWork,
  }: {
    zone: string | null;
    canWork: boolean;
  }) => (
    <div>
      Calibration page on {zone ?? "no zone"},{" "}
      {canWork ? "can work" : "read only"}
    </div>
  ),
}));

const portal = (
  who: { isClinician?: boolean; isHospitalAdmin?: boolean },
  timezone = "Asia/Karachi"
) =>
  vi.mocked(usePortal).mockReturnValue({
    isClinician: false,
    isHospitalAdmin: false,
    ...who,
    org: { timezone },
  } as unknown as ReturnType<typeof usePortal>);

afterEach(() => {
  cleanup();
  replace.mockReset();
});

describe("the cuff checks page", () => {
  it("opens for a clinician, who can record and void", () => {
    portal({ isClinician: true });
    render(<CalibrationRoute />);
    expect(
      screen.getByText("Calibration page on Asia/Karachi, can work")
    ).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("opens for the hospital administrator, who can only read", () => {
    portal({ isHospitalAdmin: true });
    render(<CalibrationRoute />);
    expect(
      screen.getByText("Calibration page on Asia/Karachi, read only")
    ).toBeTruthy();
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends anyone else back to the devices page and shows them nothing", () => {
    portal({});
    render(<CalibrationRoute />);
    expect(screen.queryByText(/Calibration page/)).toBeNull();
    expect(replace).toHaveBeenCalledWith("/dashboard/devices");
  });

  it("links back to the devices page", () => {
    portal({ isClinician: true });
    render(<CalibrationRoute />);
    expect(
      screen.getByRole("link", { name: "Back to devices" }).getAttribute("href")
    ).toBe("/dashboard/devices");
  });

  it("passes no zone when the hospital has none", () => {
    portal({ isClinician: true }, "");
    render(<CalibrationRoute />);
    expect(
      screen.getByText("Calibration page on no zone, can work")
    ).toBeTruthy();
  });
});
