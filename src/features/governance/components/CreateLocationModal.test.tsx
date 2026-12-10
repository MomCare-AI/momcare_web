import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CreateLocationModal } from "./CreateLocationModal";

vi.mock("@/app/(portal)/dashboard/portal", () => ({
  usePortal: () => ({ org: { timezone: "Asia/Karachi" } }),
}));
vi.mock("@/features/locations/hooks/useLocations", () => ({
  useCreateLocation: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

afterEach(cleanup);

describe("CreateLocationModal", () => {
  // The box used to start blank; the server refused a blank zone (10 Dec 2026).
  it("starts a new branch in its hospital's time zone, from a list", () => {
    render(<CreateLocationModal open onClose={() => {}} managers={[]} />);
    const field = screen.getByLabelText("Timezone") as HTMLSelectElement;

    expect(field.tagName).toBe("SELECT");
    expect(field.value).toBe("Asia/Karachi");
  });
});
