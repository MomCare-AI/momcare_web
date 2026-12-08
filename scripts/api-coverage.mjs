// Prints how many Postman requests (the backend contract) each folder has and how
// many the web portal's source refers to. Read-only: it never touches the backend.
//   node scripts/api-coverage.mjs [--missing] [--loose]
//
// "path" (the number to quote): the request's whole path, static words and
// parameter slots in order, appears in one string in src/ (a `${id}` or a name
// stands in for a slot). The HTTP method is not checked, so GET and PATCH on one
// path count together; a path built from a shared base constant is not seen.
// "words" (--loose, the older, generous count): only the first and last static
// words appear somewhere in src/. It over-counts and is kept for comparison.
// Neither proves the screen is finished.
import fs from "node:fs";
import path from "node:path";

const collection = path.resolve(
  "../backend/docs/api/MomCare Platform.postman_collection.json"
);
const showMissing = process.argv.includes("--missing");
const showLoose = process.argv.includes("--loose");

function sources(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return sources(p);
    return /\.(ts|tsx)$/.test(e.name) && !/\.test\./.test(e.name)
      ? [fs.readFileSync(p, "utf8")]
      : [];
  });
}
const corpus = sources("src").join("\n");

const rows = [];
(function walk(items, folder) {
  for (const it of items) {
    if (it.item) walk(it.item, folder ?? it.name);
    else {
      const raw =
        typeof it.request.url === "string"
          ? it.request.url
          : it.request.url.raw;
      const p = raw
        .replace(/^\{\{[^}]+\}\}/, "")
        .split("?")[0]
        .replace(/^\/?api\/(v1\/)?/, "");
      rows.push({ folder, method: it.request.method, path: p });
    }
  }
})(JSON.parse(fs.readFileSync(collection, "utf8")).item);

const BACKSLASH = String.fromCharCode(92);
const esc = (s) =>
  [...s]
    .map((c) =>
      ".*+?^${}()|[]".includes(c) || c === BACKSLASH ? BACKSLASH + c : c
    )
    .join("");
const isSlot = (s) => s.startsWith(":") || s.startsWith("{{");
const statics = (p) => p.split("/").filter((s) => s && !isSlot(s));

const QUOTE = "[\"'`]";
// A parameter slot: a template expression, or a plain name/number.
const SLOT = `(?:${BACKSLASH}$${BACKSLASH}{[^}]*${BACKSLASH}}|[A-Za-z0-9_.-]+)`;
const strictCache = new Map();
const usedPath = (p) => {
  const segs0 = p.split("/").filter(Boolean);
  // The NGO client adds "/api/ngo" itself, and the platform console client adds
  // "/api/platform-admin", so their calls spell the path without that first word.
  return (
    usedExact(p) ||
    ((segs0[0] === "ngo" || segs0[0] === "platform-admin") &&
      usedExact(segs0.slice(1).join("/")))
  );
};
const usedExact = (p) => {
  const segs = p.split("/").filter(Boolean);
  if (!segs.some((s) => !isSlot(s))) return false;
  const body = segs.map((s) => (isSlot(s) ? SLOT : esc(s))).join("/");
  const re = new RegExp(
    `${QUOTE}/?${body}/?(?:[?]|${QUOTE})|/${body}/?(?:[?]|${QUOTE})`
  );
  if (!strictCache.has(re.source)) strictCache.set(re.source, re.test(corpus));
  return strictCache.get(re.source);
};
const usedWords = (p) => {
  const st = statics(p);
  if (!st.length) return false;
  if (!new RegExp(`["'\`/]${esc(st[0])}(/|["'\`?])`).test(corpus)) return false;
  return (
    st.length === 1 ||
    new RegExp(`["'\`/]${esc(st.at(-1))}(/|["'\`?])`).test(corpus)
  );
};

const by = new Map();
for (const r of rows) {
  const e = by.get(r.folder) ?? { total: 0, used: 0, words: 0, missing: [] };
  e.total++;
  if (usedPath(r.path)) e.used++;
  else e.missing.push(`${r.method} ${r.path}`);
  if (usedWords(r.path)) e.words++;
  by.set(r.folder, e);
}
let total = 0,
  hit = 0,
  words = 0;
for (const [f, e] of by) {
  total += e.total;
  hit += e.used;
  words += e.words;
  const extra = showLoose ? `   (words only: ${e.words})` : "";
  console.log(
    `${f.padEnd(44)} ${String(e.used).padStart(3)}/${e.total}${extra}`
  );
  if (showMissing) for (const m of e.missing) console.log(`    - ${m}`);
}
console.log(
  `\nTOTAL ${hit}/${total} paths referenced (words only: ${words}/${total})`
);
