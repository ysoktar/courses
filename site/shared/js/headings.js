// The one rule for section anchors. The build stamps an id on every h2/h3 of the pages (scripts/lib/html.mjs) and indexes
// the same ids for the search; the browser uses the rule only for headings that scripts add later.
const PLAIN = { ı: "i", ğ: "g", ü: "u", ş: "s", ö: "o", ç: "c" };
export const slug = (s, empty = "section") => s.toLocaleLowerCase("tr").replace(/[ığüşöç]/g, (c) => PLAIN[c]).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || empty;

/** The slug, or slug-2, slug-3, … when it is taken. The result is added to `used`. */
export function uniqueId(text, used, empty) {
  const base = slug(text, empty);
  let id = base;
  for (let k = 2; used.has(id); k++) id = `${base}-${k}`;
  used.add(id);
  return id;
}

/** What a heading is called in lists: its data-toc, else its text without the link sign appended to it. */
export const headingText = (hd) => (hd.dataset.toc || [...hd.childNodes].filter((n) => !n.classList?.contains("hd-link")).map((n) => n.textContent).join("")).replace(/\s+/g, " ").trim();
