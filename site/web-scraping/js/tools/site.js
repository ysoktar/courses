// Looking at the invented web by hand: a small browser, raw messages, addresses, robots.txt.
import { h, t, tool, field, select, choice, button, show, fix, EN } from "../../../shared/js/ui.js";
import { isEl, parseHtml, select as query } from "../../../shared/java/html.js";
import { absUrl, parts, reason } from "../../../shared/java/web.js";
import { createWorld, hosts, parseRobots, robotsAllow, robotsOf } from "../world.js";
import { treeView } from "./page.js";

const H = hosts(EN), SHOP = `https://${H.shop}`;
export const paths = { books: t("/kitaplar", "/books"), book: t("/kitap/101-sisin-ardindaki-ada", "/book/101-the-island-behind-the-fog"), search: t("/ara", "/search"), login: t("/giris", "/login"), best: t("/cok-satanlar", "/bestsellers"), account: t("/hesap", "/account") };
const PLACES = [[`${SHOP}/`, t("Kitaplık", "Bookshelf")], [`${SHOP}${paths.books}`, t("Bütün kitaplar", "All books")], [`${SHOP}${paths.book}`, t("Bir kitap", "One book")], [`${SHOP}${paths.search}`, t("Arama", "Search")], [`${SHOP}${paths.login}`, t("Giriş", "Log in")], [`${SHOP}${paths.best}`, t("Çok satanlar", "Bestsellers")], [`${SHOP}/robots.txt`, "robots.txt"], [`https://${H.weather}/`, t("Hava ölçümleri", "Weather readings")], [`https://${H.flaky}/`, t("Arızalı sunucu", "Flaky server")], [`https://${H.publishers[0]}/${t("liste", "list")}`, t("Mavi Yayın", "Blue Press")]];

