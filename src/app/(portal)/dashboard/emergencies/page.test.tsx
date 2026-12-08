import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import EmergenciesRoute from "./page";
import { usePortal } from "../portal";

let caseParam: string | null = null;
vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: (k: string) => (k === "case" ? caseParam : null),
  }),
}));
vi.mock("../portal", () => ({ usePortal: vi.fn() }));
vi.mock("@/hooks/usePageTitle", () => ({ usePageTitle: vi.fn() }));
vi.mock("@/features/hospital-emergencies/components/EmergenciesPage", () => ({
  EmergenciesPage: ({
    zone,
    initialCaseId,
  }: {
    zone: string | null;
    initialCaseId: string | null;
  }) => (
    <div>
      Cases on {zone ?? "no zone"}, opening {initialCaseId ?? "nothing"}
    </div>
  ),
}));

const portal = (timezone: string) =>
  vi
    .mocked(usePortal)
    .mockReturnValue({ org: { timezone } } as unknown as ReturnType<
      typeof usePortal
    >);

afterEach(() => {
  cleanup();
  caseParam = null;
});

describe("the emergency transport page", () => {
  it("opens on the hospital's clock with nothing opened", () => {
    portal("Asia/Karachi");
    render(<EmergenciesRoute />);
    expect(
      screen.getByText("Cases on Asia/Karachi, opening nothing")
    ).toBeTruthy();
  });

  it("opens the case a notification points to", () => {
    portal("Asia/Karachi");
    caseParam = "e3";
    render(<EmergenciesRoute />);
    expect(screen.getByText("Cases on Asia/Karachi, opening e3")).toBeTruthy();
  });

  it("passes no zone when the hospital has none", () => {
    portal("");
    render(<EmergenciesRoute />);
    expect(screen.getByText("Cases on no zone, opening nothing")).toBeTruthy();
  });
});
