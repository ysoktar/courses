// The practice generator and the mock exams of a lecture course.
import { h, t, fmt, rich as plain, tool, select, field, button, stats, show } from "./ui.js";
import { tx } from "./i18n.js";
import { store } from "./store.js";

/** Is x close enough to the answer? 2 % unless the question says otherwise; tolAbs for pH, whole numbers and the like. */
export const accepts = ({ answer, tol = 0.02, tolAbs = 0 }, x) => Math.abs(x - answer) <= Math.max(Math.abs(answer) * tol, tolAbs);
/** Random draws for a question type: r.pick(list), r.num(min, max, step). A seeded source repeats a question in the tests. */
export function randomFrom(next = Math.random) {
  return { pick: (list) => list[Math.floor(next() * list.length)], num: (min, max, step) => { const n = Math.round((max - min) / step); return Number((min + Math.floor(next() * (n + 1)) * step).toFixed(6)); } };
}

/**
 * The two tools of a course: { drill, mock }.
 *   nav      the site map
 *   prefix   of the storage keys
 *   drills   [{ page, name, make(r) → { q, answer, unit, steps, tol?, tolAbs? } }]; q, steps and options are text (^(…) and log_b are typeset) or nodes.
 *            A question answered by a formula has q.judge(typed) → { ok, say? } (ok is null when it cannot be read) and q.answer, a right answer
 *   exams    () => import of the module with EXAMS
 *   hint     (typed / right) → a remark on a typical slip, or undefined
 *   text     (string) → node: how the texts of questions, options and steps are shown
 *   entry    ({ label, onInput }) → { el, input, text }: the field for a formula
 *   code     (source) → node; a question may carry a program or a table in q.code (shown as it is unless told otherwise)
 *   howto, allowed   a line under the generator's title; what may be used in the exam
 */
