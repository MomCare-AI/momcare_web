import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { EditOrganizationModal } from "./EditOrganizationModal";

let timezone = "UTC";
vi.mock("@/app/(portal)/dashboard/portal", () => ({
  usePortal: () => ({
    org: {
      name: "Momcare Hospital",
      license_number: "LIC-1",
      email: "info@hospital.test",
      phone: "0511111111",
      address_line1: "22 Blue Area",
      address_line2: "",
      city: "Islamabad",
      state: "ICT",
      postal_code: "44000",
      country: "Pakistan",
      timezone,
      date_format: "DD-MM-YYYY",
      established_date: null,
      region: "asia",
      region_display: "Asia",
    },
  }),
}));

const mutate = vi.fn();
vi.mock("@/features/portal/hooks/usePortalData", () => ({
  useUpdateOrganization: () => ({
    mutate,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

afterEach(() => {
  cleanup();
  mutate.mockReset();
  timezone = "UTC";
});

describe("EditOrganizationModal time zone", () => {
  // A Pakistan hospital sat on UTC (10 Dec 2026) because the field was free text nobody filled.
  it("is a list of real zones, with the time there shown", () => {
    render(<EditOrganizationModal open onClose={() => {}} />);
    const field = screen.getByLabelText("Timezone") as HTMLSelectElement;

    expect(field.tagName).toBe("SELECT");
    expect(field.value).toBe("UTC");
    const names = [...field.options].map((o) => o.value);
    expect(names[0]).toBe("UTC");
    expect(names).toContain("Asia/Karachi");
    expect(screen.getByText(/^Time there now: /)).toBeTruthy();
  });

  it("saves the zone picked", () => {
    render(<EditOrganizationModal open onClose={() => {}} />);
    fireEvent.change(screen.getByLabelText("Timezone"), {
      target: { value: "Asia/Karachi" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(mutate).toHaveBeenCalledTimes(1);
    expect(mutate.mock.calls[0][0].timezone).toBe("Asia/Karachi");
  });

  it("keeps a stored zone the list does not have, rather than losing it", () => {
    timezone = "Etc/GMT-5";
    render(<EditOrganizationModal open onClose={() => {}} />);
    const field = screen.getByLabelText("Timezone") as HTMLSelectElement;

    expect(field.value).toBe("Etc/GMT-5");
  });
});
