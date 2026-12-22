import { ngoListAll, ngoRequest, type Page } from "../api";
import {
  toApplication,
  toBand,
  toBandSummary,
  toCounts,
  toDashboard,
  type ApiApplication,
  type ApiBand,
  type ApiDashboard,
} from "../mappers";
import type {
  LendInput,
  NgoBand,
  NgoBandApplication,
  NgoBandSummary,
  NgoCounts,
  NgoDashboardSummary,
} from "../types";

/**
 * The NGO data boundary, on the NGO API (`/api/ngo/...`). The server decides
 * every rule (who may recall, which transitions exist); this only sends the
 * request and shapes the answer. An NGO never receives clinical data here.
 */
export const ngoRepository = {
  /** One request feeds both the overview and the band counts. */
  async getDashboard(): Promise<{
    summary: NgoDashboardSummary;
    bands: NgoBandSummary;
    counts: NgoCounts;
  }> {
    const d = await ngoRequest<ApiDashboard>("/dashboard/");
    return {
      summary: toDashboard(d),
      bands: toBandSummary(d),
      counts: toCounts(d),
    };
  },

  async listBands(): Promise<NgoBand[]> {
    // Filtering and search run on screen, so the whole inventory is read.
    return (await ngoListAll<ApiBand>("/bands/")).map(toBand);
  },

  /** One band with its event log (oldest first). */
  async getBand(id: string): Promise<NgoBand> {
    return toBand(await ngoRequest<ApiBand>(`/bands/${id}/`));
  },

  async listApplications(): Promise<NgoBandApplication[]> {
    return (await ngoListAll<ApiApplication>("/band-applications/")).map(
      toApplication
    );
  },

  async approveApplication(id: string, note?: string): Promise<void> {
    await ngoRequest(`/band-applications/${id}/approve/`, {
      method: "POST",
      body: note?.trim() ? { note: note.trim() } : {},
    });
  },

  /** A reason is required: she reads it in her app. */
  async rejectApplication(id: string, note: string): Promise<void> {
    await ngoRequest(`/band-applications/${id}/reject/`, {
      method: "POST",
      body: { note: note.trim() },
    });
  },

  /** Gives an approved applicant the next band in stock. */
  async allocateBand(applicationId: string): Promise<void> {
    await ngoRequest(`/band-applications/${applicationId}/allocate/`, {
      method: "POST",
      body: {},
    });
  },

  /** Registers `quantity` new in-stock bands under one batch label. */
  async addBands(batch: string, quantity: number): Promise<NgoBand[]> {
    const out = await ngoRequest<Page<ApiBand>>("/bands/", {
      method: "POST",
      body: { batch: batch.trim(), quantity },
    });
    return out.results.map(toBand);
  },

  async requestRecall(id: string, reason: string): Promise<void> {
    await ngoRequest(`/bands/${id}/recall/`, {
      method: "POST",
      body: reason.trim() ? { reason: reason.trim() } : {},
    });
  },

  async markReturned(id: string): Promise<void> {
    await ngoRequest(`/bands/${id}/return/`, { method: "POST", body: {} });
  },

  async restock(id: string): Promise<void> {
    await ngoRequest(`/bands/${id}/restock/`, { method: "POST", body: {} });
  },

  /** Approved hospitals (name and city only) a band can be lent to. */
  async listLendableHospitals(search: string) {
    const out = await ngoRequest<{
      results: { id: string; name: string; city: string }[];
    }>(`/hospitals/?search=${encodeURIComponent(search.trim())}`);
    return out.results;
  },

  async lend(id: string, l: LendInput): Promise<void> {
    await ngoRequest(`/bands/${id}/lend/`, {
      method: "POST",
      body: {
        organization: l.organization,
        subsidy_level: l.subsidy_level,
        due_back_on: l.due_back_on || null,
        note: l.note.trim(),
      },
    });
  },

  async retire(id: string, reason: string): Promise<void> {
    await ngoRequest(`/bands/${id}/retire/`, {
      method: "POST",
      body: { reason: reason.trim() },
    });
  },
};