export function practice({ nav: NAV, prefix, drills: DRILLS, exams, hint, code = (s) => h("pre", {}, s), text: rich = plain, entry, howto = t("Kâğıtta çözün, sonra yazın.", "Solve on paper first."), allowed = "" }) {
  const PAGES = NAV.flatMap((p) => p.items), title = (id) => tx(PAGES.find((p) => p.id === id), "title"), link = (id) => `${id}${document.documentElement.lang === "en" ? ".en" : ""}.html`;
  const SCORE = `${prefix}-drill`; // { right, done, streak }

  /** <div data-widget="drill" data-topic="gases"></div> keeps to one topic; without it the reader picks. */
  function drill(host) {
    const out = h("div", { class: "tool-body" }), r = randomFrom(), only = host.dataset.topic;
    const score = { right: 0, done: 0, streak: 0, ...store.get(SCORE, {}) }, tally = h("p", { class: "small muted" });
    let q, last;
    const paintTally = () => { tally.textContent = score.done ? t(`Toplam: ${score.done} soruda ilk denemede ${score.right} doğru · seri: ${score.streak}`, `Total: ${score.right} of ${score.done} right on the first try · streak: ${score.streak}`) : ""; };
    const next = () => {
      const [kind, value] = (topic?.value ?? only).split("#"), list = DRILLS.filter((d, i) => (value != null ? String(i) === value : kind === "all" || d.page === kind)), pool = list.length > 1 ? list.filter((d) => d !== last) : list;
      last = r.pick(pool);
      q = last.make(r);
      let tried = false, over = false;
      const count = (right) => { if (tried) return; tried = true; score.done++; if (right) { score.right++; score.streak++; } else score.streak = 0; store.set(SCORE, score); paintTally(); };
      const say = h("p", { class: "say", "aria-live": "polite" }), steps = h("div", {});
      const solution = () => { over = true; show(steps, h("ol", { class: "steps-out" }, q.steps.map((s) => h("li", {}, rich(s)))), h("p", { class: "small" }, h("a", { href: link(last.page) }, t(`Konu: ${title(last.page)}`, `Topic: ${title(last.page)}`)))); };
      const judge = () => {
        const { ok, say: what } = q.judge(answer.text);
        if (ok == null) { say.className = "say no"; say.textContent = what; return; }
        if (!over) count(ok);
        say.className = `say ${ok ? "ok" : "no"}`;
        show(say, ok ? t("✓ Doğru. ", "✓ Right. ") : t("✗ Değil. ", "✗ Not quite. "), what && rich(what));
        if (ok) solution();
      };
      const check = () => {
        if (q.judge) { judge(); return; }
        const x = answer.value;
        if (Number.isNaN(x)) { say.className = "say no"; say.textContent = t("Bir sayı yazın: 0,082, 7/16 ya da 1,8e-5", "Type a number: 0.082, 7/16 or 1.8e-5"); return; }
        const ok = accepts(q, x), ratio = x / q.answer;
        if (!over) count(ok);
        say.className = `say ${ok ? "ok" : "no"}`;
        say.textContent = ok ? t(`✓ Doğru: ${fmt(q.answer)} ${q.unit}`, `✓ Right: ${fmt(q.answer)} ${q.unit}`) : Math.abs(ratio + 1) < 0.03 ? t("✗ Sayı doğru, işareti ters.", "✗ The number is right but the sign is wrong.") : hint?.(ratio) ?? t("✗ Değil. Yeniden deneyin ya da çözümü açın.", "✗ Not quite. Try again or open the solution.");
        if (ok) solution();
      };
      // a question with options is answered with one press: { options: [text, …], answer: index, why?: [remark per option] }
      const press = (i, b) => {
        const ok = i === q.answer;
        if (!over) count(ok);
        b.setAttribute("aria-pressed", "true"); b.classList.add(ok ? "right" : "wrong");
        say.className = `say ${ok ? "ok" : "no"}`;
        show(say, ok ? t("✓ Doğru. ", "✓ Right. ") : t("✗ Değil. ", "✗ No. "), rich(q.why?.[i] ?? ""));
        if (ok) solution();
      };
      const answer = q.options ? null : q.judge ? entry({ label: t("Cevabınız", "Your answer") }) : field({ label: q.unit ? t(`Cevap (${q.unit})`, `Answer (${q.unit})`) : t("Cevap", "Answer"), number: true, width: 9 });
      answer?.input.addEventListener("keydown", (e) => { if (e.key === "Enter") check(); });
      show(out, h("p", { class: "small muted" }, last.name), h("div", { class: "dr-q" }, rich(q.q)), q.code && code(q.code),
        q.options && h("div", { class: "dr-options" }, q.options.map((o, i) => { const b = button(rich(o), () => press(i, b)); return b; })),
        h("div", { class: "dr-answer" }, answer?.el, answer && button(t("Denetle", "Check"), check, "primary"), button(t("Çözümü göster", "Show the solution"), () => { count(false); solution(); }), button(t("Yeni soru →", "New question →"), next)), say, steps, tally);
      paintTally();
    };
    const topic = only ? null : select({ label: t("Konu", "Topic"), options: [["all", t("karışık", "mixed")], ...[...new Set(DRILLS.map((d) => d.page))].map((p) => [p, title(p)]), ...DRILLS.map((d, i) => [`${d.page}#${i}`, `— ${d.name}`])], value: "all", onChange: next });
    tool(host, { title: only ? t("Bu konudan sınırsız soru", "Unlimited questions on this topic") : t("Alıştırma üreteci", "Practice generator"), sub: howto, controls: topic ? [topic.el] : [], body: [out] });
    next();
  }

  /**
   * A timed exam: <div data-widget="mock" data-exam="midterm"></div>. An exam has multiple-choice questions, one point each, and may have
   * open ones in exam.open: { page, q, q_en, code?, steps: [[Turkish, English], …] }. Each step of the solution is one point; after the
   * exam the reader compares the steps with what they wrote and ticks the ones they had.
   */
  async function mock(host) {
    const { EXAMS } = await exams(), exam = EXAMS[host.dataset.exam], key = `${prefix}-mock-${host.dataset.exam}`, out = h("div", { class: "tool-body" });
    const closed = exam.questions, open = exam.open ?? [], full = closed.length + open.reduce((n, q) => n + q.steps.length, 0), lang = t(0, 1);
    let timer = 0;
    const best = () => store.get(key, null), number = (i) => h("b", {}, `${i + 1}. `), asked = (q, i) => [number(i), rich(tx(q, "q"))];
    const start = () => {
      const chosen = closed.map(() => null), written = open.map(() => ""), clock = h("b", {}), end = Date.now() + exam.minutes * 60000, left = h("span", { class: "muted" });
      const count = () => { const n = [...chosen.map((c) => c != null), ...written.map((w) => w.trim() !== "")].filter(Boolean).length; left.textContent = t(`${n} / ${closed.length + open.length} yanıtlandı`, `${n} of ${closed.length + open.length} answered`); };
      const tick = () => { const s = Math.max(0, Math.round((end - Date.now()) / 1000)); clock.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; if (!s) finish(); };
      const finish = () => {
        clearInterval(timer);
        const right = closed.filter((q, i) => chosen[i] === q.answer).length, had = open.map((q) => q.steps.map(() => false)), top = h("div", {});
        const total = () => {
          const points = right + had.flat().filter(Boolean).length, pct = Math.round((100 * points) / full), weak = [...new Set([...closed.filter((q, i) => chosen[i] !== q.answer), ...open.filter((_, i) => had[i].includes(false))].map((q) => q.page))];
          if (pct > (best() ?? -1)) store.set(key, pct);
          show(top, stats([[t("Puan", "Score"), `${pct}`, open.length ? t(`${points} / ${full} puan`, `${points} of ${full} points`) : t(`${right} / ${full} doğru`, `${right} of ${full} right`), true], [t("En iyi", "Best"), String(best())]]),
            open.length > 0 && h("p", {}, t("Şimdi açık uçlu soruları kendiniz puanlayın: çözümün her adımı bir puan. Yanıtınızda bulunan adımları işaretleyin.", "Now mark the open questions yourself: each step of the solution is one point. Tick the steps your answer contains.")),
            weak.length ? h("p", { class: "say" }, t("Yeniden bakın: ", "Look again at: "), weak.map((p, i) => [i ? " · " : "", h("a", { href: link(p) }, title(p))])) : h("p", { class: "say ok" }, t("Hepsi doğru.", "All correct.")));
        };
        const marked = open.map((q, i) => h("div", { class: "mock-q open" }, h("p", {}, asked(q, closed.length + i)), q.code && code(q.code),
          h("p", { class: "small muted" }, t("Yanıtınız", "Your answer")), h("p", { class: "mock-mine" }, written[i].trim() || t("(boş ya da kâğıtta)", "(blank or on paper)")), h("p", { class: "small muted" }, t("Çözüm", "Solution")),
          q.steps.map((s, k) => h("label", {}, h("input", { type: "checkbox", onchange: (e) => { had[i][k] = e.target.checked; total(); } }), h("span", {}, rich(s[lang]))))));
        const results = closed.map((q, i) => h("div", { class: "mock-q" }, h("p", {}, asked(q, i)), q.code && code(q.code), h("p", { class: `say ${chosen[i] === q.answer ? "ok" : "no"}` }, chosen[i] === q.answer ? "✓ " : `✗ ${chosen[i] == null ? t("boş", "blank") : ""}`, chosen[i] !== q.answer && [chosen[i] != null && rich(q.options[chosen[i]][lang]), " → "], rich(q.options[q.answer][lang])), h("p", { class: "small" }, rich(tx(q, "why")))));
        show(out, top, marked, results, h("div", {}, button(t("Yeniden başla", "Start again"), start)));
        total();
        host.scrollIntoView({ block: "start" });
      };
      show(out, h("div", { class: "mock-bar" }, clock, left, button(t("Bitir ve puanla", "Finish and mark"), finish, "primary small")),
        closed.map((q, i) => h("fieldset", { class: "mock-q" }, h("legend", {}, asked(q, i)), q.code && code(q.code), q.options.map((o, k) => h("label", {}, h("input", { type: "radio", name: `${key}-${i}`, onchange: () => { chosen[i] = k; count(); } }), h("span", {}, rich(o[lang])))))),
        open.map((q, i) => h("div", { class: "mock-q open" }, h("p", {}, asked(q, closed.length + i), h("span", { class: "muted small" }, t(` (${q.steps.length} puan)`, ` (${q.steps.length} points)`))), q.code && code(q.code), h("textarea", { rows: 5, "aria-label": t(`${closed.length + i + 1}. sorunun yanıtı`, `Answer to question ${closed.length + i + 1}`), placeholder: t("Yanıtınızı adımlarıyla yazın ya da kâğıtta çözün.", "Write your answer with its steps, or work on paper."), oninput: (e) => { written[i] = e.target.value; count(); } }))),
        h("div", {}, button(t("Bitir ve puanla", "Finish and mark"), finish, "primary")));
      count(); tick(); clearInterval(timer); timer = setInterval(tick, 1000);
    };
    const kinds = open.length ? t(`${closed.length} şıklı, ${open.length} açık uçlu soru`, `${closed.length} multiple-choice and ${open.length} open questions`) : t(`${closed.length} soru`, `${closed.length} questions`);
    tool(host, { title: tx(exam, "title"), sub: t(`${kinds}, ${exam.minutes} dakika. ${allowed}`, `${kinds}, ${exam.minutes} minutes. ${allowed}`), body: [out] });
    show(out, h("div", { class: "btn-row" }, button(t("Sınavı başlat", "Start the exam"), start, "primary"), best() != null && h("span", { class: "muted" }, t(`En iyi puanınız: ${best()}`, `Your best score: ${best()}`))));
  }
  return { drill, mock };
}
