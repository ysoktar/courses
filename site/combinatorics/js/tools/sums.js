// Sums: checking a closed form against the sum itself, and changing the order of a double sum.
import { h, t, fmt, tool, field, choice, slider, stats, show, button } from "../../../shared/js/ui.js";
import { compile } from "../lib/expr.js";

/** Type a term and a closed form; the table says whether they agree. */
export function sumcheck(host) {
  const out = h("div", { class: "tool-body" }), paint = () => {
    let a, S; try { a = compile(inA.value, ["n", "k"]); a({ n: 2, k: 1 }); } catch { show(out, h("p", { class: "say no" }, t("Terimi okuyamadım. Örnek: k 2^k, 1/(k+1), H(k)", "The term could not be read. For example: k 2^k, 1/(k+1), H(k)"))); return; }
    try { S = inS.value.trim() ? compile(inS.value, ["n"]) : null; S?.({ n: 2 }); } catch { show(out, h("p", { class: "say no" }, t("Kapalı formu okuyamadım. Örnek: (n-1)2^(n+1)+2", "The closed form could not be read. For example: (n-1)2^(n+1)+2"))); return; }
    const from = Number(low.value), rows = []; let sum = 0; for (let k = from; k <= 9; k++) { sum = 0; for (let j = from; j <= k; j++) sum += a({ n: k, k: j }); rows.push([k, a({ n: k, k }), sum, S ? S({ n: k }) : null]); }
    const same = (x, y) => Math.abs(x - y) <= 1e-9 * Math.max(1, Math.abs(x)), bad = S && rows.find((r) => !same(r[2], r[3]));
    show(out, h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("thead", {}, h("tr", {}, ["n", t("son terim", "last term"), t("toplam", "sum"), S && t("kapalı form", "closed form")].filter(Boolean).map((x) => h("th", {}, x)))), h("tbody", {}, rows.map((r) => h("tr", { class: S && !same(r[2], r[3]) ? "breaks" : null }, h("td", {}, r[0]), h("td", {}, fmt(r[1], 5)), h("td", {}, fmt(r[2], 6)), S && h("td", {}, fmt(r[3], 6))))))),
      S && h("p", { class: `say ${bad ? "no" : "ok"}`, role: "status" }, bad ? t(`✗ n = ${bad[0]} için tutmuyor.`, `✗ It fails for n = ${bad[0]}.`) : t("✓ Bu tabloda tutuyor. Her n için olduğunu tümevarım ya da türetme gösterir.", "✓ It agrees on this table. Induction or a derivation shows it for every n.")));
  };
  const inA = field({ label: t("terim aₖ", "term aₖ"), value: host.dataset.term ?? "k 2^k", width: 10, onInput: paint }), inS = field({ label: t("kapalı form S(n)", "closed form S(n)"), value: host.dataset.form ?? "(n-1)2^(n+1) + 2", width: 16, onInput: paint }), low = choice({ label: t("k başlangıcı", "k starts at"), options: [["0", "0"], ["1", "1"]], value: host.dataset.from ?? "0", onChange: paint });
  const ex = (l, a, s, f = "1") => button(l, () => { inA.value = a; inS.value = s; low.value = f; paint(); }, "small");
  tool(host, { title: t("Kapalı formu deneyin", "Test a closed form"), sub: t("H(n) harmonik sayı, n! faktöriyel. Bulduğunuz sonucu burada sınayın.", "H(n) is the harmonic number, n! the factorial. Test your own result here."), controls: [inA.el, inS.el, low.el, h("div", { class: "btn-row" }, ex("Σk²", "k^2", "n(n+1)(2n+1)/6"), ex("ΣH(k)", "H(k)", "(n+1)H(n) - n"), ex("Σk·k!", "k k!", "(n+1)! - 1"))], body: [out] });
  paint();
}

