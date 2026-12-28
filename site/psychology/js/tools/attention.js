// Two classic experiments on attention: visual search and the Stroop effect, with the reader's own times.
import { h, t, tool, button, show, chart, stats } from "../../../shared/js/ui.js";
import { randomFrom } from "../../../shared/js/practice.js";
import { shuffle } from "../../../shared/js/questions.js";
import { mean } from "../lib/method.js";
import { fmt, s, svg, wait } from "../lib/draw.js";

const r = randomFrom(), ms = (x) => (Number.isFinite(x) ? `${Math.round(x)} ms` : "–");
/** Straight line through the points: [slope, start] */
export const line = (p) => { const mx = mean(p.map((q) => q[0])), my = mean(p.map((q) => q[1])), b = p.reduce((a, q) => a + (q[0] - mx) * (q[1] - my), 0) / p.reduce((a, q) => a + (q[0] - mx) ** 2, 0); return [b, my - b * mx]; };

export function search(host) {
  const out = h("div", { class: "tool-body" }), SIZES = [4, 12, 24]; let round = 0;
  const start = () => {
    const my = ++round, plan = shuffle(r, ["color", "both"].flatMap((kind) => SIZES.flatMap((n) => [true, true, false].map((there) => ({ kind, n, there }))))), done = [];
    const next = async () => {
      if (my !== round) return; if (done.length === plan.length) { end(); return; }
      const q = plan[done.length]; show(out, svg(420, 260, "+", s("text", { x: 210, y: 138, "text-anchor": "middle", class: "bigletter" }, "+")), h("p", { class: "small muted" }, `${done.length + 1} / ${plan.length}`)); await wait(600); if (my !== round || !host.isConnected) return;
      const cells = shuffle(r, Array.from({ length: 40 }, (_, i) => i)).slice(0, q.n), items = cells.map((c, i) => { const x = 26 + (c % 8) * 52 + r.num(-9, 9, 1), y = 28 + Math.floor(c / 8) * 51 + r.num(-8, 8, 1), goal = i === 0 && q.there, red = goal || (q.kind === "both" && i % 2 === 1), up = goal || (q.kind === "both" ? i % 2 === 0 : i % 2 === 1); return s("rect", { x: x - 4, y: y - 14, width: 8, height: 28, transform: `rotate(${up ? 0 : 90} ${x} ${y})`, class: red ? "sr" : "sb" }); });
      const say = (yes) => { q.time = performance.now() - from; q.ok = yes === q.there; done.push(q); next(); };
      show(out, svg(420, 260, t("Çubuklar", "Bars"), items), h("div", { class: "acts" }, button(t("Var (V)", "Yes (Y)"), () => say(true)), button(t("Yok (N)", "No (N)"), () => say(false))), h("p", { class: "small muted" }, `${done.length + 1} / ${plan.length}`));
      out.answer = say; const from = performance.now();
    };
    const end = () => {
      out.answer = null; const by = (kind) => SIZES.map((n) => [n, mean(done.filter((q) => q.kind === kind && q.n === n && q.ok).map((q) => q.time))]).filter((p) => Number.isFinite(p[1])), a = by("color"), b = by("both"), top = Math.max(1200, ...a.concat(b).map((p) => p[1])) * 1.1, slope = (p) => (p.length > 1 ? t(`her çubuk için ${fmt(line(p)[0], 2)} ms`, `${fmt(line(p)[0], 2)} ms per bar`) : "–");
      show(out, a.length > 1 && b.length > 1 && chart({ x: { label: t("ekrandaki çubuk", "bars on the screen"), min: 0, max: 26 }, y: { label: "ms", min: 0, max: top }, series: [{ name: t("tek özellik (renk)", "one feature (colour)"), color: "var(--s1)", points: a }, { name: t("iki özellik birlikte", "two features together"), color: "var(--s2)", points: b }], height: 240 }), stats([[t("Tek özellik", "One feature"), slope(a)], [t("İki özellik", "Two features"), slope(b)], [t("Doğru", "Right"), `${done.filter((q) => q.ok).length} / ${done.length}`]]),
        h("p", { class: "say" }, t("Beklenen: tek özellikte çizgi yatıktır, hedef “dışarı fırlar”. İki özelliği birleştirmek dikkat ister ve ekran kalabalıklaştıkça süre uzar. 18 deneme azdır; sonucunuz oynayabilir.", "Expected: with one feature the line is flat, the target “pops out”. Joining two features takes attention, and the time grows as the screen fills. 18 trials are few; your result may wobble.")), button(t("Yeniden", "Again"), start));
    };
    next();
  };
  host.addEventListener("keydown", (e) => { const k = e.key.toLowerCase(), v = { v: true, y: true, n: false }[k]; if (v !== undefined && out.answer) { const f = out.answer; out.answer = null; e.preventDefault(); f(v); host.querySelector("section").focus({ preventScroll: true }); } });
  tool(host, { title: t("Görsel arama", "Visual search"), sub: t("Hedef hep aynı: kırmızı ve dik çubuk. Var mı, yok mu? Hızlı ama doğru yanıtlayın.", "The target is always the same: a bar that is red and upright. Is it there or not? Be quick but right."), body: [out], note: t("Kırmızı çubuklar koyu, mavi çubuklar açık tondadır.", "Red bars are dark, blue bars are light.") });
  host.querySelector("section").tabIndex = -1; show(out, h("div", { class: "acts" }, button(t("Başla", "Start"), start, "primary")), svg(420, 60, t("Hedef", "The target"), s("rect", { x: 206, y: 14, width: 8, height: 28, class: "sr" })));
}

