// Crawling a small site step by step; many clients retrying at once; workers sharing the pages of several sites.
import { h, t, tool, select, choice, slider, show, stats, fix } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { SITE, crawlSteps, herd, normal, schedule } from "../lib/plans.js";

const s = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), check = (label, on, fn) => { const input = h("input", { type: "checkbox", checked: on, onchange: () => fn() }); return { el: h("label", { class: "ctl check" }, input, h("span", {}, label)), get value() { return input.checked; } }; };
const WHY = { seen: t("görüldü", "seen"), robots: t("robots.txt yasak", "robots.txt forbids"), depth: t("çok derin", "too deep") };
export function crawl(host) {
  const d = host.dataset, order = choice({ label: t("Sıradaki sayfa", "Next page"), options: [["queue", t("kuyruk (en eski)", "queue (oldest)")], ["stack", t("yığın (en yeni)", "stack (newest)")]], value: d.order ?? "queue", onChange: () => load() });
  const seen = check(t("görülenleri tut", "remember seen pages"), d.seen !== "off", () => load()), tidy = check(t("adresi tekleştir", "normalise addresses"), d.tidy !== "off", () => load()), trap = check(t("takvime gir", "enter the calendar"), d.trap === "on", () => load());
  const depth = select({ label: t("En çok derinlik", "Depth limit"), options: [["9", t("yok", "none")], ["1", "1"], ["2", "2"], ["3", "3"]], value: d.depth ?? "9", onChange: () => load() });
  const X = (c) => 46 + c * 88, Y = (r) => 26 + r * 50, svg = s("svg", { viewBox: "0 0 620 260", class: "site-map", role: "img", "aria-label": t("Küçük bir sitenin sayfaları ve bağlantıları", "Pages and links of a small site") }), lines = s("g", { class: "ed" }), dots = s("g", {}), text = h("div", { class: "crawl-text" });
  let run;
  const draw = (i) => {
    const st = run.steps[i], drawn = Object.keys(SITE).filter((p) => trap.value || !p.startsWith("/k") || p === "/k?ay=1"), waiting = new Set(st.queue.map(normal));
    lines.replaceChildren(...drawn.flatMap((p) => SITE[p][2].map(normal).filter((q) => drawn.includes(q) && q !== p && SITE[q][0] >= SITE[p][0]).map((q) => s("line", { x1: X(SITE[p][0]), y1: Y(SITE[p][1]), x2: X(SITE[q][0]), y2: Y(SITE[q][1]) }))));
    dots.replaceChildren(...drawn.map((p) => { const [c, r] = SITE[p], n = st.visits.get(p) ?? 0, cls = p === st.page ? "now" : n > 1 ? "twice" : n ? "done" : waiting.has(p) ? "wait" : ""; const label = p.replace("/k?ay=", t("takvim ", "calendar ")), w = Math.max(34, label.length * 7.4 + 14); return s("g", { class: `pg ${cls}`, transform: `translate(${X(c)} ${Y(r)})` }, s("rect", { x: -w / 2, y: -13, width: w, height: 26, rx: 7 }), s("text", { y: 4.5, "text-anchor": "middle" }, label), n > 1 && s("text", { x: w / 2 - 2, y: -15, class: "n", "text-anchor": "middle" }, `×${n}`)); }));
    const total = [...st.visits.values()].reduce((a, b) => a + b, 0), last = i === run.steps.length - 1;
    show(text, h("p", {}, h("b", {}, t(`${i + 1}. istek: `, `Request ${i + 1}: `)), h("code", {}, st.raw), t(` (derinlik ${st.depth})`, ` (depth ${st.depth})`)),
      h("p", {}, t("Eklendi: ", "Added: "), st.added.length ? st.added.map((x) => [h("code", {}, x), " "]) : "–", st.dropped.length > 0 && [t(" · Atlandı: ", " · Skipped: "), st.dropped.map(([x, w]) => [h("code", {}, x), ` ${WHY[w]}; `])]),
      h("p", {}, order.value === "queue" ? t("Kuyruk: ", "Queue: ") : t("Yığın: ", "Stack: "), st.queue.length ? st.queue.map((x) => [h("code", {}, x), " "]) : t("boş", "empty")),
      last && h("p", { class: `say ${run.end === "empty" && total === st.visits.size ? "ok" : "no"}` }, run.end === "empty" ? t(`Bitti: ${total} istekte ${st.visits.size} ayrı sayfa.`, `Finished: ${st.visits.size} different pages in ${total} requests.`) : t(`${total} istekte durduruldu; kuyruk hâlâ dolu. Yalnızca ${st.visits.size} ayrı sayfa görüldü.`, `Stopped after ${total} requests with the queue still full. Only ${st.visits.size} different pages were seen.`)));
  };
  const st = stepper(draw, { speed: 1000 });
  const load = () => { run = crawlSteps({ order: order.value, seen: seen.value, tidy: tidy.value, trap: trap.value, depth: Number(depth.value) }); st.load(run.steps.length); };
  svg.append(lines, dots);
  tool(host, { title: d.title ?? t("Bir gezginin adımları", "The steps of a crawler"), sub: t("Koyu: şu an indirilen; dolu: bitti; çerçeveli: sırada; kırmızı: birden çok kez indirildi.", "Dark: being fetched; filled: done; outlined: waiting; red: fetched more than once."), controls: [order.el, depth.el, seen.el, tidy.el, trap.el], body: [st.el, h("div", { class: "scroll-x" }, svg), text] });
  load();
}

