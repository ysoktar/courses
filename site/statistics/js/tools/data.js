// Describing data: classes, histograms, centre and spread, box plots, ways to draw a sample.
import { h, t, fix, tool, slider, select, choice, field, button, stats, show } from "../../../shared/js/ui.js";
import * as S from "../lib/describe.js";
import { source } from "../../../shared/js/stats/dist.js";
import { boxChart, dots, grid, histo, local, percent, say } from "./pictures.js";

const need = (text) => h("p", { class: "say no" }, text), steps = (...l) => h("ol", { class: "steps-out" }, l.filter(Boolean).map((x) => h("li", {}, x)));
const ok = (x, min = 2) => x.length >= min && x.length <= 300 && x.every(Number.isFinite);
const wrong = () => need(t("Sayıları boşlukla ayırın: 12 15,5 9 …", "Separate the numbers with blanks: 12 15.5 9 …"));
const nums = (el) => S.parseList(el.dataset.data ?? "31 44 38 52 47 35 41 58 49 33 46 39 55 43 48 61 37 45 50 42");
const SKEW = { right: ["sağa çarpık", "skewed to the right"], left: ["sola çarpık", "skewed to the left"], none: ["yaklaşık simetrik", "roughly symmetric"] };

/** Raw data into classes, step by step. data-data, data-m */
export function frequency(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const x = S.parseList(data.value); if (!ok(x, 4)) { show(out, wrong()); return; }
    const best = Math.ceil(Math.sqrt(x.length) - 1e-9), g = S.classes(x, { m: m.value }), n = x.length; let sum = 0;
    show(out, steps(`R = ${say(Math.max(...x))} − ${say(Math.min(...x))} = ${say(g.R)}`, t(`n = ${n}, √n = ${fix(Math.sqrt(n), 2)}: en az ${best} sınıf önerilir; seçilen m = ${m.value}`, `n = ${n}, √n = ${fix(Math.sqrt(n), 2)}: at least ${best} classes are advised; chosen m = ${m.value}`), t(`c ≥ R/m = ${say(g.R)}/${m.value} = ${fix(g.R / m.value, 2)}; yukarı yuvarlayıp c = ${say(g.c)}`, `c ≥ R/m = ${say(g.R)}/${m.value} = ${fix(g.R / m.value, 2)}; rounded up, c = ${say(g.c)}`)),
      h("div", { class: "side" }, grid([t("sınıf", "class"), "f", t("göreli", "relative"), t("birikimli", "cumulative")], [...g.rows.map((r) => [`${say(r.a)} ≤ x < ${say(r.b)}`, r.f, percent(r.f / n, 1), (sum += r.f)]), Object.assign([t("toplam", "total"), n, percent(1), ""], { cls: "sel" })]), histo(g.rows, { narrow: true, height: 260 })));
  };
  const data = field({ label: t("veri", "data"), value: local(nums(host)), width: 34, onInput: paint }), m = slider({ label: t("sınıf sayısı m", "number of classes m"), min: 2, max: 15, step: 1, value: Number(host.dataset.m ?? 5), format: String, onInput: paint });
  tool(host, { title: host.dataset.title ?? t("Veriden frekans tablosuna", "From data to a frequency table"), sub: t("Kendi verinizi yapıştırın; sınıf sayısını değiştirip histogramın nasıl değiştiğini görün.", "Paste your own data; change the number of classes and watch the histogram change."), controls: [data.el, m.el], body: [out] }); paint();
}

