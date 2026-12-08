import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setAccessToken } from "@/core/api/authFetch";
import { page, stubNgoApi } from "@/features/ngo/testing/stubNgoApi";

import {
  useAddNote,
  useCancelCase,
  useCase,
  useCaseNotes,
  useCases,
} from "./hooks";
import {
  CANCELLED,
  CLOSED,
  EN_ROUTE,
  NOTE_FROM_NGO,
  REQUESTED,
} from "./testing/emergencies";

const BASE = "/api/emergencies/";
const NOTES = "/api/coordination-notes/";

function clientAndWrapper() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** Lets the in-memory answers arrive, then moves the clock on by `ms`. */
const tick = (ms: number) =>
  act(async () => void (await vi.advanceTimersByTimeAsync(ms)));

describe("how often the list and an open case are read again", () => {
  const reads = (calls: { pathname: string }[], path: string) =>
    calls.filter((c) => c.pathname === path).length;

  it("reads the open cases again every 30 seconds, and not sooner", async () => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: { body: page([REQUESTED]) },
    });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCases({ view: "open", page: 1 }), { wrapper });
    await tick(1_000);
    expect(reads(calls, BASE)).toBe(1);
    await tick(27_000); // 28 s in
    expect(reads(calls, BASE)).toBe(1);
    await tick(3_000); // 31 s in
    expect(reads(calls, BASE)).toBe(2);
    await tick(30_000); // 61 s in
    expect(reads(calls, BASE)).toBe(3);
  });

  it("reads the whole list again on the same clock", async () => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({
      [`GET ${BASE}`]: { body: page([REQUESTED]) },
    });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCases({ view: "all", page: 1 }), { wrapper });
    await tick(31_000);
    expect(reads(calls, BASE)).toBe(2);
  });

  it("reads the finished cases once: they no longer move", async () => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({ [`GET ${BASE}`]: { body: page([CLOSED]) } });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCases({ view: "finished", page: 1 }), { wrapper });
    await tick(31_000);
    await tick(120_000);
    expect(reads(calls, BASE)).toBe(1);
  });

  it("keeps the rows it has on screen while the next page is on its way", async () => {
    setAccessToken("test-access-token");
    let hold = false;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (new URL(url, "http://localhost").searchParams.get("page") === "2") {
          hold = true;
          return new Promise<Response>(() => undefined);
        }
        return new Response(JSON.stringify(page([REQUESTED])), { status: 200 });
      })
    );
    const { wrapper } = clientAndWrapper();
    const { result, rerender } = renderHook(
      ({ p }) => useCases({ view: "open", page: p }),
      { wrapper, initialProps: { p: 1 } }
    );
    await vi.waitFor(() =>
      expect(result.current.data?.results).toHaveLength(1)
    );
    expect(result.current.isPlaceholderData).toBe(false);
    rerender({ p: 2 });
    await vi.waitFor(() => expect(hold).toBe(true));
    expect(result.current.data?.results[0].id).toBe("e1");
    expect(result.current.isPlaceholderData).toBe(true);
  });

  it("reads an open case again every 15 seconds", async () => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({ [`GET ${BASE}e3/`]: { body: EN_ROUTE } });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCase("e3"), { wrapper });
    await tick(1_000);
    expect(reads(calls, `${BASE}e3/`)).toBe(1);
    await tick(13_000); // 14 s in
    expect(reads(calls, `${BASE}e3/`)).toBe(1);
    await tick(2_000); // 16 s in
    expect(reads(calls, `${BASE}e3/`)).toBe(2);
  });

  it.each([
    ["closed", CLOSED, "e5"],
    ["cancelled", CANCELLED, "e6"],
  ])("stops reading a case once it is %s", async (_label, ended, id) => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({ [`GET ${BASE}${id}/`]: { body: ended } });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCase(id), { wrapper });
    await tick(1_000);
    await tick(60_000);
    expect(reads(calls, `${BASE}${id}/`)).toBe(1);
  });

  it("reads the notes of a case again every 15 seconds", async () => {
    vi.useFakeTimers();
    const { calls } = stubNgoApi({
      [`GET ${NOTES}`]: { body: page([NOTE_FROM_NGO]) },
    });
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCaseNotes("e3", 1), { wrapper });
    await tick(1_000);
    expect(reads(calls, NOTES)).toBe(1);
    await tick(13_000);
    expect(reads(calls, NOTES)).toBe(1);
    await tick(2_000);
    expect(reads(calls, NOTES)).toBe(2);
  });
});

