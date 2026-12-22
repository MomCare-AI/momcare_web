import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SessionExpiredError } from "@/core/api/authFetch";

import PlatformAdminLayout from "./layout";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/platform",
}));

const useCurrentUser = vi.fn();
vi.mock("@/features/portal/hooks/usePortalData", () => ({
  useCurrentUser: () => useCurrentUser(),
}));

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
  replace.mockClear();
  useCurrentUser.mockReset();
});

function renderLayout() {
  const client = new QueryClient();
  return render(
    <QueryClientProvider client={client}>
      <PlatformAdminLayout>
        <p>console page</p>
      </PlatformAdminLayout>
    </QueryClientProvider>
  );
}

describe("platform admin layout", () => {
  it("shows a skeleton, not the page, while the role is being checked", () => {
    useCurrentUser.mockReturnValue({ isPending: true, data: undefined });
    renderLayout();
    expect(screen.queryByText("console page")).toBeNull();
    expect(screen.getByRole("status")).toBeTruthy();
  });

  it("sends a hospital user back to their own portal", () => {
    useCurrentUser.mockReturnValue({
      isPending: false,
      data: {
        role_code: "hospital_admin",
        first_name: "A",
        last_name: "B",
        email: "a@b",
      },
    });
    renderLayout();
    expect(replace).toHaveBeenCalledWith("/dashboard");
    expect(screen.queryByText("console page")).toBeNull();
  });

  it("renders the console for a platform admin", () => {
    useCurrentUser.mockReturnValue({
      isPending: false,
      data: {
        id: "u1",
        role_code: "platform_admin",
        first_name: "Sam",
        last_name: "Admin",
        email: "sam@momcare.example",
      },
    });
    renderLayout();
    expect(screen.getByText("console page")).toBeTruthy();
    expect(screen.getAllByText(/Sam Admin/).length).toBeGreaterThan(0);
  });

  it("has no preview mode: the variable changes nothing, even in development", () => {
    useCurrentUser.mockReturnValue({ isPending: false, data: undefined });
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_PLATFORM_PREVIEW", "1");
    renderLayout();
    // Signed out (or the role check failed): nothing of the console is shown.
    expect(screen.queryByText("console page")).toBeNull();
    expect(screen.queryByText(/Local preview/)).toBeNull();
  });

  it("shows nothing of the console when the role could not be read", () => {
    useCurrentUser.mockReturnValue({
      isPending: false,
      data: undefined,
      error: new Error("network"),
    });
    renderLayout();
    expect(screen.queryByText("console page")).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });

  it("says why, with a way to retry, when the role check failed", () => {
    const refetch = vi.fn();
    useCurrentUser.mockReturnValue({
      isPending: false,
      data: undefined,
      error: new Error("Too many sign-in checks from your network."),
      refetch,
    });
    renderLayout();
    expect(screen.getByRole("alert").textContent).toContain("Too many");
    screen.getByRole("button", { name: "Try again" }).click();
    expect(refetch).toHaveBeenCalledTimes(1);
    expect(replace).not.toHaveBeenCalled();
  });

  it("sends an expired session to the sign-in page", () => {
    useCurrentUser.mockReturnValue({
      isPending: false,
      data: undefined,
      error: new SessionExpiredError(),
    });
    renderLayout();
    expect(replace).toHaveBeenCalledWith("/login?expired=1");
  });
});
