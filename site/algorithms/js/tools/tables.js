// Exercises for the hand: filling the table of a dynamic program, putting a proof in order, beating a rule, exchanging jobs.
import { h, t, button, choice, field, select, show, stats, tool } from "../../../shared/js/ui.js";
import { stage } from "../../../shared/stage/stage.js";
import { ALGORITHMS } from "../lib/all.js";
import { COUNTERS, beaten } from "../lib/counter.js";
import { bars } from "../lib/dp.js";
import { drawInput, readInput, startValues, writeInput } from "../lib/inputs.js";
import { play } from "../lib/play.js";

const two = (p) => t(...p);
/** What the table of an algorithm holds at the end: { rows, cols: [first, last], at(i, j) → value or undefined, given(i, j), head } */
const TABLES = {
  lcs: ({ in: { X, Y }, C }) => ({ rows: [0, X.length], cols: [0, Y.length], at: (i, j) => C.a[i].a[j], given: (i, j) => !i || !j, rowHead: (i) => (i ? X[i - 1] : "–"), colHead: (j) => (j ? Y[j - 1] : "–"), id: (i, j) => `t${i}_${j}` }),
  knapsack: ({ in: { I, W }, V }) => ({ rows: [0, I.length], cols: [0, W], at: (i, j) => V.a[i].a[j], given: (i) => !i, rowHead: (i) => (i ? I[i - 1].join(":") : "–"), colHead: String, id: (i, j) => `t${i}_${j}` }),
  chain: ({ n, M }) => ({ rows: [1, n], cols: [1, n], at: (i, j) => (i <= j ? M.a[i - 1].a[j - 1] : undefined), given: (i, j) => i === j, rowHead: (i) => `i=${i}`, colHead: (j) => `j=${j}`, id: (i, j) => `t${i}_${j}` }),
  coins: ({ in: { n }, C }) => ({ rows: [0, 0], cols: [0, n], at: (i, j) => C[j], given: (i, j) => !j, rowHead: () => "C", colHead: String, id: (i, j) => `a${j}` }),
  weighted: ({ jobs, M }) => ({ rows: [0, 0], cols: [0, jobs.length], at: (i, j) => M[j], given: (i, j) => !j, rowHead: () => "M", colHead: String, id: (i, j) => `a${j}` }),
};
export function fill(host) {
  const name = host.dataset.name, def = ALGORITHMS[name], input = startValues(def), body = h("div", { class: "ds" });
  for (const [k, f] of Object.entries(def.input)) if (host.dataset[k.toLowerCase()] !== undefined) input[k] = readInput(f, host.dataset[k.toLowerCase()]).value;
  const build = (values) => {
    const run = play(def, values), T = TABLES[name](run.s), say = h("p", { class: "ds-note", role: "status" }), boxes = [], note = (id) => run.frames.find((f) => f.scene.nodes.some((n) => n.id === id && n.tone === "new") && f.line !== "try")?.note;
    let now = null;
    const mark = (b, always) => { const v = b.input.value.trim(); b.input.classList.toggle("ok", v !== "" && Number(v) === b.want); b.input.classList.toggle("no", v !== "" && Number(v) !== b.want); if (always && v === "") b.input.classList.add("no"); };
    const total = () => { const good = boxes.filter((b) => Number(b.input.value) === b.want && b.input.value.trim() !== "").length; return [good, boxes.length]; };
    const move = (b, dj, di) => { const x = boxes.find((o) => o.i === b.i + di && o.j === b.j + dj); x?.input.focus(); };
    const cellOf = (i, j) => { const v = T.at(i, j); if (v === undefined) return h("td", { class: "off" }); if (T.given(i, j)) return h("td", { class: "given" }, String(v)); const input = h("input", { type: "text", inputmode: "numeric", autocomplete: "off", "aria-label": `${T.rowHead(i)}, ${T.colHead(j)}` }), b = { i, j, want: v, input, id: T.id(i, j) }; boxes.push(b); input.addEventListener("focus", () => { now = b; }); input.addEventListener("change", () => { mark(b); const [g, n] = total(); say.textContent = g === n ? t("✓ Tablo tamam.", "✓ The table is complete.") : input.classList.contains("no") ? t("Bu hücre doğru değil. Hangi hücrelerden geliyor?", "This cell is not right. Which cells does it come from?") : ""; }); input.addEventListener("keydown", (e) => { const d = { ArrowUp: [0, -1], ArrowDown: [0, 1], Enter: [1, 0] }[e.key]; if (d) { e.preventDefault(); move(b, ...d); } }); return h("td", {}, input); };
    const rows = []; for (let i = T.rows[0]; i <= T.rows[1]; i++) { const tds = []; for (let j = T.cols[0]; j <= T.cols[1]; j++) tds.push(cellOf(i, j)); rows.push(h("tr", {}, h("th", {}, T.rowHead(i)), tds)); }
    const heads = []; for (let j = T.cols[0]; j <= T.cols[1]; j++) heads.push(h("th", {}, T.colHead(j)));
    const given = Object.entries(def.input).map(([k, f]) => h("span", {}, `${two(f.label).split(":")[0]}: `, h("b", { class: "mono" }, writeInput(f, values[k]))));
    show(body, h("p", { class: "al-given" }, given), name === "weighted" && h("p", { class: "al-given small" }, t("Bitişe göre sıralı: ", "Sorted by finish: "), run.s.jobs.map((o) => `${o.id}: ${o.s}–${o.f}, v = ${o.v}, p = ${run.s.p[o.id - 1]}`).join(" · ")), h("div", { class: "scroll-x" }, h("table", { class: "simple al-fill" }, h("thead", {}, h("tr", {}, h("th", {}), heads)), h("tbody", {}, rows))), say,
      h("div", { class: "btn-row" }, button(t("Denetle", "Check"), () => { boxes.forEach((b) => mark(b)); const [g, n] = total(); say.textContent = g === n ? t("✓ Tablo tamam.", "✓ The table is complete.") : t(`${n} hücreden ${g} tanesi doğru.`, `${g} of ${n} cells are right.`); }, "small primary"),
        button(t("Bu hücre için ipucu", "Hint for this cell"), () => { const b = now ?? boxes.find((x) => Number(x.input.value) !== x.want || x.input.value === "") ?? boxes[0]; b.input.focus(); say.textContent = note(b.id) ?? t("Bu hücre yukarıdakini aynen alır.", "This cell takes over the one above."); }, "small"),
        button(t("Yeni soru", "New question"), () => { let v; for (let i = 0; i < 30; i++) { v = Object.fromEntries(Object.entries(def.input).map(([k, f]) => [k, drawInput(f, Math.random)])); if (!def.check?.(v)) break; } build(name === "coins" ? { d: [1, ...v.d.slice(1).map((x) => 2 + (x % 9))].sort((a, b) => a - b).filter((x, i, l) => l.indexOf(x) === i), n: v.n } : v); }, "small")));
  };
  tool(host, { title: host.dataset.title ?? t(`Tabloyu siz doldurun: ${def.name[0]}`, `Fill the table yourself: ${def.name[1]}`), sub: t("Enter sağdaki hücreye geçer. Takılırsanız o hücreye tıklayıp ipucu isteyin.", "Enter moves to the cell on the right. If you are stuck, click a cell and ask for a hint."), body: [body] });
  build(input);
}