const COLOURS = [["red", t("KIRMIZI", "RED")], ["blue", t("MAVİ", "BLUE")], ["green", t("YEŞİL", "GREEN")], ["yellow", t("SARI", "YELLOW")]];
export function stroop(host) {
  const out = h("div", { class: "tool-body" });
  const start = () => {
    const plan = shuffle(r, Array.from({ length: 24 }, (_, i) => { const ink = i % 4, same = i < 12; return { ink, same, word: same ? ink : (ink + 1 + (i % 3)) % 4 }; })), done = []; let from;
    const next = () => {
      if (done.length === plan.length) { end(); return; }
      const q = plan[done.length], say = (k) => { q.time = performance.now() - from; q.ok = k === q.ink; done.push(q); show(word, "\u00a0"); setTimeout(next, 250); };
      show(word, COLOURS[q.word][1]); word.className = `stroop st-${COLOURS[q.ink][0]}`; count.textContent = `${done.length + 1} / ${plan.length}`; keys.forEach((b, k) => { b.onclick = () => { if (word.textContent !== "\u00a0") say(k); }; }); from = performance.now();
    };
    const word = h("p", { class: "stroop" }), count = h("p", { class: "small muted" }), keys = COLOURS.map(([c, name]) => h("button", { type: "button", class: "btn" }, h("i", { class: `hue st-${c}` }), ` ${name.toLocaleLowerCase(t("tr", "en"))}`));
    const end = () => { const g = (same) => { const l = done.filter((q) => q.same === same), ok = l.filter((q) => q.ok).map((q) => q.time); return [mean(ok), l.length - ok.length]; }, [a, ea] = g(true), [b, eb] = g(false); show(out, stats([[t("Uyumlu (KIRMIZI, kırmızı yazılı)", "Congruent (RED in red)"), ms(a), t(`${ea} yanlış`, `${ea} wrong`)], [t("Uyumsuz (KIRMIZI, mavi yazılı)", "Incongruent (RED in blue)"), ms(b), t(`${eb} yanlış`, `${eb} wrong`)], [t("Stroop etkiniz", "Your Stroop effect"), ms(b - a), "", true]]), h("p", { class: "say" }, t("Okumak otomatiktir: istemeseniz de sözcük okunur ve renk adıyla yarışır. Çoğu kişide uyumsuz denemeler daha yavaştır.", "Reading is automatic: the word is read against your will and competes with the name of the colour. For most people the incongruent trials are slower.")), button(t("Yeniden", "Again"), start)); };
    show(out, word, h("div", { class: "acts" }, keys), count); next();
  };
  tool(host, { title: t("Stroop deneyi", "The Stroop experiment"), sub: t("Sözcüğü okumayın; yazıldığı rengin düğmesine basın. 24 deneme.", "Do not read the word; press the colour it is written in. 24 trials."), body: [out] });
  show(out, button(t("Başla", "Start"), start, "primary"));
}
