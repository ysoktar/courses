// The neuron and the synapse.
import { h, t, tool, slider, choice, show, chart, stats } from "../../../shared/js/ui.js";
import { stepper } from "../../../shared/js/stepper.js";
import { run, THRESHOLD } from "../lib/neuron.js";
import { fmt, live, s, svg } from "../lib/draw.js";

export function neuron(host) {
  const out = live();
  const paint = () => {
    const q = run({ excite: ex.value, inhibit: inh.value }), n = q.spikes.length;
    show(out, chart({ x: { label: t("zaman (ms)", "time (ms)"), min: 0, max: 120 }, y: { label: t("hücre içi gerilim (mV)", "voltage inside the cell (mV)"), min: -90, max: 40 }, series: [{ name: "mV", color: "var(--accent)", points: q.points }], guides: [{ y: THRESHOLD, label: t("eşik", "threshold") }], regions: [{ x0: 15, x1: 95, label: t("girdiler açık", "inputs on") }], height: 290 }),
      stats([[t("Aksiyon potansiyeli", "Action potentials"), n, "", true], [t("İlk ateşlemeden önce en yüksek", "Highest before the first spike"), `${fmt(q.top, 3)} mV`]]),
      h("p", { class: "say" }, n ? t(`Eşik aşıldı: ${n} ateşleme. Girdiyi artırınca dikenler büyümez, sıklaşır.`, `The threshold was crossed: ${n} spikes. With more input the spikes do not grow; they come more often.`) : t("Eşiğe ulaşılmadı: küçük bir diken bile yok. Ya hep ya hiç.", "The threshold was not reached: not even a small spike. All or none.")));
  };
  const ex = slider({ label: t("Uyarıcı girdi (excitatory)", "Excitatory input"), min: 0, max: 10, step: 0.5, value: 4, format: (v) => fmt(v, 2), onInput: paint }), inh = slider({ label: t("Ketleyici girdi (inhibitory)", "Inhibitory input"), min: 0, max: 10, step: 0.5, value: 0, format: (v) => fmt(v, 2), onInput: paint });
  tool(host, { title: t("Bu nöron ateşler mi?", "Will this neuron fire?"), sub: t("Uyarıcı girdiyi yavaşça artırın. Sonra ketleyici girdiyle susturun.", "Raise the excitatory input slowly. Then silence the cell with inhibition."), controls: [ex.el, inh.el], body: [out], note: t("Basitleştirilmiş bir modeldir: gerçek hücrede dikeni sodyum ve potasyum kanalları çizer.", "A simplified model: in a real cell the spike is drawn by sodium and potassium channels.") });
  paint();
}

