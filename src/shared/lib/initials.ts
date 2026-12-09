/**
 * Up to two capital letters for an avatar, from a display name or an email
 * address ("Sam Admin" -> "SA", "sam@example.org" -> "S"). "?" when empty.
 */
export function initialsOf(name: string): string {
  const parts = name
    .split("@")[0]
    .split(/[\s._-]+/)
    .filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?"
  );
}
