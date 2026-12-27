// Multiple-choice questions, written in the pages as
//   <div class="quiz" data-answer="2">
//     <p>Question</p>  (tables, code or figures that belong to the question)
//     <ol><li data-why="why this option is wrong (or right)">…</li>…</ol>
//     <div class="explain">the reasoning behind the answer</div>
//   </div>
// A wrong choice says why it is wrong and offers the answer; once answered (or revealed) the explanation and the reason
// for every option appear. Each answer is announced as a "quizanswer" event with { correct, firstTry }.
import { h, $, $$ } from "./dom.js";
import { t } from "./i18n.js";

const letter = (i) => "ABCDEFG"[i];
const EXTRAS = ["pre", "figure", "table", ".table-wrap", ".rel-wrap", ".q-context"].map((s) => `:scope > ${s}`).join(", ");

/**
 * @param {ParentNode} root
 * @param {object} opts
 *   label(n)        text above question n of the page
 *   context(quiz, extras, later)  extra node to show between the question and its options
 *   after(quiz)     { node, show() }: material that appears once the question is answered
 *   onFeedback(el)  runs on the feedback box each time it changes (typeset maths, mount widgets)
 *   printKey        print the answer under the question, because paper cannot be clicked
 */
export function enhanceQuizzes(root = document, { label = (n) => `${t("Soru", "Question")} ${n}`, context, after, onFeedback, printKey = false } = {}) {
  let number = $$(".quiz[data-ready]", root).length;
  for (const quiz of $$(".quiz:not([data-ready])", root)) {
    quiz.dataset.ready = "1";
    const answer = Number(quiz.dataset.answer) - 1;
    const items = $$(":scope > ol > li", quiz), explain = $(":scope > .explain", quiz), question = $(":scope > p, :scope > .q", quiz);
    const later = after?.(quiz), extras = $$(EXTRAS, quiz).filter((x) => x !== later?.node && !later?.node?.contains(x));
    const ctx = context?.(quiz, extras, later?.node);
    const feedback = h("div", { class: "quiz-feedback", "aria-live": "polite" });
    const buttons = items.map((li, i) => h("button", { type: "button", onclick: () => choose(i) }, h("span", { class: "opt-letter" }, letter(i)), h("span", { html: li.innerHTML })));

    const finish = (revealed) => {
      for (const b of buttons) { b.disabled = true; b.classList.remove("wrong"); }
      buttons[answer].classList.add("correct");
      const whys = items.map((li, i) => (li.dataset.why ? h("li", { class: i === answer ? "ok" : "no" }, h("strong", {}, letter(i)), i === answer ? " ✓ " : " ✗ ", h("span", { html: li.dataset.why })) : null)).filter(Boolean);
      feedback.replaceChildren(
        h("span", { class: `verdict ${revealed ? "no" : "ok"}` }, revealed ? t(`Doğru cevap: ${letter(answer)}.`, `Correct answer: ${letter(answer)}.`) : t("✓ Doğru.", "✓ Correct.")), " ",
        ...(explain ? [...explain.childNodes].map((n) => n.cloneNode(true)) : []), ...(whys.length ? [h("ul", { class: "quiz-whys" }, whys)] : []));
      later?.show();
      onFeedback?.(feedback);
    };
    const choose = (i) => {
      const correct = i === answer, firstTry = !quiz.dataset.tried;
      quiz.dataset.tried = "1";
      quiz.dispatchEvent(new CustomEvent("quizanswer", { bubbles: true, detail: { correct, firstTry } }));
      if (correct) { finish(false); return; }
      buttons.forEach((b, k) => b.classList.toggle("wrong", k === i));
      feedback.replaceChildren(h("span", { class: "verdict no" }, t("✗ Değil.", "✗ Not quite.")), " ",
        h("span", { html: items[i].dataset.why || t("Bu seçenek doğru değil.", "This option is not correct.") }), " ",
        h("button", { type: "button", class: "link-btn", onclick: () => finish(true) }, t("Cevabı göster", "Show the answer")));
      onFeedback?.(feedback);
    };

    quiz.replaceChildren(...[
      h("div", { class: "quiz-label" }, label(++number)), question && h("div", { class: "quiz-q", html: question.innerHTML }), ...extras, ctx,
      h("div", { class: "quiz-options" }, buttons), feedback, later?.node,
      printKey && h("div", { class: "quiz-key" }, `${t("Cevap:", "Answer:")} ${letter(answer) ?? "?"}`),
    ].filter(Boolean));
  }
}

/** A running "right on the first try" count for a page with several quizzes. */
export function quizScore(root) {
  const total = $$(".quiz[data-ready]", root).length;
  if (total < 3 || $(".score-box", root)) return;
  let right = 0, done = 0;
  const box = h("div", { class: "score-box", hidden: true });
  root.addEventListener("quizanswer", (e) => {
    if (!e.detail.firstTry) return;
    done++;
    if (e.detail.correct) right++;
    box.hidden = false;
    box.textContent = t(`İlk denemede doğru: ${right} / ${done} (sayfada ${total} soru)`, `Right on the first try: ${right} / ${done} (${total} questions on the page)`);
  });
  root.append(box);
}
