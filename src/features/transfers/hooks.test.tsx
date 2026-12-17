import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import { useAcceptTransfer } from "./hooks";

vi.mock("./api", () => ({
  transfersApi: {
    accept: vi.fn(() =>
      Promise.reject(new Error("A patient with this MRN already exists."))
    ),
  },
}));

describe("a refused transfer decision (review batch 43)", () => {
  it("still refreshes the transfers, which record the refusal", async () => {
    const client = new QueryClient({
      defaultOptions: { mutations: { retry: false } },
    });
    const spy = vi.spyOn(client, "invalidateQueries");
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );
    const { result } = renderHook(() => useAcceptTransfer(), { wrapper });
    await act(async () => {
      await result.current
        .mutateAsync({ id: "t1", location: "l1", mrn: "M-1" })
        .catch(() => {});
    });
    await waitFor(() => expect(result.current.isError).toBe(true));
    const keys = spy.mock.calls.map((c) => JSON.stringify(c[0]?.queryKey));
    expect(keys).toContain(JSON.stringify(["transfers"]));
  });
});
