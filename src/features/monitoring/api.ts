import { authFetch, authJson } from "@/core/api/authFetch";

import type {
  Device,
  LatestReadings,
  NumericVital,
  ReadingStatistics,
  ReadingType,
  RiskAssessment,
  RiskHistory,
  RiskLevel,
  VitalReading,
} from "./types";

interface Paginated<T> {
  count: number;
  results: T[];
}

/**
 * The first real message in a DRF error body.
 *
 * Validation errors arrive keyed by field (`{"systolic_bp": ["..."]}`) while
 * refusals arrive as `{"detail": "..."}`. Reading only `detail` turned every
 * rejected vital into the same useless "could not record this" — the reason
 * was already on the wire, just never looked at.
 */
export function apiErrorMessage(body: unknown, fallback: string): string {
  if (typeof body === "string" && body.trim()) return body;
  if (!body || typeof body !== "object") return fallback;

  const record = body as Record<string, unknown>;
  if (typeof record.detail === "string") return record.detail;

  for (const value of Object.values(record)) {
    if (typeof value === "string" && value.trim()) return value;
    if (Array.isArray(value)) {
      const first = value.find((v) => typeof v === "string" && v.trim());
      if (typeof first === "string") return first;
    }
  }
  return fallback;
}

async function readOrThrow<T>(res: Response, fallback: string): Promise<T> {
  const body = await res.json().catch(() => null);
  if (!res.ok) throw new Error(apiErrorMessage(body, fallback));
  return body as T;
}

/**
 * The most recent reading event, for the "last contact" line.
 *
 * Deliberately its own request rather than reading the head of the series:
 * this answers whether data is still arriving at all, which is the silence
 * the panel exists to catch. Returns `{reading: null}` when there is none —
 * never a fabricated normal-looking value.
 */
export function getLatestReadings(pregnancyId: string) {
  return authJson<LatestReadings>(
    `/api/pregnancies/${pregnancyId}/readings/latest/`
  );
}

/** The chart's longest range (PatientReadingsPanel: 6 months). */
export const READINGS_WINDOW_DAYS = 180;
/** The server's largest page (core/common/pagination.py max_page_size). */
const READINGS_PAGE_SIZE = 100;
/** A guard, not a target: 5,000 readings (well past six months of manual
 *  readings). Beyond it the newest are kept and `count` still says the total. */
const READINGS_MAX_PAGES = 50;

/**
 * A pregnancy's readings over the chart's longest window, newest first.
 *
 * The portal asks for the whole window rather than a page: the chart, the
 * per-vital summary and the staleness warnings are all derived from one
 * series, so paging it would silently truncate the clinical picture.
 *
 * Review batch 41: it used to send `page_size=200`, which the server caps at
 * 100 without saying so, and read one page -- the "3 months" chart and the
 * 24-hour count saw only the newest 100 readings. Now every page of the
 * window is read; `count` is the server's total for the window.
 */
export async function listReadings(
  pregnancyId: string,
  params: { since?: string } = {}
): Promise<Paginated<VitalReading>> {
  const since =
    params.since ??
    new Date(
      Date.now() - READINGS_WINDOW_DAYS * 24 * 60 * 60 * 1000
    ).toISOString();
  const results: VitalReading[] = [];
  let count = 0;
  for (let page = 1; page <= READINGS_MAX_PAGES; page += 1) {
    const query = new URLSearchParams({
      since,
      page: String(page),
      page_size: String(READINGS_PAGE_SIZE),
    });
    const body = await authJson<
      Paginated<VitalReading> & { next?: string | null }
    >(`/api/pregnancies/${pregnancyId}/readings/?${query}`);
    count = body.count;
    results.push(...body.results);
    if (!body.next || body.results.length === 0 || results.length >= count)
      break;
  }
  return { count, results };
}

/** Preset windows the statistics endpoint accepts for `period` — mirrors
 *  vitals/services.py::READING_PERIODS. */
export type ReadingPeriod =
  "2_days" | "1_week" | "1_month" | "3_months" | "6_months";

/**
 * The category-percentage breakdown for one `reading_type`, over a preset
 * window — real DB aggregation, triggered by the same `reading_type` query
 * param `listReadings` never sets. A minimal `page_size` since only the
 * `statistics` block is used here, not the reading rows themselves.
 */
export async function getReadingStatistics(
  pregnancyId: string,
  readingType: ReadingType,
  period: ReadingPeriod
): Promise<ReadingStatistics> {
  const query = new URLSearchParams({
    reading_type: readingType,
    period,
    page_size: "1",
  });
  const body = await authJson<
    Paginated<VitalReading> & { statistics: ReadingStatistics }
  >(`/api/pregnancies/${pregnancyId}/readings/?${query}`);
  return body.statistics;
}

/**
 * One reading event. Every vital is optional, but at least one must be
 * present and blood pressure needs both halves — the API enforces both.
 */