/** "0-10:20; 10-20:35" → rows */
const rowsOf = (text) => text.split(";").map((r) => /^\s*([\d.,]+)\s*[-–]\s*([\d.,]+)\s*:\s*([\d.,]+)\s*$/.exec(r)?.slice(1).map((v) => Number(v.replace(",", ".")))).map((r) => r && { a: r[0], b: r[1], f: r[2] });
const good = (rows) => rows.length > 1 && rows.every((r, i) => r && r.b > r.a && (i === 0 || r.a === rows[i - 1].b));
const badRows = () => need(t("Sınıfları şöyle yazın: 0-10:20; 10-20:35; …; her sınıf bir öncekinin bittiği yerde başlamalı.", "Write the classes like this: 0-10:20; 10-20:35; …; each class must start where the last one ended."));
/** Classes of different widths: heights that mislead and heights that do not. data-rows, data-x */
export function unequal(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const rows = rowsOf(text.value); if (!good(rows)) { show(out, badRows()); return; }
    const n = S.total(rows.map((r) => r.f)), d = how.value === "density", tall = rows.reduce((a, b) => (b.f / (d ? b.b - b.a : 1) > a.f / (d ? a.b - a.a : 1) ? b : a));
    show(out, histo(rows.map((r) => ({ ...r, tone: r === tall ? "two" : "" })), { density: d, x: t(host.dataset.x ?? "süre (dk)", host.dataset.xEn ?? "time (min)") }),
      grid([t("sınıf", "class"), t("genişlik", "width"), "f", t("f / genişlik", "f / width")], rows.map((r) => Object.assign([`${say(r.a)}–${say(r.b)}`, say(r.b - r.a), say(r.f), fix(r.f / (r.b - r.a), 2)], { cls: r === tall ? "sel" : "" }))),
      h("p", { class: "say" }, d ? t(`Alan = frekans. En yoğun yer ${say(tall.a)}–${say(tall.b)}. Toplam alan ${say(n)}.`, `Area = frequency. The densest place is ${say(tall.a)}–${say(tall.b)}. The total area is ${say(n)}.`) : t("Yükseklik = frekans: geniş sınıflar olduğundan kalabalık görünür. Yoğunluğa geçin.", "Height = frequency: wide classes look more crowded than they are. Switch to density.")));
  };
  const text = field({ label: t("sınıflar", "classes"), value: host.dataset.rows ?? "0-10:20; 10-20:45; 20-30:50; 30-60:75; 60-120:30", width: 34, onInput: paint }), how = choice({ label: t("Yükseklik", "Height"), options: [["f", t("frekans", "frequency")], ["density", t("frekans / genişlik", "frequency / width")]], value: host.dataset.how ?? "f", onChange: paint });
  tool(host, { title: t("Sınıflar eşit genişlikte değilse", "When the classes are not equally wide"), sub: t("Göz yüksekliği değil alanı okur.", "The eye reads area, not height."), controls: [text.el, how.el], body: [out] }); paint();
}

