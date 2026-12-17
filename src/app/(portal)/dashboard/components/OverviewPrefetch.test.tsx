import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

const useAlerts = vi.fn();
const useAuditLog = vi.fn();
vi.mock("@/features/alerts/hooks/useAlerts", () => ({
  useAlerts: (...a: unknown[]) => useAlerts(...a),
}));
vi.mock("@/features/portal/hooks/usePortalData", () => ({
  useAuditLog: () => useAuditLog(),
}));

import { OverviewPrefetch } from "./OverviewPrefetch";

describe("OverviewPrefetch", () => {
  it("starts the live alerts, and never the admin-only audit log (local e2e, 17 Dec)", () => {
    render(<OverviewPrefetch />);
    expect(useAlerts).toHaveBeenCalledWith("live", false);
    expect(useAuditLog).not.toHaveBeenCalled();
  });
});
