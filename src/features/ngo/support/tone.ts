import type { TicketPriority, TicketStatus } from "@/features/support/types";

export const STATUS_TONE: Record<
  TicketStatus,
  "teal" | "green" | "amber" | "slate"
> = {
  open: "teal",
  waiting_on_customer: "amber",
  waiting_on_platform: "teal",
  resolved: "green",
  closed: "slate",
};

export const PRIORITY_TONE: Record<TicketPriority, "slate" | "amber" | "red"> =
  {
    low: "slate",
    normal: "slate",
    high: "amber",
    urgent: "red",
  };
