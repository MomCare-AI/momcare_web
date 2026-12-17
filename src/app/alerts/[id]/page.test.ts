import { describe, expect, it, vi } from "vitest";

const redirect = vi.fn();
vi.mock("next/navigation", () => ({ redirect: (u: string) => redirect(u) }));

import Page from "./page";
import { alertTarget } from "./target";

const ID = "1501d627-68c2-4903-8c2d-2d43b78b40ca";

describe("the alert email's link (local e2e, 17 Dec)", () => {
  it("opens that alert on the alerts page", async () => {
    await Page({ params: Promise.resolve({ id: ID }) });
    expect(redirect).toHaveBeenCalledWith(`/dashboard/alerts?open=${ID}`);
  });

  it("opens the list for anything that is not an alert id", () => {
    expect(alertTarget("../settings")).toBe("/dashboard/alerts");
  });
});
