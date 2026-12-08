/**
 * The server keys items and questions by a lower-case code (letters, digits, `_`).
 * People type a label; the code is made from it, once, and never changes after.
 */
export function makeCode(label: string, taken: Set<string>): string {
  const base =
    label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, 36) || "item";
  let code = base;
  for (let n = 2; taken.has(code); n += 1) code = `${base}_${n}`;
  taken.add(code);
  return code;
}

/** `"a, b ,, c"` to `["a", "b", "c"]`. */
export const splitList = (s: string): string[] =>
  s
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);
