// Agents: a cleaning robot whose program can be exchanged, and environments to sort by their properties.
import { h, t, tool, choice, select, stats, button, show } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { seeded } from "../lib/chance.js";
import { fmt, say, table } from "../../../shared/js/drawing.js";

const N = 6, MOVES = { "↑": -N, "↓": N, "←": -1, "→": 1 }, legal = (i, m) => !(m === "↑" && i < N) && !(m === "↓" && i >= N * (N - 1)) && !(m === "←" && i % N === 0) && !(m === "→" && i % N === N - 1);
/** The four programs: each gets only what its sensors give, and its own memory. → "suck", "wait" or an arrow */
export const PROGRAMS = {
  reflex: (see, _, rnd) => (see.dirt ? "suck" : Object.keys(MOVES)[Math.floor(rnd() * 4)]),
  model: (see, mem) => {
    mem.been ??= new Set(); mem.at ??= 0; mem.walls ??= new Set(); if (see.bump) { mem.walls.add(mem.try); } else if (mem.try !== undefined) mem.at = mem.try; mem.try = undefined; mem.been.add(mem.at); if (see.dirt) return "suck";
    const way = near(mem.at, (i) => !mem.been.has(i), mem.walls); if (!way) return "wait"; mem.try = mem.at + MOVES[way]; return way;
  },
  goal: (see, mem) => { if (see.dirt) return "suck"; mem.map ??= new Set(see.map); mem.map.delete(see.at); return mem.map.size ? near(see.at, (i) => mem.map.has(i), see.walls) ?? "wait" : "wait"; },
};
/** The first step of a shortest way to a square that fits */
function near(from, fits, walls) { const seen = new Set([from]), q = [[from, null]]; while (q.length) { const [i, first] = q.shift(); if (first && fits(i)) return first; for (const m of Object.keys(MOVES)) { const j = i + MOVES[m]; if (!legal(i, m) || seen.has(j) || walls.has(j)) continue; seen.add(j); q.push([j, first ?? m]); } } return null; }
export function world(seed) { const r = seeded(seed), walls = new Set([8, 9, 21, 26]), dirt = new Set(); while (dirt.size < 9) { const i = 1 + Math.floor(r() * (N * N - 1)); if (!walls.has(i)) dirt.add(i); } return { walls, dirt }; }
/** Runs a program: [{ at, dirt: Set, did, clean, moves }] */
export function live(program, seed, steps = 120) {
  const { walls, dirt } = world(seed), rnd = seeded(seed + 99), mem = {}, out = []; let at = 0, bump = false, clean = 0, moves = 0;
  const map = [...dirt]; for (let k = 0; k < steps; k++) { const did = PROGRAMS[program]({ dirt: dirt.has(at), bump, at, map, walls }, mem, rnd); out.push({ at, dirt: new Set(dirt), did, clean, moves }); bump = false; if (did === "wait") break; if (did === "suck") { dirt.delete(at); clean++; } else { moves++; const j = at + MOVES[did]; if (!legal(at, did) || walls.has(j)) bump = true; else at = j; } }
  return out;
}
export function vacuum(host) {
  let kind = host.dataset.kind ?? "reflex", seed = 1, L; const box = h("div"), sum = h("div"), { walls } = world(1), INFO = { reflex: t("Yalnız bulunduğu kareyi görür, hiçbir şey hatırlamaz: kirliyse temizler, değilse rastgele yürür.", "Sees only its own square and remembers nothing: cleans if dirty, otherwise walks at random."), model: t("Nerede olduğunu ve gezdiği kareleri hatırlar; en yakın gezilmemiş kareye gider.", "Remembers where it is and which squares it has visited; goes to the nearest unvisited one."), goal: t("Kirli karelerin haritası verilmiş: amacı bilir ve her an en yakın kirli kareye yol arar.", "Is given a map of the dirty squares: knows the goal and searches a way to the nearest dirty square.") };
  const st = stepper((i) => { const w = L[i], been = new Set(L.slice(0, i + 1).map((x) => x.at)); show(box, h("div", { class: "vac" }, Array.from({ length: N * N }, (_, j) => h("span", { class: walls.has(j) ? "wall" : `${been.has(j) ? "been" : ""}${j === w.at ? " me" : ""}` }, j === w.at ? "🤖" : w.dirt.has(j) ? "🍂" : ""))), stats([[t("temizlenen", "cleaned"), `${w.clean} / 9`], [t("adım", "steps taken"), String(w.moves)], [t("puan", "score"), String(10 * w.clean - w.moves), t("kir +10, adım −1", "dirt +10, step −1")]])); }, { speed: 170 });
  const load = () => { L = live(kind, seed); st.load(L.length); show(sum, say(INFO[kind])); };
  const race = () => { const score = (k) => { let c = 0, m = 0, done = 0; for (let i = 1; i <= 50; i++) { const l = live(k, i).at(-1); c += l.clean; m += l.moves; done += l.clean === 9 ? 1 : 0; } return [c / 50, m / 50, done]; }; show(sum, table([[t("50 farklı oda, en çok 120 eylem", "50 different rooms, 120 actions at most"), "l"], t("temizlenen", "cleaned"), t("adım", "steps"), t("puan", "score"), t("tam temiz oda", "spotless rooms")], [["reflex", t("tepkisel", "reflex")], ["model", t("modele dayalı", "model based")], ["goal", t("amaca dayalı", "goal based")]].map(([k, n]) => { const [c, m, d] = score(k); return [[n, "l"], fmt(c, 2), fmt(m, 3), [fmt(10 * c - m, 3), "hot"], String(d)]; }))); };
  tool(host, { title: host.dataset.title ?? t("Süpürge robotu", "A cleaning robot"), sub: t("Gövde aynı, program değişiyor.", "The body stays, the program changes."), controls: [choice({ label: t("Program", "Program"), options: [["reflex", t("tepkisel", "reflex")], ["model", t("modele dayalı", "model based")], ["goal", t("amaca dayalı", "goal based")]], value: kind, onChange: (v) => { kind = v; load(); } }).el, button(t("Başka oda", "Another room"), () => { seed++; load(); }), button(t("50 odada yarıştır", "Race in 50 rooms"), race, "primary")], body: [st.el, box, sum] });
  load();
}

