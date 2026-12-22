"use client";

import type { FormEvent, ReactNode } from "react";
import { Hospital, SendHorizontal, type LucideIcon } from "lucide-react";

import { Face } from "@/shared/faces/Face";
import { dayTime } from "./when";

/**
 * One message. The NGO's own messages stand at the right in green, the other
 * side's at the left in white with its icon, so nobody has to read a name to
 * know who said it.
 */
export function Bubble({
  mine,
  icon: Icon = Hospital,
  faceId,
  author,
  at,
  children,
}: {
  mine: boolean;
  /** The other side: a hospital, or the MomCare team. */
  icon?: LucideIcon;
  /** The colleague who wrote it, for the NGO's own messages. */
  faceId?: string;
  author: string;
  at: string;
  children: ReactNode;
}) {
  return (
    <li className="ngo-bubble" data-side={mine ? "us" : "them"}>
      {mine ? (
        faceId && <Face id={faceId} kind="staff" size={34} palette="ngo" />
      ) : (
        <span className="mc-dot" data-tone="ink" aria-hidden>
          <Icon size={16} strokeWidth={1.9} />
        </span>
      )}
      <div>
        <div className="ngo-bubble-text">{children}</div>
        <p className="ngo-bubble-foot">
          <span>{author}</span> <time dateTime={at}>{dayTime(at)}</time>
        </p>
      </div>
    </li>
  );
}

/** Where the next message is written. */
export function Composer({
  label,
  placeholder,
  value,
  onChange,
  onSend,
  busy,
  maxLength,
  sendLabel = "Send",
  children,
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  busy: boolean;
  maxLength: number;
  sendLabel?: string;
  /** Sits before the send button. */
  children?: ReactNode;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSend();
  };
  return (
    <form className="ngo-composer" onSubmit={submit}>
      <textarea
        aria-label={label}
        placeholder={placeholder}
        value={value}
        rows={2}
        maxLength={maxLength}
        onChange={(e) => onChange(e.target.value)}
      />
      <div>
        {children}
        <button
          type="submit"
          className="mc-btn"
          disabled={!value.trim() || busy}
        >
          {busy ? "Sending…" : sendLabel}
          <SendHorizontal size={16} strokeWidth={1.9} aria-hidden />
        </button>
      </div>
    </form>
  );
}
