import { describe, expect, it } from "vitest";

import { toCounts, type ApiDashboard } from "../mappers";
import { bandPicture, nextSteps, statusesIn } from "./dashboardNumbers";

const API: ApiDashboard = {
  band_summary: {
    in_stock: 15,
    deployed: 5,
    needs_attention: 4,
    pending_applications: 6,
  },
  bands: {
    in_stock: 15,
    deployed: 3,
    offline: 1,
    low_battery: 1,
    recall_pending: 2,
    returned: 0,
    retired: 2,
    total: 24,
  },
  applications: { pending: 6, approved: 8, rejected: 2, awaiting_band: 2 },
  loans: { open: 7, to_mothers: 6, to_hospitals: 1, due_back_this_week: 1 },
  tasks: { open: 8, overdue: 0, unassigned: 2 },
  members: { active: 3, invites_pending: 0 },
  emergencies: { incoming: 2, open: 3 },
};

describe("the dashboard's numbers", () => {
  it("adds up to the total the server sent, whichever bands are shown", () => {
    const { bands } = toCounts(API);
    expect(bandPicture(bands, "all")).toMatchObject({
      total: 24,
      free: 15,
      needLook: 4,
    });
    const lent = bandPicture(bands, "lent");
    const here = bandPicture(bands, "here");
    expect(lent.total + here.total).toBe(24);
    expect(lent.free).toBe(0);
    expect(here.needLook).toBe(0);
    expect(lent.bars.map((b) => b.key)).toEqual(statusesIn("lent"));
  });

  it("tells approved requests still waiting from the ones served", () => {
    expect(toCounts(API).applications).toEqual({
      pending: 6,
      awaitingBand: 2,
      bandGiven: 6,
      rejected: 2,
    });
  });

  it("lists what is waiting, the urgent first and nothing at zero", () => {
    expect(nextSteps(toCounts(API)).map((s) => s.key)).toEqual([
      "emergencies",
      "pending",
      "awaiting",
      "bands",
      "returns",
      "unassigned",
    ]);
  });

  it("keeps a part the server did not send as missing, not as zero", () => {
    const counts = toCounts(API);
    expect(counts.campsUpcoming).toBeNull();
    expect(counts.ambulances).toBeNull();
  });
});