const bars = (load, good, down) => { const top = Math.max(10, ...load), W = 640, H = 210, bw = 580 / load.length, y = (v) => 180 - (150 * v) / top; return s("svg", { viewBox: `0 0 ${W} ${H}`, class: "herd", role: "img", "aria-label": t("Saniyede gelen istek sayısı", "Requests arriving each second") },
  s("rect", { x: 40, y: 26, width: down * bw, height: 154, class: "down" }), down > 2 && s("text", { x: 40 + (down * bw) / 2, y: 20, "text-anchor": "middle", class: "nt" }, t("sunucu meşgul", "server busy")),
  [0, 0.5, 1].map((q) => [s("line", { x1: 40, x2: 620, y1: y(top * q), y2: y(top * q), class: "gr" }), s("text", { x: 34, y: y(top * q) + 4, "text-anchor": "end", class: "nt" }, String(Math.round(top * q)))]),
  load.map((v, i) => v > 0 && s("g", {}, s("title", {}, t(`${i}. saniye: ${v} istek, ${good[i]} yanıt`, `second ${i}: ${v} requests, ${good[i]} answered`)), s("rect", { x: 41 + i * bw, y: y(v), width: bw - 2, height: 180 - y(v), class: "ld" }), good[i] > 0 && s("rect", { x: 41 + i * bw, y: y(good[i]), width: bw - 2, height: 180 - y(good[i]), class: "gd" }))),
  [0, 10, 20, 30, 40].map((v) => s("text", { x: 40 + v * bw, y: 198, "text-anchor": "middle", class: "nt" }, `${v} s`))); };