/** A proof whose lines the reader puts in order: <div data-widget="proof"><p>claim</p><ol><li>step<span class="why">reason</span></li>…</ol></div> */
export function proof(host) {
  const claim = [...host.querySelectorAll(":scope > p")], lines = [...host.querySelectorAll(":scope > ol > li")].map((li, i) => { const why = li.querySelector(".why"); why?.remove(); return { i, why, nodes: [...li.childNodes] }; }), done = h("ol", { class: "al-proof" }), pool = h("div", { class: "al-pool" }), say = h("p", { class: "ds-note", role: "status" });
  host.replaceChildren();
  let next = 0, wrong = 0, seed = lines.length * 7 + 3;
  const order = lines.map((l) => [(seed = (seed * 48271) % 2147483647), l]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); if (order.every((l, i) => l.i === i)) order.reverse();
  const buttons = order.map((l) => { const b = h("button", { type: "button", class: "al-line" }, l.nodes.map((n) => n.cloneNode(true))); b.addEventListener("click", () => {
    if (l.i !== next) { wrong++; b.classList.remove("shake"); void b.offsetWidth; b.classList.add("shake"); say.textContent = l.i > next ? t("Henüz değil: bu adım, daha yazılmamış bir şeye dayanıyor.", "Not yet: this step rests on something that has not been written.") : ""; return; }
    b.remove(); next++; done.append(h("li", {}, l.nodes, l.why)); say.textContent = next === lines.length ? t(`✓ İspat tamam. Yanlış deneme: ${wrong}. Şimdi sayfaya bakmadan bir kez kâğıda yazın.`, `✓ The proof is complete. Wrong tries: ${wrong}. Now write it on paper once without looking.`) : "";
  }); return b; });
  pool.append(...buttons);
  tool(host, { title: host.dataset.title ?? t("İspatı kurun", "Build the proof"), sub: t("Adımlara doğru sırayla tıklayın.", "Click the steps in the right order."), body: [h("div", { class: "al-claim" }, claim), done, pool, say] });
}

