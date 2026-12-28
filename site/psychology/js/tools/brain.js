// A map of the brain to click on, with a quiz, and the experiment with a split brain.
import { h, t, tool, choice, button, show } from "../../../shared/js/ui.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { shuffle } from "../../../shared/js/questions.js";
import { OUTLINE, PARTS } from "../lib/brain.js";
import { live, s, still, svg, wait } from "../lib/draw.js";

const r = randomFrom(), GROUPS = { lobe: ["lobe", "both"], area: ["area"], inside: ["inside"] };
const both = (p) => t(`${p.tr} (${p.en})`, p.en);
export function brainmap(host) {
  let group = host.dataset.show ?? "lobe", quiz = null; const out = h("div"), say = live(), names = h("div", { class: "acts" });
  const list = () => PARTS.filter((p) => GROUPS[group].includes(p.group));
  const draw = (on) => {
    const inside = group === "inside", press = (p) => (quiz ? answer(p) : pick(p));
    show(out, svg(520, 385, inside ? t("Beynin iç yüzü", "The inside of the brain") : t("Beynin sol yüzü", "The left side of the brain"),
      inside ? s("path", { d: OUTLINE.inside, class: "br-out" }) : [s("path", { d: "M285 300L330 292C332 330 335 355 330 375L296 375C298 350 292 325 285 300Z", class: "br-out" }), group === "area" && PARTS.filter((p) => GROUPS.lobe.includes(p.group)).map((p) => s("path", { d: p.d, class: "br-out" }))],
      list().map((p) => s("path", { d: p.d, class: `br b-${p.id}${on === p ? " on" : ""}`, onclick: () => press(p) }, quiz ? null : s("title", {}, both(p)))), s("text", { x: 30, y: 372, class: "ch-note" }, t("← ön", "← front")), s("text", { x: 490, y: 372, class: "ch-note", "text-anchor": "end" }, t("arka →", "back →"))));
    show(names, list().map((p) => h("button", { type: "button", class: "btn small", "aria-pressed": String(on === p), onclick: () => press(p) }, quiz ? t(p.tr, p.en) : both(p))));
  };
  const pick = (p) => { draw(p); show(say, h("p", {}, h("b", {}, both(p)), " · ", t(p.dt, p.de))); };
  const ask = () => { if (!quiz.left.length) { show(say, h("p", { class: "say ok" }, t(`Bitti: ${quiz.n} sorudan ${quiz.right} tanesi ilk seferde doğru.`, `Done: ${quiz.right} of ${quiz.n} right the first time.`)), button(t("Yeniden", "Again"), start)); quiz = null; draw(); return; } quiz.miss = false; show(say, h("p", {}, h("span", { class: "small muted" }, t(`Kalan ${quiz.left.length}. Hangi bölge? `, `${quiz.left.length} left. Which region? `)), h("b", {}, t(quiz.left[0].qt, quiz.left[0].qe)))); };
  const answer = (p) => { const goal = quiz.left[0]; if (p === goal) { if (!quiz.miss) quiz.right++; quiz.left.shift(); draw(p); show(say, h("p", { class: "say ok" }, `✓ ${both(p)}: `, t(p.dt, p.de)), button(t("Sıradaki →", "Next →"), () => { draw(); ask(); }, "primary")); say.querySelector("button").focus({ preventScroll: true }); } else { quiz.miss = true; show(say, h("p", { class: "say no" }, `✗ ${both(p)}: `, t(p.dt, p.de)), h("p", {}, t("Aranan: ", "Wanted: "), h("b", {}, t(goal.qt, goal.qe)))); } };
  const start = () => { const all = shuffle(r, list()); quiz = { left: all, n: all.length, right: 0 }; draw(); ask(); };
  const reset = () => { quiz = null; draw(); show(say, h("p", { class: "muted" }, t("Bir bölgeye ya da adına basın.", "Press a region or a name."))); };
  tool(host, { title: t("Beyin haritası", "A map of the brain"), sub: t("Önce gezin, sonra “Beni sına” deyin.", "Look around first, then press “Quiz me”."), controls: [choice({ label: t("Görünüm", "View"), options: [["lobe", t("loblar", "lobes")], ["area", t("korteks alanları", "cortical areas")], ["inside", t("iç yapılar", "inner structures")]], value: group, onChange: (v) => { group = v; reset(); } }).el, button(t("Beni sına", "Quiz me"), start)], body: [out, say, names], note: t("Çizim şemadır; yerler yaklaşıktır.", "The drawing is a diagram; positions are approximate.") });
  reset();
}

