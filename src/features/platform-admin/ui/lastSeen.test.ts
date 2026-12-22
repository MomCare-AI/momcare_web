import { expect, it } from "vitest";

import { lastSeenBars } from "./lastSeen";

it("puts each account in one step by its last sign-in, split by whether it is open", () => {
  const now = new Date("2026-12-22T12:00:00Z").getTime();
  const seen = (last_login: string | null, is_active = true) => ({
    last_login,
    is_active,
  });
  const bars = lastSeenBars(
    [
      seen("2026-12-22T09:00:00Z"),
      seen("2026-12-18T09:00:00Z", false),
      seen("2026-12-01T09:00:00Z"),
      seen("2025-12-01T09:00:00Z"),
      seen(null),
      seen(null, false),
    ],
    now
  );
  expect(
    bars.map((b) => [b.label, b.parts[0].value, b.parts[1].value])
  ).toEqual([
    ["Today", 1, 0],
    ["This week", 0, 1],
    ["This month", 1, 0],
    ["Earlier", 1, 0],
    ["Never", 1, 1],
  ]);
});
