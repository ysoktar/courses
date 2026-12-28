// Tools for parametric and polar curves: a point that moves, an address by distance and direction, polar graphs and their sectors.
import { h, t, tool, slider, button, field, show } from "../../../shared/js/ui.js";
import { compile, diff, parse, tex } from "../../../shared/js/calc/expr.js";
import { formula } from "../../../shared/js/calc/input.js";
import { live, piText, plane } from "../../../shared/js/calc/plane.js";
import { m, n, nt } from "../../../shared/js/calc/math.js";
import { exactly } from "../../../shared/js/calc/study.js";
import { integral } from "../../../shared/js/stats/num.js";

const at = (s) => { try { return compile(parse(String(s), ""), "")(); } catch { return NaN; } };
const PI = Math.PI, chip = (text, go) => h("button", { type: "button", class: "chip-btn", onclick: go }, text);
/** A window that holds the points, the same unit on both axes */
const frame = (pts, least = 1) => { const p = pts.filter((q) => q.every((z) => Number.isFinite(z) && Math.abs(z) < 60)), X = p.map((q) => q[0]), Y = p.map((q) => q[1]), lim = (l) => [Math.min(0, ...l), Math.max(0, ...l)], [a, b] = lim(X), [c, d] = lim(Y), e = Math.max(least, (b - a) * 0.12, (d - c) * 0.12); return [a - e, b + e, c - e, d + e]; };
/** Runs a value from a to b in about `sec` seconds; a second press stops it. */
function runner(set, range, sec = 6) {
  let on = 0; const b = button(t("▶ Oynat", "▶ Play"), () => { if (on) { stop(); return; } let last = null; b.textContent = t("❚❚ Durdur", "❚❚ Stop"); const step = (now) => { if (!on || !b.isConnected) return; const [lo, hi, v] = range(); const d = last === null ? 0 : (now - last) / 1000; last = now; const w = v >= hi - 1e-9 && d === 0 ? lo : v + ((hi - lo) * d) / sec; set(Math.min(hi, w)); if (w >= hi) stop(); else on = requestAnimationFrame(step); }; on = requestAnimationFrame(step); }, "primary");
  const stop = () => { cancelAnimationFrame(on); on = 0; b.textContent = t("▶ Oynat", "▶ Play"); }; return b;
}

