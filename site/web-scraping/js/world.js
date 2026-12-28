// The invented network the scrapers of the course talk to. createWorld(en) → { handle(request) → response, log }.
// Every site has its own rules (robots.txt), its own speed and its own habits; nothing here exists outside the page.
import { AUTHORS, BOOKS, CATEGORIES, PUBLISHERS, STATIONS } from "./world-data.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const LETTERS = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", â: "a" };
export const slug = (s) => s.toLocaleLowerCase("tr").replace(/[çğıöşüâ]/g, (c) => LETTERS[c]).replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const hash = (s) => { let x = 7; for (const c of s) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const group = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ".");
/** 1249.9 → 1.249,90 TL */
export const price = (x) => { const [a, b] = x.toFixed(2).split("."); return `${group(a)},${b} TL`; };
const HTML = "text/html; charset=utf-8", JSON_ = "application/json; charset=utf-8", PER = 8;
const MONTHS = [["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"], ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]];

/** The books of the shop with everything the pages show. */
export function catalogue(en = false) {
  return BOOKS.map(([tr, eng, a, c, year, pages, cost, old, stock, rating, reviews, month, day], i) => {
    const id = 101 + i, title = en ? eng : tr, author = AUTHORS[a][0], cat = CATEGORIES[c];
    return { id, title, slug: slug(title), author, authorSlug: slug(author), category: en ? cat[3] : cat[2], cat: en ? cat[1] : cat[0], year, pages, price: cost, old: old || null, stock, rating: rating ? rating / 10 : null, reviews, added: `2024-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`, isbn: `978-0-00-${String(100000 + id * 37)}-${id % 10}` };
  });
}
/** The addresses of the invented sites, in the language of the page. */
export function hosts(en = false) {
  const T = (a, b) => (en ? b : a);
  return { shop: T("kitaplik.example", "bookshelf.example"), weather: T("hava.example", "weather.example"), flaky: T("arizali.example", "flaky.example"), publishers: PUBLISHERS.map((p) => `${T(p[0], p[1])}.example`) };
}
export function robotsOf(host, en = false) {
  const T = (a, b) => (en ? b : a), H = hosts(en);
  if (host === H.shop) return ["User-agent: *", `Disallow: /${T("yonetim", "admin")}/`, `Disallow: /${T("cikis", "logout")}`, `Disallow: /${T("takvim", "calendar")}`, `Disallow: /${T("ara", "search")}?*${T("sirala", "sort")}=`, "Crawl-delay: 1", "", "User-agent: KotuBot".replace("KotuBot", T("OburBot", "GreedyBot")), "Disallow: /", "", `Sitemap: https://${H.shop}/sitemap.xml`].join("\n") + "\n";
  if (host === H.weather) return "User-agent: *\nDisallow:\n";
  if (host === H.flaky) return null;
  return `User-agent: *\nDisallow: /${T("taslak", "draft")}/\nAllow: /${T("taslak/duyuru", "draft/news")}\nCrawl-delay: 0.5\n`;
}