const KEEP = new Set("h1 h2 h3 h4 p div section article nav header footer main ul ol li dl dt dd a b i em strong small span del time table caption thead tbody tfoot tr th td form input select option button label br hr".split(" "));
/** A page as nodes of ours: only known elements and attributes, links and forms handed to go(). */
function render(n, go) {
  const kids = () => n.kids.flatMap((c) => (c.text !== undefined ? [c.text] : isEl(c) ? render(c, go) : []));
  if (n.tag === "script" || n.tag === "style" || n.tag === "head") return [];
  if (!KEEP.has(n.tag)) return kids();
  const a = Object.fromEntries([...n.attrs].filter(([k]) => ["class", "id", "type", "name", "value", "colspan", "placeholder", "selected", "disabled", "checked"].includes(k)));
  if (n.tag === "a") { const href = n.attrs.get("href") ?? ""; a.href = href; a.onclick = (e) => { e.preventDefault(); if (!href.startsWith("mailto:")) go(href); }; }
  if (n.tag === "form") a.onsubmit = (e) => { e.preventDefault(); const f = new URLSearchParams(new FormData(e.target)), post = (n.attrs.get("method") ?? "get").toLowerCase() === "post", to = n.attrs.get("action") ?? ""; if (post) go(to, "POST", f.toString()); else go(`${to}?${f}`); };
  return [h(n.tag, a, kids())];
}
/** A visitor with cookies: open(url, method, body) → { url, chain: [{ method, url, status, … }], answer } */
export function visitor(world = createWorld(EN)) {
  const jar = new Map();
  let at = 0;
  return {
    world, jar,
    open(url, method = "GET", body = null, headers = {}) {
      const chain = [];
      for (let hop = 0; hop < 12; hop++) {
        const u = new URL(url), own = jar.get(u.hostname) ?? jar.set(u.hostname, new Map()).get(u.hostname), head = new Map(Object.entries({ "user-agent": t("DenemeTarayicisi/1.0", "TrialBrowser/1.0"), ...headers }));
        if (own.size) head.set("cookie", [...own].map(([k, v]) => `${k}=${v}`).join("; "));
        if (body !== null) head.set("content-type", "application/x-www-form-urlencoded");
        at += 1500;
        const r = world.handle({ method, url: u, headers: head, body, at });
        chain.push({ method, url, headers: head, body, r });
        if (!r || r.fail) return { url, chain, answer: r };
        at += r.ms;
        for (const [k, v] of r.headers) if (k === "Set-Cookie") { const [kv] = v.split(";"), i = kv.indexOf("="); if (/max-age=0/i.test(v)) own.delete(kv.slice(0, i)); else own.set(kv.slice(0, i), kv.slice(i + 1)); }
        const to = r.status >= 300 && r.status < 400 && r.headers.find(([k]) => k === "Location")?.[1];
        if (!to) return { url, chain, answer: r };
        url = new URL(to, url).href; method = "GET"; body = null;
      }
      return { url, chain, answer: { status: 0, headers: [], body: "", loop: true } };
    },
  };
}
const line = (k, v) => h("div", {}, h("b", {}, k), v);
/** One exchange as text, the way it goes over the wire. */
export function exchangeView({ method, url, headers, body, r }) {
  const u = new URL(url), title = (k) => k.replace(/(^|-)([a-z])/g, (x, a, b) => a + b.toUpperCase());
  return h("div", { class: "wire" }, h("div", {}, h("p", { class: "small muted" }, t("İstek", "Request")), h("pre", { class: "raw" }, line(`${method} ${u.pathname}${u.search}`, " HTTP/1.1"), line("Host: ", u.hostname), [...headers].map(([k, v]) => line(`${title(k)}: `, v)), body !== null && h("div", { class: "body" }, `\n${body}`))),
    h("div", {}, h("p", { class: "small muted" }, t("Yanıt", "Response")), !r ? h("p", { class: "say no" }, t("Böyle bir alan adı yok.", "There is no such host.")) : r.fail ? h("p", { class: "say no" }, t("Yanıt gelmedi. Zaman aşımı koymayan program burada sonsuza dek bekler.", "No answer came. A program without a timeout waits here for ever.")) : h("pre", { class: "raw" }, line("HTTP/1.1 ", `${r.status} ${reason(r.status)}`), r.headers.map(([k, v]) => line(`${k}: `, v)), r.body && h("div", { class: "body" }, `\n${r.body.length > 1500 ? `${r.body.slice(0, 1500)}\n…` : r.body}`))));
}
/** <div data-widget="browse" data-path="/…" data-view="page|source|tree|wire"></div> */
export function browse(host) {
  const v = visitor(), { path = "/", view = "page", title } = host.dataset, start = path.startsWith("http") ? path : SHOP + path, out = h("div", { class: "bview" }), info = h("p", { class: "small", role: "status" });
  let now = null;
  const past = [];
  const address = field({ label: t("Adres", "Address"), value: start, width: 44 }), quick = select({ label: t("Git", "Go to"), options: [["", "…"], ...PLACES.map(([u, n]) => [u, n])], value: "", onChange: (u) => { if (u) go(u); quick.value = ""; } });
  const views = choice({ label: t("Görünüm", "View"), options: [["page", t("Sayfa", "Page")], ["source", t("Kaynak", "Source")], ["tree", t("Ağaç", "Tree")], ["wire", t("Mesajlar", "Messages")]], value: view, onChange: () => paint() });
  const back = button("←", () => { if (past.length > 1) { past.pop(); const u = past.pop(); go(u); } }, "small");
  back.setAttribute("aria-label", t("Geri", "Back"));
  const paint = () => {
    const { answer: a, chain } = now, type = a?.headers?.find(([k]) => k === "Content-Type")?.[1] ?? "";
    const steps = chain.slice(0, -1).map((c) => `${c.r.status} → `).join("");
    info.textContent = !a ? t("Böyle bir alan adı yok.", "There is no such host.") : a.fail ? t("Yanıt gelmedi.", "No answer came.") : a.loop ? t("Sonsuz yönlendirme: tarayıcı vazgeçti.", "Endless redirect: the browser gave up.") : `${steps}${a.status} ${reason(a.status)} · ${type.split(";")[0]} · ${fix(a.ms / 1000, 2)} s`;
    if (!a || a.fail || a.loop) { show(out); return; }
    if (views.value === "wire") { show(out, chain.map(exchangeView)); return; }
    const text = a.body, html = type.startsWith("text/html");
    if (views.value === "source" || !html) { show(out, h("pre", { class: "raw src", tabindex: "0" }, !html && type.includes("json") ? JSON.stringify(JSON.parse(text), null, 2) : text)); return; }
    const doc = parseHtml(text);
    if (views.value === "tree") { show(out, treeView(doc.kids[0])); return; }
    show(out, h("div", { class: "bpage" }, render(query(doc, "body")[0], (u, m, b) => go(absUrl(now.url, u), m, b))));
    // the only script of the invented web fills the list of best sellers from the API, as a browser would
    const box = out.querySelector(`#${t("liste", "list")}`);
    if (box && text.includes("fetch(")) { const wait = button(t("Betiği çalıştır (tarayıcı bunu kendisi yapar)", "Run the script (a browser does this by itself)"), () => { const r = v.open(`${SHOP}/api${paths.best}`); box.replaceChildren(...JSON.parse(r.answer.body)[t("kitaplar", "books")].map((k) => h("p", {}, k[t("ad", "title")]))); wait.remove(); }, "small"); out.prepend(wait); }
  };
  const go = (u, m, b) => { if (!/^https?:\/\//.test(u)) u = `https://${u}`; try { new URL(u); } catch { info.textContent = t("Geçersiz adres.", "Not a valid address."); return; } now = v.open(u, m, b); past.push(now.url); address.value = now.url; paint(); };
  address.input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(address.value.trim()); });
  tool(host, { title: title ?? t("Deneme ağının tarayıcısı", "A browser for the practice web"), sub: t("Bağlantılara tıklayın, adres yazın. Bütün siteler uydurma ve bu sayfanın içinde.", "Click links or type an address. Every site is invented and lives inside this page."), controls: [back, address.el, quick.el, views.el], body: [info, out] });
  go(start);
}

