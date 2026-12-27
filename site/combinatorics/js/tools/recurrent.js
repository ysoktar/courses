// The three recurrent problems, and the repertoire method on a table.
import { h, t, fmt, tool, slider, button, stats, show, select, field } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import * as A from "../lib/algos.js";

const e = (tag, at, ...c) => h(`svg:${tag}`, at, ...c), HUE = ["--s1", "--s2", "--s3", "--s4", "--s5", "--s7", "--s8"];
export function hanoi(host) {
  const out = h("div", { class: "tool-body" }), board = h("div", {}), say = h("p", { class: "say", role: "status" });
  let pegs, moves, held, n = 3;
  const reset = () => { pegs = [Array.from({ length: n }, (_, i) => n - i), [], []]; moves = 0; held = null; draw(); };
  const move = (a, b) => { const d = pegs[a].at(-1); if (pegs[b].length && pegs[b].at(-1) < d) { say.className = "say no"; say.textContent = t("Büyük disk küçüğün üstüne konamaz.", "A larger disk may not go on a smaller one."); return false; } pegs[b].push(pegs[a].pop()); moves++; return true; };
  const press = (i) => { say.textContent = ""; say.className = "say"; if (held == null) { if (pegs[i].length) held = i; } else { if (held !== i) move(held, i); held = null; } draw(); };
  function draw() {
    const W = 640, H = 40 + n * 22;
    show(board, e("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", role: "group", "aria-label": t("Hanoi kulesi", "Tower of Hanoi") }, [0, 1, 2].map((p) => { const x = 107 + p * 213; return e("g", { role: "button", tabindex: 0, style: "cursor:pointer", class: held === p ? "held" : null, "aria-label": t(`${"ABC"[p]} çubuğu: ${pegs[p].length ? pegs[p].join(", ") : "boş"}`, `peg ${"ABC"[p]}: ${pegs[p].length ? pegs[p].join(", ") : "empty"}`), onclick: () => press(p), onkeydown: (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); press(p); board.querySelectorAll("g[role=button]")[p].focus(); } } }, e("rect", { x: x - 104, y: 0, width: 208, height: H, class: "pegzone" }), e("line", { x1: x, x2: x, y1: 10, y2: H - 20, class: "ln" }), e("line", { x1: x - 98, x2: x + 98, y1: H - 19, y2: H - 19, class: "ln" }), pegs[p].map((d, k) => e("rect", { x: x - 12 - d * 12, y: H - 40 - k * 22 - (held === p && k === pegs[p].length - 1 ? 8 : 0), width: 24 + d * 24, height: 19, rx: 6, fill: `var(${HUE[(d - 1) % 7]})` })), e("text", { x, y: H - 4, "text-anchor": "middle", class: "mut" }, "ABC"[p])); })));
    const done = pegs[2].length === n || pegs[1].length === n;
    if (done) { say.className = "say ok"; say.textContent = moves === 2 ** n - 1 ? t(`✓ ${moves} hamle: en azı bu, 2ⁿ − 1.`, `✓ ${moves} moves: the minimum, 2ⁿ − 1.`) : t(`Bitti: ${moves} hamle. En az ${2 ** n - 1} hamle yeter.`, `Done in ${moves} moves. ${2 ** n - 1} are enough.`); }
    show(tally, stats([[t("Hamle", "Moves"), moves], [t("En az", "Minimum"), 2 ** n - 1, `T(${n}) = 2·T(${n - 1}) + 1 = 2·${2 ** (n - 1) - 1} + 1`]]));
  }
  const tally = h("div", {}), auto = h("div", {}), list = [];
  const st = stepper((i) => { pegs = [Array.from({ length: n }, (_, k) => n - k), [], []]; moves = 0; held = null; say.textContent = ""; for (const [, a, b] of list.slice(0, i)) { pegs[b].push(pegs[a].pop()); moves++; } draw(); }, { speed: 500 });
  const showAuto = () => { list.splice(0, list.length, ...A.hanoi(n)); show(auto, st.el); st.load(list.length + 1); };
  const size = slider({ label: t("Disk sayısı", "Disks"), min: 1, max: 7, step: 1, value: 3, format: String, onInput: (v) => { n = v; show(auto); reset(); } });
  show(out, board, say, tally, auto);
  tool(host, { title: t("Hanoi kulesi", "The Tower of Hanoi"), sub: t("Bir çubuğa basıp üstteki diski alın, sonra gideceği çubuğa basın.", "Press a peg to lift its top disk, then the peg it goes to."), controls: [size.el, h("div", { class: "btn-row" }, button(t("Baştan", "Restart"), () => { show(auto); reset(); }, "small"), button(t("Çözümü izle", "Watch the solution"), showAuto, "small"))], body: [out] });
  reset();
}