/** A rule and a contest: <div data-widget="counter" data-kinds="start,short"></div> */
export function counter(host) {
  const kinds = (host.dataset.kinds ?? Object.keys(COUNTERS).join()).split(","), body = h("div", { class: "ds" }), found = new Set();
  const build = (kind) => {
    const c = COUNTERS[kind], def = { input: c.input }, start = startValues(def), out = h("div", { class: "ds" }), fields = {}, say = h("p", { class: "say", role: "status" });
    const draw = () => {
      const v = {}; for (const [k, f] of Object.entries(c.input)) { const r = readInput(f, fields[k].value); if (r.error) { say.className = "say no"; say.textContent = two(r.error); show(out); return; } v[k] = r.value; }
      const bad = c.check?.(v), r = bad ? { error: bad } : c.solve(v); if (r.error) { say.className = "say no"; say.textContent = two(r.error); show(out); return; }
      const won = beaten(c, r); if (won) found.add(kind);
      say.className = `say ${won ? "ok" : ""}`; say.textContent = won ? t("✓ Karşı örnek buldunuz: kural bu girdide en iyiyi veremiyor.", "✓ You found a counterexample: on this input the rule misses the best answer.") : t("Bu girdide kural en iyiyi buluyor. Girdiyi değiştirin.", "On this input the rule finds the best answer. Change the input.");
      const pic = (r.picks ?? []).map((p, i) => { const st = stage(two(i ? ["En iyi", "Best"] : c.name)), scene = { nodes: bars(v.R.map(([s, f], k) => ({ s, f, id: k + 1, tone: p.includes(k) ? "hit" : "dim" }))), edges: [] }; st.fit([scene]); st.draw(scene, false); return h("div", {}, h("p", { class: "small muted" }, i ? t("en iyi seçim", "the best choice") : t("kuralın seçimi", "the choice of the rule")), st.el); });
      show(out, stats([[t("Kural", "The rule"), two(r.show[0]), "", won], [t("En iyi", "The best"), two(r.show[1])]]), pic.length > 0 && h("div", { class: "ds-two" }, pic));
    };
    const controls = Object.entries(c.input).map(([k, f]) => { const x = field({ label: two(f.label), value: writeInput(f, start[k]), width: f.type === "int" ? 4 : 22, onInput: draw }); fields[k] = x; return x.el; });
    show(body, h("div", { class: "fig-controls al-inputs" }, controls), say, out, c.hint && h("details", { class: "small" }, h("summary", {}, t("İpucu", "Hint")), h("p", {}, two(c.hint))));
    draw();
  };
  const options = kinds.map((k) => [k, two(COUNTERS[k].name)]), pick = kinds.length > 1 && (kinds.length > 3 ? select : choice)({ label: t("Kural", "Rule"), options, value: kinds[0], onChange: build });
  tool(host, { title: host.dataset.title ?? (kinds.length > 1 ? t("Kuralı yenin", "Beat the rule") : t(`Kuralı yenin: “${COUNTERS[kinds[0]].name[0]}”`, `Beat the rule: “${COUNTERS[kinds[0]].name[1]}”`)), sub: t("Kural kulağa doğru geliyor. Onu yanıltan bir girdi yazın.", "The rule sounds right. Type an input that misleads it."), controls: pick ? [pick.el] : [], body: [body] });
  build(kinds[0]);
}

