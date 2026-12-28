// Reading a page: its tree, CSS selectors, regular expressions.
import { h, t, tool, field, select, button, show, EN } from "../../../shared/js/ui.js";
import { attr, isEl, openTag, parseHtml, select as query, SelectorError, textOf } from "../../../shared/java/html.js";
import { createWorld, hosts } from "../world.js";

const H = hosts(EN), get = (path) => createWorld(EN).handle({ method: "GET", url: new URL(path.startsWith("http") ? path : `https://${H.shop}${path}`), headers: new Map(), body: null, at: 0 }).body;
/** The elements as a tree that opens and closes; marks: the nodes to light up. */
export function treeView(n, marks = new Set(), depth = 0) {
  const own = n.kids.filter((c) => c.text === undefined || c.text.trim()), tag = h("span", { class: `tg${marks.has(n) ? " hit" : ""}` }, openTag(n).replace(/(="[^"]{42})[^"]*"/g, '$1…"')), text = (c) => h("span", { class: "tx" }, c.data !== undefined ? "…" : c.text.replace(/\s+/g, " ").trim());
  if (!own.some(isEl)) return h("div", { class: "nd" }, tag, own.map(text));
  const deep = marks.size ? [...marks].some((m) => { for (let u = m; u; u = u.up) if (u === n) return true; return false; }) : depth < 4;
  return h("details", { class: "nd", open: deep }, h("summary", {}, tag), h("div", {}, own.map((c) => (isEl(c) ? treeView(c, marks, depth + 1) : h("div", { class: "nd" }, text(c))))));
}
const BROKEN = [
  [t("Kapanmamış etiketler", "Tags never closed"), t("<ul>\n  <li>Elma\n  <li>Armut\n</ul>\n<p>Bir\n<p>İki", "<ul>\n  <li>Apple\n  <li>Pear\n</ul>\n<p>One\n<p>Two")],
  [t("Yarım tablo", "Half a table"), t("<table>\n<tr><th>Ad<th>Adet\n<tr><td>Elma<td>3\n</table>", "<table>\n<tr><th>Name<th>Count\n<tr><td>Apple<td>3\n</table>")],
  [t("Paragraf içinde blok", "A block in a paragraph"), t("<p>Önce <div>kutu</div> sonra</p>", "<p>Before <div>box</div> after</p>")],
  [t("Özel karakterler", "Special characters"), t("<p title=fiyat>Kitap &amp; defter: 5&nbsp;TL &lt; 10&nbsp;TL</p>", "<p title=price>Book &amp; notebook: 5&nbsp;TL &lt; 10&nbsp;TL</p>")],
];
/** HTML text on one side, the tree a parser makes of it on the other. */
export function dom(host) {
  const area = h("textarea", { class: "raw-in", rows: 9, spellcheck: "false", "aria-label": "HTML" }, BROKEN[0][1]), out = h("div", { class: "tree" });
  const draw = () => show(out, treeView(parseHtml(area.value).kids[0], new Set(), -4));
  area.addEventListener("input", draw);
  tool(host, { title: t("Metinden ağaca", "From text to tree"), sub: t("Soldaki HTML'yi bozun; ayrıştırıcı hata vermez, eksikleri tamamlar.", "Break the HTML on the left; a parser gives no error, it fills in what is missing."), body: [h("div", { class: "btn-row" }, BROKEN.map(([n, s]) => button(n, () => { area.value = s; draw(); }, "small"))), h("div", { class: "two" }, area, out)] });
  draw();
}
/** <div data-widget="selector" data-path="/…" data-try="a | b | c" data-in="main"></div>: a page of the invented web, a selector, and what it finds. */
export function selector(host) {
  const PAGES = [[t("/kitaplar", "/books"), t("Kitap listesi", "List of books")], [t("/kitap/101-sisin-ardindaki-ada", "/book/101-the-island-behind-the-fog"), t("Bir kitabın sayfası", "The page of a book")], [`https://${H.weather}/`, t("Hava tablosu", "Weather table")]];
  const own = host.querySelector("pre")?.textContent, start = (host.dataset.try ?? "h3 a").split(" ;; "), out = h("div", { class: "tree" }), found = h("div", {}), say = h("p", { class: "say", role: "status" });
  let doc;
  const input = field({ label: t("Seçici", "Selector"), value: start[0], width: 34, onInput: () => draw() }), page = select({ label: t("Sayfa", "Page"), options: PAGES, value: host.dataset.path ?? PAGES[0][0], onChange: () => { load(); draw(); } });
  const load = () => { doc = parseHtml(own ?? get(page.value)); };
  const draw = () => {
    let hits;
    try { hits = query(doc, input.value); } catch (e) { if (!(e instanceof SelectorError)) throw e; say.className = "say no"; say.textContent = t("Bu seçici okunamıyor.", "This selector cannot be read."); show(found); return; }
    say.className = `say ${hits.length ? "ok" : "no"}`; say.textContent = hits.length ? t(`${hits.length} öğe`, `${hits.length} element${hits.length > 1 ? "s" : ""}`) : t("Hiçbir öğe uymuyor.", "No element matches.");
    show(found, h("ol", { class: "found" }, hits.slice(0, 12).map((n) => h("li", {}, h("code", {}, `<${n.tag}>`), " ", textOf(n).slice(0, 90) || h("span", { class: "muted" }, t("(metin yok)", "(no text)")), n.attrs.has("href") && h("small", { class: "muted" }, ` href="${attr(n, "href")}"`)))), hits.length > 12 && h("p", { class: "small muted" }, "…"));
    const root = own ? query(doc, "body")[0] : query(doc, "main")[0] ?? query(doc, "body")[0];
    show(out, treeView(root, new Set(hits.slice(0, 60))));
  };
  host.replaceChildren();
  tool(host, { title: t("Seçici tezgâhı", "Selector bench"), sub: t("Seçiciyi yazdıkça uyan öğeler ağaçta işaretlenir.", "As you type, the matching elements are marked in the tree."), controls: [own ? null : page.el, input.el].filter(Boolean), body: [start.length > 1 && h("div", { class: "btn-row" }, start.map((s) => button(s, () => { input.value = s; draw(); }, "small"))), say, h("div", { class: "two" }, found, out)] });
  load(); draw();
}
const SAMPLES = [
  [t("Fiyat", "Price"), "(\\d{1,3}(?:\\.\\d{3})*),(\\d{2}) TL", t("Sisin Ardındaki Ada 185,00 TL (eski: 240,00 TL)\nKervansaraylar 1.249,90 TL", "The Island Behind the Fog 185,00 TL (was: 240,00 TL)\nInns of the Silk Road 1.249,90 TL")],
  [t("Puan ve yorum", "Rating and reviews"), t("(?<puan>\\d,\\d) / 5 \\((?<sayi>\\d+) yorum\\)", "(?<rating>\\d,\\d) / 5 \\((?<count>\\d+) reviews\\)"), t("4,6 / 5 (212 yorum)", "4,6 / 5 (212 reviews)")],
  [t("Tarih", "Date"), "(\\d{2})\\.(\\d{2})\\.(\\d{4})", t("Güncelleme: 14.01.2025 09:30", "Updated: 14.01.2025 09:30")],
  [t("Açgözlü", "Greedy"), "<b>(.*)</b>", t("<b>bir</b> ve <b>iki</b>", "<b>one</b> and <b>two</b>")],
  [t("Tembel", "Lazy"), "<b>(.*?)</b>", t("<b>bir</b> ve <b>iki</b>", "<b>one</b> and <b>two</b>")],
  [t("Numara", "Number in a link"), t("/kitap/(\\d+)-([\\w-]+)", "/book/(\\d+)-([\\w-]+)"), t("/kitap/101-sisin-ardindaki-ada /kitap/102-kuzey-gari", "/book/101-the-island-behind-the-fog /book/102-north-station")],
];
export function regex(host) {
  const text = h("textarea", { class: "raw-in", rows: 3, spellcheck: "false", "aria-label": t("Metin", "Text") }), out = h("div", {}), pattern = field({ label: t("Düzenli ifade", "Regular expression"), value: "", width: 44, onInput: () => draw() });
  const draw = () => {
    let re; try { re = new RegExp(pattern.value, "gu"); } catch { show(out, h("p", { class: "say no" }, t("Bu ifade okunamıyor.", "This expression cannot be read."))); return; }
    const hits = pattern.value ? [...text.value.matchAll(re)].slice(0, 40) : [], bits = [];
    let at = 0;
    for (const m of hits) { bits.push(text.value.slice(at, m.index), h("mark", {}, m[0])); at = m.index + m[0].length; }
    bits.push(text.value.slice(at));
    const names = hits[0] ? Object.keys(hits[0].groups ?? {}) : [], n = hits[0]?.length ?? 1;
    show(out, h("pre", { class: "raw hits" }, bits), h("p", { class: `say ${hits.length ? "ok" : "no"}` }, hits.length ? t(`${hits.length} eşleşme`, `${hits.length} match${hits.length > 1 ? "es" : ""}`) : t("Eşleşme yok.", "No match.")),
      hits.length > 0 && h("table", { class: "simple" }, h("thead", {}, h("tr", {}, h("th", {}, "group()"), Array.from({ length: n - 1 }, (_, i) => h("th", {}, `group(${names[i] ? `"${names[i]}"` : i + 1})`)))), h("tbody", {}, hits.slice(0, 8).map((m) => h("tr", {}, [...m].map((x) => h("td", {}, h("code", {}, x ?? "null"))))))),
      h("p", { class: "small" }, t("Java metninde: ", "In a Java string: "), h("code", {}, `"${pattern.value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`)));
  };
  text.addEventListener("input", draw);
  const put = ([, p, s]) => { pattern.value = p; text.value = s; draw(); };
  tool(host, { title: t("Düzenli ifade tezgâhı", "Regular expression bench"), sub: t("Parantezler grup olur; tabloda her grubun yakaladığı parça görünür.", "Brackets make groups; the table shows the piece each group caught."), controls: [pattern.el], body: [h("div", { class: "btn-row" }, SAMPLES.map((x) => button(x[0], () => put(x), "small"))), text, out] });
  put(SAMPLES[Number(host.dataset.sample ?? 0)]);
}
