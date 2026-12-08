import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, vi } from "vitest";

import { clearAccessToken } from "@/core/api/authFetch";

/** A signed-in NGO coordinator or admin, as `/api/auth/me/` sends them. */
export function ngoUser(role: "ngo_admin" | "ngo_coordinator" = "ngo_admin") {
  return {
    id: "u-1",
    email: "admin@ngo.org",
    first_name: "Nadia",
    last_name: "Rauf",
    role_code: role,
    portal: "ngo",
    ngo_id: "n1",
    ngo_name: "Sehat Trust",
    ngo_badge: "Verified by MomCare",
  };
}

export function renderWithClient(ui: ReactElement) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>
  );
}

/** Call once at the top of a test file: cleans the DOM, the fetch stub and the token. */
export function resetNgoTestState() {
  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
    clearAccessToken();
  });
}
