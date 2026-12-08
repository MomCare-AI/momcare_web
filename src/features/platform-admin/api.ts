import { authFetch } from "@/core/api/authFetch";
import { apiErrorMessage } from "@/features/monitoring/api";

/** A refusal from the platform console API, with the server's own words and `code`. */
export class PlatformApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    /** Per-field messages when the server answered `{field: [..]}` (e.g. a content draft). */
    readonly fields: Record<string, string[]> = {}
  ) {
    super(message);
  }
}

/** `{subject: ["Required."], lines: [{number: ["Digits only."]}]}` -> `{subject: [..], "lines.0.number": [..]}`. */
export function fieldErrors(
  body: unknown,
  prefix = ""
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!body || typeof body !== "object") return out;
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!prefix && (key === "detail" || key === "code")) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (Array.isArray(value) && value.every((v) => typeof v === "string")) {
      if (value.length > 0) out[path] = value as string[];
    } else if (Array.isArray(value)) {
      value.forEach((item, i) =>
        Object.assign(out, fieldErrors(item, `${path}.${i}`))
      );
    } else if (value && typeof value === "object") {
      Object.assign(out, fieldErrors(value, path));
    }
  }
  return out;
}

/** One call to `/api/platform-admin…`; throws `PlatformApiError` carrying the server's wording. */
export async function platformRequest<T>(
  path: string,
  init: { method?: string; body?: unknown } = {}
): Promise<T> {
  const res = await authFetch(`/api/platform-admin${path}`, {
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
    throw new PlatformApiError(
      apiErrorMessage(
        body,
        `Request failed (${res.status}). Please try again.`
      ),
      res.status,
      typeof body?.code === "string" ? body.code : undefined,
      fieldErrors(body)
    );
  }
  return body as T;
}

/** A multipart upload to `/api/platform-admin…` (the browser sets the boundary itself). */
export async function platformUpload<T>(
  path: string,
  form: FormData
): Promise<T> {
  const res = await authFetch(`/api/platform-admin${path}`, {
    method: "POST",
    body: form,
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new PlatformApiError(
      apiErrorMessage(
        body,
        `Request failed (${res.status}). Please try again.`
      ),
      res.status,
      typeof body?.code === "string" ? body.code : undefined,
      fieldErrors(body)
    );
  }
  return body as T;
}

/** The paginated envelope every console list is wrapped in. */
export interface Page<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** `?a=1&b=2` from the values that are set; empty values are left out. */
export function query(
  params: Record<string, string | number | boolean | undefined | null>
) {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
