import { authFetch } from "@/core/api/authFetch";
import { apiErrorMessage } from "@/features/monitoring/api";

/** A refusal from the API, with the server's own words, its `code`, and the messages per field. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly code?: string,
    /** `{field: [..]}` or a flat `{"results[0].value": ".."}`, both as lists of messages by path. */
    readonly fields: Record<string, string[]> = {},
    readonly body: unknown = null
  ) {
    super(message);
  }
}

/**
 * Every message the server attached to a field, by path. Understands DRF's `{field: ["msg"]}`,
 * nested objects and lists (`lines.0.number`), and the flat `{"results[0].value": "msg"}` some views send.
 */
export function fieldMessages(
  body: unknown,
  prefix = ""
): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  if (!body || typeof body !== "object" || Array.isArray(body)) return out;
  for (const [key, value] of Object.entries(body as Record<string, unknown>)) {
    if (!prefix && (key === "detail" || key === "code")) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      if (value.trim()) out[path] = [value];
    } else if (
      Array.isArray(value) &&
      value.every((v) => typeof v === "string")
    ) {
      if (value.length > 0) out[path] = value as string[];
    } else if (Array.isArray(value)) {
      value.forEach((item, i) =>
        Object.assign(out, fieldMessages(item, `${path}.${i}`))
      );
    } else if (value && typeof value === "object") {
      Object.assign(out, fieldMessages(value, path));
    }
  }
  return out;
}

/**
 * What to tell the person about a refusal. The server's own sentence when it sent one (`detail`: a rule such
 * as "this task is already done"), otherwise every message it attached to a field. Never a machine value
 * from a nested object the server sent beside the sentence.
 */
export function refusalMessages(
  error: unknown,
  fallback = "Something went wrong. Please try again."
): string[] {
  if (!(error instanceof ApiError))
    return [error instanceof Error ? error.message : fallback];
  const body = error.body;
  const hasSentence =
    !!body &&
    typeof body === "object" &&
    typeof (body as { detail?: unknown }).detail === "string";
  if (hasSentence) return [error.message];
  const all = [...new Set(Object.values(error.fields).flat())];
  return all.length > 0 ? all : [error.message];
}

function failure(res: Response, body: unknown): ApiError {
  const code =
    body &&
    typeof body === "object" &&
    typeof (body as { code?: unknown }).code === "string"
      ? (body as { code: string }).code
      : undefined;
  return new ApiError(
    apiErrorMessage(body, `Request failed (${res.status}). Please try again.`),
    res.status,
    code,
    fieldMessages(body),
    body
  );
}

/** One signed-in call to the API. JSON in, JSON out; a multipart body goes in `form`. */
export async function apiRequest<T>(
  path: string,
  init: { method?: string; body?: unknown; form?: FormData } = {}
): Promise<T> {
  const res = await authFetch(path, {
    method: init.method ?? (init.form ? "POST" : "GET"),
    ...(init.form
      ? { body: init.form }
      : init.body !== undefined
        ? {
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(init.body),
          }
        : {}),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) throw failure(res, body);
  return body as T;
}

/**
 * A file the API builds on request (a CSV, a PDF). It is fetched with the signed-in token, so it never sits
 * behind a public link, and then saved by the browser under the name the server gave it.
 */
export async function apiDownload(
  path: string,
  fallbackName: string
): Promise<void> {
  const res = await authFetch(path);
  if (!res.ok) throw failure(res, await res.json().catch(() => null));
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

/** The paginated envelope the API wraps every list in. */
export interface Page<T> {
  count: number;
  page: number;
  page_size: number;
  total_pages: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/** `?a=1&b=2` from the values that are set; empty ones are left out. */
export function qs(
  params: Record<string, string | number | boolean | undefined | null>
): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === null || v === "") continue;
    q.set(k, String(v));
  }
  const s = q.toString();
  return s ? `?${s}` : "";
}
