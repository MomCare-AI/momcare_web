"use client";

import type { ReactNode } from "react";

import { Pager } from "@/features/platform-admin/components/Pager";
import { Card, CardBody } from "@/shared/ui/Card";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import type { Appointment } from "../types";
import { FEATURE_OFF_TEXT, isFeatureOff } from "../words";
import { AppointmentRows } from "./AppointmentRows";

type Zone = {
  hospitalZone: string | null;
  locations: { id: string; timezone: string }[] | undefined;
};

/** A query's result as a card of appointment rows, with the empty, failed and loading states. */
export function AppointmentList({
  query,
  zone,
  myStaffId,
  showPatient = true,
  empty,
  page,
  onPage,
}: {
  query: {
    isPending: boolean;
    isError: boolean;
    error: unknown;
    data?: { results: Appointment[]; count: number; total_pages: number };
  };
  zone: Zone;
  myStaffId?: string;
  showPatient?: boolean;
  empty: ReactNode;
  page?: number;
  onPage?: (n: number) => void;
}) {
  const { isPending, isError, error, data } = query;
  return (
    <Card>
      <CardBody>
        {isPending ? (
          <RowSkeleton count={4} variant="plain" />
        ) : isError ? (
          <EmptyState
            title={
              isFeatureOff(error)
                ? "Appointments are switched off"
                : "Could not load the appointments"
            }
            text={
              isFeatureOff(error)
                ? FEATURE_OFF_TEXT
                : error instanceof Error
                  ? error.message
                  : "Try again in a moment."
            }
          />
        ) : data && data.results.length === 0 ? (
          <EmptyState title="No appointments" text={empty} />
        ) : (
          <div className="mc-rows">
            <AppointmentRows
              items={data?.results ?? []}
              zone={zone}
              myStaffId={myStaffId}
              showPatient={showPatient}
            />
          </div>
        )}
        {data && page && onPage && (
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={onPage}
          />
        )}
      </CardBody>
    </Card>
  );
}
