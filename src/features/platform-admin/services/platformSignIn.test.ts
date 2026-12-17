import { describe, expect, it, vi } from "vitest";

vi.mock("@/core/api/authFetch", () => ({
  clearAccessToken: vi.fn(),
  logout: vi.fn(),
  setAccessToken: vi.fn(),
}));
vi.mock("@/core/query/queryClient", () => ({ clearQueryCache: vi.fn() }));

import { PLATFORM_SIGN_IN_ERROR, platformRefusal } from "./platformSignIn";

describe("platformRefusal (review batch 41)", () => {
  it("keeps one message for a wrong password", () => {
    expect(platformRefusal(401, { detail: "Invalid credentials." })).toBe(
      PLATFORM_SIGN_IN_ERROR
    );
    expect(platformRefusal(400, null)).toBe(PLATFORM_SIGN_IN_ERROR);
  });

  it("says the account is locked instead of calling the password wrong", () => {
    const detail =
      "Too many failed sign-in attempts for this account. Try again in 600 seconds.";
    expect(platformRefusal(429, { detail })).toBe(detail);
  });

  it("says the network is not allowed when the IP allow-list refuses it", () => {
    const detail = "The platform console cannot be used from this network.";
    expect(platformRefusal(403, { detail, code: "ip_not_allowed" })).toBe(
      detail
    );
    expect(platformRefusal(403, { detail: "Account is inactive." })).toBe(
      PLATFORM_SIGN_IN_ERROR
    );
  });
});