/** The index pairs of a double sum, by rows or by columns. */
export function order(host) {
  const out = h("div", { class: "tool-body" }), SH = { le: [t("1 ≤ j ≤ k ≤ n", "1 ≤ j ≤ k ≤ n"), (j, k) => j <= k], lt: ["1 ≤ j < k ≤ n", (j, k) => j < k], all: ["1 ≤ j, k ≤ n", () => true] };
  const paint = () => {
    const n = size.value, [, inn] = SH[shape.value], byJ = by.value === "j", m = Math.min(at.value, n), C = 44, e = (tag, a, ...c) => h(`svg:${tag}`, a, ...c), span = []; for (let i = 1; i <= n; i++) if (byJ ? inn(m, i) : inn(i, m)) span.push(i);
    const lo = shape.value === "all" ? ["1", "1"] : shape.value === "le" ? ["j", "1"] : ["j+1", "1"], hi = shape.value === "all" ? ["n", "n"] : shape.value === "le" ? ["n", "k"] : ["n", "k−1"];
    show(out, h("div", { class: "tool-row" }, e("svg", { viewBox: `0 0 ${n * C + 50} ${n * C + 40}`, class: "tool-svg", style: `max-width:${n * C + 50}px`, role: "img", "aria-label": t("İndis çiftleri", "Index pairs") }, e("text", { x: 6, y: 22 }, "j\\k"), Array.from({ length: n }, (_, i) => [e("text", { x: 50 + i * C + C / 2 - 4, y: 22, "text-anchor": "middle", class: "mut" }, i + 1), e("text", { x: 22, y: 40 + i * C + C / 2, class: "mut" }, i + 1)]), Array.from({ length: n * n }, (_, q) => { const j = Math.floor(q / n) + 1, k = (q % n) + 1, on = inn(j, k), hot = on && (byJ ? j === m : k === m); return e("rect", { x: 42 + (k - 1) * C, y: 32 + (j - 1) * C, width: C - 5, height: C - 5, rx: 7, class: hot ? "b1" : on ? "fl acc" : "fl off" }); })),
      h("div", { class: "tool-body" }, h("p", { class: "bigline" }, byJ ? `Σ(j=1…n) Σ(k=${lo[0]}…${hi[0]}) aⱼₖ` : `Σ(k=1…n) Σ(j=${lo[1]}…${hi[1]}) aⱼₖ`), h("p", {}, byJ ? t(`Satır satır: j = ${m} iken k ${span.length ? `${span[0]}…${span.at(-1)}` : "hiçbir değer almaz"}.`, `Row by row: for j = ${m}, k ${span.length ? `runs over ${span[0]}…${span.at(-1)}` : "takes no value"}.`) : t(`Sütun sütun: k = ${m} iken j ${span.length ? `${span[0]}…${span.at(-1)}` : "hiçbir değer almaz"}.`, `Column by column: for k = ${m}, j ${span.length ? `runs over ${span[0]}…${span.at(-1)}` : "takes no value"}.`)), stats([[t("Bu parçada terim", "Terms in this part"), span.length], [t("Bütün terimler", "All terms"), Array.from({ length: n * n }, (_, q) => inn(Math.floor(q / n) + 1, (q % n) + 1)).filter(Boolean).length]]))));
  };
  const shape = choice({ label: t("Bölge", "Region"), options: Object.entries(SH).map(([k, v]) => [k, v[0]]), value: "le", onChange: paint }), by = choice({ label: t("Önce", "Outer index"), options: [["j", "j"], ["k", "k"]], value: "j", onChange: paint }), size = slider({ label: "n", min: 3, max: 7, step: 1, value: 5, format: String, onInput: paint }), at = slider({ label: t("dış indisin değeri", "value of the outer index"), min: 1, max: 7, step: 1, value: 2, format: String, onInput: paint });
  tool(host, { title: t("Toplama sırasını değiştirmek", "Changing the order of summation"), sub: t("Aynı kareler, iki farklı sıra. İç toplamın sınırları resimden okunur.", "The same squares in two orders. The bounds of the inner sum are read off the picture."), controls: [shape.el, by.el, size.el, at.el], body: [out] });
  paint();
}
