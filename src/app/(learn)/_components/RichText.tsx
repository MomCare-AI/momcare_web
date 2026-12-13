import Link from "next/link";
import { Fragment } from "react";

/** `[anchor text](/path)`: internal links only (a site-relative path). */
export const LINK_PATTERN = /\[([^\]]+)\]\((\/[^)\s]*)\)/g;

/** The internal link targets written inside a piece of copy. */
export function linkTargets(text: string): string[] {
  return Array.from(text.matchAll(LINK_PATTERN), (m) => m[2]);
}

/** Copy with its `[anchor](/path)` links stripped to their anchor text, for
 *  meta descriptions and structured data. */
export function plainText(text: string): string {
  return text.replace(LINK_PATTERN, "$1");
}

export function RichText({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push(
      <Link key={index} href={match[2]}>
        {match[1]}
      </Link>
    );
    last = index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return (
    <>
      {parts.map((part, i) => (
        <Fragment key={i}>{part}</Fragment>
      ))}
    </>
  );
}
