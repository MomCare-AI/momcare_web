"use client";

import { useQuery } from "@tanstack/react-query";

import { hospitalBillingApi } from "./api";
import type { InvoiceFilters } from "./types";

const KEY = ["hospital-billing"] as const;

export const useMyBilling = () =>
  useQuery({
    queryKey: [...KEY, "subscription"],
    queryFn: hospitalBillingApi.subscription,
    retry: false,
  });

export const useMyInvoices = (f: InvoiceFilters) =>
  useQuery({
    queryKey: [...KEY, "invoices", f.status, f.page],
    queryFn: () => hospitalBillingApi.invoices(f),
    retry: false,
  });

export const useMyInvoice = (id: string | null) =>
  useQuery({
    queryKey: [...KEY, "invoice", id],
    queryFn: () => hospitalBillingApi.invoice(id as string),
    enabled: Boolean(id),
    retry: false,
  });

export const useMyFeatures = () =>
  useQuery({
    queryKey: [...KEY, "features"],
    queryFn: hospitalBillingApi.features,
    retry: false,
  });
