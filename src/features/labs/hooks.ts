"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { labsApi } from "./api";
import type { FieldsInput, ReviewFilters } from "./types";
import { isReading } from "./words";

const KEY = ["labs"] as const;

export const useLabReviews = (f: ReviewFilters) =>
  useQuery({
    queryKey: [...KEY, "reviews", f],
    queryFn: () => labsApi.reviews(f),
    retry: false,
  });

/** While the OCR worker still has the report, or its checks have not run yet, ask again every few seconds so
 * the values (or the reason it was sent back) appear by themselves. */
export const useLabReview = (id: string) =>
  useQuery({
    queryKey: [...KEY, "review", id],
    queryFn: () => labsApi.review(id),
    retry: false,
    refetchInterval: (q) => {
      const d = q.state.data;
      if (!d) return false;
      const unchecked = d.status === "pending" && !d.checked_at;
      return isReading(d.extraction_status) || unchecked ? 3000 : false;
    },
  });

export const useLabResults = (patient: string, analyte: string, page: number) =>
  useQuery({
    queryKey: [...KEY, "results", patient, analyte, page],
    queryFn: () => labsApi.results(patient, analyte, page),
    retry: false,
  });

export const useLabTrend = (patient: string, analyte: string) =>
  useQuery({
    queryKey: [...KEY, "trend", patient, analyte],
    queryFn: () => labsApi.trend(patient, analyte),
    enabled: Boolean(patient && analyte),
    retry: false,
  });

/** A decision changes the queue, the review and her results (and, through them, her readings and risk). */
function useChange<V, R>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: KEY });
      void qc.invalidateQueries({ queryKey: ["patients"] });
      void qc.invalidateQueries({ queryKey: ["monitoring"] });
    },
  });
}

export const useUploadLab = () =>
  useChange((v: { patient: string; file: File }) =>
    labsApi.upload(v.patient, v.file)
  );
export const useSaveLab = () =>
  useChange((v: { id: string; input: FieldsInput }) =>
    labsApi.save(v.id, v.input)
  );
export const useVerifyLab = () =>
  useChange((v: { id: string; input: FieldsInput }) =>
    labsApi.verify(v.id, v.input)
  );
export const useRejectLab = () =>
  useChange((v: { id: string; reason: string; wrongPatient?: boolean }) =>
    labsApi.reject(v.id, v.reason, v.wrongPatient)
  );