describe("asking for nothing", () => {
  it("does not read a case, or its notes, when none is named", async () => {
    const { calls } = stubNgoApi({});
    const { wrapper } = clientAndWrapper();
    renderHook(() => useCase(null), { wrapper });
    renderHook(() => useCaseNotes(null, 1), { wrapper });
    await act(async () => {
      await new Promise((r) => setTimeout(r, 30));
    });
    expect(calls).toHaveLength(0);
  });
});

describe("what a decision leaves behind", () => {
  it("keeps the case the server sent back, so the page needs no second read", async () => {
    stubNgoApi({
      [`POST ${BASE}e3/cancel/`]: {
        body: { ...EN_ROUTE, status: "cancelled", status_label: "Cancelled" },
      },
    });
    const { client, wrapper } = clientAndWrapper();
    const { result } = renderHook(() => useCancelCase(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: "e3", reason: "Not needed." });
    });
    const stored = client.getQueryData<{ status: string }>([
      "hospital-emergencies",
      "case",
      "e3",
    ]);
    expect(stored?.status).toBe("cancelled");
  });

  it("marks the list stale so it is read again", async () => {
    stubNgoApi({ [`POST ${BASE}e3/cancel/`]: { body: EN_ROUTE } });
    const { client, wrapper } = clientAndWrapper();
    client.setQueryData(
      ["hospital-emergencies", "list", "open", 1],
      page([EN_ROUTE])
    );
    const { result } = renderHook(() => useCancelCase(), { wrapper });
    await act(async () => {
      await result.current.mutateAsync({ id: "e3", reason: "Not needed." });
    });
    expect(
      client.getQueryState(["hospital-emergencies", "list", "open", 1])
        ?.isInvalidated
    ).toBe(true);
  });

  it("keeps the notes of each page apart", async () => {
    const { calls } = stubNgoApi({
      [`GET ${NOTES}`]: (c) => ({
        body: page([
          { ...NOTE_FROM_NGO, id: `n-${c.search.get("page") ?? "1"}` },
        ]),
      }),
    });
    const { client, wrapper } = clientAndWrapper();
    const { result, rerender } = renderHook(({ p }) => useCaseNotes("e3", p), {
      wrapper,
      initialProps: { p: 1 },
    });
    await vi.waitFor(() =>
      expect(result.current.data?.results[0].id).toBe("n-1")
    );
    rerender({ p: 2 });
    await vi.waitFor(() =>
      expect(result.current.data?.results[0].id).toBe("n-2")
    );
    expect(
      calls.filter((c) => c.pathname === NOTES).map((c) => c.search.get("page"))
    ).toEqual([null, "2"]);
    expect(
      client.getQueryData(["hospital-emergencies", "notes", "e3", 1])
    ).toBeTruthy();
    expect(
      client.getQueryData(["hospital-emergencies", "notes", "e3", 2])
    ).toBeTruthy();
  });

  it("reads every page of a case's notes again after one is sent", async () => {
    stubNgoApi({ [`POST ${NOTES}`]: { status: 201, body: NOTE_FROM_NGO } });
    const { client, wrapper } = clientAndWrapper();
    client.setQueryData(
      ["hospital-emergencies", "notes", "e3", 1],
      page([NOTE_FROM_NGO])
    );
    client.setQueryData(
      ["hospital-emergencies", "notes", "e3", 2],
      page([NOTE_FROM_NGO])
    );
    client.setQueryData(
      ["hospital-emergencies", "notes", "e4", 1],
      page([NOTE_FROM_NGO])
    );
    const { result } = renderHook(() => useAddNote("e3"), { wrapper });
    await act(async () => {
      await result.current.mutateAsync("On our way.");
    });
    expect(
      client.getQueryState(["hospital-emergencies", "notes", "e3", 1])
        ?.isInvalidated
    ).toBe(true);
    expect(
      client.getQueryState(["hospital-emergencies", "notes", "e3", 2])
        ?.isInvalidated
    ).toBe(true);
    expect(
      client.getQueryState(["hospital-emergencies", "notes", "e4", 1])
        ?.isInvalidated
    ).toBe(false);
  });
});
