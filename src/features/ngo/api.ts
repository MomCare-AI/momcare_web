import { authFetch } from "@/core/api/authFetch";
import { apiErrorMessage } from "@/features/monitoring/api";

/** An API refusal, with the server's machine-readable `code` when it sent one. */
export class NgoApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
  }
}

/** One call to the NGO API; throws `NgoApiError` carrying the server's own words. */
export async function ngoRequest<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const res = await authFetch(`/api/ngo${path}`, {
    method: init.method ?? "GET",
    ...(init.body !== undefined
      ? {
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(init.body),
        }
      : {}),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new NgoApiError(
      apiErrorMessage(
        body,
        `Request failed (${res.status}). Please try again.`
      ),
      res.status,
      typeof body?.code === "string" ? body.code : undefined
    );
  }
  return body as T;
}

export interface Page<T> {
  count: number;
  total_pages?: number;
  next?: string | null;
  results: T[];
}

/** The server caps a page at 100 rows. */
const PAGE_SIZE = 100;
/** A runaway guard: 50 pages is 5,000 rows, far beyond an NGO's inventory. */
const MAX_PAGES = 50;

/** Reads every page of a list, so a long inventory is never silently cut at one page. */
export async function ngoListAll<T>(path: string): Promise<T[]> {
  const sep = path.includes("?") ? "&" : "?";
  const rows: T[] = [];
  for (let page = 1; page <= MAX_PAGES; page += 1) {
    const out = await ngoRequest<Page<T>>(
      `${path}${sep}page_size=${PAGE_SIZE}&page=${page}`
    );
    rows.push(...out.results);
    if (!out.next) break;
  }
  return rows;
}

/**
 * Downloads a file the API builds on request (CSV, PDF). The file is fetched
 * with the signed-in token, so it never sits behind a public link.
 */
export async function ngoDownload(path: string, fallbackName: string) {
  const res = await authFetch(`/api/ngo${path}`);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new NgoApiError(
      apiErrorMessage(body, `The file could not be created (${res.status}).`),
      res.status
    );
  }
  const disposition = res.headers.get("Content-Disposition") ?? "";
  const name = /filename="?([^";]+)"?/.exec(disposition)?.[1] ?? fallbackName;
  const url = URL.createObjectURL(await res.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
