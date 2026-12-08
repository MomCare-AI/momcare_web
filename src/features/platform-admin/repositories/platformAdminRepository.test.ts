import { describe, expect, it } from "vitest";

import { resetNgoTestState } from "@/features/ngo/testing/render";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { platformAdminRepository as repo } from "./platformAdminRepository";

const ALL = { type: "all", group: "all", search: "", page: 1 } as const;
const DIRECTORY = {
  status: "",
  is_active: "",
  search: "",
  ordering: "",
  page: 1,
} as const;

resetNgoTestState();

describe("what the console API is asked", () => {
  it("leaves empty filters out of the query string", async () => {
    const { calls } = stubNgoApi({
      "GET /api/platform-admin/applications/": { body: page([]) },
    });
    await repo.listApplications(ALL);
    expect(calls[0].path).toBe("/api/platform-admin/applications/");
  });

  it("sends only the filters that are set, trimmed", async () => {
    const { calls } = stubNgoApi({
      "GET /api/platform-admin/applications/": { body: page([]) },
    });
    await repo.listApplications({
      type: "ngo",
      group: "pending",
      search: "  care  ",
      page: 3,
    });
    expect(Object.fromEntries(calls[0].search)).toEqual({
      type: "ngo",
      group: "pending",
      search: "care",
      page: "3",
    });
  });

  it("asks for a single row when only the pending count is needed", async () => {
    const { calls } = stubNgoApi({
      "GET /api/platform-admin/applications/": {
        body: { ...page([]), count: 7 },
      },
    });
    expect(await repo.pendingCount()).toBe(7);
    expect(Object.fromEntries(calls[0].search)).toEqual({
      group: "pending",
      page_size: "1",
    });
  });

  it("filters the organisation directory on the server", async () => {
    const { calls } = stubNgoApi({
      "GET /api/platform-admin/organizations/": { body: page([]) },
    });
    await repo.listOrganizations({
      ...DIRECTORY,
      status: "approved",
      is_active: "false",
      search: "noor",
    });
    expect(Object.fromEntries(calls[0].search)).toEqual({
      status: "approved",
      is_active: "false",
      search: "noor",
    });
  });
});

describe("decisions", () => {
  it("posts a hospital decision to its own word, with the trimmed note", async () => {
    const { calls } = stubNgoApi({
      "POST /api/platform-admin/hospitals/h1/suspend/": { body: {} },
    });
    await repo.decideHospital("h1", "suspend", "  licence lapsed  ");
    expect(calls[0].method).toBe("POST");
    expect(calls[0].body).toEqual({ note: "licence lapsed" });
  });

  it("turns start_review into the URL word start-review", async () => {
    const { calls } = stubNgoApi({
      "POST /api/platform-admin/ngos/n1/start-review/": { body: {} },
    });
    await repo.decideNgo("n1", "start_review", "");
    expect(calls[0].pathname).toBe("/api/platform-admin/ngos/n1/start-review/");
  });

  it("verifies a document with no body, and rejects it with a reason", async () => {
    const { calls } = stubNgoApi({
      "POST /api/platform-admin/ngos/n1/documents/d1/verify/": { body: {} },
      "POST /api/platform-admin/ngos/n1/documents/d1/reject/": { body: {} },
    });
    await repo.decideNgoDocument("n1", "d1", "verified", "ignored");
    await repo.decideNgoDocument("n1", "d1", "rejected", "  blurry  ");
    expect(calls[0].body).toBeNull();
    expect(calls[1].body).toEqual({ reason: "blurry" });
  });

  it("answers a deactivation request with approve or dismiss", async () => {
    const { calls } = stubNgoApi({
      "POST /api/platform-admin/deactivation-requests/r1/approve/": {
        body: {},
      },
      "POST /api/platform-admin/deactivation-requests/r1/dismiss/": {
        body: {},
      },
    });
    await repo.decideDeactivation("r1", "approve", "ok");
    await repo.decideDeactivation("r1", "dismiss", "no");
    expect(calls.map((c) => c.pathname)).toEqual([
      "/api/platform-admin/deactivation-requests/r1/approve/",
      "/api/platform-admin/deactivation-requests/r1/dismiss/",
    ]);
  });

  it("sends the reason with an account action", async () => {
    const { calls } = stubNgoApi({
      "POST /api/platform-admin/users/u1/suspend/": { body: {} },
    });
    await repo.accountAction("u1", "suspend", " left the hospital ");
    expect(calls[0].body).toEqual({ reason: "left the hospital" });
  });
});

describe("refusals", () => {
  it("carries the server's words and code", async () => {
    stubNgoApi({
      "POST /api/platform-admin/hospitals/h1/approve/": {
        status: 409,
        body: { detail: "Already decided.", code: "invalid_transition" },
      },
    });
    await expect(
      repo.decideHospital("h1", "approve", "")
    ).rejects.toMatchObject({
      message: "Already decided.",
      status: 409,
      code: "invalid_transition",
    });
  });
});