/** Dots to push around. data-show: center or spread; data-data */
export function balance(host) {
  const out = h("div", { class: "tool-body" }), start = S.parseList(host.dataset.data ?? "20 28 30 33 35 38 42 50"), centre = (host.dataset.show ?? "center") === "center"; let x = [...start], focus = null;
  const paint = () => {
    const m = S.mean(x), M = S.median(x), b = S.box(x), sd = Math.sqrt(S.popVar(x)), mo = S.modes(x);
    show(out, dots(x, { lo: 0, hi: 100, height: centre ? 170 : 210, onMove: (i, v, key) => { x[i] = v; focus = key ? i : null; paint(); }, lines: [{ x: m, wedge: true }, { x: M, cls: "md" }], spans: centre ? [] : [{ a: b.min, b: b.max, cls: "s-r", label: `R = ${say(b.max - b.min)}` }, { a: b.q1, b: b.q3, cls: "s-q", label: `IQR = ${say(b.iqr)}` }, { a: m - sd, b: m + sd, cls: "s-s", label: "μ ± σ" }] }),
      stats(centre ? [[t("▲ ortalama", "▲ mean"), say(m), t(`toplam ${say(S.total(x))} / ${x.length}`, `sum ${say(S.total(x))} / ${x.length}`), true], [t("┆ medyan", "┆ median"), say(M), t("ortadaki değer", "the middle value"), true], [t("mod", "mode"), mo.length ? mo.map((v) => say(v)).join("; ") : "–", mo.length ? t("en sık", "most frequent") : t("yinelenen yok", "nothing repeats")], [t("biçim", "shape"), t(...SKEW[S.skew(x)]), m > M ? t("ortalama > medyan", "mean > median") : m < M ? t("ortalama < medyan", "mean < median") : t("ortalama = medyan", "mean = median")]]
        : [[t("açıklık R", "range R"), say(b.max - b.min)], [t("çeyrek ayrılış", "quartile deviation"), say(b.iqr / 2), `(${say(b.q3)} − ${say(b.q1)})/2`], [t("ortalama ayrılış", "mean deviation"), fix(S.deviation(x), 2)], [t("standart sapma σ", "standard deviation σ"), fix(sd, 2), `σ² = ${fix(sd * sd, 1)}`, true], [t("değişim katsayısı", "coefficient of variation"), m ? percent(sd / m, 1) : "–", `σ/μ, μ = ${say(m)}`]]));
    if (focus != null) out.querySelector(`[data-i="${focus}"]`)?.focus();
  };
  tool(host, { title: centre ? t("Noktaları sürükleyin: ortalama ve medyan", "Drag the dots: mean and median") : t("Noktaları sürükleyin: beş yayılım ölçüsü", "Drag the dots: five measures of spread"), sub: t("Klavyeyle: bir noktayı seçip ok tuşlarını kullanın.", "By keyboard: focus a dot and use the arrow keys."), controls: [button(t("Uca bir değer ekle (95)", "Add an extreme value (95)"), () => { if (x.length < 24) x.push(95); paint(); }, "small"), button(t("Hepsine 10 ekle", "Add 10 to all"), () => { x = x.map((v) => Math.min(100, v + 10)); paint(); }, "small"), button(t("Baştan", "Reset"), () => { x = [...start]; paint(); }, "small")], body: [out] }); paint();
}

/** Mean, median and mode of a frequency table with every step. data-rows */
export function grouped(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const rows = rowsOf(text.value); if (!good(rows)) { show(out, badRows()); return; }
    const g = S.grouped, n = g.n(rows), m = g.mean(rows), M = g.median(rows), o = g.mode(rows); let sum = 0;
    show(out, h("div", { class: "side" }, grid([t("sınıf", "class"), "f", t("orta m", "mid m"), "f·m", t("birikimli", "cumulative")], rows.map((r, i) => { const q = (r.a + r.b) / 2; return Object.assign([`${say(r.a)}–${say(r.b)}`, say(r.f), say(q), say(q * r.f, 6), say((sum += r.f))], { cls: i === M.i ? "sel" : "" }); })), histo(rows, { narrow: true, height: 250, density: new Set(rows.map((r) => fix(r.b - r.a, 6))).size > 1, lines: [{ x: m, label: t("ortalama", "mean"), cls: "mn" }, { x: M.value, label: t("medyan", "median"), cls: "md" }, ...(o.value ? [{ x: o.value, label: t("mod", "mode"), cls: "mo" }] : [])] })),
      steps(t(`Ortalama: Σf·m / N = ${say(m * n, 6)} / ${say(n)} = ${fix(m, 2)}`, `Mean: Σf·m / N = ${say(m * n, 6)} / ${say(n)} = ${fix(m, 2)}`), t(`Medyan: N/2 = ${say(n / 2)}. gözlem ${say(M.L)}–${say(M.L + M.c)} sınıfında. L + (c/f)(N/2 − d) = ${say(M.L)} + (${say(M.c)}/${say(M.f)})(${say(n / 2)} − ${say(M.d)}) = ${fix(M.value, 2)}`, `Median: observation N/2 = ${say(n / 2)} lies in ${say(M.L)}–${say(M.L + M.c)}. L + (c/f)(N/2 − d) = ${say(M.L)} + (${say(M.c)}/${say(M.f)})(${say(n / 2)} − ${say(M.d)}) = ${fix(M.value, 2)}`),
        Number.isFinite(o.value) ? t(`Mod: L + fs/(fs + fö)·c = ${say(o.L)} + ${say(o.after)}/(${say(o.after)} + ${say(o.before)})·${say(o.c)} = ${fix(o.value, 2)}`, `Mode: L + f₊/(f₊ + f₋)·c = ${say(o.L)} + ${say(o.after)}/(${say(o.after)} + ${say(o.before)})·${say(o.c)} = ${fix(o.value, 2)}`) : t("Mod: en kalabalık sınıf ilk ya da son sınıf; komşularından biri olmadığı için formül uygulanamaz.", "Mode: the most frequent class is the first or the last; with one neighbour missing the formula does not apply.")));
  };
  const text = field({ label: t("sınıflar", "classes"), value: host.dataset.rows ?? "20-30:6; 30-40:14; 40-50:18; 50-60:8; 60-70:4", width: 36, onInput: paint });
  tool(host, { title: host.dataset.title ?? t("Sınıflandırılmış veride üç ölçü", "Three measures for grouped data"), sub: t("Frekansları değiştirin; hesap adımları yeniden yazılır.", "Change the frequencies; the steps are written anew."), controls: [text.el], body: [out] }); paint();
}

