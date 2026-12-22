"use client";

import { useState } from "react";
import {
  Bug,
  KeyRound,
  LifeBuoy,
  Lightbulb,
  MessageCircle,
  MessagesSquare,
  PencilLine,
  Plus,
  Receipt,
  ShieldAlert,
  type LucideIcon,
} from "lucide-react";

import { useWide } from "@/features/daily-work/useWide";
import { Toggle } from "@/features/daily-work/parts";
import { useTickets } from "@/features/support/hooks";
import type {
  Ticket,
  TicketCategory,
  TicketFilters,
} from "@/features/support/types";
import { formatZoned } from "@/shared/lib/zoned";
import { EmptyState } from "@/shared/ui/EmptyState";
import { Loader } from "@/shared/ui/Loader";
import { Switch } from "@/shared/ui/Switch";

import { PRIORITY_BADGE, STATE_FILTERS, STATUS_BADGE } from "../words";
import { Conversation, RequestFacts } from "./Conversation";
import { NewRequest } from "./NewRequest";
import s from "./support.module.css";

const ICONS: Record<TicketCategory, LucideIcon> = {
  account: KeyRound,
  billing: Receipt,
  bug: Bug,
  data_correction: PencilLine,
  feature_request: Lightbulb,
  other: MessageCircle,
};

/** Wide enough for the list and a conversation side by side. */
const BESIDE = 1000;

function RequestRow({
  ticket: t,
  zone,
  selected,
  onOpen,
}: {
  ticket: Ticket;
  zone: string | null;
  selected: boolean;
  onOpen: () => void;
}) {
  const Icon = ICONS[t.category] ?? MessageCircle;
  const forYou = t.status === "waiting_on_customer";
  return (
    <article
      className={s.request}
      data-selected={selected || undefined}
      aria-label={`Request ${t.reference}`}
    >
      <button
        type="button"
        aria-label={`Open ${t.reference}`}
        aria-current={selected ? "true" : undefined}
        onClick={onOpen}
      >
        <span
          className="mc-dot"
          data-tone={forYou ? "lime" : "soft"}
          aria-hidden
        >
          <Icon size={18} strokeWidth={1.9} />
        </span>
        <span className={s.requestText}>
          <span className={s.requestTitle}>{t.subject}</span>
          <span className={s.requestMeta}>
            {t.reference} · {t.category_display} · opened by{" "}
            {t.requester.is_me ? "you" : t.requester.name}
          </span>
          <span className={s.requestMeta}>
            Last message {formatZoned(t.last_message_at, zone)}
          </span>
          <span className={s.badges}>
            <span className={`mc-badge ${STATUS_BADGE[t.status]}`}>
              {t.status_display}
            </span>
            {t.priority !== "normal" && (
              <span className={`mc-badge ${PRIORITY_BADGE[t.priority]}`}>
                {t.priority_display}
              </span>
            )}
          </span>
        </span>
      </button>
    </article>
  );
}

/**
 * The hospital's conversations with the MomCare team: the requests on the
 * left, the open one beside them (over them on a phone). The server's own rule
 * is kept in plain sight: a request carries no patient details, so there is no
 * attachment and no record link here.
 */
export function SupportDesk({ zone }: { zone: string | null }) {
  const [filters, setFilters] = useState<TicketFilters>({
    state: "active",
    mine: false,
  });
  const list = useTickets(filters, true);
  const [creating, setCreating] = useState(false);
  const [opened, setOpened] = useState<string | null>(null);
  const beside = useWide(BESIDE);
  const tickets = list.data?.tickets ?? [];
  // On a wide screen the newest conversation is already open.
  const shown = opened ?? (beside ? (tickets[0]?.id ?? null) : null);

  return (
    <>
      <div className={s.desk} data-open={shown !== null || undefined}>
        <section className={s.list} aria-label="Your requests">
          <div className={s.listHead}>
            <div>
              <h2>Conversations</h2>
              <p>
                With the MomCare team. Hospital admins see every request from
                this hospital; everyone else sees their own.
              </p>
            </div>
            <button
              type="button"
              className="mc-btn"
              onClick={() => setCreating(true)}
            >
              <Plus size={17} strokeWidth={1.9} aria-hidden />
              New request
            </button>
          </div>
          <div className={s.listFilters}>
            <Switch
              label="Show"
              options={[...STATE_FILTERS]}
              value={filters.state}
              onChange={(state) => {
                setFilters({ ...filters, state });
                setOpened(null);
              }}
            />
            <Toggle
              label="Only the ones I opened"
              checked={filters.mine}
              onChange={(mine) => {
                setFilters({ ...filters, mine });
                setOpened(null);
              }}
            />
          </div>

          <div className={s.requests}>
            {list.isPending ? (
              <Loader kind="chat" label="Loading your requests" />
            ) : list.isError ? (
              <p className="mc-alert mc-alert-error" role="alert">
                {list.error instanceof Error
                  ? list.error.message
                  : "Could not load the requests."}
              </p>
            ) : tickets.length === 0 ? (
              <EmptyState
                icon={<LifeBuoy size={20} strokeWidth={1.9} aria-hidden />}
                title="No requests here"
                text="Nothing matches. Change the filters, or open a new request."
              />
            ) : (
              tickets.map((t) => (
                <RequestRow
                  key={t.id}
                  ticket={t}
                  zone={zone}
                  selected={shown === t.id}
                  onOpen={() => setOpened(t.id)}
                />
              ))
            )}
          </div>

          {list.data?.notice && shown === null && (
            <p className={s.warning}>
              <ShieldAlert size={15} strokeWidth={1.9} aria-hidden />
              <span>{list.data.notice}</span>
            </p>
          )}
        </section>

        {shown ? (
          <>
            <Conversation
              key={shown}
              id={shown}
              zone={zone}
              onBack={() => setOpened(null)}
            />
            <RequestFacts id={shown} zone={zone} />
          </>
        ) : (
          <div className={s.nothing}>
            <EmptyState
              icon={<MessagesSquare size={22} strokeWidth={1.9} aria-hidden />}
              title="No conversation open"
              text="Pick one from the list, or start a new request. The MomCare team answers here and by email."
            />
          </div>
        )}
      </div>

      {creating && (
        <NewRequest
          onClose={() => setCreating(false)}
          onSent={(id) => {
            setCreating(false);
            setOpened(id);
          }}
        />
      )}
    </>
  );
}