const DRUGS = {
  none: { name: ["ilaç yok", "no drug"], bound: 4, left: 1, act: 4, say: ["Haberci işini bitirince temizlenir; sinyal kısa ve net olur.", "The messenger is cleared after its job, so the signal is short and clean."] },
  agonist: { name: ["agonist", "agonist"], bound: 4, left: 1, act: 6, extra: "ag", say: ["İlaç reseptöre haberci gibi oturur ve onu açar: etki artar. Örnek: nikotin asetilkolin reseptörlerinde, morfin endorfin reseptörlerinde.", "The drug sits on the receptor like the messenger and opens it: the effect grows. Examples: nicotine at acetylcholine receptors, morphine at endorphin receptors."] },
  antagonist: { name: ["antagonist", "antagonist"], bound: 1, left: 1, act: 1, extra: "an", say: ["İlaç reseptörü kapar ama açmaz; haberciye yer kalmaz: etki azalır. Örnek: birçok antipsikotik dopamin reseptörlerinde.", "The drug occupies the receptor without opening it, so the messenger finds no place: the effect falls. Example: many antipsychotics at dopamine receptors."] },
  reuptake: { name: ["geri alım engelleyici", "reuptake blocker"], bound: 6, left: 6, act: 6, say: ["Kapı kapalıdır; haberci boşlukta kalır ve reseptörlere yeniden bağlanır: etki uzar. Örnek: SSRI'lar serotoninde, kokain dopaminde.", "The door is shut; the messenger stays in the gap and binds again: the effect lasts. Examples: SSRIs for serotonin, cocaine for dopamine."] },
};
export function synapse(host) {
  let drug = "none"; const out = h("div"), say = h("p", { class: "say", "aria-live": "polite" });
  const STEPS = [
    ["Aksiyon potansiyeli uç düğmeye (terminal button) ulaşır.", "The action potential reaches the terminal button."],
    ["Keseciklerdeki nörotransmiterler sinaptik boşluğa (synaptic gap) salınır.", "Neurotransmitters from the vesicles are released into the synaptic gap."],
    ["Moleküller karşı hücrenin reseptörlerine anahtar-kilit gibi bağlanır.", "The molecules bind to the receptors of the next cell like a key in a lock."],
    ["Bağlanma, karşı hücrede uyarıcı ya da ketleyici bir girdi doğurur.", "Binding gives the next cell an excitatory or an inhibitory input."],
    ["Moleküller geri alınır (reuptake) ya da parçalanır; sinaps yeni sinyale hazırdır.", "The molecules are taken back (reuptake) or broken down; the synapse is ready for a new signal."],
  ];
  const draw = (i) => {
    const d = DRUGS[drug], R = [0, 1, 2, 3, 4, 5].map((k) => 135 + k * 50), dot = (x, y, c = "nt") => s("circle", { cx: x, cy: y, r: 6, class: c }), extra = i >= 2 && d.extra;
    const bound = i === 2 || i === 3 ? d.bound : i === 4 && drug === "reuptake" ? 5 : 0, gap = i === 1 ? 9 : i === 2 ? 4 : i === 4 ? d.left : 2, taken = d.extra === "an" ? 5 : d.extra === "ag" ? 2 : 0;
    show(out, svg(520, 330, t("Sinaps", "Synapse"), s("path", { d: "M225 0V40C225 70 80 60 80 110V130C80 150 96 158 116 158H404C424 158 440 150 440 130V110C440 60 295 70 295 40V0Z", class: `cell${i === 0 ? " hot" : ""}` }), s("path", { d: "M80 236H440C470 236 470 290 440 300L300 312V330H220V312L80 300C50 290 50 236 80 236Z", class: `cell${i === 3 ? " hot" : ""}` }),
      [[150, 100], [215, 92], [280, 94], [345, 100]].map(([x, y], k) => s("g", {}, s("circle", { cx: x, cy: i === 1 && k % 2 ? 138 : y, r: 20, class: "vesicle" }), i === 1 && k % 2 ? null : [[-7, -5], [6, -7], [0, 6]].map(([a, b]) => dot(x + a, y + b)))),
      R.map((x, k) => s("g", {}, s("path", { d: `M${x - 13} 236V222H${x - 7}V230H${x + 7}V222H${x + 13}V236Z`, class: `receptor${k < bound || (extra && drug === "agonist" && k >= 6 - taken) ? " on" : ""}` }), k < bound && dot(x, 222), extra && k >= 6 - taken && s("rect", { x: x - 6, y: 215, width: 12, height: 13, class: `drug ${d.extra}` }))),
      Array.from({ length: gap }, (_, k) => dot(120 + ((k * 87) % 290), 176 + ((k * 13) % 26))),
      s("g", {}, s("rect", { x: 425, y: 146, width: 26, height: 14, class: `pump${drug === "reuptake" ? " shut" : ""}` }), i === 4 && drug !== "reuptake" && [s("path", { d: "M438 200V166", class: "arrow" }), dot(438, 204)], s("text", { x: 458, y: 158, class: "ch-note" }, t("geri alım", "reuptake"))),
      s("text", { x: 306, y: 22, class: "ch-note" }, t("gönderen hücre", "sending cell")), s("text", { x: 306, y: 326, class: "ch-note" }, t("alan hücre", "receiving cell")), s("text", { x: 8, y: 196, class: "ch-note" }, t("boşluk", "gap"))),
      h("div", { class: "meter" }, h("span", {}, t("Alan hücredeki etki", "Effect in the receiving cell")), h("div", { class: "meter-bar", role: "img", "aria-label": `${i >= 3 ? d.act : 0} / 6` }, Array.from({ length: 6 }, (_, k) => h("i", { class: i >= 3 && k < (i === 4 && drug !== "reuptake" ? 0 : d.act) ? "on" : "" })))));
    show(say, h("b", {}, `${i + 1}. `), t(...STEPS[i]), i >= 2 && drug !== "none" && [" ", t(...d.say)]);
  };
  const st = stepper(draw, { speed: 1800 });
  tool(host, { title: t("Sinapsta beş adım", "Five steps at a synapse"), sub: t("Önce ilaçsız izleyin, sonra bir ilaç seçip 3. adımdan sonrasını karşılaştırın.", "Watch it without a drug first, then choose one and compare from step 3 on."), controls: [choice({ label: t("İlaç", "Drug"), options: Object.entries(DRUGS).map(([k, d]) => [k, t(...d.name)]), value: drug, onChange: (v) => { drug = v; st.load(5, Math.max(2, st.at)); } }).el], body: [out, say, st.el] });
  st.load(5);
}