/** Box plots of one or more groups on one axis. data-groups="A: 1 2 3 | B: 4 5 6" (Turkish), data-groups-en for other names */
export function boxes(host) {
  const out = h("div", { class: "tool-body" }), text = h("textarea", { rows: 3, spellcheck: "false", oninput: () => paint() });
  text.value = (t(host.dataset.groups, host.dataset.groupsEn ?? host.dataset.groups) ?? t("Hat 1: 48 52 50 55 47 51 53 49 71 | Hat 2: 40 58 45 62 50 55 38 60 47", "Line 1: 48 52 50 55 47 51 53 49 71 | Line 2: 40 58 45 62 50 55 38 60 47")).split("|").map((l) => l.trim()).join("\n");
  const paint = () => {
    const g = text.value.split("\n").filter((l) => l.trim()).map((l) => { const [, name, v] = /^(?:([^:]*):)?(.*)$/.exec(l); return { name: name?.trim(), values: S.parseList(v) }; });
    if (!g.length || g.length > 6 || !g.every((q) => ok(q.values, 4))) { show(out, need(t("Her satır bir grup: ad: en az 4 sayı", "One group a line: name: at least 4 numbers"))); return; }
    for (const q of g) q.box = S.box(q.values);
    show(out, boxChart(g), grid([t("grup", "group"), "min", "Q₁", "M", "Q₃", "max", "IQR", t("sınırlar", "fences"), t("uç değer", "outliers"), t("kutunun söylediği", "what the box says")], g.map((q, i) => { const b = q.box, a = b.q2 - b.q1, c = b.q3 - b.q2; return [q.name || i + 1, say(b.min), say(b.q1), say(b.q2), say(b.q3), say(b.max), say(b.iqr), `${say(b.lo)} … ${say(b.hi)}`, b.out.map((v) => say(v)).join("; ") || "–", t(...SKEW[Math.abs(a - c) <= 0.15 * b.iqr ? "none" : a < c ? "right" : "left"])]; })));
  };
  tool(host, { title: host.dataset.title ?? t("Kutu grafiği çizin", "Draw a box plot"), sub: t("Her satır bir grup. Hepsi aynı eksende çizilir; karşılaştırma ancak böyle olur.", "One group a line. All share one axis; only then can they be compared."), controls: [h("label", { class: "ctl ctl-area" }, h("span", { class: "ctl-label" }, t("gruplar", "groups")), text)], body: [out] }); paint();
}

