import { supportListAll, supportRequest } from "./api";
import type {
  Announcement,
  Ticket,
  TicketFilters,
  TicketInput,
  TicketList,
} from "./types";

const ACTIVE = "open,waiting_on_customer,waiting_on_platform";
const ENDED = "resolved,closed";

export const supportRepository = {
  listTickets: async (f: TicketFilters): Promise<TicketList> => {
    const q = new URLSearchParams();
    if (f.state === "active") q.set("status", ACTIVE);
    if (f.state === "ended") q.set("status", ENDED);
    if (f.mine) q.set("mine", "true");
    const s = q.toString();
    const { rows, notice } = await supportListAll<Ticket>(
      `/support/tickets/${s ? `?${s}` : ""}`
    );
    return { tickets: rows, notice };
  },
  getTicket: (id: string) => supportRequest<Ticket>(`/support/tickets/${id}/`),
  open: (i: TicketInput) =>
    supportRequest<Ticket>("/support/tickets/", { method: "POST", body: i }),
  reply: (id: string, body: string) =>
    supportRequest<Ticket>(`/support/tickets/${id}/messages/`, {
      method: "POST",
      body: { body: body.trim() },
    }),
  close: (id: string) =>
    supportRequest<Ticket>(`/support/tickets/${id}/close/`, {
      method: "POST",
      body: {},
    }),

  announcements: async () =>
    (await supportListAll<Announcement>("/announcements/")).rows,
  dismiss: (id: string) =>
    supportRequest<{ id: string; dismissed: boolean }>(
      `/announcements/${id}/dismiss/`,
      { method: "POST", body: {} }
    ),
};
