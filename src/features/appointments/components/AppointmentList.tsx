"use client";

import type { ReactNode } from "react";
import { CalendarDays } from "lucide-react";

import { Panel } from "@/features/daily-work/parts";
import { Pager } from "@/features/platform-admin/components/Pager";
import { EmptyState } from "@/shared/ui/EmptyState";
import { RowSkeleton } from "@/shared/ui/RowSkeleton";

import type { Appointment } from "../types";
import { FEATURE_OFF_TEXT, isFeatureOff } from "../words";
import { AppointmentRows } from "./AppointmentRows";
import s from "./visits.module.css";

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
  title,
  note,
  aside,
  items,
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
  title?: ReactNode;
  note?: ReactNode;
  aside?: ReactNode;
  /** Only these of the page's rows, when a chart beside the list has picked some. */
  items?: Appointment[];
}) {
  const { isPending, isError, error, data } = query;
  return (
    <Panel
      flush
      title={title}
      count={title ? data?.count : undefined}
      note={note}
      aside={aside}
    >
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
        <EmptyState
          icon={<CalendarDays size={20} strokeWidth={1.9} aria-hidden />}
          title="No appointments"
          text={empty}
        />
      ) : (
        <AppointmentRows
          items={items ?? data?.results ?? []}
          zone={zone}
          myStaffId={myStaffId}
          showPatient={showPatient}
        />
      )}
      {data && page && onPage && data.total_pages > 1 && (
        <div className={s.pages}>
          <Pager
            page={page}
            totalPages={data.total_pages}
            count={data.count}
            onPage={onPage}
          />
        </div>
      )}
    </Panel>
  );
}