/** 360 people in three areas of a town; how the sample is chosen decides what the estimate is worth. */
export function choosing(host) {
  const out = h("div", { class: "tool-body" }), r0 = source(11), AREAS = [0, 1, 2], people = Array.from({ length: 360 }, (_, i) => { const area = i % 30 < 15 ? 0 : i % 30 < 24 ? 1 : 2; return { area, v: Math.round([18, 34, 62][area] + (r0() + r0() + r0() - 1.5) * 18) }; }), true0 = S.mean(people.map((p) => p.v)); let seed = 1, seen = [];
  const pick = (how, n, r) => {
    const shuffle = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }, all = people.map((_, i) => i);
    if (how === "random") return shuffle(all).slice(0, n);
    if (how === "strata") return AREAS.flatMap((a) => { const of = all.filter((i) => people[i].area === a); return shuffle(of).slice(0, Math.round((n * of.length) / 360)); });
    if (how === "every") { const k = 360 / n, s = r() * k; return Array.from({ length: n }, (_, i) => Math.floor(s + i * k)); }
    return shuffle(all.filter((i) => i % 30 < 8)).slice(0, n);
  };
  const paint = (add = 1) => {
    let chosen; for (let i = 0; i < add; i++) { chosen = pick(how.value, n.value, source(seed++)); seen.push(S.mean(chosen.map((i) => people[i].v))); }
    const set = new Set(chosen), lo = 10, hi = 60, c = S.classes([...seen, lo, hi], { c: 2, start: lo, m: 25 }).rows.filter((q) => q.a < hi).map((q) => ({ ...q, f: seen.filter((v) => v >= q.a && v < q.b).length }));
    show(out, h("div", { class: "town", role: "img", "aria-label": t(`${set.size} kişi seçildi`, `${set.size} people chosen`) }, people.map((p, i) => h("i", { class: `a${p.area}${set.has(i) ? " on" : ""}` }))), h("p", { class: "small muted" }, t("Soldan sağa: merkez (yolu kısa), orta kuşak, dış mahalle (yolu uzun).", "Left to right: the centre (short trips), the middle belt, the outskirts (long trips).")),
      stats([[t("bu örneklemin ortalaması", "mean of this sample"), `${fix(seen.at(-1), 1)} ${t("dk", "min")}`, `n = ${set.size}`], [t("ana kütlenin ortalaması", "mean of the population"), `${fix(true0, 1)} ${t("dk", "min")}`, t("gerçekte bilinmez", "unknown in real life"), true], [t(`${seen.length} örneklemin ortalaması`, `mean over ${seen.length} samples`), fix(S.mean(seen), 1), seen.length > 1 ? t(`standart sapması ${fix(S.sd(seen), 2)}`, `standard deviation ${fix(S.sd(seen), 2)}`) : ""]]), seen.length > 1 && histo(c, { x: t("örneklem ortalaması (dk)", "sample mean (min)"), height: 210, lines: [{ x: true0, label: "μ", cls: "md" }] }));
  };
  const again = () => { seen = []; paint(); }, how = select({ label: t("Seçim yolu", "How to choose"), options: [["random", t("basit rastgele", "simple random")], ["strata", t("tabakalı", "stratified")], ["every", t("sistematik", "systematic")], ["near", t("kolayda: merkezdekiler", "convenience: those nearby")]], value: host.dataset.how ?? "random", onChange: again }), n = slider({ label: "n", min: 12, max: 60, step: 12, value: 24, format: String, onInput: again });
  tool(host, { title: t("Örneklemi nasıl seçtiniz?", "How did you choose the sample?"), sub: t("360 kişilik bir kasabada işe gidiş süresini kestirin.", "Estimate the time to work in a town of 360 people."), controls: [how.el, n.el, button(t("Yeni örneklem", "New sample"), () => paint(), "small primary"), button(t("200 kez", "200 times"), () => paint(200), "small")], body: [out] }); paint();
}