/** Lines in general position: each new one is cut by all earlier ones. */
export function lines(host) {
  const out = h("div", { class: "tool-body" }), W = 640, H = 330, paint = () => {
    const n = k.value, L = Array.from({ length: n }, (_, i) => { const a = (i * Math.PI) / 8.3 + 0.21, d = [0, 34, -46, 52, -20, 66, -72, 12][i]; return [W / 2 + d * Math.sin(a), H / 2 - d * Math.cos(a), Math.cos(a), Math.sin(a)]; }), cuts = [];
    if (n) { const [x, y, c, s] = L.at(-1); for (const [u, v, p, q] of L.slice(0, -1)) { const D = c * q - s * p, r = ((u - x) * q - (v - y) * p) / D; cuts.push([x + r * c, y + r * s]); } }
    show(out, e("svg", { viewBox: `0 0 ${W} ${H}`, class: "tool-svg", role: "img", "aria-label": t(`${n} doğru`, `${n} lines`) }, e("rect", { x: 1, y: 1, width: W - 2, height: H - 2, rx: 10, class: "fl" }), L.map(([x, y, c, s], i) => e("line", { x1: x - 900 * c, y1: y - 900 * s, x2: x + 900 * c, y2: y + 900 * s, class: i === n - 1 ? "ln hot" : "ln" })), cuts.map(([x, y]) => e("circle", { cx: x, cy: y, r: 5, class: "cut" }))),
      stats([[t("Doğru", "Lines"), n], [t("Yeni doğru üstünde kesişim", "Crossings on the new line"), Math.max(0, n - 1)], [t("Eklenen bölge", "Regions added"), n ? `+${n}` : "–"], [t("Bölge", "Regions"), A.lineRegions(n), `L(${n}) = ${n}·${n + 1}/2 + 1`, true]]), n > 0 && h("p", { class: "small" }, t(`Kırmızı doğru öncekileri ${n - 1} noktada kesiyor; bu noktalar onu ${n} parçaya ayırır ve her parça bir bölgeyi ikiye böler.`, `The red line meets the earlier ones in ${n - 1} point(s); they cut it into ${n} piece(s), and each piece splits one region in two.`)));
  };
  const k = slider({ label: t("Doğru sayısı n", "Lines n"), min: 0, max: 8, step: 1, value: 3, format: String, onInput: paint });
  tool(host, { title: t("Düzlemi doğrularla bölmek", "Cutting the plane with lines"), controls: [k.el], body: [out] });
  paint();
}

