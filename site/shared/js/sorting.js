// Two tools for ideas: matching pairs, and sorting things into groups. A course gives the sets:
//   MATCHES  { key: { title, pairs: [[left, right], …] } }
//   BUCKETS  { key: { title, ask, groups: [name, …], items: [[text, group, why], …] } }
// Texts are a string or [Turkish, English].
import { h, t, tool, button, show } from "./ui.js";
import { randomFrom } from "./practice.js";
import { shuffle } from "./questions.js";

// `draw` turns a text into what is shown (a course with formulas passes its typesetter).
const r = randomFrom(), w = (x) => (Array.isArray(x) ? t(...x) : x);

/** <div data-widget="match" data-set="a key of MATCHES"></div> */
export const matching = (MATCHES, draw = String) => function match(host) {
  const set = MATCHES[host.dataset.set], left = h("div", { class: "mt-col" }), right = h("div", { class: "mt-col" }), say = h("p", { class: "say", role: "status" });
  let pick, slips, done;
  const deal = () => {
    pick = null; slips = 0; done = 0; say.className = "say"; say.textContent = "";
    const press = (side, i, b) => {
      if (b.classList.contains("ok")) return;
      if (!pick || pick.side === side) { pick?.b.setAttribute("aria-pressed", "false"); pick = { side, i, b }; b.setAttribute("aria-pressed", "true"); return; }
      const first = pick; pick = null; first.b.setAttribute("aria-pressed", "false");
      if (first.i === i) { done++; for (const x of [first.b, b]) { x.classList.add("ok"); x.append(h("span", { class: "mt-n" }, ` ${done}`)); } say.className = "say ok"; show(say, done === set.pairs.length ? t(`✓ Hepsi eşleşti; ${slips} yanlış deneme.`, `✓ All matched, with ${slips} wrong tries.`) : ["✓ ", draw(w(set.pairs[i][0])), ": ", draw(w(set.pairs[i][1]))]); } else { slips++; say.className = "say no"; say.textContent = t("✗ Bu ikisi eş değil.", "✗ These two do not belong together."); }
    };
    const fill = (box, side) => show(box, shuffle(r, set.pairs.map((_, i) => i)).map((i) => { const b = h("button", { type: "button", class: "mt", "aria-pressed": "false", onclick: () => press(side, i, b) }, draw(w(set.pairs[i][side]))); return b; }));
    fill(left, 0); fill(right, 1);
  };
  tool(host, { title: w(set.title), sub: t("Soldan bir kutu, sonra sağdan eşini seçin.", "Choose a box on the left, then its partner on the right."), body: [h("div", { class: "mt-two" }, left, right), h("div", { class: "acts" }, button(t("Yeniden karıştır", "Shuffle again"), deal)), say] });
  deal();
};

/** <div data-widget="buckets" data-set="a key of BUCKETS"></div> */
export const sortingInto = (BUCKETS, draw = String) => function buckets(host) {
  const set = BUCKETS[host.dataset.set], card = h("div", { class: "bk-card", "aria-live": "polite" }), say = h("p", { class: "say", role: "status" }), piles = set.groups.map((g) => h("ul", {}));
  let queue, right, count;
  const next = () => show(card, queue.length ? [h("span", { class: "small muted" }, t(`Kalan: ${queue.length}`, `Left: ${queue.length}`)), h("b", {}, draw(w(queue[0][0])))] : [h("b", {}, t(`Bitti: ${count} karttan ${right} tanesi ilk seferde doğru.`, `Done: ${right} of ${count} right the first time.`)), button(t("Yeniden", "Again"), deal)]);
  const deal = () => { queue = shuffle(r, set.items); count = queue.length; right = 0; say.textContent = ""; for (const p of piles) p.replaceChildren(); next(); };
  const put = (g) => {
    if (!queue.length) return;
    const it = queue.shift(), ok = it[1] === g; if (ok && !it.again) right++;
    say.className = `say ${ok ? "ok" : "no"}`; show(say, ok ? "✓ " : "✗ ", draw(w(it[0])), " → ", draw(w(set.groups[it[1]])), ". ", draw(w(it[2])));
    if (ok) piles[g].append(h("li", {}, draw(w(it[0])))); else queue.push(Object.assign([...it], { again: true }));
    next();
  };
  tool(host, { title: w(set.title), sub: w(set.ask), body: [card, say, h("div", { class: "bk", style: { "--n": set.groups.length } }, set.groups.map((g, i) => h("div", {}, h("button", { type: "button", class: "btn", onclick: () => put(i) }, draw(w(g))), piles[i])))] });
  deal();
};