/** Jobs in a row and one move: exchanging two neighbours. */
export function exchange(host) {
  const f = ALGORITHMS.lateness.input.J, start = (host.dataset.jobs ? readInput(f, host.dataset.jobs).value : [[2, 15], [4, 9], [3, 6], [3, 14], [1, 8]]).map(([len, d], i) => ({ len, d, id: i + 1 }));
  let jobs = start.map((x) => ({ ...x })), moves = 0;
  const st = stage(t("İşlerin sırası", "The order of the jobs")), out = h("div", {}), row = h("div", { class: "btn-row" }), say = h("p", { class: "ds-note", role: "status" });
  const state = (l) => { let now = 0; return l.map((o) => { now += o.len; return { ...o, s: now - o.len, f: now, late: Math.max(0, now - o.d) }; }); }, top = (l) => Math.max(...state(l).map((o) => o.late));
  const draw = (animate) => {
    const l = state(jobs), max = Math.max(...l.map((o) => o.late)), scene = { nodes: bars(l.map((o) => ({ ...o, row: 0, text: String(o.id), tone: o.late && o.late === max ? "gone" : o.late ? "on" : "hit" })), { unit: 34, rows: 1.6 }).map((b) => { const o = l.find((x) => `j${x.id}` === b.id); return o ? { ...b, top: `d=${o.d}`, sub: o.late ? `+${o.late}` : "" } : b; }), edges: [] };
    st.fit([scene]); st.draw(scene, animate);
    const inv = jobs.slice(1).filter((o, i) => jobs[i].d > o.d).length; let all = 0; jobs.forEach((a, i) => jobs.slice(i + 1).forEach((b) => { if (a.d > b.d) all++; }));
    show(row, jobs.slice(1).map((b, i) => button(`${jobs[i].id} ⇄ ${b.id}`, () => { const was = top(jobs), bad = jobs[i].d > b.d; [jobs[i], jobs[i + 1]] = [jobs[i + 1], jobs[i]]; moves++; const now = top(jobs); say.textContent = bad ? t(`Ters duran bir çift düzeldi: en büyük gecikme ${was} → ${now}. Artmadı.`, `A pair in the wrong order was put right: the largest lateness went ${was} → ${now}. It did not grow.`) : t(`Doğru duran bir çift bozuldu: en büyük gecikme ${was} → ${now}.`, `A pair in the right order was turned round: the largest lateness went ${was} → ${now}.`); draw(true); }, `small${jobs[i].d > b.d ? " primary" : ""}`)));
    show(out, stats([[t("En büyük gecikme", "Largest lateness"), String(max), "", true], [t("Ters çift", "Pairs in the wrong order"), String(all), t(`yan yana olan: ${inv}`, `of them neighbours: ${inv}`)], [t("Hamle", "Moves"), String(moves)]]));
    if (!all && moves) say.textContent = t("Ters çift kalmadı: bu, son tarihe göre sıradır. Hiçbir düzeltme gecikmeyi artırmadı; ispatın bütün fikri bu.", "No pair is in the wrong order: this is the order by deadline. No correction made the lateness grow; that is the whole idea of the proof.");
  };
  tool(host, { title: t("Yan yana iki işi değiştirin", "Exchange two neighbours"), sub: t("Dolu düğmeler ters duran çiftler (geç son tarihli iş önde). Yalnızca onlara basın ve gecikmeyi izleyin.", "The filled buttons are pairs in the wrong order (the later deadline first). Press only those and watch the lateness."), body: [st.el, row, say, out, h("div", { class: "btn-row" }, button(t("İlk hâli", "Reset"), () => { jobs = start.map((x) => ({ ...x })); moves = 0; say.textContent = ""; draw(true); }, "small"))] });
  draw(false);
}