export type ManualReadingInput = Partial<Record<NumericVital, number>>;

export interface RecordedReading extends VitalReading {
  /** True when this reading moved the pregnancy to a different risk level. */
  risk_changed: boolean;
  risk_level: RiskLevel | null;
}

export async function recordReading(
  pregnancyId: string,
  input: ManualReadingInput
) {
  const res = await authFetch(`/api/pregnancies/${pregnancyId}/readings/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...input,
      source: "manual",
      recorded_at: new Date().toISOString(),
    }),
  });
  return readOrThrow<RecordedReading>(res, "Could not record this reading.");
}

export async function listDevices(): Promise<Device[]> {
  // This feeds a management list, its tab counts and an assignment picker,
  // none of which may silently drop devices. Review batch 41: one page of 100
  // (the server's max) did, past the 100th serial number -- every page is read.
  const devices: Device[] = [];
  for (let page = 1; page <= 100; page += 1) {
    const body = await authJson<Paginated<Device> & { next?: string | null }>(
      `/api/devices/?page_size=100&page=${page}`
    );
    devices.push(...body.results);
    if (!body.next || body.results.length === 0 || devices.length >= body.count)
      break;
  }
  return devices;
}

/**
 * Add one unit to this hospital's stock, unassigned.
 *
 * `acquisition` — sold / loaned / subsidised — is how the patient came by the
 * band, and the API accepts it here as well as at assignment. Blank is
 * allowed: stock is often bought before anyone decides how it will be handed
 * out, and guessing would put a billing claim in the record that nobody made.
 */
export async function registerDevice(serialNumber: string, acquisition = "") {
  const res = await authFetch("/api/devices/", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ serial_number: serialNumber, acquisition }),
  });
  return readOrThrow<Device>(res, "Could not register this device.");
}

export async function assignDevice(
  pregnancyId: string,
  deviceId: string,
  acquisition: string
) {
  const res = await authFetch(`/api/pregnancies/${pregnancyId}/device/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ device_id: deviceId, acquisition }),
  });
  return readOrThrow<Device>(res, "Could not assign this device.");
}

export async function unassignDevice(pregnancyId: string) {
  const res = await authFetch(`/api/pregnancies/${pregnancyId}/device/`, {
    method: "DELETE",
  });
  return readOrThrow<Device>(res, "Could not return this device.");
}

// ── Risk ────────────────────────────────────────────────────────────────────

export function getRiskHistory(pregnancyId: string) {
  return authJson<RiskHistory>(`/api/pregnancies/${pregnancyId}/risk/`);
}

/**
 * Re-run scoring on demand — after correcting a reading, or to show an
 * examiner the model working.
 *
 * The API answers 200 with `detail` when the level did not change, and 201
 * with the new assessment when it did. Both are successes: "nothing changed"
 * is an answer, not a failure.
 */
export async function reassessRisk(pregnancyId: string) {
  const res = await authFetch(`/api/pregnancies/${pregnancyId}/risk/`, {
    method: "POST",
  });
  const body = await res.json().catch(() => null);
  if (!res.ok)
    throw new Error(
      apiErrorMessage(body, "Could not re-score this pregnancy.")
    );

  const changed = res.status === 201;
  return {
    changed,
    detail: (body?.detail as string | null) ?? null,
    current: (changed ? body : body?.current) as RiskAssessment | null,
  };
}

/**
 * A clinician's review of one assessment: agree with the model, or correct
 * it — either way as a plain review, or flagged as needing further triage.
 *
 * There is no bare "seen but not judged" state — the server requires a
 * level either way. `review`/`escalate` are two separate endpoints, not one
 * endpoint deriving the status (mirrors the backend's own
 * `_RiskReviewActionView` split): the clinician picks which applies, it
 * isn't inferred from whether they agreed with the model. Escalating is a
 * triage label only — it has no Alert side effect; MomCare's real
 * escalation ladder runs independently of this field.
 */
async function resolveRiskReview(
  action: "review" | "escalate",
  pregnancyId: string,
  assessmentId: string,
  confirmedLevel: RiskLevel
) {
  const res = await authFetch(
    `/api/pregnancies/${pregnancyId}/risk/${assessmentId}/${action}/`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmed_risk_level: confirmedLevel }),
    }
  );
  return readOrThrow<RiskAssessment>(res, "Could not record this review.");
}

export function reviewRisk(
  pregnancyId: string,
  assessmentId: string,
  confirmedLevel: RiskLevel
) {
  return resolveRiskReview("review", pregnancyId, assessmentId, confirmedLevel);
}

export function escalateRisk(
  pregnancyId: string,
  assessmentId: string,
  confirmedLevel: RiskLevel
) {
  return resolveRiskReview(
    "escalate",
    pregnancyId,
    assessmentId,
    confirmedLevel
  );
}
