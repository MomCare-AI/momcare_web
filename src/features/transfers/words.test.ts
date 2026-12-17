import { describe, expect, it } from "vitest";

import { summaryLines } from "./words";

describe("summaryLines", () => {
  it("counts the bands and alerts the server lists (local e2e audit, 17 Dec)", () => {
    // Shaped like transfers/services.accept_transfer's summary: both are lists.
    const lines = summaryLines({
      rows_moved: { vitals_reading: 4, alerts_alert: 1 },
      appointments_cancelled: 2,
      tasks_cancelled: 0,
      bands_returned: [{ serial_number: "MC-1" }],
      alerts_rerouted: [
        { id: "a1", level: "high", source: "vitals", tier: 1 },
        { id: "a2", level: "medium", source: "symptom", tier: 1 },
      ],
    });
    expect(lines).toEqual([
      "5 records moved to the new hospital",
      "2 future appointments cancelled",
      "1 bands returned",
      "2 live alerts handed over",
    ]);
  });
});
