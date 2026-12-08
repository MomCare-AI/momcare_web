import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { alertKeys } from "@/features/alerts/hooks/useAlerts";
import { monitoringKeys } from "@/features/monitoring/hooks/useMonitoring";
import { resetNgoTestState } from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  useCorrectPncVisit,
  useDischarge,
  useRecordPncVisit,
  useSaveBirth,
} from "./hooks";
import { BIRTH, DISCHARGED, PNC_VISIT } from "./testing/postnatal";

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

// A birth, a visit and a discharge each change what the rest of her record shows, so each one must
// refresh it: her own postnatal data, her patient row and its counts, the visits, the reminders,
// the reading the visit's vitals made and her alerts.
const EVERYTHING = [
  JSON.stringify(["postnatal"]),
  JSON.stringify(["patients"]),
  JSON.stringify(["visits"]),
  JSON.stringify(["reminders"]),
  JSON.stringify(monitoringKeys.all),
  JSON.stringify(alertKeys.all),
];

describe("what a change refreshes", () => {
  it("recording the birth", async () => {
    stubNgoApi({
      "PUT /api/pregnancies/pg1/birth-record/": { status: 201, body: BIRTH },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useSaveBirth("pg1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({} as never);
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("recording a postnatal visit", async () => {
    stubNgoApi({
      "POST /api/pregnancies/pg1/visits/": { status: 201, body: PNC_VISIT },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordPncVisit("pg1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ kind: "pnc" });
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("correcting a postnatal visit", async () => {
    stubNgoApi({ "PATCH /api/visits/pv1/": { body: PNC_VISIT } });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useCorrectPncVisit(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: "pv1", changes: { notes: "x" } });
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("ending her care", async () => {
    stubNgoApi({
      "POST /api/pregnancies/pg1/discharge/": { body: DISCHARGED },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useDischarge("pg1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        status: "delivered",
        reason: "other",
      });
    });
    for (const k of EVERYTHING) expect(keys()).toContain(k);
  });

  it("refreshes nothing when the server refuses", async () => {
    stubNgoApi({
      "POST /api/pregnancies/pg1/discharge/": {
        status: 409,
        body: { detail: "She has live alerts.", code: "live_alerts" },
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useDischarge("pg1"), { wrapper });
    await act(async () => {
      await result.current
        .mutateAsync({ status: "delivered", reason: "other" })
        .catch(() => undefined);
    });
    expect(keys()).toEqual([]);
  });
});
