import { afterEach, describe, expect, it, vi } from "vitest";

const authFetch = vi.fn();
vi.mock("@/core/api/authFetch", () => ({
  authFetch: (...args: unknown[]) => authFetch(...args),
  authJson: vi.fn(),
}));

import { createLocation, updateLocation } from "./api";

const refuse = (body: unknown) =>
  authFetch.mockResolvedValueOnce(
    new Response(JSON.stringify(body), { status: 400 })
  );

afterEach(() => authFetch.mockReset());

describe("location errors say why", () => {
  // A blank branch time zone came back as only "Could not add this location." (10 Dec 2026).
  it("names a field the old message list did not know", async () => {
    refuse({ timezone: ["A valid timezone is required."] });
    await expect(
      createLocation({ name: "East Wing", location_manager: "u1" })
    ).rejects.toThrow("Timezone: A valid timezone is required.");
  });

  it("keeps the messages it already showed", async () => {
    refuse({ name: ["A location with this name already exists."] });
    await expect(
      createLocation({ name: "East Wing", location_manager: "u1" })
    ).rejects.toThrow("A location with this name already exists.");
  });

  it("on save too, and falls back when the body says nothing", async () => {
    refuse({ postal_code: ["Enter a valid postal code."] });
    await expect(updateLocation("l1", { city: "Lahore" })).rejects.toThrow(
      "Postal code: Enter a valid postal code."
    );
    refuse({});
    await expect(updateLocation("l1", { city: "Lahore" })).rejects.toThrow(
      "Could not save this location."
    );
  });
});
