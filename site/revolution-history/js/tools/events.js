// Tools that read the list of events: a timeline, putting events in order, and cards that come back until they are known.
import { EN, h, t, tool, select, button, show } from "../../../shared/js/ui.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { some } from "../../../shared/js/questions.js";
import { store } from "../../../shared/js/store.js";
import { byId, CATS, EVENTS, inOrder, inWords, sorted, year } from "../lib/events.js";

const name = (e) => t(e.tr, e.en), more = (e) => t(e.more, e.more_en), when = (e) => inWords(e.date, EN), link = (e) => `${e.page}${EN ? ".en" : ""}.html`;
const PERIODS = [["1920–1925", 1920, 1925], ["1926–1931", 1926, 1931], ["1932–1938", 1932, 1938], ["1939–1949", 1939, 1949], ["1950–1960", 1950, 1960]];
/** data-pages="a b": the events of these topics; without it all events */
const scope = (host) => { const p = host.dataset.pages?.split(" "); return p ? EVENTS.filter((e) => p.includes(e.page)) : EVENTS; };
const dot = (e) => h("i", { class: `ev-dot c-${e.cat}`, "aria-hidden": "true" }), kind = (e) => t(...CATS[e.cat]);

/** All events, or those of some topics, year by year. The dates can be hidden and opened one by one. */
export function timeline(host) {
  const all = scope(host), here = new Set(all.map((e) => e.cat)), whole = !host.dataset.pages, on = new Set(here), out = h("ol", { class: "tl" }), count = h("p", { class: "small muted", role: "status" });
  let hidden = false, period = "all";
  const paint = () => {
    const [, a, b] = PERIODS.find(([n]) => n === period) ?? [0, 0, 9999], list = all.filter((e) => on.has(e.cat) && year(e) >= a && year(e) <= b);
    let last = 0;
    show(out, list.map((e) => {
      const first = year(e) !== last; last = year(e);
      const date = hidden ? h("button", { type: "button", class: "tl-date hide", "aria-label": t("Tarihi göster", "Show the date"), onclick: (x) => x.currentTarget.replaceWith(h("span", { class: "tl-date" }, when(e))) }, "?") : h("span", { class: "tl-date" }, when(e));
      return h("li", { class: first && !hidden ? "first" : "" }, h("span", { class: "tl-year", "aria-hidden": "true" }, first && !hidden ? year(e) : ""), dot(e), h("div", {}, date, " ", h("b", {}, whole ? h("a", { href: link(e) }, name(e)) : name(e)), h("span", { class: "tl-more" }, more(e))));
    }));
    count.textContent = t(`${list.length} olay`, `${list.length} events`);
  };
  const cats = here.size > 1 && h("div", { class: "tl-cats", role: "group", "aria-label": t("Alanlar", "Fields") }, Object.keys(CATS).filter((c) => here.has(c)).map((c) => h("button", { type: "button", "aria-pressed": "true", onclick: (x) => { if (on.has(c)) on.delete(c); else on.add(c); x.currentTarget.setAttribute("aria-pressed", String(on.has(c))); paint(); } }, h("i", { class: `ev-dot c-${c}`, "aria-hidden": "true" }), t(...CATS[c]))));
  const hide = button(t("Tarihleri gizle", "Hide the dates"), () => { hidden = !hidden; hide.textContent = hidden ? t("Tarihleri göster", "Show the dates") : t("Tarihleri gizle", "Hide the dates"); paint(); });
  const when0 = whole && select({ label: t("Dönem", "Period"), options: [["all", t("hepsi", "all")], ...PERIODS.map(([n]) => [n, n])], value: "all", onChange: (v) => { period = v; paint(); } });
  tool(host, { title: whole ? t("Zaman çizelgesi", "Timeline") : t("Bu konunun olayları", "The events of this topic"), sub: t("Tarihleri gizleyin, aklınızdan söyleyin, sonra soru işaretine basıp bakın.", "Hide the dates, say them from memory, then press the question mark to check."), controls: [when0 && when0.el, hide].filter(Boolean), body: [cats, out, whole && count].filter(Boolean) });
  paint();
}