const PATHS = [["2cos t", "2sin t", "0", "2pi", ["çember", "circle"]], ["3cos t", "2sin t", "0", "2pi", ["elips", "ellipse"]], ["t-sin t", "1-cos t", "0", "4pi", ["sikloid", "cycloid"]], ["t^2-1", "t^3-t", "-1.6", "1.6", ["halka", "loop"]], ["cos(t)^3", "sin(t)^3", "0", "2pi", ["astroid", "astroid"]], ["1+2t", "3-t", "-1", "2", ["doğru", "line"]], ["2sin(2t)", "2sin(3t)", "0", "2pi", ["Lissajous", "Lissajous"]], ["e^(-t/5) cos(t)*3", "e^(-t/5) sin(t)*3", "0", "4pi", ["sarmal", "spiral"]]];
/** x(t), y(t) and the point that runs along them */
export function trail(host) {
  const d = host.dataset, X = formula({ label: "x(t) =", name: "x", vars: "t", value: d.x ?? "3cos t", onRead: () => paint() }), Y = formula({ label: "y(t) =", name: "y", vars: "t", value: d.y ?? "2sin t", onRead: () => paint() }), A = field({ label: t("t başı", "t from"), value: d.a ?? "0", width: 4, onInput: () => setup() }), B = field({ label: t("t sonu", "t to"), value: d.b ?? "2pi", width: 4, onInput: () => setup() });
  const T = slider({ label: "t", min: 0, max: 1, step: 0.001, value: Number(d.at ?? 0.14), format: (q) => nt(when(q), 2), onInput: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" }), wheel = "wheel" in d;
  function when(q) { const a = at(A.value), b = at(B.value); return a + (b - a) * q; }
  const setup = () => { T.value = Number(T.value); paint(); };
  const paint = () => {
    const a = at(A.value), b = at(B.value); if (!X.now || !Y.now || !(a < b)) return; const x = X.now.f, y = Y.now.f, s = when(T.value), dx = compile(diff(X.now.ast, "t"), "t"), dy = compile(diff(Y.now.ast, "t"), "t"), pts = (u, w) => Array.from({ length: 301 }, (_, i) => { const q = u + ((w - u) * i) / 300; return [x(q), y(q)]; }).filter((q) => q.every(Number.isFinite)), all = pts(a, b), v = [dx(s), dy(s)], speed = Math.hypot(...v), L = integral((q) => Math.hypot(dx(q), dy(q)), a, Math.max(a + 1e-9, s), 60), view = frame(all, 0.6), k = 0.6;
    show(pic, plane({ view, height: 340, equal: true, read: false, items: [{ path: all, color: "var(--grid)", thin: false }, ...(wheel ? [{ path: Array.from({ length: 41 }, (_, i) => [s + Math.cos((PI * i) / 20), 1 + Math.sin((PI * i) / 20)]), color: "var(--s4)", thin: true }, { seg: [s, 1, x(s), y(s)], color: "var(--s4)" }] : []), { path: pts(a, s), color: "var(--s1)" }, ...(speed > 1e-6 ? [{ seg: [x(s), y(s), x(s) + v[0] * k, y(s) + v[1] * k], color: "var(--s2)", arrow: true }] : []), { at: [x(a), y(a)], color: "var(--text-2)" }, { at: [x(s), y(s)], label: `t = ${nt(s, 2)}` }] }));
    show(say, m(`\\((x, y) = (${n(x(s), 2)}${t(";\\, ", ", ")}${n(y(s), 2)}), \\qquad \\frac{dy}{dx} = \\frac{dy/dt}{dx/dt} = \\frac{${n(v[1], 2)}}{${n(v[0], 2)}}${Math.abs(v[0]) < 1e-6 ? (Math.abs(v[1]) < 1e-6 ? t("\\;\\text{(belirsiz)}", "\\;\\text{(undefined)}") : t("\\;\\text{(teğet dikey)}", "\\;\\text{(vertical tangent)}")) : ` = ${n(v[1] / v[0], 3)}`}\\)`, "p"), m(`\\(${t("\\text{hız}", "\\text{speed}")} = ${n(speed, 3)}, \\qquad ${t("\\text{alınan yol}", "\\text{distance so far}")} = ${n(L, 3)}\\)`, "p"));
  };
  const chips = h("div", { class: "fm-ex" }, PATHS.map(([p, q, a, b, name]) => chip(t(...name), () => { X.value = p; Y.value = q; A.value = a; B.value = b; paint(); })));
  tool(host, { title: wheel ? t("Yuvarlanan tekerlek", "A rolling wheel") : t("Hareket eden nokta", "A moving point"), sub: t("t bir saat. Her an için x ve y ayrı ayrı hesaplanır; turuncu ok hızın yönüdür.", "t is a clock. At each moment x and y are worked out separately; the orange arrow is the velocity."), controls: [X.el, Y.el, A.el, B.el, T.el, runner((q) => { T.value = q; paint(); }, () => [0, 1, T.value])], body: [wheel ? null : chips, pic, say] });
  paint();
}

/** The polar grid: circles and rays */
const web = (R, step) => ({ nodes: (X, Y, s) => { const u = X(1) - X(0), out = []; for (let r = step; r <= R * 1.6; r += step) out.push(s("circle", { cx: X(0), cy: Y(0), r: r * u, class: "ch-grid", fill: "none" })); for (let i = 0; i < 12; i++) out.push(s("line", { x1: X(0), y1: Y(0), x2: X(R * 2 * Math.cos((i * PI) / 6)), y2: Y(R * 2 * Math.sin((i * PI) / 6)), class: "ch-grid" })); return out; } });
/** One point, many polar names */
export function address(host) {
  let r = Number(host.dataset.r ?? 2), g = at(host.dataset.g ?? "pi/6"); const say = h("div", { class: "big-f" });
  const G = slider({ label: "θ", min: -24, max: 48, step: 1, value: Math.round((g * 12) / PI), format: (q) => piText((q * PI) / 12), onInput: (q) => { g = (q * PI) / 12; paint(); } }), Rr = slider({ label: "r", min: -3, max: 3, step: 0.25, value: r, format: (q) => nt(q, 2), onInput: (q) => { r = q; paint(); } });
  const c = live(() => { const x = r * Math.cos(g), y = r * Math.sin(g), arc = Array.from({ length: 61 }, (_, i) => [0.6 * Math.cos((g * i) / 60), 0.6 * Math.sin((g * i) / 60)]); return { view: [-3.4, 3.4, -3.3, 3.3], height: 380, width: 440, equal: true, grid: false, read: false, items: [web(3.4, 1), { seg: [0, 0, 3.6 * Math.cos(g), 3.6 * Math.sin(g)], color: "var(--s4)", thin: true }, { path: arc, color: "var(--s4)" }, { seg: [0, 0, x, y], color: r < 0 ? "var(--s8)" : "var(--s1)" }, { at: [x, y], label: "P", drag: (p, q) => { const R = Math.min(3, Math.round(Math.hypot(p, q) * 4) / 4); if (R < 0.2) return; let w = Math.round((Math.atan2(q, p) * 12) / PI); if (w < 0) w += 24; r = R; g = (w * PI) / 12; G.value = w; Rr.value = r; paint(); } }] }; });
  const paint = () => {
    c.paint(); const p = (q) => piTex(q), other = [[r, g + 2 * PI], [r, g - 2 * PI], [-r, g + PI], [-r, g - PI]].map(([a, b]) => `(${n(a)}${t(";\\, ", ", ")}${p(b)})`);
    show(say, m(`\\(P = (r, \\theta) = (${n(r)}${t(";\\, ", ", ")}${p(g)}) \\quad\\Rightarrow\\quad x = r\\cos\\theta = ${exactly(r * Math.cos(g), 3)}, \\quad y = r\\sin\\theta = ${exactly(r * Math.sin(g), 3)}\\)`, "p"), m(r === 0 ? t("r = 0: açı ne olursa olsun kutup noktası.", "r = 0: the pole, whatever the angle.") : t(`Aynı noktanın başka adları: \\(${other.join(",\\; ")}\\)`, `Other names of the same point: \\(${other.join(",\\; ")}\\)`), "p"));
  };
  tool(host, { title: t("Uzaklık ve yön", "Distance and direction"), sub: t("Noktayı sürükleyin ya da r'yi eksi yapın: ok, ışının ters yönüne gider (kırmızı).", "Pull the point, or make r negative: the arrow goes the opposite way from the ray (red)."), controls: [Rr.el, G.el], body: [c.el, say] });
  paint();
}
const piTex = (q) => { const k = Math.round((q * 12) / PI); if (Math.abs((k * PI) / 12 - q) > 1e-9) return n(q, 3); if (!k) return "0"; const g = (a, b) => (b ? g(b, a % b) : a), u = g(Math.abs(k), 12), a = Math.abs(k) / u, b = 12 / u, s = `${a === 1 ? "" : a}\\pi`; return `${k < 0 ? "-" : ""}${b === 1 ? s : `\\frac{${s}}{${b}}`}`; };

const POLAR = [["1+cos(theta)", ["kardioid", "cardioid"]], ["1+2cos(theta)", ["iç halkalı limaçon", "limaçon with a loop"]], ["2+sin(theta)", ["limaçon", "limaçon"]], ["2sin(3theta)", ["üç yapraklı gül", "three-petal rose"]], ["2cos(2theta)", ["dört yapraklı gül", "four-petal rose"]], ["2cos(theta)", ["çember", "circle"]], ["sqrt(4cos(2theta))", ["lemniskat", "lemniscate"]], ["theta/3", ["sarmal", "spiral"]]];
/** r = f(θ) beside its graph over θ */
export function polar(host) {
  const F = formula({ label: "r(θ) =", name: "r", vars: "θ", value: host.dataset.f ?? "1+2cos(theta)", onRead: () => paint() }), T = slider({ label: "θ", min: 0, max: 1, step: 0.002, value: Number(host.dataset.at ?? 0.4), format: (q) => `${nt(q * 2, 2)}π`, onInput: () => paint() }), left = h("div", {}), right = h("div", {}), say = h("p", { class: "big-f" });
  const paint = () => {
    if (!F.now) return; const f = F.now.f, g = T.value * 2 * PI, P = (q) => { const r = f(q); return [r * Math.cos(q), r * Math.sin(q)]; }, pts = (a, b) => { const out = [[]]; for (let i = 0; i <= 480; i++) { const q = P(a + ((b - a) * i) / 480); if (q.every(Number.isFinite)) out.at(-1).push(q); else if (out.at(-1).length) out.push([]); } return out.filter((l) => l.length > 1); }, all = pts(0, 2 * PI), v = frame(all.flat(), 0.4), r = f(g), R = Math.max(...v.map(Math.abs)), ys = Array.from({ length: 97 }, (_, i) => f((i * PI) / 48)).filter(Number.isFinite), lo = Math.min(0, ...ys), hi = Math.max(0, ...ys);
    show(right, plane({ view: v, height: 330, width: 400, equal: true, grid: false, read: false, label: t("Kutupsal grafik", "Polar graph"), items: [web(R, R > 4 ? 2 : 1), ...all.map((p) => ({ path: p, color: "var(--axis)", thin: true })), ...pts(0, Math.max(1e-6, g)).map((p) => ({ path: p, color: "var(--s1)" })), { seg: [0, 0, R * 1.5 * Math.cos(g), R * 1.5 * Math.sin(g)], color: "var(--s4)", thin: true }, ...(Number.isFinite(r) ? [{ seg: [0, 0, ...P(g)], color: r < 0 ? "var(--s8)" : "var(--s2)" }, { at: P(g) }] : [])] }));
    show(left, plane({ view: [-0.35, 2 * PI + 0.35, lo - 0.4, hi + 0.5], height: 330, width: 400, pi: true, xName: "θ", yName: "r", items: [{ f, color: "var(--axis)", from: 0, to: 2 * PI }, { f, color: "var(--s1)", from: 0, to: Math.max(1e-6, g), read: false }, ...(Number.isFinite(r) ? [{ seg: [g, 0, g, r], color: r < 0 ? "var(--s8)" : "var(--s2)" }, { at: [g, r] }] : [])] }));
    show(say, m(Number.isFinite(r) ? `\\(\\theta = ${n(g, 2)}, \\qquad r = ${n(r, 3)}\\)${r < 0 ? t(" (r eksi: nokta, ışının karşı tarafında)", " (r is negative: the point lies across from the ray)") : ""}` : t("Bu yönde eğrinin noktası yok (kökün içi eksi).", "The curve has no point in this direction (negative under the root).")));
  };
  tool(host, { title: t("Kutupsal grafik nasıl çizilir?", "How a polar graph is drawn"), sub: t("Solda r'nin θ'ya göre grafiği, sağda eğrinin kendisi. Soldaki yükseklik, sağdaki uzaklıktır.", "On the left r as a graph over θ, on the right the curve itself. The height on the left is the distance on the right."), controls: [F.el, T.el, runner((q) => { T.value = q; paint(); }, () => [0, 1, T.value], 8)], body: [h("div", { class: "fm-ex" }, POLAR.map(([f, name]) => chip(t(...name), () => { F.value = f; paint(); }))), h("div", { class: "pair" }, left, right), say] });
  paint();
}

/** ½∫r²dθ by sectors, or between two curves */
export function sectors(host) {
  const F = formula({ label: h("span", {}, h("i", { class: "sw", style: { background: "var(--s1)" } }), t("dış r =", "outer r =")), name: "r_1", vars: "θ", value: host.dataset.f ?? "2(1+cos(theta))", onRead: () => paint() }), G = formula({ label: h("span", {}, h("i", { class: "sw", style: { background: "var(--s2)" } }), t("iç r =", "inner r =")), name: "r_2", vars: "θ", value: host.dataset.g ?? "0", onRead: () => paint() }), A = field({ label: "α =", value: host.dataset.a ?? "0", width: 5, onInput: () => paint() }), B = field({ label: "β =", value: host.dataset.b ?? "2pi", width: 5, onInput: () => paint() }), N = slider({ label: t("dilim sayısı", "sectors"), min: 2, max: 60, step: 1, value: 12, format: String, onInput: () => paint() }), pic = h("div", {}), say = h("div", { class: "big-f" });
  const paint = () => {
    const a = at(A.value), b = at(B.value); if (!F.now || !G.now || !(a < b)) return; const f = F.now.f, g = G.now.f, k = N.value, P = (r, q) => [r * Math.cos(q), r * Math.sin(q)], curve = (fn, u, w) => Array.from({ length: 241 }, (_, i) => { const q = u + ((w - u) * i) / 240; return P(fn(q), q); }).filter((p) => p.every(Number.isFinite)), whole = curve(f, 0, 2 * PI), d = (b - a) / k; let S = 0;
    const cut = Array.from({ length: k }, (_, i) => { const u = a + i * d, q = u + d / 2, r = f(q), s = g(q); if (!Number.isFinite(r) || !Number.isFinite(s)) return null; S += ((r * r - s * s) / 2) * d; const arc = (z, rev) => { const l = Array.from({ length: 9 }, (_, j) => P(z, u + (d * j) / 8)); return rev ? l.toReversed() : l; }; return { path: [...arc(r), ...arc(s, true)], close: true, fill: r * r >= s * s ? "var(--s3)" : "var(--s8)", color: r * r >= s * s ? "var(--s3)" : "var(--s8)", thin: true }; }).filter(Boolean);
    const v = integral((q) => (f(q) ** 2 - g(q) ** 2) / 2, a, b, 80), zero = tex(G.now.ast) === "0", sq = (x) => (/^[a-z0-9]$/.test(x) ? `${x}^2` : `\\left(${x}\\right)^2`);
    show(pic, plane({ view: frame([...whole, ...(zero ? [] : curve(g, 0, 2 * PI))], 0.4), height: 360, equal: true, read: false, items: [...cut, { path: whole, color: "var(--s1)" }, ...(zero ? [] : [{ path: curve(g, 0, 2 * PI), color: "var(--s2)" }]), ...[a, b].map((q) => ({ seg: [0, 0, ...P(Math.max(Math.abs(f(q)) || 0, 0.6) * 1.15, q)], color: "var(--s4)", dash: true }))] }));
    const pi = exactly(v / PI); show(say, m(Number.isFinite(v) ? `\\(A = \\int_{${piTex(a)}}^{${piTex(b)}} \\tfrac12\\left[${sq(tex(F.now.ast))}${zero ? "" : ` - ${sq(tex(G.now.ast))}`}\\right]d\\theta = ${/^-?(\d+|\\frac\{\d+\}\{\d+\})$/.test(pi) && pi !== "0" ? `${pi === "1" ? "" : pi}\\pi \\approx ` : ""}${n(v, 4)}\\)` : t("r bu açıların bir kısmında tanımsız: α ve β'yı daraltın.", "r has no value for some of these angles: narrow α and β."), "p"), m(`\\(${t(`\\text{${k} dilimin toplamı}`, `\\text{sum of ${k} sectors}`)} = ${n(S, 4)}\\)`, "p"));
  };
  tool(host, { title: t("Dilimlerle alan", "Area by sectors"), sub: t("Her parça bir daire dilimi: alanı ½ r² Δθ. α ile β, eğrinin bir kez dolaşıldığı aralık olmalı.", "Each piece is a sector of a disc with area ½ r² Δθ. From α to β the curve must be run through once."), controls: [F.el, G.el, A.el, B.el, N.el], body: [pic, say] });
  paint();
}
