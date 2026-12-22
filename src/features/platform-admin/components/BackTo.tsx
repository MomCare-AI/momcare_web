"use client";

import { useContext, type MouseEvent } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { PageTitleContext } from "@/shared/ui/PageTitle";

/**
 * The way back from a detail page, in the title row. A plain click goes back
 * to the list as it was left (its filters are in the address); opened from a
 * bookmark or in a new tab it goes to `href`.
 */
export function BackTo({
  label,
  href,
  title,
}: {
  label: string;
  href: string;
  /** The page's own title, when it belongs on this row and not in a card. */
  title?: string;
}) {
  const { present, node } = useContext(PageTitleContext);

  const goBack = (e: MouseEvent) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey || window.history.length < 2)
      return;
    e.preventDefault();
    window.history.back();
  };
  const link = (
    <Link href={href} className="mc-pagehead-back" onClick={goBack}>
      <ArrowLeft size={17} strokeWidth={2} aria-hidden />
      {label}
    </Link>
  );
  const row = title ? (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      {link}
      <h1 className="mc-h1">{title}</h1>
    </div>
  ) : (
    link
  );
  if (!present) return row;
  return node ? createPortal(row, node) : null;
}