/** Building a request and seeing both messages. */
export function wire(host) {
  const v = visitor(), out = h("div", {}), url = select({ label: t("Adres", "Address"), options: [[`${SHOP}${paths.book}`, paths.book], [`${SHOP}${paths.books}?${t("sayfa", "page")}=2`, `${paths.books}?${t("sayfa", "page")}=2`], [`${SHOP}/${t("yok", "nothing")}`, `/${t("yok", "nothing")}`], [`${SHOP}/${t("eski", "old")}/105`, `/${t("eski", "old")}/105`], [`${SHOP}/api/${t("kitap", "book")}/101`, `/api/${t("kitap", "book")}/101`], [`https://${H.flaky}/${t("bozuk", "broken")}`, `${H.flaky}/${t("bozuk", "broken")}`]], value: `${SHOP}${paths.book}`, onChange: () => draw() });
  const method = choice({ label: t("Yöntem", "Method"), options: [["GET", "GET"], ["HEAD", "HEAD"], ["POST", "POST"]], value: "GET", onChange: () => draw() }), etag = h("input", { type: "checkbox", onchange: () => draw() });
  const draw = () => { const isBook = url.value.endsWith(paths.book), r = v.open(url.value, method.value, method.value === "POST" ? "a=1&b=2" : null, { "user-agent": t("DersBot/1.0 (ogrenci@ornek.example)", "CourseBot/1.0 (student@sample.example)"), accept: "text/html", ...(etag.checked && isBook ? { "if-none-match": '"k101-1"' } : {}) }); show(out, r.chain.map(exchangeView)); };
  tool(host, { title: t("İstek ve yanıt, tel üstündeki hâliyle", "Request and response as they go over the wire"), sub: t("Adresi ve yöntemi değiştirin; durum koduna, başlıklara ve gövdeye bakın.", "Change the address and the method; look at the status, the headers and the body."), controls: [url.el, method.el, h("label", { class: "ctl check" }, etag, h("span", {}, "If-None-Match"))], body: [out] });
  draw();
}