export function retry(host) {
  const out = h("div", {}), plan = choice({ label: t("Bekleme", "Wait"), options: [["now", t("hemen", "at once")], ["fixed", t("hep 1 s", "always 1 s")], ["exp", t("üstel 1, 2, 4…", "exponential 1, 2, 4…")]], value: "now", onChange: () => draw() }), jitter = check(t("rastgele sapma", "random jitter"), false, () => draw());
  const tries = slider({ label: t("En çok deneme", "Most tries"), min: 1, max: 10, step: 1, value: 6, format: (v) => String(v), onInput: () => draw() }), down = slider({ label: t("Sunucunun meşgul kaldığı süre", "Time the server is busy"), min: 0, max: 20, step: 1, value: 6, format: (v) => `${v} s`, onInput: () => draw() });
  const draw = () => { const r = herd({ plan: plan.value, jitter: jitter.value, tries: tries.value, down: down.value }); show(out, stats([[t("Yanıt alan", "Answered"), `${r.done} / 40`, null, r.done === 40], [t("Vazgeçen", "Gave up"), String(r.gave)], [t("Gönderilen istek", "Requests sent"), String(r.sent)], [t("En kalabalık saniye", "Busiest second after the first"), String(Math.max(...r.load.slice(1)))]]), bars(r.load, r.good, down.value), h("p", { class: "small" }, h("i", { class: "swatch ld" }), t(" gelen istek ", " arriving requests "), h("i", { class: "swatch gd" }), t(" yanıtlanan (sunucu saniyede en çok 10 istek kaldırıyor)", " answered (the server can take 10 requests a second)"))); };
  tool(host, { title: t("Kırk istemci aynı anda hata aldı", "Forty clients got an error at the same moment"), sub: t("Hepsi aynı kuralla yeniden deniyor. Hangi kural sunucuya toparlanma fırsatı veriyor?", "They all retry by the same rule. Which rule lets the server recover?"), controls: [plan.el, jitter.el, tries.el, down.el], body: [out] });
  draw();
}
export function pool(host) {
  const out = h("div", {}), workers = slider({ label: t("İş parçacığı", "Threads"), min: 1, max: 12, step: 1, value: 1, format: (v) => String(v), onInput: () => draw() }), hosts = slider({ label: t("Site", "Sites"), min: 1, max: 4, step: 1, value: 4, format: (v) => String(v), onInput: () => draw() }), polite = check(t("site başına 1 s ara ver", "1 s apart on each site"), true, () => draw());
  const draw = () => {
    const pages = 16 / hosts.value, r = schedule({ workers: workers.value, hosts: hosts.value, pages: Math.round(pages), polite: polite.value }), W = 640, rows = workers.value, H = 34 + rows * 22, x = (v) => 34 + (592 * v) / r.total;
    show(out, stats([[t("Süre", "Time"), `${fix(r.total / 1000, 1)} s`, null, true], [t("Sayfa", "Pages"), String(r.list.length)], [t("Aynı siteye iki istek arası", "Gap on one site"), `${fix(r.gap / 1000, 1)} s`, r.gap < 999 ? t("çok sık", "too fast") : t("uygun", "fine")]]),
      s("svg", { viewBox: `0 0 ${W} ${H}`, class: "gantt", role: "img", "aria-label": t("Hangi iş parçacığı ne zaman hangi siteden indiriyor", "Which thread fetches from which site and when") }, Array.from({ length: rows }, (_, i) => [s("rect", { x: 34, y: 4 + i * 22, width: 592, height: 18, class: "lane" }), s("text", { x: 26, y: 17 + i * 22, "text-anchor": "end", class: "nt" }, String(i + 1))]),
        r.list.map((j) => s("g", { class: `h${j.host}` }, s("title", {}, t(`site ${"ABCD"[j.host]}, sayfa ${j.page + 1}`, `site ${"ABCD"[j.host]}, page ${j.page + 1}`)), s("rect", { x: x(j.from), y: 5 + j.worker * 22, width: Math.max(2, x(j.to) - x(j.from) - 1), height: 16, rx: 3 }), x(j.to) - x(j.from) > 13 && s("text", { x: (x(j.from) + x(j.to)) / 2, y: 17 + j.worker * 22, "text-anchor": "middle" }, "ABCD"[j.host]))),
        [0, 0.25, 0.5, 0.75, 1].map((q) => s("text", { x: 34 + 592 * q, y: H - 8, "text-anchor": q === 1 ? "end" : q ? "middle" : "start", class: "nt" }, `${fix((r.total * q) / 1000, 1)} s`))));
  };
  tool(host, { title: t("On altı sayfa, birkaç site, birkaç iş parçacığı", "Sixteen pages, a few sites, a few threads"), sub: t("Her satır bir iş parçacığı, her kutu bir istek; harf siteyi gösterir. Hangi noktadan sonra yeni iş parçacığı bir işe yaramıyor?", "Each row is a thread, each box a request; the letter is the site. From which point on does another thread not help?"), controls: [workers.el, hosts.el, polite.el], body: [out] });
  draw();
}
