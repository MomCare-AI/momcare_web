"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Bell,
  ChevronRight,
  Inbox,
  LifeBuoy,
  Power,
  type LucideIcon,
} from "lucide-react";

import type { ConsoleCounts } from "../hubs";
import s from "./consoleBell.module.css";

interface Waiting {
  key: keyof ConsoleCounts;
  href: string;
  Icon: LucideIcon;
  tone: string;
  title: string;
  unit: string;
}

const WAITING: Waiting[] = [
  {
    key: "applications",
    href: "/platform/applications?status=pending",
    Icon: Inbox,
    tone: "main",
    title: "Applications",
    unit: "to review",
  },
  {
    key: "deactivations",
    href: "/platform/deactivation-requests",
    Icon: Power,
    tone: "ink",
    title: "Deactivation requests",
    unit: "to decide",
  },
  {
    key: "support",
    href: "/platform/support",
    Icon: LifeBuoy,
    tone: "lime",
    title: "Support messages",
    unit: "unread",
  },
];

/** What is waiting for the team, from the same three counts as the menu. */
export function ConsoleBell({ counts }: { counts: ConsoleCounts }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const total = WAITING.reduce((sum, item) => sum + counts[item.key], 0);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: MouseEvent) => {
      if (!wrap.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="mc-bell-wrap" ref={wrap}>
      <button
        type="button"
        className="mc-iconbtn"
        aria-label={total ? `Waiting for you: ${total}` : "Waiting for you"}
        aria-expanded={open}
        onClick={() => setOpen((was) => !was)}
      >
        <Bell size={19} strokeWidth={1.9} aria-hidden />
        {total > 0 && (
          <span className="mc-bell-count" aria-hidden>
            {total > 9 ? "9+" : total}
          </span>
        )}
      </button>

      {open && (
        <div className={s.panel} role="dialog" aria-label="Waiting for you">
          <p className={s.title}>Waiting for you</p>
          <ul className={s.list}>
            {WAITING.map(({ key, href, Icon, tone, title, unit }) => (
              <li key={key}>
                <Link
                  href={href}
                  className={s.row}
                  onClick={() => setOpen(false)}
                >
                  <span
                    className="mc-dot"
                    data-tone={counts[key] ? tone : undefined}
                  >
                    <Icon size={18} strokeWidth={1.9} aria-hidden />
                  </span>
                  <span className={s.text}>
                    <span className={s.name}>{title}</span>
                    <span className={s.count}>
                      {counts[key] ? `${counts[key]} ${unit}` : "Nothing now"}
                    </span>
                  </span>
                  <ChevronRight size={17} strokeWidth={1.9} aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