export function josephus(host) {
  const view = h("div", { class: "tool-body" }), W = 420;
  let n = 10, r = A.josephus(10);
  const st = stepper((i) => {
    const gone = new Set(r.order.slice(0, i)), now = r.order[i - 1], R = 150, m = Math.floor(Math.log2(n)), l = n - 2 ** m, end = i === r.order.length;
    show(view, h("div", { class: "tool-row" }, e("svg", { viewBox: `0 0 ${W} 350`, class: "tool-svg", role: "img", "aria-label": t(`${n} kişilik çember`, `A circle of ${n}`) }, Array.from({ length: n }, (_, k) => { const a = (2 * Math.PI * k) / n - Math.PI / 2, x = W / 2 + R * Math.cos(a), y = 175 + R * Math.sin(a), p = k + 1; return e("g", { class: `node ${p === now ? "hit" : gone.has(p) ? "gone" : end ? "T" : ""}` }, e("circle", { cx: x, cy: y, r: n > 24 ? 10 : 15 }), e("text", { x, y: y + 4, "text-anchor": "middle", style: n > 24 ? "font-size:10px" : null }, p)); })),
      h("div", { class: "tool-body" }, h("p", {}, t("Elenme sırası: ", "Order of elimination: "), h("b", {}, r.order.slice(0, i).join(", ") || "–")), end && h("p", { class: "say ok" }, t(`Kalan: ${r.survivor}`, `Survivor: ${r.survivor}`)), stats([[`n = 2ᵐ + l`, `${n} = ${2 ** m} + ${l}`], ["J(n) = 2l + 1", A.josephusJ(n), null, true], [t("İkilik düzende", "In binary"), `${n.toString(2)} → ${A.josephusJ(n).toString(2).padStart(m + 1, "0")}`, t("baştaki 1 sona geçer", "the leading 1 moves to the end")]]))));
  }, { speed: 600 });
  const k = slider({ label: "n", min: 2, max: 41, step: 1, value: 10, format: String, onInput: (v) => { n = v; r = A.josephus(n); st.load(r.order.length + 1); } });
  tool(host, { title: t("Josephus çemberi", "The Josephus circle"), sub: t("1'den başlayıp her ikinci kişi çıkar.", "Starting at 1, every second person leaves."), controls: [k.el], body: [view, st.el] });
  st.load(r.order.length + 1);
}

