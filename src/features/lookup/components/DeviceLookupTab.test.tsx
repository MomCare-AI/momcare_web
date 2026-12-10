/** A device list that failed to load is not a hospital with no devices (11 Dec 2026). */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useDevices } from "@/features/monitoring/hooks/useMonitoring";
import { DeviceLookupTab } from "./DeviceLookupTab";

vi.mock("@/features/monitoring/hooks/useMonitoring", () => ({
  useDevices: vi.fn(),
}));

afterEach(cleanup);

const failed = () =>
  vi.mocked(useDevices).mockReturnValue({
    data: undefined,
    isPending: false,
    isSuccess: false,
    isError: true,
  } as unknown as ReturnType<typeof useDevices>);

describe("the device lookup when the list could not be loaded", () => {
  it("shows a dash for every total, never 0", () => {
    failed();
    render(<DeviceLookupTab />);
    expect(screen.queryAllByText("0")).toHaveLength(0);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
  });

  it("says the search failed, never that no device matches", async () => {
    failed();
    render(<DeviceLookupTab />);
    fireEvent.change(screen.getByPlaceholderText(/MC-2026-0413/), {
      target: { value: "BAND-1" },
    });
    expect(await screen.findByText("Couldn't search devices")).toBeTruthy();
    expect(screen.queryByText("No devices match")).toBeNull();
  });
});
