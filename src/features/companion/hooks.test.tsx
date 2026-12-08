import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearAccessToken } from "@/core/api/authFetch";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { useBirthPlan, useContractions, useMovements } from "./hooks";
import {
  MOVEMENT_REDUCED,
  MOVEMENT_USUAL,
  PLAN,
  SESSION,
  SESSION_PRETERM,
} from "./testing/companion";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearAccessToken();
});

function wrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
  }
  return Wrapper;
}

describe("what is kept apart", () => {
  it("keeps one woman's baby-movement logs apart from another's, page for page", async () => {
    const { calls } = stubNgoApi({
      "GET /api/pregnancies/pg1/fetal-movements/": {
        body: page([MOVEMENT_USUAL]),
      },
      "GET /api/pregnancies/pg2/fetal-movements/": {
        body: page([MOVEMENT_REDUCED]),
      },
    });
    const { result, rerender } = renderHook(({ id }) => useMovements(id, 1), {
      wrapper: wrapper(),
      initialProps: { id: "pg1" },
    });
    await waitFor(() => expect(result.current.data?.results[0].id).toBe("m1"));
    rerender({ id: "pg2" });
    await waitFor(() => expect(result.current.data?.results[0].id).toBe("m2"));
    expect(calls.map((c) => c.pathname)).toEqual([
      "/api/pregnancies/pg1/fetal-movements/",
      "/api/pregnancies/pg2/fetal-movements/",
    ]);
  });

  it("keeps one woman's contraction sessions apart from another's, page for page", async () => {
    const { calls } = stubNgoApi({
      "GET /api/pregnancies/pg1/contraction-sessions/": {
        body: page([SESSION]),
      },
      "GET /api/pregnancies/pg2/contraction-sessions/": {
        body: page([SESSION_PRETERM]),
      },
    });
    const { result, rerender } = renderHook(
      ({ id }) => useContractions(id, 1),
      { wrapper: wrapper(), initialProps: { id: "pg1" } }
    );
    await waitFor(() => expect(result.current.data?.results[0].id).toBe("c1"));
    rerender({ id: "pg2" });
    await waitFor(() => expect(result.current.data?.results[0].id).toBe("c2"));
    expect(calls.map((c) => c.pathname)).toEqual([
      "/api/pregnancies/pg1/contraction-sessions/",
      "/api/pregnancies/pg2/contraction-sessions/",
    ]);
  });

  it("keeps one woman's plan apart from another's", async () => {
    stubNgoApi({
      "GET /api/pregnancies/pg1/birth-plan/": { body: PLAN },
      "GET /api/pregnancies/pg2/birth-plan/": { body: { ...PLAN, id: "bp2" } },
    });
    const { result, rerender } = renderHook(({ id }) => useBirthPlan(id), {
      wrapper: wrapper(),
      initialProps: { id: "pg1" },
    });
    await waitFor(() => expect(result.current.data?.id).toBe("bp1"));
    rerender({ id: "pg2" });
    await waitFor(() => expect(result.current.data?.id).toBe("bp2"));
  });
});
