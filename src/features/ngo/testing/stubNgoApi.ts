/**
 * Test helper: a stand-in for the NGO API. Replies are written to match what
 * the backend's serializers send (checked against its code), so a test fails
 * when the portal reads a field the server does not provide. It proves the
 * portal's handling only, never that the live API behaves this way.
 */
import { vi } from "vitest";

import { setAccessToken } from "@/core/api/authFetch";

export interface StubReply {
  status?: number;
  body?: unknown;
}
export type StubRoute = StubReply | ((req: StubCall) => StubReply);

export interface StubCall {
  method: string;
  /** Path with its query string, e.g. `/api/ngo/bands/?page_size=100&page=1`. */
  path: string;
  pathname: string;
  search: URLSearchParams;
  body: unknown;
}

/** Routes are keyed `"GET /api/ngo/bands/"` (method, then the path without a query). */
export function stubNgoApi(routes: Record<string, StubRoute>) {
  const calls: StubCall[] = [];
  setAccessToken("test-access-token");
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const u = new URL(url, "http://localhost");
      const call: StubCall = {
        method: init?.method ?? "GET",
        path: u.pathname + u.search,
        pathname: u.pathname,
        search: u.searchParams,
        // A multipart upload arrives as the FormData itself, so a test can read its fields.
        body:
          init?.body instanceof FormData
            ? init.body
            : init?.body
              ? JSON.parse(String(init.body))
              : null,
      };
      calls.push(call);
      const route = routes[`${call.method} ${call.pathname}`];
      if (!route) {
        return new Response(JSON.stringify({ detail: "Not found." }), {
          status: 404,
        });
      }
      const reply = typeof route === "function" ? route(call) : route;
      const status = reply.status ?? 200;
      // A 204 (a delete) has no body, and a Response refuses one.
      return new Response(
        status === 204 ? null : JSON.stringify(reply.body ?? {}),
        {
          status,
        }
      );
    })
  );
  return { calls };
}

/** The paginated envelope the API wraps every list in. */
export function page<T>(results: T[], next: string | null = null) {
  return {
    count: results.length,
    page: 1,
    page_size: 100,
    total_pages: next ? 2 : 1,
    next,
    previous: null,
    results,
  };
}