/** The parts of an address, and how a link on a page becomes a full address. */
export function address(host) {
  const out = h("div", {}), base = field({ label: t("Sayfanın adresi", "Address of the page"), value: host.dataset.base ?? `${SHOP}/${t("kategori/roman", "category/novel")}?${t("sayfa", "page")}=2`, width: 44, onInput: () => draw() }), rel = field({ label: "href", value: host.dataset.href ?? `../${t("kitap", "book")}/101?${t("kaynak", "from")}=${t("liste", "list")}#${t("yorumlar", "reviews")}`, width: 34, onInput: () => draw() });
  const NAMES = [t("şema", "scheme"), null, t("alan adı", "host"), t("kapı", "port"), t("yol", "path"), t("sorgu", "query"), t("parça", "fragment")];
  const draw = () => {
    let full; try { full = absUrl(base.value.trim(), rel.value.trim()); } catch { full = ""; }
    const p = parts(full), marks = [[p[0], "://", 0], [p[2], "", 2], [p[3], "", 3, ":"], [p[4], "", 4], [p[5], "", 5, "?"], [p[6], "", 6, "#"]].filter(([x]) => x !== null && x !== undefined && x !== "");
    show(out, h("p", { class: "urlbar" }, marks.map(([x, after, k, before = ""]) => h("span", { class: `u${k}` }, h("code", {}, `${before}${x}${after}`), h("small", {}, NAMES[k])))),
      p[5] && h("table", { class: "simple" }, h("thead", {}, h("tr", {}, h("th", {}, t("parametre", "parameter")), h("th", {}, t("değer", "value")))), h("tbody", {}, [...new URLSearchParams(p[5])].map(([k, v]) => h("tr", {}, h("td", {}, h("code", {}, k)), h("td", {}, h("code", {}, v)))))),
      h("p", { class: "small" }, t("Parça (#…) sunucuya gönderilmez: aynı sayfanın bir yerini gösterir.", "The fragment (#…) is never sent to the server: it points to a place in the same page.")));
  };
  const tries = [t("/kitaplar", "/books"), t("?sayfa=3", "?page=3"), t("//hava.example/", "//weather.example/"), t("102-kuzey-gari", "102-north-station"), t("https://nar.example/liste", "https://pomegranate.example/list"), "#", "../../"];
  tool(host, { title: t("Bağlantıdan tam adrese", "From a link to a full address"), sub: t("Sayfadaki bağlantı çoğu kez görelidir; tam adres, sayfanın adresine göre bulunur.", "A link on a page is usually relative; the full address is found from the address of the page."), controls: [base.el, rel.el], body: [h("div", { class: "btn-row" }, tries.map((x) => button(x, () => { rel.value = x; draw(); }, "small"))), out] });
  draw();
}

/** robots.txt with the verdict for a list of paths. */
export function robots(host) {
  const area = h("textarea", { class: "raw-in", rows: 12, spellcheck: "false", "aria-label": "robots.txt" }, robotsOf(H.shop, EN)), agent = field({ label: "User-agent", value: t("DersBot", "CourseBot"), width: 14, onInput: () => draw() }), out = h("div", {});
  const list = ["/", paths.books, paths.book, `/${t("cikis", "logout")}`, `${paths.search}?q=${t("ada", "island")}`, `${paths.search}?q=${t("ada", "island")}&${t("sirala", "sort")}=${t("fiyat", "price")}`, `/${t("takvim", "calendar")}?${t("ay", "month")}=5`, `/${t("yonetim", "admin")}/${t("rapor", "report")}`], extra = field({ label: t("Başka bir yol", "Another path"), value: "", width: 26, onInput: () => draw() });
  const draw = () => {
    const r = parseRobots(area.value), all = extra.value.startsWith("/") ? [...list, extra.value] : list, first = robotsAllow(r, agent.value || "*", "/");
    show(out, h("p", { class: "small" }, first.group ? [t("Geçerli bölüm: ", "Group that applies: "), h("code", {}, `User-agent: ${first.group}`), first.delay !== null && t(` · istekler arasında ${first.delay} s`, ` · ${first.delay} s between requests`)] : t("Bu ada uyan bölüm yok: her yol açık.", "No group fits this name: every path is open.")),
      h("table", { class: "simple rb" }, h("thead", {}, h("tr", {}, h("th", {}, t("yol", "path")), h("th", {}, t("karar", "verdict")), h("th", {}, t("kazanan kural", "winning rule")))), h("tbody", {}, all.map((p) => { const a = robotsAllow(r, agent.value || "*", p); return h("tr", {}, h("td", {}, h("code", {}, p)), h("td", { class: a.allowed ? "yes" : "nope" }, a.allowed ? t("✓ açık", "✓ open") : t("✗ kapalı", "✗ closed")), h("td", {}, a.rule ? h("code", {}, `${a.rule.allow ? "Allow" : "Disallow"}: ${a.rule.path}`) : h("span", { class: "muted" }, t("yok", "none")))); }))));
  };
  area.addEventListener("input", draw);
  tool(host, { title: t("robots.txt denetçisi", "A robots.txt checker"), sub: t("Dosyayı ve gezginin adını değiştirin. En uzun uyan kural kazanır; uzunluk eşitse Allow.", "Change the file and the crawler's name. The longest matching rule wins; on a tie, Allow."), controls: [agent.el, extra.el], body: [h("div", { class: "two" }, h("div", {}, area, h("div", { class: "btn-row" }, button(t("İlk hâli", "Reset"), () => { area.value = robotsOf(H.shop, EN); draw(); }, "small"), button(t("Yayınevi", "Publisher"), () => { area.value = robotsOf(H.publishers[0], EN); draw(); }, "small"), button(t("Boş dosya", "Empty file"), () => { area.value = ""; draw(); }, "small"))), out)] });
  draw();
}
