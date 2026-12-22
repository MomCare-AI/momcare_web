import type { AxisBar } from "@/shared/ui/charts";
import { CATEGORIES, type Category, type SupplyItem } from "./types";

const SHORT: Record<Category, string> = {
  ifa_tablets: "Iron",
  calcium: "Calcium",
  ors: "Rehydration",
  clean_delivery_kit: "Delivery kit",
  test_strips: "Strips",
  other: "Other",
};

/**
 * How many items of each kind there are, and how many of them reached their
 * reorder level. Items are counted, not their stock: tablets and kits have no
 * common unit.
 */
export function kindBars(items: SupplyItem[]): AxisBar[] {
  return CATEGORIES.map((c) => {
    const own = items.filter((i) => i.category === c.value);
    const low = own.filter((i) => i.low_stock).length;
    return {
      key: c.value,
      label: SHORT[c.value],
      title: c.label,
      parts: [
        { key: "ok", value: own.length - low },
        { key: "low", value: low },
      ],
    };
  });
}
