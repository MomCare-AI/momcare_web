import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  FollowUpInput,
  Instrument,
  InstrumentCode,
  InstrumentSummary,
  Screening,
  ScreeningInput,
} from "./types";

export const mentalHealthApi = {
  instruments: () =>
    apiRequest<{ instruments: InstrumentSummary[]; language_note: string }>(
      `/api/meta/screening-instruments/`
    ),

  /** The whole questionnaire: its questions, every option with the index to send, the threshold and its citation. */
  instrument: (code: InstrumentCode) =>
    apiRequest<Instrument>(
      `/api/meta/screening-instruments/${code}/?language=en`
    ),

  list: (pregnancyId: string, page: number) =>
    apiRequest<Page<Screening>>(
      `/api/pregnancies/${pregnancyId}/mental-health-screenings/${qs({ page: page > 1 ? page : undefined })}`
    ),

  /** A screening asked at a visit. Append-only: it is never edited. */
  record: (pregnancyId: string, body: ScreeningInput) =>
    apiRequest<Screening>(
      `/api/pregnancies/${pregnancyId}/mental-health-screenings/`,
      { method: "POST", body }
    ),

  followUp: (screeningId: string, body: FollowUpInput) =>
    apiRequest<Screening>(
      `/api/mental-health-screenings/${screeningId}/follow-ups/`,
      { method: "POST", body }
    ),
};