/** Five events to put in order. */
export function order(host) {
  const pool = scope(host), r = randomFrom(), out = h("ol", { class: "ord" }), say = h("p", { class: "say", role: "status" }), n = Math.min(5, pool.length);
  let ids, done, focus = null;
  const deal = () => { do { ids = []; for (const e of some(r, pool, pool.length)) if (ids.length < n && !ids.some((i) => byId.get(i).date === e.date)) ids.push(e.id); } while (ids.length > 2 && inOrder(ids).every(Boolean)); done = false; say.textContent = ""; paint(); };
  const move = (i, k) => { [ids[i], ids[i + k]] = [ids[i + k], ids[i]]; say.textContent = ""; focus = [ids[i + k], k]; paint(); };
  const paint = () => {
    const right = sorted(ids.map((i) => byId.get(i))).map((e) => e.id);
    show(out, ids.map((id, i) => { const e = byId.get(id), step = (k, mark, label) => { const b = h("button", { type: "button", class: "btn", disabled: !ids[i + k] || done, "aria-label": `${name(e)}: ${label}`, onclick: () => move(i, k) }, mark); if (focus?.[0] === id && focus[1] === k) queueMicrotask(() => (b.disabled ? b.parentNode.querySelector("button:not(:disabled)") : b)?.focus()); return b; };
      return h("li", { class: done ? (right[i] === id ? "ok" : "no") : "" }, h("span", { class: "ord-text" }, name(e), done && h("span", { class: "tl-more" }, `${when(e)}. ${more(e)}`)), !done && h("span", { class: "ord-btn" }, step(-1, "↑", t("yukarı", "up")), step(1, "↓", t("aşağı", "down")))); }));
    focus = null;
  };
  const check = () => { const right = sorted(ids.map((i) => byId.get(i))).map((e) => e.id), good = ids.filter((id, i) => right[i] === id).length; done = true; if (good < n) ids = right.map((x) => x); say.className = `say ${good === n ? "ok" : "no"}`; say.textContent = good === n ? t("✓ Sıra doğru.", "✓ The order is right.") : t(`✗ ${good} olay yerindeydi. Doğru sıra yukarıda; tarihler arasındaki neden-sonuç bağını arayın.`, `✗ ${good} events were in place. The right order is above; look for how one leads to the next.`); paint(); };
  tool(host, { title: t("Sıraya koyun", "Put them in order"), sub: t("En eski olay en üste. Oklarla taşıyın.", "The oldest event goes to the top. Move them with the arrows."), body: [out, h("div", { class: "acts" }, button(t("Denetle", "Check"), () => !done && check(), "primary"), button(t("Yeni olaylar", "New events"), deal)), say] });
  deal();
}

/** Cards in five boxes (Leitner): a known card moves up a box and comes back later, a forgotten one goes back to the first. */
export function cards(host) {
  const KEY = "rh-cards", WAIT = [0, 1, 3, 7, 21], DAY = 864e5, boxes = store.get(KEY, {}), out = h("div", { class: "tool-body" }), bar = h("p", { class: "small muted", role: "status" });
  let last;
  const due = () => EVENTS.filter((e) => { const b = boxes[e.id]; return !b || b[1] <= Date.now(); }), box = (e) => boxes[e.id]?.[0] ?? 0;
  const paint = () => {
    const list = due(), known = EVENTS.filter((e) => box(e) >= 3).length;
    bar.textContent = t(`Bugün bekleyen: ${list.length} · iyi bilinen: ${known} / ${EVENTS.length}`, `Waiting today: ${list.length} · well known: ${known} of ${EVENTS.length}`);
    if (!list.length) { show(out, h("p", {}, t("Bugünlük bitti. Kartlar kendi günlerinde yeniden gelecek.", "Done for today. The cards will come back on their own days."))); return; }
    const low = Math.min(...list.map(box)), pool = list.filter((e) => box(e) === low && (e.id !== last || list.length === 1)), e = randomFrom().pick(pool.length ? pool : list); last = e.id;
    const back = h("div", { class: "card-back" }), rate = (ok) => { const b = ok ? Math.min(4, box(e) + 1) : 0; boxes[e.id] = [b, ok ? Date.now() + WAIT[b] * DAY - 36e5 : Date.now()]; store.set(KEY, boxes); paint(); };
    const open = button(t("Çevir", "Turn over"), () => { open.remove(); show(back, h("p", { class: "card-date" }, when(e)), h("p", {}, more(e), " ", h("a", { href: link(e) }, t("Konuya git", "Go to the topic"))), h("div", { class: "acts" }, button(t("Bildim", "I knew it"), () => rate(true), "primary"), button(t("Bilemedim", "I did not"), () => rate(false)))); back.querySelector("button")?.focus(); }, "primary");
    show(out, h("div", { class: "card" }, h("p", { class: "small muted" }, dot(e), ` ${kind(e)} · ${t(`${box(e) + 1}. kutu`, `box ${box(e) + 1}`)}`), h("p", { class: "card-front" }, name(e)), h("p", { class: "small" }, t("Hangi yıl? Neden önemli?", "Which year? Why does it matter?")), open, back));
  };
  tool(host, { title: t("Tarih kartları", "Date cards"), sub: t("Bildiğiniz kart 1, 3, 7, 21 gün sonra döner; bilemediğiniz hemen. İlerleme bu tarayıcıda saklanır.", "A card you know comes back after 1, 3, 7, 21 days; one you do not know, at once. Your progress is kept in this browser."), body: [out, bar] });
  paint();
}
