import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import Page, { metadata } from "./page";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("/i-am-with-her", () => {
  it("is kept out of search results and out of the Referer header", () => {
    expect(metadata.robots).toEqual({ index: false, follow: false });
    expect(metadata.referrer).toBe("no-referrer");
  });

  it("reads the token from the address and looks at it", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(
      async () =>
        new Response(
          JSON.stringify({ status: "valid", patient_first_name: "Ayesha" }),
          {
            status: 200,
          }
        )
    );
    vi.stubGlobal("fetch", fetchMock);
    render(await Page({ searchParams: Promise.resolve({ token: "abc" }) }));
    expect(
      await screen.findByRole("heading", { name: "Are you with Ayesha?" })
    ).toBeTruthy();
    expect(String(fetchMock.mock.calls[0][0])).toContain("?token=abc");
  });

  it("takes the first when the token is given twice", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(
      async () =>
        new Response(JSON.stringify({ status: "valid" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(
      await Page({ searchParams: Promise.resolve({ token: ["one", "two"] }) })
    );
    await screen.findByRole("button", { name: "Yes, I am with her" });
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\?token=one$/);
  });

  it("looks at the token without the spaces around it", async () => {
    const fetchMock = vi.fn<(url: string) => Promise<Response>>(
      async () =>
        new Response(JSON.stringify({ status: "valid" }), { status: 200 })
    );
    vi.stubGlobal("fetch", fetchMock);
    render(await Page({ searchParams: Promise.resolve({ token: "  abc  " }) }));
    await screen.findByRole("button", { name: "Yes, I am with her" });
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\?token=abc$/);
  });

  it("is a dead link, with no call, when there is no token", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    render(await Page({ searchParams: Promise.resolve({}) }));
    expect(
      await screen.findByRole("heading", { name: "This link is not valid" })
    ).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
