import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { resetNgoTestState } from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  useAcknowledge,
  useRecordOutcome,
  useReferral,
  useReferrals,
} from "./hooks";
import { SENT, detail } from "./testing/referrals";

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

// Answering a referral moves it on, and the dashboard's pending count lives under the patients' keys.
const BOTH = [
  JSON.stringify(["community-referrals"]),
  JSON.stringify(["patients"]),
];

describe("what an answer refreshes", () => {
  it("marking it received refreshes the referrals and the dashboard counts", async () => {
    stubNgoApi({
      "POST /api/community-referrals/r1/acknowledge/": {
        body: detail({ status: "received" }),
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useAcknowledge("r1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(undefined);
    });
    for (const k of BOTH) expect(keys()).toContain(k);
  });

  it("recording an outcome refreshes both, and sends the outcome as it is", async () => {
    const { calls } = stubNgoApi({
      "POST /api/community-referrals/r1/outcome/": { body: detail() },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useRecordOutcome("r1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({
        outcome: "closed",
        reason: "duplicate",
      });
    });
    for (const k of BOTH) expect(keys()).toContain(k);
    expect(calls[0].body).toEqual({ outcome: "closed", reason: "duplicate" });
  });

  it("refreshes nothing when the server refuses", async () => {
    stubNgoApi({
      "POST /api/community-referrals/r1/acknowledge/": {
        status: 409,
        body: { detail: "Already received." },
      },
    });
    const { wrapper, keys } = setup();
    const { result } = renderHook(() => useAcknowledge("r1"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync(undefined).catch(() => undefined);
    });
    expect(keys()).toEqual([]);
  });
});

describe("what a read asks for", () => {
  it("does not ask for a referral when there is no id", async () => {
    const { calls } = stubNgoApi({});
    const { wrapper } = setup();
    const { result } = renderHook(() => useReferral(null), { wrapper });
    expect(result.current.fetchStatus).toBe("idle");
    expect(calls).toHaveLength(0);
  });

  it("asks for one referral by its id", async () => {
    const { calls } = stubNgoApi({
      "GET /api/community-referrals/r1/": { body: detail() },
    });
    const { wrapper } = setup();
    const { result } = renderHook(() => useReferral("r1"), { wrapper });
    await waitFor(() => expect(result.current.data?.id).toBe("r1"));
    expect(calls[0].pathname).toBe("/api/community-referrals/r1/");
  });

  it("sends the filters it was given and leaves out the blank ones", async () => {
    const { calls } = stubNgoApi({
      "GET /api/community-referrals/": { body: page([SENT]) },
    });
    const { wrapper } = setup();
    const { result } = renderHook(
      () => useReferrals({ status: "", urgency: "emergency", page: 1 }),
      { wrapper }
    );
    await waitFor(() => expect(result.current.data?.count).toBe(1));
    expect(calls[0].search.get("status")).toBeNull();
    expect(calls[0].search.get("urgency")).toBe("emergency");
    expect(calls[0].search.get("page")).toBeNull();
  });

  it("keeps a different filter in a different cache entry", async () => {
    const { calls } = stubNgoApi({
      "GET /api/community-referrals/": { body: page([SENT]) },
    });
    const { wrapper } = setup();
    const { result, rerender } = renderHook(
      ({ s }) => useReferrals({ status: s }),
      {
        wrapper,
        initialProps: { s: "open" },
      }
    );
    await waitFor(() => expect(result.current.data?.count).toBe(1));
    rerender({ s: "enrolled" });
    await waitFor(() =>
      expect(calls.map((c) => c.search.get("status"))).toEqual([
        "open",
        "enrolled",
      ])
    );
  });
});
