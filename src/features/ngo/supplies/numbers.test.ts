import { describe, expect, it } from "vitest";

import { kindBars } from "./numbers";
import type { SupplyItem } from "./types";

const item = (category: string, low_stock: boolean, on_hand: number) =>
  ({ category, low_stock, on_hand }) as SupplyItem;

describe("supplies by kind", () => {
  it("counts items, never their stock, because the units differ", () => {
    const bars = kindBars([
      item("ors", false, 900),
      item("ors", true, 3),
      item("test_strips", true, 0),
    ]);
    const parts = (key: string) =>
      bars.find((b) => b.key === key)!.parts.map((p) => p.value);
    expect(parts("ors")).toEqual([1, 1]);
    expect(parts("test_strips")).toEqual([0, 1]);
    expect(parts("calcium")).toEqual([0, 0]);
  });
});