const THINGS = {
  key: { tr: "anahtar", en: "key", d: "M-22 0a10 10 0 1 0 20 0a10 10 0 1 0-20 0M-2 0H24M15 0V9M22 0V9" }, cup: { tr: "bardak", en: "cup", d: "M-14-14H10V10A6 6 0 0 1 4 16H-8A6 6 0 0 1-14 10ZM10-8H16A5 5 0 0 1 16 6H10" },
  spoon: { tr: "kaşık", en: "spoon", d: "M0 0V22M-8-10a8 11 0 1 0 16 0a8 11 0 1 0-16 0" }, star: { tr: "yıldız", en: "star", d: "M0-18L5-6L18-5L8 3L11 16L0 9L-11 16L-8 3L-18-5L-5-6Z" },
};
const icon = (k, x, y) => s("path", { d: THINGS[k].d, transform: `translate(${x} ${y})`, class: "thing" });
export function splitbrain(host) {
  let cut = true, pair, busy = false; const screen = h("div"), out = live(), name = (k) => t(THINGS[k].tr, THINGS[k].en);
  const paint = (on, seen) => show(screen, svg(520, 250, t("Ekran ve iki yarımküre", "The screen and the two hemispheres"), s("rect", { x: 90, y: 8, width: 340, height: 92, rx: 8, class: "screen" }), s("text", { x: 260, y: 62, class: "ch-label", "text-anchor": "middle" }, "+"), on && [icon(pair[0], 160, 54), icon(pair[1], 360, 54)],
    s("path", { d: "M252 118C190 108 130 140 132 186C134 226 200 236 252 226Z", class: "hemi" }), s("path", { d: "M268 118C330 108 390 140 388 186C386 226 320 236 268 226Z", class: "hemi" }), !cut && s("rect", { x: 250, y: 158, width: 20, height: 26, class: "bridge" }),
    s("path", { d: "M160 100L335 150M360 100L185 150", class: "cross" }), s("text", { x: 192, y: 212, class: "ch-note", "text-anchor": "middle" }, t("sol: konuşur", "left: speaks")), s("text", { x: 328, y: 212, class: "ch-note", "text-anchor": "middle" }, t("sağ: sol el", "right: left hand")), seen && [icon(pair[1], 192, 172), icon(pair[0], 328, 172)]));
  const flash = async () => {
    if (busy) return; busy = true; pair = shuffle(r, Object.keys(THINGS)).slice(0, 2); show(out, h("p", { class: "muted" }, t("Artıya bakın…", "Look at the plus sign…"))); paint(false); await wait(700); paint(true); await wait(still() ? 1200 : 450); paint(false); busy = false;
    const ask = (label, right, then) => show(out, h("p", {}, label), h("div", { class: "acts" }, shuffle(r, cut ? pair : [...new Set([...pair, ...Object.keys(THINGS)])].slice(0, 2)).map((k) => button(name(k), () => then(k === right)))));
    if (!cut) { paint(false, true); show(out, h("p", { class: "say ok" }, t(`“${name(pair[0])} ve ${name(pair[1])} gördüm.” İki yarımküre nasırlı cisim üzerinden haberleşti; iki resmi de söyler, iki elle de bulur.`, `“I saw a ${name(pair[0])} and a ${name(pair[1])}.” The hemispheres talked over the corpus callosum; the person names both and finds both with either hand.`))); return; }
    ask(t(`Solda ${name(pair[0])}, sağda ${name(pair[1])} yandı. Hastaya “Ne gördünüz?” diye soruluyor. Ne der?`, `A ${name(pair[0])} on the left and a ${name(pair[1])} on the right. The patient is asked “What did you see?” What is the answer?`), pair[1], (ok1) => ask([h("b", {}, ok1 ? "✓ " : "✗ "), t(`“${name(pair[1])}” der: sağ alan sol yarımküreye gider, konuşan odur. Şimdi sol eliyle, bakmadan, gördüğünü bulması isteniyor. Hangisini alır?`, `The answer is “${name(pair[1])}”: the right field goes to the left hemisphere, and that is the one that speaks. Now the left hand must find by touch what was seen. Which object?`)], pair[0], (ok2) => { paint(false, true); show(out, h("p", { class: "say" }, h("b", {}, ok2 ? "✓ " : "✗ "), t(`Sol el sağ yarımkürenindir; o ${name(pair[0])} görmüştü. Hasta elindekinin neden ${name(pair[0])} olduğunu açıklayamaz: konuşan yarımküre onu hiç görmedi.`, `The left hand belongs to the right hemisphere, and that one saw the ${name(pair[0])}. The patient cannot explain why the hand holds a ${name(pair[0])}: the speaking hemisphere never saw it.`))); }));
  };
  tool(host, { title: t("Bölünmüş beyin deneyi", "The split-brain experiment"), sub: t("Sperry ve Gazzaniga'nın düzeni: resimler göz oynamadan önce kaybolur.", "The set-up of Sperry and Gazzaniga: the pictures vanish before the eyes can move."), controls: [choice({ label: t("Nasırlı cisim", "Corpus callosum"), options: [[true, t("kesik", "cut")], [false, t("sağlam", "intact")]], value: cut, onChange: (v) => { cut = v; paint(false); show(out); } }).el, button(t("Resimleri göster", "Flash the pictures"), flash, "primary")], body: [screen, out] });
  pair = ["key", "cup"]; paint(false);
}
