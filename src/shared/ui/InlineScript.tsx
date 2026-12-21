"use client";

/**
 * A script that has to run before the first paint. The browser runs it while
 * it reads the server's HTML; on the client React sees plain text, so it never
 * runs twice and never warns. From Next's own guide, "Preventing flash before
 * hydration" (node_modules/next/dist/docs/app/guides).
 */
export function InlineScript({ html }: { html: string }) {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
