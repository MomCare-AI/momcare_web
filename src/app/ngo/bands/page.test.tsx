import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { clearAccessToken } from "@/core/api/authFetch";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import NgoBandsPage from "./page";

function renderPage() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <NgoBandsPage />
    </QueryClientProvider>
  );
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  clearAccessToken();
});

describe("NGO bands page", () => {
  it("shows skeleton rows while loading, then the bands the API returned", async () => {
    stubNgoApi({
      "GET /api/ngo/bands/": {
        body: page([
          {
            id: "b1",
            serial: "MCB-0001",
            batch: "2026-A",
            status: "deployed",
            battery_percent: 82,
            last_sync_at: null,
            holder_name: "Ayesha Khan",
            hospital_name: null,
          },
        ]),
      },
    });
    const { container } = renderPage();

    expect(
      container.querySelectorAll("[data-slot='skeleton']").length
    ).toBeGreaterThan(0);
    expect(screen.queryByText("MCB-0001")).toBeNull();

    expect(await screen.findByText("MCB-0001")).toBeTruthy();
    expect(container.querySelectorAll("[data-slot='skeleton']").length).toBe(0);
    expect(screen.getByText("Ayesha Khan")).toBeTruthy();
  });

  it("says so when the NGO has no bands", async () => {
    stubNgoApi({ "GET /api/ngo/bands/": { body: page([]) } });
    renderPage();
    expect(await screen.findByText("No bands match.")).toBeTruthy();
  });
});
