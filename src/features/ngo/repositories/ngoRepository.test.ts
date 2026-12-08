import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearAccessToken } from "@/core/api/authFetch";
import { page, stubNgoApi } from "../testing/stubNgoApi";
import { NgoApiError } from "../api";
import { ngoRepository } from "./ngoRepository";

const BAND = {
  id: "b1",
  serial: "MCB-0001",
  batch: "2026-A",
  status: "deployed",
  lifecycle_status: "deployed",
  battery_percent: 82,
  last_sync_at: "2026-10-02T08:10:00Z",
  holder_name: "Ayesha Khan",
  hospital_name: null,
};

beforeEach(() => vi.useRealTimers());
afterEach(() => {
  vi.unstubAllGlobals();
  clearAccessToken();
});

describe("ngoRepository reads", () => {
  it("shapes the dashboard into the overview and the band counts", async () => {
    stubNgoApi({
      "GET /api/ngo/dashboard/": {
        body: {
          band_summary: {
            in_stock: 4,
            deployed: 7,
            needs_attention: 2,
            pending_applications: 3,
          },
          applications: { pending: 3, awaiting_band: 1 },
          loans: { open: 7, due_back_this_week: 2 },
          tasks: { open: 5, overdue: 1 },
          members: { active: 6, invites_pending: 2 },
        },
      },
    });
    const { summary, bands } = await ngoRepository.getDashboard();
    expect(summary).toEqual({
      loansOpen: 7,
      loansDueThisWeek: 2,
      tasksOpen: 5,
      tasksOverdue: 1,
      membersActive: 6,
      invitesPending: 2,
      applicationsAwaitingBand: 1,
    });
    expect(bands).toEqual({
      inStock: 4,
      deployed: 7,
      needsAttention: 2,
      pendingApplications: 3,
    });
  });

  it("reads every page of the inventory, 100 rows at a time", async () => {
    const { calls } = stubNgoApi({
      "GET /api/ngo/bands/": (c) =>
        c.search.get("page") === "1"
          ? { body: page([BAND], "next-link") }
          : { body: page([{ ...BAND, id: "b2", serial: "MCB-0002" }]) },
    });
    const bands = await ngoRepository.listBands();
    expect(bands.map((b) => b.serial)).toEqual(["MCB-0001", "MCB-0002"]);
    expect(calls.map((c) => c.path)).toEqual([
      "/api/ngo/bands/?page_size=100&page=1",
      "/api/ngo/bands/?page_size=100&page=2",
    ]);
  });

  it("maps a band's event log, keeping the server's own label", async () => {
    stubNgoApi({
      "GET /api/ngo/bands/b1/": {
        body: {
          ...BAND,
          events: [
            {
              id: "e1",
              at: "2026-10-01T00:00:00Z",
              type: "allocated",
              type_label: "Allocated",
              note: "",
            },
          ],
        },
      },
    });
    const band = await ngoRepository.getBand("b1");
    expect(band.batteryPercent).toBe(82);
    expect(band.events).toEqual([
      {
        id: "e1",
        at: "2026-10-01T00:00:00Z",
        type: "allocated",
        typeLabel: "Allocated",
        note: "",
      },
    ]);
  });

  it("withholds an applicant's name and area when consent is withdrawn", async () => {
    stubNgoApi({
      "GET /api/ngo/band-applications/": {
        body: page([
          {
            id: "a1",
            source: "mother_app",
            status: "pending",
            requested_at: "2026-10-01T09:00:00Z",
            applicant_name: null,
            area: null,
            allocated_band_serial: null,
          },
          {
            id: "a2",
            source: "hospital",
            status: "approved",
            requested_at: "2026-09-30T09:00:00Z",
            applicant_name: "Rabia Noor",
            area: { label: "Attock, Punjab" },
            allocated_band_serial: "MCB-0004",
          },
        ]),
      },
    });
    const [withheld, shown] = await ngoRepository.listApplications();
    expect(withheld.applicantName).toMatch(/withheld/i);
    expect(withheld.area).toMatch(/withheld/i);
    expect(shown).toMatchObject({
      applicantName: "Rabia Noor",
      area: "Attock, Punjab",
      allocatedBandSerial: "MCB-0004",
    });
  });
});

describe("ngoRepository actions", () => {
  it("sends each lifecycle action to its own endpoint", async () => {
    const ok = { body: BAND };
    const { calls } = stubNgoApi({
      "POST /api/ngo/bands/b1/recall/": ok,
      "POST /api/ngo/bands/b1/return/": ok,
      "POST /api/ngo/bands/b1/restock/": ok,
      "POST /api/ngo/bands/b1/retire/": ok,
    });
    await ngoRepository.requestRecall("b1", " Battery recall ");
    await ngoRepository.markReturned("b1");
    await ngoRepository.restock("b1");
    await ngoRepository.retire("b1", " Cracked casing ");
    expect(calls.map((c) => [c.method, c.pathname, c.body])).toEqual([
      ["POST", "/api/ngo/bands/b1/recall/", { reason: "Battery recall" }],
      ["POST", "/api/ngo/bands/b1/return/", {}],
      ["POST", "/api/ngo/bands/b1/restock/", {}],
      ["POST", "/api/ngo/bands/b1/retire/", { reason: "Cracked casing" }],
    ]);
  });

  it("adds a batch by quantity and returns the new bands", async () => {
    const { calls } = stubNgoApi({
      "POST /api/ngo/bands/": {
        status: 201,
        body: { count: 1, results: [{ ...BAND, status: "in_stock" }] },
      },
    });
    const created = await ngoRepository.addBands(" T-1 ", 3);
    expect(calls[0].body).toEqual({ batch: "T-1", quantity: 3 });
    expect(created).toHaveLength(1);
    expect(created[0].status).toBe("in_stock");
  });

  it("approves with an optional note, and rejects with the reason", async () => {
    const { calls } = stubNgoApi({
      "POST /api/ngo/band-applications/a1/approve/": {},
      "POST /api/ngo/band-applications/a1/reject/": {},
      "POST /api/ngo/band-applications/a1/allocate/": {},
    });
    await ngoRepository.approveApplication("a1");
    await ngoRepository.rejectApplication("a1", " Outside our area ");
    await ngoRepository.allocateBand("a1");
    expect(calls.map((c) => [c.pathname, c.body])).toEqual([
      ["/api/ngo/band-applications/a1/approve/", {}],
      ["/api/ngo/band-applications/a1/reject/", { note: "Outside our area" }],
      ["/api/ngo/band-applications/a1/allocate/", {}],
    ]);
  });

  it("raises the server's own message and code when it refuses", async () => {
    stubNgoApi({
      "POST /api/ngo/bands/b1/retire/": {
        status: 409,
        body: {
          detail: "Return the band before retiring it.",
          code: "not_returned",
        },
      },
    });
    const err = await ngoRepository.retire("b1", "worn").catch((e) => e);
    expect(err).toBeInstanceOf(NgoApiError);
    expect(err.message).toBe("Return the band before retiring it.");
    expect(err.status).toBe(409);
    expect(err.code).toBe("not_returned");
  });
});
