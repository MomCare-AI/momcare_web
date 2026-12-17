import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useRejectJoinRequest } from "./useJoinRequests";

vi.mock("../api", () => ({
  getJoinRequest: vi.fn(),
  listJoinRequests: vi.fn(),
  rejectJoinRequest: vi.fn(() =>
    Promise.reject(new Error("This request was already decided."))
  ),
}));

describe("rejecting a join request (review batch 43)", () => {
  it("refreshes the list and the dashboard count even when the server refuses", async () => {
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    const spy = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useRejectJoinRequest(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ requestId: "r1" }).catch(() => {});
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const keys = spy.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey));
    expect(keys).toContain(JSON.stringify(["join-requests"]));
    expect(keys).toContain(JSON.stringify(["patients", "dashboard-kpis"]));
  });
});
