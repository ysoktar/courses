// Gas tools: a piston with moving molecules, the speed distribution, ideal against real.
import { h, t, fmt, fix, tool, choice, slider, select, stats, chart, sample, show } from "../lib/ui.js";
import { idealP, vanDerWaals, maxwell, rmsSpeed, CONST } from "../lib/chem.js";

/** Three of P, V, n, T are set; the fourth answers. */
export function piston(host) {
  const canvas = h("canvas", { width: 560, height: 260, class: "tool-svg", role: "img", "aria-label": t("Pistonlu kapta hareket eden gaz molekülleri", "Gas molecules moving in a cylinder with a piston") }), out = h("div", { class: "tool-body" });
  const g = canvas.getContext("2d"), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const S = { P: 1, V: 24.4, n: 1, T: 298 }, parts = Array.from({ length: 80 }, (_, i) => { const a = i * 2.4; return { x: (i * 0.7549) % 1, y: (i * 0.5698) % 1, dx: Math.cos(a), dy: Math.sin(a), s: 0.6 + ((i * 7) % 10) / 12 }; });
  let last = 0, seen = false;
  const width = () => 80 + 440 * Math.min(1, S.V / 60);
  const draw = (dt) => {
    const css = getComputedStyle(host), w = width(), count = Math.max(4, Math.round(S.n * 25)), v = 0.09 * Math.sqrt(S.T);
    g.clearRect(0, 0, 560, 260);
    g.fillStyle = css.getPropertyValue("--water"); g.fillRect(10, 30, w, 200);
    g.fillStyle = css.getPropertyValue("--s1");
    for (const p of parts.slice(0, count)) {
      p.x += (p.dx * p.s * v * dt) / w; p.y += (p.dy * p.s * v * dt) / 200;
      if (p.x < 0 || p.x > 1) { p.dx *= -1; p.x = Math.min(1, Math.max(0, p.x)); }
      if (p.y < 0 || p.y > 1) { p.dy *= -1; p.y = Math.min(1, Math.max(0, p.y)); }
      g.beginPath(); g.arc(16 + p.x * (w - 12), 36 + p.y * 188, 4.5, 0, 7); g.fill();
    }
    g.strokeStyle = css.getPropertyValue("--text-2"); g.lineWidth = 3; g.strokeRect(10, 30, 540, 200);
    g.fillStyle = css.getPropertyValue("--accent"); g.fillRect(10 + w, 32, 12, 196); g.fillRect(22 + w, 122, 540 - w - 12, 12);
  };
  const loop = (now) => { if (!host.isConnected) return; if (seen) draw(Math.min(40, now - last) / 16); last = now; requestAnimationFrame(loop); };
  const paint = () => {
    const k = solve.value;
    for (const key of "PVnT") { if (key !== k) S[key] = ctl[key].value; ctl[key].disabled = key === k; }
    S[k] = k === "P" ? idealP(S.n, S.T, S.V) : k === "V" ? (S.n * CONST.R * S.T) / S.P : k === "n" ? (S.P * S.V) / (CONST.R * S.T) : (S.P * S.V) / (S.n * CONST.R);
    ctl[k].value = S[k];
    const unit = { P: "atm", V: "L", n: "mol", T: "K" };
    show(out, stats("PVnT".split("").map((q) => [q === k ? t(`${q} (hesaplanan)`, `${q} (calculated)`) : q, `${fmt(S[q])} ${unit[q]}`, q === "T" ? `${fmt(S.T - 273.15)} °C` : null, q === k])),
      h("p", { class: "say" }, `P·V = ${fmt(S.P * S.V)} L·atm`, " · ", `n·R·T = ${fmt(S.n * CONST.R * S.T)} L·atm`));
    if (still || !seen) draw(0);
  };
  const ctl = {
    P: slider({ label: t("Basınç P", "Pressure P"), min: 0.2, max: 5, step: 0.05, value: S.P, format: (v) => `${fmt(v)} atm`, onInput: paint }), V: slider({ label: t("Hacim V", "Volume V"), min: 5, max: 60, step: 0.1, value: S.V, format: (v) => `${fmt(v)} L`, onInput: paint }),
    n: slider({ label: t("Mol sayısı n", "Moles n"), min: 0.2, max: 3, step: 0.05, value: S.n, format: (v) => `${fmt(v)} mol`, onInput: paint }), T: slider({ label: t("Sıcaklık T", "Temperature T"), min: 100, max: 800, step: 1, value: S.T, format: (v) => `${fmt(v)} K`, onInput: paint }),
  };
  const solve = choice({ label: t("Hangisi yanıt versin?", "Which one responds?"), options: "PVnT".split("").map((q) => [q, q]), value: "P", onChange: paint });
  tool(host, { title: t("Pistonlu kap: PV = nRT", "A cylinder with a piston: PV = nRT"), sub: t("P'yi serbest bırakıp hacmi yarıya indirin (Boyle). V'yi serbest bırakıp sıcaklığı iki katına çıkarın (Charles).", "Let P respond and halve the volume (Boyle). Let V respond and double the temperature (Charles)."), controls: [solve.el, ...Object.values(ctl).map((c) => c.el)], body: [canvas, out] });
  new IntersectionObserver((e) => { seen = e.at(-1).isIntersecting; }).observe(canvas);
  paint();
  if (!still) requestAnimationFrame(loop);
}