/** Choose simple functions, read off (α, β, γ), solve for A, B, C. */
export function repertoire(host) {
  const J = { name: "f(1) = α,  f(2n) = 2f(n) + β,  f(2n+1) = 2f(n) + γ", from: 1, eq: (f) => { const a = f(1), b = f(2) - 2 * f(1), c = f(3) - 2 * f(1); for (let n = 1; n < 20; n++) if (f(2 * n) !== 2 * f(n) + b || f(2 * n + 1) !== 2 * f(n) + c) return null; return [a, b, c]; }, basis: (n) => { const m = 2 ** Math.floor(Math.log2(n)), l = n - m; return [m, m - 1 - l, l]; }, fs: { "1": () => 1, n: (n) => n, "2ᵐ": (n) => 2 ** Math.floor(Math.log2(n)), "n²": (n) => n * n } };
  const S = { name: "R(0) = α,  R(n) = R(n−1) + β + γn", from: 0, eq: (f) => { const a = f(0), g = f(2) - 2 * f(1) + f(0), b = f(1) - f(0) - g; for (let n = 1; n < 20; n++) if (f(n) !== f(n - 1) + b + g * n) return null; return [a, b, g]; }, basis: (n) => [1, n, (n * (n + 1)) / 2], fs: { "1": () => 1, n: (n) => n, "n²": (n) => n * n, "n³": (n) => n ** 3 } };
  const KIND = { josephus: J, sum: S }, out = h("div", { class: "tool-body" }), chosen = new Set();
  const G = ["α", "β", "γ"], LET = ["A(n)", "B(n)", "C(n)"], term = (c, x, first) => (c === 0 ? "" : `${c < 0 ? (first ? "−" : " − ") : first ? "" : " + "}${Math.abs(c) === 1 ? "" : Math.abs(c)}${x}`);
  const comb = (v) => { let s = ""; v.forEach((c, i) => { s += term(c, LET[i], !s); }); return s || "0"; };
  const rank = (M) => { M = M.map((r) => [...r]); let r = 0; for (let c = 0; c < 3; c++) { const p = M.findIndex((x, i) => i >= r && Math.abs(x[c]) > 1e-9); if (p < 0) continue; [M[r], M[p]] = [M[p], M[r]]; for (let i = 0; i < M.length; i++) if (i !== r) { const q = M[i][c] / M[r][c]; M[i] = M[i].map((x, j) => x - q * M[r][j]); } r++; } return r; };
  const paint = () => {
    const K = KIND[pick.value], got = [...chosen].map((n) => [n, K.eq(K.fs[n])]), good = got.filter((x) => x[1]), r = rank(good.map((x) => x[1])), v = [vA.value, vB.value, vC.value];
    show(out, h("p", { class: "bigline" }, K.name), h("div", { class: "btn-row" }, h("span", { class: "small" }, t("Dağarcığa ekle: f(n) =", "Add to the repertoire: f(n) =")), Object.keys(K.fs).map((n) => h("button", { type: "button", class: "btn small", "aria-pressed": String(chosen.has(n)), onclick: () => { if (chosen.has(n)) chosen.delete(n); else chosen.add(n); paint(); } }, `${chosen.has(n) ? "✓ " : ""}${n}`))),
      got.length > 0 && h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("thead", {}, h("tr", {}, h("th", {}, "f(n)"), h("th", {}, "(α, β, γ)"), h("th", {}, t("verdiği denklem", "the equation it gives")))), h("tbody", {}, got.map(([n, x]) => h("tr", { class: x ? null : "breaks" }, h("th", {}, n), h("td", {}, x ? `(${x.join(", ").replace(/-/g, "−")})` : t("yok", "none")), h("td", {}, x ? `${comb(x)} = ${n}` : t("hiçbir sabit üçlüsü bu f'yi vermez", "no constants give this f"))))))),
      h("p", { class: `say ${r === 3 ? "ok" : ""}`, role: "status" }, r === 3 ? t("✓ Üç bağımsız denklem: A, B, C bulundu.", "✓ Three independent equations: A, B and C are found.") : t(`${r} bağımsız denklem var, 3 gerekiyor.`, `${r} independent equation(s); 3 are needed.`)),
      r === 3 && [h("p", { class: "bigline" }, K === J ? t("A(n) = 2ᵐ,  B(n) = 2ᵐ − 1 − l,  C(n) = l   (n = 2ᵐ + l)", "A(n) = 2ᵐ,  B(n) = 2ᵐ − 1 − l,  C(n) = l   (n = 2ᵐ + l)") : "A(n) = 1,  B(n) = n,  C(n) = n(n+1)/2"), h("div", { class: "fig-controls" }, vA.el, vB.el, vC.el), v.every(Number.isFinite) && h("div", { class: "table-scroll" }, h("table", { class: "truth" }, h("tbody", {}, h("tr", {}, h("th", {}, "n"), Array.from({ length: 10 }, (_, i) => h("td", {}, i + K.from))), h("tr", {}, h("th", {}, "Aα + Bβ + Cγ"), Array.from({ length: 10 }, (_, i) => h("td", {}, fmt(K.basis(i + K.from).reduce((s, x, j) => s + x * v[j], 0), 4)))))))]);
  };
  const pick = select({ label: t("Yineleme", "Recurrence"), options: Object.entries(KIND).map(([k, x]) => [k, x.name]), value: "josephus", onChange: () => { chosen.clear(); paint(); } }), num = (l, v) => field({ label: l, value: v, number: true, width: 4, onInput: () => paintLater() });
  // the fields are part of what is repainted: repaint on change, once typing stops, and keep the focus
  let wait; const paintLater = () => { clearTimeout(wait); wait = setTimeout(() => { const a = document.activeElement; paint(); a?.focus?.(); }, 350); };
  const vA = num(G[0], 1), vB = num(G[1], -1), vC = num(G[2], 1);
  tool(host, { title: t("Dağarcık yöntemi", "The repertoire method"), sub: t("Basit f'ler seçin; her biri A, B, C için bir denklem verir.", "Choose simple f's; each gives an equation for A, B, C."), controls: [pick.el], body: [out] });
  paint();
}
