"use client";

import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";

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
      {isPending ? (
        <CardBody>
          <RowSkeleton count={4} variant="plain" />
        </CardBody>
      ) : isError ? (
        <CardBody>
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
        </CardBody>
      ) : data && data.results.length === 0 ? (
        <CardBody>
          <EmptyState
            icon={<CalendarDays size={20} strokeWidth={1.9} aria-hidden />}
            title="No appointments"
            text={empty}
          />
        </CardBody>
      ) : (
        // Rows sit straight in the card (each row brings its own padding),
        // so the list lines up with every other card list in the portal.
        <div className="mc-rows">
          <AppointmentRows
            items={data?.results ?? []}
            zone={zone}
            myStaffId={myStaffId}
            showPatient={showPatient}
          />
        </div>
      )}
      {data && page && onPage && data.total_pages > 1 && (
        // The pager brings its own top margin; the rule and side padding
        // match the card's other edges.
        <div className="border-t border-[var(--c-border-soft)] px-5 pb-3.5">
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={onPage}
          />
        </div>
      )}
    </Card>
  );
}
