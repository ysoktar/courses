// Reading page HTML without a DOM: headings with their place in the article, their ids, and plain text. The pages are
// hand-written and well-formed, so one pass over the tags is enough.
import { uniqueId } from "../../site/shared/js/headings.js";

const VOID = new Set("area base br col embed hr img input link meta source track wbr".split(" "));
const RAW = new Set(["script", "style", "template", "textarea", "pre", "svg"]);
const ENTITY = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", hellip: "…", ndash: "–", mdash: "—", times: "×", minus: "−", rarr: "→", middot: "·" };
const decode = (s) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, dec, hex, name) => (dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITY[name] ?? m));
const squash = (s) => s.replace(/\s+/g, " ").trim();
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

/** The text of a heading as the browser shows it. */
export const inlineText = (html) => squash(decode(html.replace(/<[^>]+>/g, "")));

/** Readable text of a piece of an article, for the search: no scripts, drawings or TeX source. */
export function plainText(html) {
  return squash(decode(html
    .replace(/<(script|style|svg|template)\b[\s\S]*?<\/\1>/g, " ").replace(/<!--[\s\S]*?-->/g, " ").replace(/<pre\b[^>]*\shidden>[\s\S]*?<\/pre>/g, " ")
    .replace(/\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$\$[\s\S]*?\$\$/g, " … ")
    .replace(/<\/?(?:strong|em|b|i|u|span|a|code|sub|sup|abbr|kbd|mark)(?:\s[^>]*)?>/g, "").replace(/<[^>]+>/g, " "))
    .replace(/(?:…\s*){2,}/g, "… "));
}

/**
 * Every h2 and h3 of a page: { level, at, open, close, end, id, label, top }.
 * at…open is the start tag, open…close the content, end the position after the end tag; `top` tells whether the heading
 * belongs to the article itself (a child of .content or of one of its sections) or sits inside a box.
 */
export function headings(html) {
  const out = [], stack = [], re = /<!--[\s\S]*?-->|<(\/?)([a-z][\w-]*)((?:\s(?:"[^"]*"|'[^']*'|[^>"'])*)?)>/gi;
  const fragment = !/<main[\s>]/.test(html); // a Turkish article file holds the inside of .content only
  for (let m; (m = re.exec(html));) {
    const name = m[2]?.toLowerCase();
    if (!name) continue;
    if (m[1]) { const k = stack.findLastIndex((e) => e.name === name); if (k >= 0) stack.length = k; continue; }
    if (RAW.has(name)) { const close = html.indexOf(`</${name}`, re.lastIndex); if (close >= 0) re.lastIndex = close; continue; }
    if (name === "h2" || name === "h3") {
      const open = re.lastIndex, close = html.indexOf(`</${name}>`, open), parent = stack.at(-1), outer = stack.at(-2);
      const article = (e) => (e ? /(?:^|\s)content(?:\s|$)/.test(attr(e.tag, "class") ?? "") : fragment);
      out.push({ level: +name[1], at: m.index, open, close, end: close + 5, id: attr(m[0], "id"), label: attr(m[0], "data-toc") ?? inlineText(html.slice(open, close)),
        top: article(parent) || (parent?.name === "section" && article(outer)) });
      re.lastIndex = close + 5;
      continue;
    }
    if (!VOID.has(name) && !m[0].endsWith("/>")) stack.push({ name, tag: m[0] });
  }
  return out;
}

/** The id of every heading, in document order: its own, or a slug of its text. The article's own headings choose first. */
export function headingIds(html) {
  const list = headings(html), used = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
  const ids = list.map((x) => x.id);
  for (const top of [true, false]) list.forEach((x, i) => { if (!ids[i] && x.top === top) ids[i] = uniqueId(x.label, used); });
  return ids;
}

/** Write ids into the headings that have none. `ids` is given for a translation that must keep the original's anchors. */
export function stampIds(html, ids = headingIds(html)) {
  const list = headings(html);
  if (list.length !== ids.length) throw new Error(`${list.length} headings but ${ids.length} ids`);
  let out = "", last = 0;
  list.forEach((x, i) => {
    if (x.id) return;
    out += `${html.slice(last, x.at + 3)} id="${ids[i]}"`;
    last = x.at + 3;
  });
  return out + html.slice(last);
}

/** The article cut at its headings: [{ id, label, text }]; the first piece is what stands before the first heading. */
export function sections(html) {
  const from = Math.max(0, html.indexOf("</h1>") + 5), to = html.includes("</main>") ? html.lastIndexOf("</main>") : html.length;
  const start = html.includes("</h1>") ? from : Math.max(0, html.indexOf('class="content"') + 16);
  const list = headings(html).filter((x) => x.at >= start && x.label);
  return [{ id: "", label: "", text: plainText(html.slice(start, list[0]?.at ?? to)) },
    ...list.map((x, i) => ({ id: x.id ?? "", label: x.label, text: plainText(html.slice(x.end, list[i + 1]?.at ?? to)) }))];
}
