import { describe, expect, it } from "vitest";

import { nowInput, todayInput } from "./inputDates";

describe("input dates", () => {
  it("use the local calendar, padded the way date inputs want", () => {
    const at = new Date(2026, 0, 5, 3, 7); // 5 Jan 2026, 03:07 local
    expect(todayInput(at)).toBe("2026-01-05");
    expect(nowInput(at)).toBe("2026-01-05T03:07");
  });
});
