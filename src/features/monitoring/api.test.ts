import { beforeEach, describe, expect, it, vi } from "vitest";

const authJson = vi.fn();
vi.mock("@/core/api/authFetch", () => ({
  authJson: (url: string) => authJson(url),
  authFetch: vi.fn(),
}));

import { listDevices, listReadings } from "./api";

/** Review batch 41: the server caps a page at 100 and says so only in `next`. */
function pages(total: number, size = 100) {
  return (url: string) => {
    const page = Number(
      new URL(url, "http://x").searchParams.get("page") ?? "1"
    );
    const start = (page - 1) * size;
    const results = Array.from(
      { length: Math.max(0, Math.min(size, total - start)) },
      (_, i) => ({
        id: String(start + i),
      })
    );
    return Promise.resolve({
      count: total,
      next: start + size < total ? "more" : null,
      results,
    });
  };
}

describe("lists the server pages", () => {
  beforeEach(() => authJson.mockReset());

  it("reads every page of the readings window, not just the first 100", async () => {
    authJson.mockImplementation(pages(250));
    const body = await listReadings("p1");
    expect(body.count).toBe(250);
    expect(body.results).toHaveLength(250);
    expect(authJson).toHaveBeenCalledTimes(3);
    const first = new URL(authJson.mock.calls[0][0], "http://x").searchParams;
    expect(first.get("since")).toBeTruthy();
    expect(first.get("page_size")).toBe("100");
  });

  it("reads every page of devices", async () => {
    authJson.mockImplementation(pages(130));
    expect(await listDevices()).toHaveLength(130);
  });
});
