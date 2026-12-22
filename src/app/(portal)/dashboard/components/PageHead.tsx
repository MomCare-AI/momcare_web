"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { RiseText } from "@/shared/ui/RiseText";

interface Props {
  /** The page's name. Leave it out where the page brings its own. */
  title?: string;
  /** One level down (a patient's record, a lab report): the way back up. */
  back?: { href: string; label: string };
  /** Where a page's own title lands (see shared/ui/PageTitle). */
  titleSpot: (node: HTMLElement | null) => void;
  /** The tabs of the group this page belongs to. */
  children?: ReactNode;
}

/** The row every page starts with: its title, and its group's tabs beside it. */
export function PageHead({ title, back, titleSpot, children }: Props) {
  return (
    <div className="mc-pagehead">
      <div className="mc-pagehead-title">
        <div className="mc-pagehead-spot" ref={titleSpot} />
        {back ? (
          <Link href={back.href} className="mc-pagehead-back">
            <ArrowLeft size={17} strokeWidth={2} aria-hidden />
            {back.label}
          </Link>
        ) : title ? (
          <h1 className="mc-h1">
            <RiseText>{title}</RiseText>
          </h1>
        ) : null}
      </div>
      {children}
    </div>
  );
}
