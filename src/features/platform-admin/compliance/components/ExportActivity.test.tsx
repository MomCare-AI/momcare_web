import { fireEvent, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  renderWithClient,
  resetNgoTestState,
} from "@/features/ngo/testing/render";
import { stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import { ExportActivity } from "./ExportActivity";

resetNgoTestState();

const EXPORT = "GET /api/platform-admin/activity/export/";
const FILE = {
  rows: 1234,
  truncated: false,
  file_expires_at: "2026-12-08T12:05:00Z",
  download: {
    url: "https://files.example/activity.csv?token=abc",
    expires_in: 300,
    mime_type: "text/csv",
    filename: "activity.csv",
  },
};

describe("activity export", () => {
  it("makes the file only when asked, with the filters showing, and offers its short-lived link", async () => {
    const { calls } = stubNgoApi({ [EXPORT]: { body: FILE } });
    renderWithClient(
      <ExportActivity
        filters={{
          action: "hospital",
          target_type: "organization",
          search: "",
          since: "2026-12-01",
          until: "",
        }}
      />
    );
    expect(calls).toHaveLength(0);

    fireEvent.click(screen.getByRole("button", { name: "Export as CSV" }));
    const link = await screen.findByRole("link", { name: "Open activity.csv" });
    expect(link.getAttribute("href")).toBe(FILE.download.url);
    expect(link.getAttribute("rel")).toContain("noopener");
    expect(screen.getByText(/1,234 rows/)).toBeTruthy();
    expect(screen.getByText(/The link works for 5 min\./)).toBeTruthy();

    expect(calls).toHaveLength(1);
    const q = calls[0].search;
    expect(q.get("action")).toBe("hospital");
    expect(q.get("target_type")).toBe("organization");
    expect(q.get("since")).toBe("2026-12-01");
    expect(q.has("search")).toBe(false);
    expect(q.has("until")).toBe(false);
  });

  it("says when the file was cut short and how to get the rest", async () => {
    stubNgoApi({
      [EXPORT]: { body: { ...FILE, rows: 50000, truncated: true } },
    });
    renderWithClient(
      <ExportActivity
        filters={{
          action: "",
          target_type: "",
          search: "",
          since: "",
          until: "",
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Export as CSV" }));
    expect(
      await screen.findByText(
        /50,000 rows, cut at 50,000: narrow the filters to get the rest/
      )
    ).toBeTruthy();
  });

  it("shows the server's reason when the file cannot be made", async () => {
    stubNgoApi({
      [EXPORT]: {
        status: 400,
        body: { since: ["The period cannot start in the future."] },
      },
    });
    renderWithClient(
      <ExportActivity
        filters={{
          action: "",
          target_type: "",
          search: "",
          since: "2027-01-01",
          until: "",
        }}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: "Export as CSV" }));
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
  });
});
