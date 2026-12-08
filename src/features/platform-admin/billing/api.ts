import { platformRequest, query, type Page } from "../api";
import type {
  HospitalBilling,
  Invoice,
  InvoiceFileLink,
  InvoiceFilters,
  Plan,
  PlanDetail,
  PlanInput,
  SubscriptionInput,
  UsagePage,
} from "./types";

export const billingApi = {
  plans: (active: "" | "true" | "false", page: number) =>
    platformRequest<Page<Plan>>(
      `/plans/${query({ is_active: active, page: page > 1 ? page : undefined })}`
    ),

  plan: (id: string) => platformRequest<PlanDetail>(`/plans/${id}/`),

  createPlan: (input: PlanInput) =>
    platformRequest<Plan>("/plans/", { method: "POST", body: input }),

  /** A price change applies to invoices issued from now on; issued ones are frozen. */
  updatePlan: (id: string, input: Partial<PlanInput>) =>
    platformRequest<Plan>(`/plans/${id}/`, { method: "PATCH", body: input }),

  hospital: (id: string) =>
    platformRequest<HospitalBilling>(`/hospitals/${id}/subscription/`),

  setSubscription: (id: string, input: SubscriptionInput) =>
    platformRequest<HospitalBilling>(`/hospitals/${id}/subscription/`, {
      method: "PUT",
      body: input,
    }),

  usage: (month: string, page: number) =>
    platformRequest<UsagePage>(
      `/usage/${query({ month, page: page > 1 ? page : undefined })}`
    ),

  invoices: (f: InvoiceFilters) =>
    platformRequest<Page<Invoice>>(
      `/invoices/${query({
        organization: f.organization,
        status: f.status,
        month: f.month,
        page: f.page > 1 ? f.page : undefined,
      })}`
    ),

  invoice: (id: string) => platformRequest<Invoice>(`/invoices/${id}/`),

  draftInvoice: (organization: string, month: string) =>
    platformRequest<Invoice>("/invoices/", {
      method: "POST",
      body: { organization, month },
    }),

  issue: (id: string, dueOn: string) =>
    platformRequest<Invoice>(`/invoices/${id}/issue/`, {
      method: "POST",
      body: dueOn ? { due_on: dueOn } : {},
    }),

  markPaid: (id: string, reference: string, paidAt?: string) =>
    platformRequest<Invoice>(`/invoices/${id}/mark-paid/`, {
      method: "POST",
      body: {
        paid_reference: reference.trim(),
        ...(paidAt ? { paid_at: paidAt } : {}),
      },
    }),

  void: (id: string, reason: string) =>
    platformRequest<Invoice>(`/invoices/${id}/void/`, {
      method: "POST",
      body: { reason: reason.trim() },
    }),

  /** A 5-minute signed link to the invoice PDF; every mint is audited. */
  fileLink: (id: string) =>
    platformRequest<InvoiceFileLink>(`/invoices/${id}/file-link/`),
};
