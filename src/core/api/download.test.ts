import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { clearAccessToken, setAccessToken } from "./authFetch";
import { ApiError, apiDownload } from "./request";

/** What the browser was asked to save, in place of really saving it. */
let saved: { name: string; inDocument: boolean }[] = [];
let created: Blob[] = [];
const revoked = vi.fn();

beforeEach(() => {
  saved = [];
  created = [];
  revoked.mockReset();
  setAccessToken("test-access-token");
  vi.stubGlobal(
    "URL",
    Object.assign(URL, {
      createObjectURL: vi.fn((b: Blob) => {
        created.push(b);
        return "blob:test";
      }),
      revokeObjectURL: revoked,
    })
  );
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement
  ) {
    saved.push({
      name: this.download,
      inDocument: document.body.contains(this),
    });
  });
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  clearAccessToken();
});

const answer = (body: string, init: ResponseInit = {}) =>
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(body, init))
  );

describe("apiDownload", () => {
  it("saves the file under the name the server gave it, and lets the temporary link go", async () => {
    answer("email,role_code\n", {
      headers: {
        "Content-Disposition":
          'attachment; filename="momcare-staff-template.csv"',
      },
    });
    await apiDownload("/api/bulk-imports/templates/staff/", "fallback.csv");
    expect(saved).toEqual([
      { name: "momcare-staff-template.csv", inDocument: true },
    ]);
    expect(created).toHaveLength(1);
    expect(await created[0].text()).toBe("email,role_code\n");
    expect(revoked).toHaveBeenCalledWith("blob:test");
    // The anchor was only there for the click.
    expect(document.body.querySelector("a[download]")).toBeNull();
  });

  it("reads a file name that is not quoted", async () => {
    answer("x", {
      headers: { "Content-Disposition": "attachment; filename=report.csv" },
    });
    await apiDownload("/api/x/", "fallback.csv");
    expect(saved[0].name).toBe("report.csv");
  });

  it("falls back to the name it was given when the server named none", async () => {
    answer("x");
    await apiDownload("/api/x/", "fallback.csv");
    expect(saved[0].name).toBe("fallback.csv");
  });

  it("asks with the signed-in token, so the file never sits behind a public link", async () => {
    answer("x");
    await apiDownload("/api/x/", "f.csv");
    const [url, init] = (fetch as unknown as ReturnType<typeof vi.fn>).mock
      .calls[0];
    expect(String(url)).toContain("/api/x/");
    expect(
      new Headers((init as RequestInit).headers).get("Authorization")
    ).toBe("Bearer test-access-token");
  });

  it("throws the server's own refusal and saves nothing", async () => {
    answer(JSON.stringify({ detail: "Import not found.", code: "not_found" }), {
      status: 404,
    });
    const error = await apiDownload("/api/x/", "f.csv").catch(
      (e: unknown) => e
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).message).toBe("Import not found.");
    expect((error as ApiError).status).toBe(404);
    expect((error as ApiError).code).toBe("not_found");
    expect(saved).toEqual([]);
    expect(created).toEqual([]);
  });

  it("says something plain when the refusal is not JSON", async () => {
    answer("<html>Bad gateway</html>", { status: 502 });
    const error = await apiDownload("/api/x/", "f.csv").catch(
      (e: unknown) => e
    );
    expect(error).toBeInstanceOf(ApiError);
    expect((error as ApiError).status).toBe(502);
    expect((error as ApiError).message).toBe(
      "Request failed (502). Please try again."
    );
    expect(saved).toEqual([]);
  });
});
