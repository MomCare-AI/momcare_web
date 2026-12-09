import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { NgoShell } from "./NgoShell";

const replace = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, push: vi.fn() }),
  usePathname: () => "/ngo/dashboard",
}));

const sessionState = vi.fn();
vi.mock("../hooks/useNgoSession", () => ({
  useNgoSessionState: () => sessionState(),
}));

afterEach(() => {
  cleanup();
  replace.mockClear();
  sessionState.mockReset();
});

function renderShell() {
  return render(
    <NgoShell>
      <p>ngo page</p>
    </NgoShell>
  );
}

describe("NGO shell session guard", () => {
  it("sends a signed-out visitor to the sign-in page", () => {
    sessionState.mockReturnValue({
      session: null,
      error: null,
      retry: vi.fn(),
    });
    renderShell();
    expect(replace).toHaveBeenCalledWith("/login");
    expect(screen.queryByText("ngo page")).toBeNull();
  });

  it("does not treat a failed session check as signed out", () => {
    // A rate-limited network or a slow server says nothing about whether this
    // person is signed in; it must not send them to the sign-in page.
    const retry = vi.fn();
    sessionState.mockReturnValue({
      session: undefined,
      error: new Error("Too many sign-in checks from your network."),
      retry,
    });
    renderShell();

    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByText("ngo page")).toBeNull();
    expect(screen.getByRole("alert").textContent).toContain("Too many");

    screen.getByRole("button", { name: "Try again" }).click();
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("shows no page while the session is still being checked", () => {
    sessionState.mockReturnValue({
      session: undefined,
      error: null,
      retry: vi.fn(),
    });
    renderShell();
    expect(replace).not.toHaveBeenCalled();
    expect(screen.queryByText("ngo page")).toBeNull();
  });
});