const PROPS = [["see", t("tam gözlenebilir", "fully observable"), t("kısmen", "partially")], ["sure", t("belirli", "deterministic"), t("rastlantısal", "stochastic")], ["alone", t("tek aracı", "single agent"), t("çok aracı", "multi-agent")], ["still", t("durağan", "static"), t("dinamik", "dynamic")], ["steps", t("kesikli", "discrete"), t("sürekli", "continuous")], ["apart", t("bölümlük", "episodic"), t("ardışık", "sequential")]];
/** name, six answers (1 = the first of the pair), reason */
const PLACES = [
  [t("Sudoku çözen program", "A program that solves sudoku"), [1, 1, 1, 1, 1, 0], t("Bir kareye yazdığınız sayı sonrakileri etkiler: ardışık.", "A number you write affects the later ones: sequential.")],
  [t("Tavla oynayan program", "A program that plays backgammon"), [1, 0, 0, 1, 1, 0], t("Tahta görünür ama zar rastlantı getirir; rakip ikinci aracıdır.", "The board is visible, but the dice bring chance; the opponent is a second agent.")],
  [t("Meyveleri banttan ayıklayan robot", "A robot that sorts fruit on a belt"), [0, 0, 1, 0, 0, 1], t("Kamera arka yüzü görmez, bant durmaz; ama her meyve ayrı bir karardır: bölümlük.", "The camera does not see the back and the belt does not stop; yet every fruit is a decision of its own: episodic.")],
  [t("Kapalı elle kâğıt oyunu", "A card game with hidden hands"), [0, 0, 0, 1, 1, 0], t("Rakibin eli görünmez, kâğıtlar karılır; sıra size gelene kadar bir şey değişmez.", "The other hands are hidden and the cards are shuffled; nothing changes while you think.")],
  [t("Kalabalık caddede sürücüsüz araba", "A driverless car on a busy street"), [0, 0, 0, 0, 0, 0], t("Hepsinin zor ucu: bu yüzden en güç işlerden biri.", "The hard end of every pair: that is why it is among the hardest tasks.")],
];
export function sorter(host) {
  let k = 0, pick = Array(6).fill(null); const box = h("div"), res = h("div");
  const draw = () => { const [name] = PLACES[k]; show(box, h("p", {}, h("strong", {}, name)), h("div", { class: "props" }, PROPS.map(([, a, b], i) => choice({ label: `${a.split(" ").at(-1)}?`, options: [["1", a], ["0", b]], value: pick[i], onChange: (v) => { pick[i] = v; show(res); } }).el))); };
  const look = () => { const [, ans, why] = PLACES[k], bad = PROPS.map((p, i) => [p, i]).filter(([, i]) => String(ans[i]) !== pick[i]); show(res, bad.length ? say(t("Bir daha düşünün: ", "Think again about: ") + bad.map(([p]) => `${p[1]} / ${p[2]}`).join("; ") + ".", false) : say(`${t("Doğru.", "Right.")} ${why}`, true)); };
  tool(host, { title: t("Çevreyi sınıflandırın", "Classify the environment"), sub: t("Her çiftten birini seçin.", "Choose one of each pair."), controls: [select({ label: t("Çevre", "Environment"), options: PLACES.map(([n], i) => [String(i), n]), value: "0", onChange: (v) => { k = Number(v); pick = Array(6).fill(null); show(res); draw(); } }).el, button(t("Denetle", "Check"), look, "primary")], body: [box, res] }); draw();
}
