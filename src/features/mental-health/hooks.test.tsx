import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { alertKeys } from "@/features/alerts/hooks/useAlerts";
import { resetNgoTestState } from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { useRecordFollowUp, useRecordScreening } from "./hooks";
import { EPDS_POSITIVE } from "./testing/mentalHealth";

resetNgoTestState();

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const spy = vi.spyOn(client, "invalidateQueries");
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const keys = () => spy.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey));
  return { wrapper, keys };
}

// A screening can raise a High alert, open the "mental health follow-up" care activity and settle the
// "screen due" reminder; a follow-up takes her off that care activity.
const EVERYTHING = [
  JSON.stringify(["mental-health"]),
  JSON.stringify(["patients"]),
  JSON.stringify(["reminders"]),
  JSON.stringify(alertKeys.all),
];

describe("what a change refreshes", () => {
  it("recording a screening", async () => {
    stubNgoApi({
      "POST /api/pregnancies/pg1/mental-health-screenings/": {
        status: 201,
        body: EPDS_POSITIVE,
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordScreening("pg1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        instrument: "epds",
        answers: [0, 0, 0],
        language: "en",
        completed_at: "2026-12-08T07:00:00.000Z",
      });
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("recording a follow-up", async () => {
    stubNgoApi({
      "POST /api/mental-health-screenings/s1/follow-ups/": {
        status: 201,
        body: EPDS_POSITIVE,
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordFollowUp("s1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ outcome: "contacted" });
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("refreshes nothing when the server refuses", async () => {
    stubNgoApi({
      "POST /api/mental-health-screenings/s1/follow-ups/": {
        status: 400,
        body: { detail: "No.", code: "invalid" },
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordFollowUp("s1"), { wrapper });
    await act(async () => {
      await result.current
        .mutateAsync({ outcome: "contacted" })
        .catch(() => undefined);
    });
    expect(keys()).toEqual([]);
  });
});
