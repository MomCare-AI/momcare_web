import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";
import { HEALTH } from "@/features/platform-admin/testing/fixtures";

import SystemPage from "./page";

resetNgoTestState();

const HEALTH_URL = "GET /api/platform-admin/system-health/";
const SETTINGS_URL = "GET /api/platform-admin/settings/";
const SETTINGS = {
  platform_admin_mfa_required: false,
  alert_emails_enabled: true,
  strict_onboarding: false,
  default_confidence_threshold: "0.60",
  background_jobs: "inline",
  media_storage: "database",
};

const valueOf = async (label: string) =>
  (await screen.findByText(label)).parentElement?.textContent ?? "";

describe("system page", () => {
  it("shows what is running, and says when something is not", async () => {
    stubNgoApi({
      [HEALTH_URL]: { body: HEALTH },
      [SETTINGS_URL]: { body: SETTINGS },
    });
    renderWithClient(<SystemPage />);
    expect(await screen.findByText("All clear")).toBeTruthy();
    expect(await valueOf("Database")).toContain("Up · 1.4 ms");
    expect(await valueOf("Worker")).toContain("Running · 10 s ago");
    // A stale heartbeat is called stale, not running.
    expect(await valueOf("Alert escalation")).toContain("Stale · 30 min ago");
    expect(await valueOf("OCR worker")).toContain("Not configured");
    expect(await valueOf("Queues waiting")).toContain("default 0 · ai 2");
    const failures = screen.getByText("Failures, last 24 h").closest("section");
    expect(failures?.textContent).toContain("3emails");
    expect(failures?.textContent).toContain("0document reads");
    // The same queues, drawn.
    expect(screen.getByRole("img", { name: "ai: 2" })).toBeTruthy();
  });

  it("says Degraded when the server does", async () => {
    stubNgoApi({
      [HEALTH_URL]: { body: { ...HEALTH, status: "degraded" } },
      [SETTINGS_URL]: { body: SETTINGS },
    });
    renderWithClient(<SystemPage />);
    expect(await screen.findByText("Degraded")).toBeTruthy();
  });

  it("shows the settings in force as On or Off, read only", async () => {
    stubNgoApi({
      [HEALTH_URL]: { body: HEALTH },
      [SETTINGS_URL]: { body: SETTINGS },
    });
    renderWithClient(<SystemPage />);
    expect(
      await valueOf("Two-step sign-in required for platform admins")
    ).toContain("Off");
    expect(await valueOf("Alert emails")).toContain("On");
    expect(await valueOf("Media storage")).toContain("database");
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("does not claim error reporting is on when it is not", async () => {
    stubNgoApi({
      [HEALTH_URL]: { body: HEALTH },
      [SETTINGS_URL]: { body: SETTINGS },
    });
    renderWithClient(<SystemPage />);
    expect(
      await screen.findByText(/Error reporting \(Sentry\) is not set up/)
    ).toBeTruthy();
  });

  it("keeps each part's failure to that part, in the server's words", async () => {
    stubNgoApi({
      [HEALTH_URL]: {
        status: 500,
        body: { detail: "Health check failed.", code: "error" },
      },
      [SETTINGS_URL]: { body: SETTINGS },
    });
    renderWithClient(<SystemPage />);
    expect(await screen.findByText("Health check failed.")).toBeTruthy();
    expect(await valueOf("Alert emails")).toContain("On");
  });
});