export function createWorld(en = false) {
  const T = (a, b) => (en ? b : a), H = hosts(en), books = catalogue(en), log = [], hits = new Map(), sessions = new Map(), tokens = new Set(), recent = new Map();
  const P = { books: T("kitaplar", "books"), book: T("kitap", "book"), cat: T("kategori", "category"), author: T("yazar", "author"), page: T("sayfa", "page"), search: T("ara", "search"), login: T("giris", "login"), account: T("hesap", "account"), best: T("cok-satanlar", "bestsellers"), about: T("hakkinda", "about"), calendar: T("takvim", "calendar"), admin: T("yonetim", "admin"), old: T("eski", "old"), logout: T("cikis", "logout"), list: T("istek-listesi", "wishlist"), stock: T("stok", "stock") };
  const day = (iso, style = 0) => { const [y, m, d] = iso.split("-").map(Number); return style ? `${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}.${y}` : `${d} ${MONTHS[en ? 1 : 0][m - 1]} ${y}`; };
  const ok = (body, type = HTML, headers = []) => ({ status: 200, headers: [["Content-Type", type], ...headers], body });
  const go = (to, headers = [], status = 302) => ({ status, headers: [["Location", to], ...headers], body: "" });
  const page = (title, main, head = "") => `<!DOCTYPE html>
<html lang="${T("tr", "en")}">
<head>
<meta charset="utf-8">
<title>${esc(title)} | ${T("Kitaplık", "Bookshelf")}</title>${head}
</head>
<body>
<header class="${T("ust", "top")}">
<a class="logo" href="/">${T("Kitaplık", "Bookshelf")}</a>
<nav><a href="/${P.books}">${T("Kitaplar", "Books")}</a> <a href="/${P.best}">${T("Çok satanlar", "Bestsellers")}</a> <a href="/${P.about}">${T("Hakkında", "About")}</a> <a href="/${P.login}">${T("Giriş", "Log in")}</a></nav>
</header>
<main>
${main}
</main>
<footer><p>© 2025 ${T("Kitaplık · uydurma bir dükkân", "Bookshelf · an invented shop")}</p></footer>
</body>
</html>
`;
  const missing = (what = T("Sayfa bulunamadı", "Page not found")) => ({ status: 404, headers: [["Content-Type", HTML]], body: page(what, `<h1>404</h1>\n<p>${what}.</p>`) });
  const C = { card: T("kitap", "book"), title: T("ad", "title"), author: T("yazar", "author"), price: T("fiyat", "price"), old: T("eski-fiyat", "old-price"), sale: T("indirim", "sale"), gone: T("tukendi", "sold-out"), rating: T("puan", "rating"), list: T("kitap-listesi", "book-list"), pages: T("sayfalar", "pages"), next: T("sonraki", "next"), prev: T("onceki", "previous"), info: T("bilgiler", "details"), added: T("eklenme", "added"), about: T("tanitim", "blurb") };
  const card = (b) => `<article class="${C.card}${b.old ? ` ${C.sale}` : ""}${b.stock ? "" : ` ${C.gone}`}" data-id="${b.id}">
<h3 class="${C.title}"><a href="/${P.book}/${b.id}-${b.slug}">${esc(b.title)}</a></h3>
<p class="${C.author}">${b.author}</p>
${b.stock ? `<p class="${C.price}">${b.old ? `<del class="${C.old}">${price(b.old)}</del> ` : ""}<span>${price(b.price)}</span></p>` : `<p class="${T("durum", "state")}">${T("Tükendi", "Sold out")}</p>`}
</article>`;
  const pager = (path, n, count) => (count < 2 ? "" : `\n<nav class="${C.pages}">\n${n > 1 ? `<a class="${C.prev}" href="${path}${n === 2 ? "" : `?${P.page}=${n - 1}`}">‹ ${T("Önceki", "Previous")}</a>\n` : ""}<span>${T("Sayfa", "Page")} ${n} / ${count}</span>\n${n < count ? `<a class="${C.next}" rel="next" href="${path}?${P.page}=${n + 1}">${T("Sonraki", "Next")} ›</a>\n` : ""}</nav>`);
  function listing(title, path, l, q, intro = "") {
    const n = Number(q.get(P.page) ?? 1), count = Math.max(1, Math.ceil(l.length / PER));
    if (!Number.isInteger(n) || n < 1) return { status: 400, headers: [["Content-Type", HTML]], body: page("400", `<h1>400</h1>\n<p>${T("Geçersiz sayfa numarası.", "Invalid page number.")}</p>`) };
    if (n > count) return missing();
    return ok(page(title, `<h1>${esc(title)}</h1>\n${intro}<p class="${T("sayi", "count")}">${T(`${l.length} kitap bulundu`, `${l.length} books found`)}</p>\n<div class="${C.list}">\n${l.slice((n - 1) * PER, n * PER).map(card).join("\n")}\n</div>${pager(path, n, count)}`));
  }
  function detail(b) {
    const rows = [[T("Yazar", "Author"), `<a href="/${P.author}/${b.authorSlug}">${b.author}</a>`], [T("Kategori", "Category"), `<a href="/${P.cat}/${b.cat}">${b.category}</a>`], [T("Yayın yılı", "Published"), b.year], [T("Sayfa sayısı", "Pages"), `${b.pages}&nbsp;${T("sayfa", "pages")}`], ["ISBN", b.isbn], [T("Eklenme", "Added"), `<time datetime="${b.added}">${day(b.added)}</time>`]];
    if (b.id % 7 === 0) rows.splice(3, 1);
    const near = books.filter((x) => x.cat === b.cat && x !== b).slice(0, 3), ld = { "@context": "https://schema.org", "@type": "Book", name: b.title, isbn: b.isbn, numberOfPages: b.pages, author: { "@type": "Person", name: b.author }, offers: { "@type": "Offer", price: b.price, priceCurrency: "TRY", availability: b.stock ? "InStock" : "OutOfStock" } };
    return ok(page(b.title, `<nav class="${T("yol", "crumbs")}"><a href="/">${T("Ana sayfa", "Home")}</a> › <a href="/${P.cat}/${b.cat}">${b.category}</a></nav>
<article class="${T("kitap-sayfasi", "book-page")}" id="${T("kitap", "book")}-${b.id}">
<h1>${esc(b.title)}</h1>
<p class="${C.price}">${b.old ? `<del class="${C.old}">${price(b.old)}</del> ` : ""}<span>${price(b.price)}</span></p>
<p class="${C.rating}">${b.rating ? `${b.rating.toFixed(1).replace(".", ",")} / 5 (${b.reviews} ${T("yorum", "reviews")})` : T("Henüz yorum yok", "No reviews yet")}</p>
<p class="${P.stock}">${b.stock ? (b.stock < 4 ? T(`Son ${b.stock} adet!`, `Only ${b.stock} left!`) : T(`Stokta ${b.stock} adet var`, `${b.stock} in stock`)) : T("Tükendi", "Sold out")}</p>
<dl class="${C.info}">
${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join("\n")}
</dl>
<section class="${T("benzer", "similar")}">
<h2>${T("Benzer kitaplar", "Similar books")}</h2>
<ul>
${near.map((x) => `<li><a href="/${P.book}/${x.id}-${x.slug}">${esc(x.title)}</a></li>`).join("\n")}
</ul>
</section>
</article>`, `\n<link rel="canonical" href="https://${H.shop}/${P.book}/${b.id}-${b.slug}">\n<script type="application/ld+json">${JSON.stringify(ld)}</script>`), HTML, [["ETag", `"k${b.id}-1"`], ["Last-Modified", "Mon, 06 Jan 2025 08:00:00 GMT"]]);
  }
  const api = (b) => ({ id: b.id, [T("ad", "title")]: b.title, [T("yazar", "author")]: b.author, [T("fiyat", "price")]: b.price, [T("stok", "stock")]: b.stock, [T("puan", "rating")]: b.rating });
  const best = [...books].filter((b) => b.reviews).sort((a, b) => b.reviews - a.reviews).slice(0, 10);
  const cookies = (r) => new Map((r.headers.get("cookie") ?? "").split(/;\s*/).filter(Boolean).map((c) => { const i = c.indexOf("="); return [c.slice(0, i), c.slice(i + 1)]; }));
  const form = (r) => new URLSearchParams(r.body ?? "");

  function shop(r, path, q) {
    // a session lasts half a minute
    const seg = path.split("/").filter(Boolean), open = sessions.get(cookies(r).get(T("oturum", "session"))), session = open && r.at - open.since < 30000 ? open : null; 
    if (path === "/") return ok(page(T("Ana sayfa", "Home"), `<h1>${T("Kitaplığa hoş geldiniz", "Welcome to the bookshelf")}</h1>
<section class="${T("kategoriler", "categories")}">
<h2>${T("Kategoriler", "Categories")}</h2>
<ul>
${CATEGORIES.map((c) => `<li><a href="/${P.cat}/${T(c[0], c[1])}">${T(c[2], c[3])}</a> <small>(${books.filter((b) => b.cat === T(c[0], c[1])).length})</small></li>`).join("\n")}
</ul>
</section>
<section class="${T("yeni", "new")}">
<h2>${T("Yeni gelenler", "New arrivals")}</h2>
<div class="${C.list}">
${[...books].sort((a, b) => (a.added < b.added ? 1 : -1)).slice(0, 4).map(card).join("\n")}
</div>
</section>
<p><a href="/${P.calendar}?${T("ay", "month")}=1">${T("Etkinlik takvimi", "Events calendar")}</a> · <a href="https://${H.publishers[0]}/">${T("Mavi Yayın", "Blue Press")}</a></p>`));
    if (path === "/sitemap.xml") return ok(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset>\n${books.map((b) => `<url><loc>https://${H.shop}/${P.book}/${b.id}-${b.slug}</loc><lastmod>${b.added}</lastmod></url>`).join("\n")}\n</urlset>\n`, "application/xml; charset=utf-8");
    if (path === `/${P.books}`) return listing(T("Bütün kitaplar", "All books"), path, books, q);
    if (seg[0] === P.cat && seg.length === 2) { const l = books.filter((b) => b.cat === seg[1]); return l.length ? listing(l[0].category, path, l, q) : missing(); }
    if (seg[0] === P.author && seg.length === 2) { const l = books.filter((b) => b.authorSlug === seg[1]); return l.length ? listing(l[0].author, path, l, q, `<p class="${T("sehir", "city")}">${AUTHORS.find((a) => a[0] === l[0].author)[1].replace("Izmir", T("İzmir", "Izmir"))}</p>\n`) : missing(); }
    if (seg[0] === P.book && seg.length === 2) { const b = books.find((x) => String(x.id) === seg[1].split("-")[0]); if (!b) return missing(T("Kitap bulunamadı", "Book not found")); if (seg[1] !== `${b.id}-${b.slug}`) return go(`/${P.book}/${b.id}-${b.slug}`, [], 301); if (r.headers.get("if-none-match") === `"k${b.id}-1"`) return { status: 304, headers: [["ETag", `"k${b.id}-1"`]], body: "" }; return detail(b); }
    if (seg[0] === P.old && seg.length === 2) return go(`/${P.book}/${seg[1]}`, [], 301);
    if (path === `/${P.about}`) return ok(page(T("Hakkında", "About"), `<h1>${T("Hakkında", "About")}</h1>\n<p>${T("Kitaplık, veri kazıma dersi için kurulmuş uydurma bir dükkândır.", "Bookshelf is an invented shop, set up for the web scraping course.")}</p>\n<h2>${T("Verilerimizi kullanmak", "Using our data")}</h2>\n<p>${T("Fiyatlarımızı kişisel ve eğitim amaçlı olarak, robots.txt kurallarına uyarak toplayabilirsiniz. Toplu kullanım için", "You may collect our prices for personal and educational use if you follow robots.txt. For bulk use please prefer")} <a href="/api/${P.books}">${T("API'mizi", "our API")}</a>${T(" yeğleyin.", ".")}</p>\n<p>${T("İletişim", "Contact")}: <a href="mailto:${T("bilgi", "info")}@${H.shop}">${T("bilgi", "info")}@${H.shop}</a></p>`));
    if (path === `/${P.search}`) {
      const word = (q.get("q") ?? "").trim(), cat = q.get(P.cat) ?? "", low = (s) => s.toLocaleLowerCase(T("tr", "en")), l = word || cat ? books.filter((b) => (low(b.title).includes(low(word)) || low(b.author).includes(low(word))) && (!cat || b.cat === cat)) : [];
      return ok(page(T("Arama", "Search"), `<h1>${T("Kitap ara", "Search for books")}</h1>
<form action="/${P.search}" method="get">
<input type="search" name="q" value="${esc(word)}">
<select name="${P.cat}"><option value="">${T("Bütün kategoriler", "All categories")}</option>${CATEGORIES.map((c) => `<option value="${T(c[0], c[1])}"${T(c[0], c[1]) === cat ? " selected" : ""}>${T(c[2], c[3])}</option>`).join("")}</select>
<button>${T("Ara", "Search")}</button>
</form>${word || cat ? `\n<p class="${T("sayi", "count")}">${T(`${l.length} kitap bulundu`, `${l.length} books found`)}</p>\n<div class="${C.list}">\n${l.map(card).join("\n")}\n</div>` : ""}`));
    }
    if (path === `/${P.login}`) {
      const again = (why = "") => { const token = (hash(`${log.length}${r.at}`) % 0xffffff).toString(16).padStart(6, "0"); tokens.add(token); return page(T("Giriş", "Log in"), `<h1>${T("Giriş", "Log in")}</h1>${why && `\n<p class="${T("hata", "error")}">${why}</p>`}
<form action="/${P.login}" method="post">
<input type="hidden" name="${T("belirtec", "token")}" value="${token}">
<label>${T("Kullanıcı", "User")} <input name="${T("kullanici", "user")}"></label>
<label>${T("Parola", "Password")} <input type="password" name="${T("parola", "password")}"></label>
<button>${T("Giriş yap", "Log in")}</button>
</form>
<p>${T("Deneme hesabı: <b>okur</b>, parola: <b>elma123</b>", "Trial account: <b>reader</b>, password: <b>apple123</b>")}</p>`); };
      if (r.method !== "POST") return ok(again());
      const f = form(r);
      if (!tokens.delete(f.get(T("belirtec", "token")))) return { status: 403, headers: [["Content-Type", HTML]], body: again(T("Form belirteci eksik ya da eski.", "The form token is missing or stale.")) };
      if (f.get(T("kullanici", "user")) !== T("okur", "reader") || f.get(T("parola", "password")) !== T("elma123", "apple123")) return { status: 401, headers: [["Content-Type", HTML]], body: again(T("Kullanıcı adı ya da parola yanlış.", "Wrong user name or password.")) };
      const id = `s${(hash(`x${r.at}${log.length}`) % 0xfffffff).toString(36)}`; sessions.set(id, { user: T("okur", "reader"), since: r.at });
      return go(`/${P.account}`, [["Set-Cookie", `${T("oturum", "session")}=${id}; Path=/; HttpOnly`]]);
    }
    if (path === `/${P.logout}`) { sessions.delete(cookies(r).get(T("oturum", "session"))); return go("/", [["Set-Cookie", `${T("oturum", "session")}=; Path=/; Max-Age=0`]]); }
    if (path === `/${P.account}`) return session ? ok(page(T("Hesabım", "My account"), `<h1>${T("Merhaba", "Hello")}, ${session.user}</h1>\n<h2>${T("İstek listem", "My wishlist")}</h2>\n<ul class="${P.list}">\n${[4, 12, 17].map((i) => `<li><a href="/${P.book}/${books[i].id}-${books[i].slug}">${esc(books[i].title)}</a> <span class="${C.price}">${price(books[i].price)}</span></li>`).join("\n")}\n</ul>\n<p><a href="/${P.logout}">${T("Çıkış", "Log out")}</a></p>`)) : go(`/${P.login}`);
    if (path === `/${P.best}`) return ok(page(T("Çok satanlar", "Bestsellers"), `<h1>${T("Çok satanlar", "Bestsellers")}</h1>\n<div id="${T("liste", "list")}">${T("Yükleniyor…", "Loading…")}</div>\n<script>\nfetch("/api/${P.best}").then(r => r.json()).then(d => {\n  document.getElementById("${T("liste", "list")}").innerHTML = d.${T("kitaplar", "books")}.map(k => "<p>" + k.${T("ad", "title")} + "</p>").join("");\n});\n</script>`));
    if (path === `/api/${P.best}`) return ok(JSON.stringify({ [T("hafta", "week")]: "2025-W02", [T("kitaplar", "books")]: best.map(api) }), JSON_);
    if (path === `/api/${P.books}`) { const n = Number(q.get(P.page) ?? 1), all = Math.ceil(books.length / 10); return n >= 1 && n <= all ? ok(JSON.stringify({ [P.page]: n, [T("toplamSayfa", "totalPages")]: all, [T("kitaplar", "books")]: books.slice((n - 1) * 10, n * 10).map(api) }), JSON_) : { status: 404, headers: [["Content-Type", JSON_]], body: JSON.stringify({ [T("hata", "error")]: T("sayfa yok", "no such page") }) }; }
    if (seg[0] === "api" && seg[1] === P.book) { const b = books.find((x) => String(x.id) === seg[2]); return b ? ok(JSON.stringify(api(b)), JSON_) : { status: 404, headers: [["Content-Type", JSON_]], body: JSON.stringify({ [T("hata", "error")]: T("kitap yok", "no such book") }) }; }
    if (path === `/${P.calendar}`) { const m = Number(q.get(T("ay", "month")) ?? 1); return ok(page(T("Etkinlik takvimi", "Events calendar"), `<h1>${T("Etkinlik takvimi", "Events calendar")}: ${MONTHS[en ? 1 : 0][(((m - 1) % 12) + 12) % 12]} ${2025 + Math.floor((m - 1) / 12)}</h1>\n<p>${T("Bu ay etkinlik yok.", "No events this month.")}</p>\n<p><a href="/${P.calendar}?${T("ay", "month")}=${m + 1}">${T("Sonraki ay", "Next month")}</a></p>`)); }
    if (seg[0] === P.admin) return { status: 403, headers: [["Content-Type", HTML]], body: page("403", `<h1>403</h1>\n<p>${T("Bu bölüm size kapalı.", "This part is closed to you.")}</p>`) };
    return missing();
  }
  const plain = (title, main) => `<!DOCTYPE html>\n<html lang="${T("tr", "en")}">\n<head><meta charset="utf-8"><title>${title}</title></head>\n<body>\n${main}\n</body>\n</html>\n`;
  function weather(path) {
    if (path !== "/" && path !== `/${T("olcumler", "readings")}`) return { status: 404, headers: [["Content-Type", HTML]], body: plain("404", "<h1>404</h1>") };
    const num = (x, d, u = "") => (x === null ? "–" : `${group(Math.abs(x).toFixed(d).split(".")[0])}${d ? `,${x.toFixed(d).split(".")[1]}` : ""}${u}`);
    return ok(plain(T("Son ölçümler", "Latest readings"), `<h1>${T("Son ölçümler", "Latest readings")}</h1>
<p class="${T("zaman", "time")}">${T("Güncelleme", "Updated")}: 14.01.2025 09:30</p>
<table class="${T("olcumler", "readings")}">
<caption>${T("Yedi istasyon", "Seven stations")}</caption>
<thead>
<tr><th>${T("İstasyon", "Station")}</th><th>${T("Yükseklik", "Height")}</th><th>${T("Sıcaklık", "Temperature")}</th><th>${T("Nem", "Humidity")}</th><th>${T("Rüzgâr", "Wind")}</th><th>${T("Yağış", "Rain")}</th></tr>
</thead>
<tbody>
${STATIONS.map(([n, hgt, temp, hum, wind, rain]) => `<tr><td>${n}</td><td>${num(hgt, 0, " m")}</td><td>${temp < 0 ? "−" : ""}${num(temp, 1, " °C")}</td><td>${hum === null ? "–" : `%${hum}`}</td><td>${num(wind, 0, " km/h")}</td><td>${rain === 0 ? T("yok", "none") : num(rain, 1, " mm")}</td></tr>`).join("\n")}
</tbody>
<tfoot>
<tr><td colspan="6">${T("– : ölçüm alınamadı", "– : no reading")}</td></tr>
</tfoot>
</table>`));
  }
  function flaky(r, path) {
    const n = (hits.get(path) ?? 0) + 1, say = (s, text, headers = []) => ({ status: s, headers: [["Content-Type", HTML], ...headers], body: plain(String(s), `<h1>${text}</h1>`) });
    hits.set(path, n);
    switch (path) {
      case "/": return say(200, T("Arızalı sunucuya hoş geldiniz", "Welcome to the flaky server"));
      case `/${T("nazli", "moody")}`: return n % 3 ? say(503, T("Şu an çok meşgulüm", "I am too busy right now")) : say(200, T("Üçüncüde açıldı", "Third time lucky"));
      case `/${T("yavas", "slow")}`: return { ...say(200, T("Sonunda geldi", "Here at last")), ms: 6000 };
      case `/${T("asili", "hanging")}`: return { fail: "timeout" };
      case `/${T("bozuk", "broken")}`: return say(500, T("İç hata", "Internal error"));
      case `/${T("tasindi", "moved")}`: return go(`/${T("yeni", "new")}`, [], 301);
      case `/${T("yeni", "new")}`: return say(200, T("Yeni adresim burası", "This is my new address"));
      case `/${T("silindi", "gone")}`: return say(410, T("Bu sayfa silindi", "This page was removed"));
      case `/${T("dongu", "loop")}`: return go(`/${T("dongu", "loop")}`);
      case `/${T("sinirli", "limited")}`: { const until = recent.get(path) ?? -Infinity; if (r.at < until) return say(429, T("Yavaşlayın", "Slow down"), [["Retry-After", String(Math.ceil((until - r.at) / 1000))]]); recent.set(path, r.at + 2000); return say(200, T("Buyurun", "Here you are")); }
      default: return say(404, T("Böyle bir sayfa yok", "No such page"));
    }
  }
  function publisher(k, path, q) {
    const p = PUBLISHERS[k], name = T(p[2], p[3]), l = books.filter((b, i) => i % 4 === k).flatMap((b) => [b, null]).filter(Boolean), n = Number(q.get(P.page) ?? 1), per = Math.ceil(l.length / p[4]);
    if (path === "/") return ok(plain(name, `<h1>${name}</h1>\n<p><a href="/${T("liste", "list")}">${T("Fiyat listesi", "Price list")}</a></p>`));
    if (path !== `/${T("liste", "list")}` || n < 1 || n > p[4]) return { status: 404, headers: [["Content-Type", HTML]], body: plain("404", "<h1>404</h1>") };
    return ok(plain(`${name} ${n}`, `<h1>${name}</h1>\n<ul class="${T("liste", "list")}">\n${l.slice((n - 1) * per, n * per).map((b) => `<li><b>${esc(b.title)}</b> <i>${price(Math.round(b.price * (0.9 + 0.05 * k)))}</i></li>`).join("\n")}\n</ul>${n < p[4] ? `\n<a rel="next" href="/${T("liste", "list")}?${P.page}=${n + 1}">${T("Sonraki", "Next")}</a>` : ""}`));
  }
  function handle(r) {
    const { hostname: host, pathname, searchParams: q } = r.url, path = decodeURIComponent(pathname).replace(/(.)\/$/, "$1"), k = H.publishers.indexOf(host);
    if (![H.shop, H.weather, H.flaky].includes(host) && k < 0) return null;
    const base = 80 + (hash(host + r.url.pathname + r.url.search) % 121);
    let a;
    const times = (recent.get(host) ?? []).filter((x) => x > r.at - 1000);
    if (host !== H.flaky) { recent.set(host, [...times, r.at]); }
    if (host !== H.flaky && times.length >= 10) a = { status: 429, headers: [["Content-Type", HTML], ["Retry-After", "5"]], body: plain("429", `<h1>${T("Çok fazla istek", "Too many requests")}</h1>`) };
    else if (path === "/robots.txt") { const text = robotsOf(host, en); a = text === null ? { status: 404, headers: [["Content-Type", "text/plain"]], body: "" } : ok(text, "text/plain; charset=utf-8"); } else a = host === H.shop ? shop(r, path, q) : host === H.weather ? weather(path) : host === H.flaky ? flaky(r, path) : publisher(k, path, q);
    if (!a.fail) { a.ms ??= k >= 0 ? PUBLISHERS[k][5] : base; if (r.method === "HEAD") a.body = ""; if (!["GET", "HEAD", "POST"].includes(r.method)) a = { status: 405, headers: [["Content-Type", HTML]], body: "", ms: base }; else if (r.method === "POST" && !(host === H.shop && path === `/${P.login}`)) a = { status: 405, headers: [["Content-Type", HTML], ["Allow", "GET, HEAD"]], body: plain("405", "<h1>405</h1>"), ms: base }; a.headers = [["Server", "deneme/1.0".replace("deneme", T("deneme", "trial"))], ...a.headers, ...(r.method === "HEAD" || !a.body ? [] : [["Content-Length", String(new TextEncoder().encode(a.body).length)]])]; }
    log.push({ at: r.at, host, path: pathname + r.url.search, agent: r.headers.get("user-agent") ?? "", status: a.status ?? 0 });
    return a;
  }
  return { handle, log, books };
}

/** robots.txt, read as RFC 9309 describes: the group of the agent (else *), and the longest matching rule wins. */
export function parseRobots(text) {
  const groups = [], maps = [];
  let g = null, open = false;
  for (const line of (text ?? "").split(/\r?\n/)) {
    const m = /^\s*([A-Za-z-]+)\s*:\s*(.*?)\s*(?:#.*)?$/.exec(line.replace(/^\s*#.*/, "")); if (!m) continue;
    const k = m[1].toLowerCase(), v = m[2];
    if (k === "user-agent") { if (!open) { g = { agents: [], rules: [], delay: null }; groups.push(g); open = true; } g.agents.push(v.toLowerCase()); continue; }
    if (k === "sitemap") { maps.push(v); continue; }
    open = false; if (!g) continue;
    if (k === "allow" || k === "disallow") g.rules.push({ allow: k === "allow", path: v }); else if (k === "crawl-delay") g.delay = Number(v);
  }
  return { groups, maps };
}
const matches = (rule, path) => rule !== "" && new RegExp(`^${rule.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$(?!$)/g, "\\$")}`).test(path);
export function robotsAllow(robots, agent, path) {
  const name = agent.toLowerCase().split(/[/\s]/)[0], own = robots.groups.filter((g) => g.agents.some((a) => a !== "*" && name.startsWith(a))), used = own.length ? own : robots.groups.filter((g) => g.agents.includes("*")), rules = used.flatMap((g) => g.rules).filter((r) => matches(r.path, path));
  const best = rules.reduce((a, b) => (!a || b.path.length > a.path.length || (b.path.length === a.path.length && b.allow) ? b : a), null);
  return { allowed: best ? best.allow : true, rule: best, delay: used.map((g) => g.delay).find((d) => d !== null) ?? null, group: used[0]?.agents.join(", ") ?? null };
}
