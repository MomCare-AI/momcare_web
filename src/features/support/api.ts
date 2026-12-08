import { authFetch } from "@/core/api/authFetch";
import { apiErrorMessage } from "@/features/monitoring/api";

/** A refusal from the support or announcement endpoints, with the server's own words and `code`. */
export class SupportApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string
  ) {
    super(message);
  }
}

export async function supportRequest<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const res = await authFetch(`/api${path}`, {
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
    throw new SupportApiError(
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

interface Page<T> {
  next?: string | null;
  results: T[];
  notice?: string;
}

/** Every page of a list (the server caps a page at 100), plus the first page's `notice` when it sends one. */
export async function supportListAll<T>(
  path: string
): Promise<{ rows: T[]; notice: string }> {
  const sep = path.includes("?") ? "&" : "?";
  const rows: T[] = [];
  let notice = "";
  for (let page = 1; page <= 50; page += 1) {
    const out = await supportRequest<Page<T>>(
      `${path}${sep}page_size=100&page=${page}`
    );
    rows.push(...out.results);
    if (page === 1) notice = out.notice ?? "";
    if (!out.next) break;
  }
  return { rows, notice };
}
