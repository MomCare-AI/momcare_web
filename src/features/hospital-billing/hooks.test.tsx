import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it } from "vitest";

import { resetNgoTestState } from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { useMyInvoice } from "./hooks";
import { ISSUED, PAID } from "./testing/billing";

resetNgoTestState();

const ME = "/api/organization/me";

function setup() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { wrapper };
}

describe("reading one invoice", () => {
  it("reads nothing until it is told which invoice", async () => {
    const { calls } = stubNgoApi({});
    const { wrapper } = setup();
    renderHook(() => useMyInvoice(null), { wrapper });
    await new Promise((r) => setTimeout(r, 50));
    expect(calls).toHaveLength(0);
  });

  it("reads the invoice it is told about, and a different one when told a different id", async () => {
    stubNgoApi({
      [`GET ${ME}/invoices/i1/`]: { body: ISSUED },
      [`GET ${ME}/invoices/i2/`]: { body: PAID },
    });
    const { wrapper } = setup();
    const { result, rerender } = renderHook(
      ({ id }: { id: string }) => useMyInvoice(id),
      { wrapper, initialProps: { id: "i1" } }
    );
    await waitFor(() => expect(result.current.data?.id).toBe("i1"));
    rerender({ id: "i2" });
    await waitFor(() => expect(result.current.data?.id).toBe("i2"));
  });
});
