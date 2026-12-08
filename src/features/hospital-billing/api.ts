import { apiRequest, qs, type Page } from "@/core/api/request";

import type {
  Invoice,
  InvoiceFileLink,
  InvoiceFilters,
  MyBilling,
  MyFeatures,
} from "./types";

const ME = "/api/organization/me";

export const hospitalBillingApi = {
  subscription: () => apiRequest<MyBilling>(`${ME}/subscription/`),

  invoices: (f: InvoiceFilters) =>
    apiRequest<Page<Invoice>>(
      `${ME}/invoices/${qs({ status: f.status || undefined, page: f.page > 1 ? f.page : undefined })}`
    ),

  invoice: (id: string) => apiRequest<Invoice>(`${ME}/invoices/${id}/`),

  /** A short signed link to the invoice's PDF, built from its frozen figures. Every mint is audited. */
  fileLink: (id: string) =>
    apiRequest<InvoiceFileLink>(`${ME}/invoices/${id}/file-link/`),

  features: () => apiRequest<MyFeatures>(`${ME}/features/`),
};