const GASES = { He: 4.003, "H2O": 18.02, N2: 28.01, O2: 32.0, CO2: 44.01, Xe: 131.29 };
/** Maxwell–Boltzmann: two gases, or one gas at two temperatures. */
export function speeds(host) {
  const out = h("div", { class: "tool-body" }), options = Object.keys(GASES).map((k) => [k, k.replace(/\d/g, (d) => "₀₁₂₃"[d])]), label = (k) => options.find(([v]) => v === k)[1];
  const paint = () => {
    const A = [GASES[a.value], Ta.value], B = [GASES[b.value], Tb.value], top = 1.12 * Math.max(...[A, B].map(([M, T]) => maxwell(Math.sqrt((2 * CONST.RJ * T) / (M / 1000)), T, M))), max = Math.min(3500, Math.ceil((2.6 * Math.max(rmsSpeed(A[1], A[0]), rmsSpeed(B[1], B[0]))) / 100) * 100);
    const series = [[a, A, "var(--s1)"], [b, B, "var(--s2)"]].map(([g, [M, T], color]) => ({ name: `${label(g.value)}, ${fmt(T)} K`, color, area: true, points: sample((v) => maxwell(v, T, M) * 1000, 0, max) }));
    const ra = rmsSpeed(A[1], A[0]), rb = rmsSpeed(B[1], B[0]);
    show(out, chart({ x: { label: t("Hız (m/s)", "Speed (m/s)"), min: 0, max }, y: { label: t("Moleküllerin payı (binde / m/s)", "Share of molecules (‰ per m/s)"), min: 0, max: top * 1000 }, series }),
      stats([[t(`kök ort. kare hızı, ${series[0].name}`, `rms speed, ${series[0].name}`), `${fmt(ra)} m/s`], [t(`kök ort. kare hızı, ${series[1].name}`, `rms speed, ${series[1].name}`), `${fmt(rb)} m/s`], [t("Oran", "Ratio"), fmt(ra / rb), "√(T₁M₂ / T₂M₁)", true]]));
  };
  const a = select({ label: t("1. gaz", "Gas 1"), options, value: "N2", onChange: paint }), Ta = slider({ label: "T₁", min: 100, max: 1500, step: 10, value: 300, format: (v) => `${v} K`, onInput: paint }), b = select({ label: t("2. gaz", "Gas 2"), options, value: "N2", onChange: paint }), Tb = slider({ label: "T₂", min: 100, max: 1500, step: 10, value: 1000, format: (v) => `${v} K`, onInput: paint });
  tool(host, { title: t("Moleküller ne kadar hızlı?", "How fast are the molecules?"), sub: t("Önce aynı gazı iki sıcaklıkta, sonra iki gazı aynı sıcaklıkta karşılaştırın.", "First compare one gas at two temperatures, then two gases at the same temperature."), controls: [a.el, Ta.el, b.el, Tb.el], body: [out] });
  paint();
}

const VDW = { H2: [0.2444, 0.02661], He: [0.0341, 0.0237], N2: [1.39, 0.0391], CO2: [3.59, 0.0427], NH3: [4.17, 0.0371], H2O: [5.46, 0.0305] };
/** Compressibility: how far a real gas strays from PV/nRT = 1. */
export function realgas(host) {
  const out = h("div", { class: "tool-body" });
  const paint = () => {
    const [a, b] = VDW[gas.value], T = temp.value, curve = [];
    // follow the volume down from a dilute gas; pressure must keep rising (below that the gas would condense)
    let last = 0;
    for (let V = 60; V > b * 1.15; V *= 0.985) { const P = vanDerWaals(1, T, V, a, b); if (P < last || P > 620) break; last = P; curve.push([P, (P * V) / (CONST.R * T)]); }
    const V = vol.value, Pi = idealP(1, T, V), Pr = vanDerWaals(1, T, V, a, b);
    show(out, chart({ x: { label: "P (atm)", min: 0, max: 600 }, y: { label: "PV / nRT", min: 0, max: 2.5 }, series: [{ name: gas.value, color: "var(--accent)", points: curve }], guides: [{ y: 1, label: t("ideal gaz", "ideal gas") }], height: 270 }),
      stats([[t("İdeal gaz basıncı", "Ideal gas pressure"), `${fmt(Pi)} atm`], [t("van der Waals basıncı", "van der Waals pressure"), Pr > 0 ? `${fmt(Pr)} atm` : t("sıvılaşır", "it condenses")], [t("Fark", "Difference"), Pr > 0 ? `${fix((100 * (Pr - Pi)) / Pi, 1)} %` : "–", null, true]]));
  };
  const gas = choice({ label: t("Gaz", "Gas"), options: Object.keys(VDW).map((k) => [k, k.replace(/\d/g, (d) => "₀₁₂₃"[d])]), value: "CO2", onChange: paint }), temp = slider({ label: t("Sıcaklık", "Temperature"), min: 200, max: 1000, step: 10, value: 320, format: (v) => `${v} K`, onInput: paint }), vol = slider({ label: t("1 molün hacmi", "Volume of 1 mol"), min: 0.1, max: 25, step: 0.1, value: 1, format: (v) => `${fix(v, 1)} L`, onInput: paint });
  tool(host, { title: t("Gerçek gaz idealden ne kadar sapar?", "How far does a real gas stray from ideal?"), sub: t("Eğri 1'in altındaysa çekimler, üstündeyse moleküllerin hacmi baskındır.", "Below 1 the attractions win, above 1 the molecules' own volume wins."), controls: [gas.el, temp.el, vol.el], body: [out] });
  paint();
}
