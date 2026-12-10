import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { PatientDetail } from "../types";
import { SecondaryProviderEditor } from "./SecondaryProviderEditor";

vi.mock("@/features/secondary-providers/hooks/useSecondaryProviders", () => ({
  useSecondaryProviders: () => ({
    data: {
      results: [
        { id: "sp1", name: "Dr. Amina Yousaf", affiliation: "RHC Kahuta" },
      ],
    },
  }),
}));

const mutate = vi.fn();
vi.mock("@/features/patients/hooks/usePatients", () => ({
  useUpdatePatient: () => ({
    mutate,
    isPending: false,
    isError: false,
    error: null,
  }),
}));

const patient = { id: "p1", secondary_provider: null } as PatientDetail;

describe("secondary provider on the patient record", () => {
  afterEach(cleanup);

  // It was taken off Overview (4543b5c) and shown nowhere, so no patient could be
  // linked to a secondary provider (11 Dec 2026). It now sits under the care team.
  it("links her to one of the hospital's secondary providers", () => {
    render(<SecondaryProviderEditor patient={patient} canWrite />);
    fireEvent.change(screen.getByLabelText("Secondary provider"), {
      target: { value: "sp1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(mutate).toHaveBeenCalledWith(
      { secondary_provider: "sp1" },
      expect.anything()
    );
  });

  it("is read-only for someone who may not change it", () => {
    render(<SecondaryProviderEditor patient={patient} canWrite={false} />);
    expect(
      (screen.getByLabelText("Secondary provider") as HTMLSelectElement)
        .disabled
    ).toBe(true);
    expect(screen.queryByRole("button", { name: "Save" })).toBeNull();
  });
});
