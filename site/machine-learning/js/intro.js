// What stands between the title of a page and its first section: how to study it, what the exam asks from it, its terms.
import { h, $ } from "../../shared/js/dom.js";
import { t, EN } from "../../shared/js/i18n.js";
import { store } from "../../shared/js/store.js";

/** "How to study this page" box: the order to follow and what the coloured boxes mean. */
const HOWTO_TR = {
  week: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>Bu sayfa nasıl çalışılır?",
    steps: [
      "<b><span class='ic ic-target' aria-hidden='true'></span>Sınav haritasına</b> 1 dakika göz atın: bu haftadan ne sorulduğunu ve puanın nereden geldiğini söyler. Terimleri henüz bilmiyorsanız sorun değil.",
      "Bölümleri <b>yukarıdan aşağı</b> okuyun. Her bölüm sarı bir <b><span class='ic ic-idea' aria-hidden='true'></span>sezgi</b> kutusuyla başlar; önce fikri anlayın, formül sonra gelir.",
      "Her formülün altındaki <b>“Nasıl okunur?”</b> satırları sembolleri tek tek açıklar. Altı <span class=\"term-demo\">noktalı çizili</span> bir kelimeye takılırsanız üzerine gelin ya da dokunun; kısa tanımı açılır.",
      "Mor çerçeveli <b><span class='ic ic-guide' aria-hidden='true'></span>araç kılavuzunu</b> okuyup aracı kullanın. “Şunu deneyin” adımlarını yapın ve “Ne görmelisiniz?” cümlesinde yazanı araçta kendiniz gözleyin.",
      "<b><span class='ic ic-try' aria-hidden='true'></span>Hemen dene</b> sorularını cevabı açmadan çözün; yapamazsanız bir önceki paragrafa dönün.",
      "<b><span class='ic ic-recipe' aria-hidden='true'></span>Tarif</b> kutuları sınavda kâğıda neyi hangi sırayla yazacağınızı gösterir; sınav tipi problemleri bu tariflerle çözün.",
      "Son olarak <b>sık hatalar</b> listesine bakın ve <b>sınama sorularını</b> çözün. Sağdaki içindekiler sayfada nerede olduğunuzu gösterir. Bitirince en üstteki “Bu sayfayı çalıştım” kutusunu işaretleyin.",
    ],
  },
  exam: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>Bu sayfa nasıl kullanılır?",
    steps: [
      "Önce soruyu kâğıtta süre tutarak kendiniz çözün, sonra çözümü açıp adım adım karşılaştırın.",
      "Takıldığınız her adımın yanında ilgili haftanın sayfasına bağlantı var: oradaki <span class='ic ic-idea' aria-hidden='true'></span>sezgi ve <span class='ic ic-recipe' aria-hidden='true'></span>tarif kutularına dönün.",
      "Çözüm içindeki araçlar aynı veriyle hazır gelir: bir sayıyı değiştirip sonucun nasıl değiştiğine bakın.",
    ],
  },
  tool: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>Bu sayfa nasıl kullanılır?",
    steps: [
      "Aracın üstündeki <span class='ic ic-guide' aria-hidden='true'></span>kutusunu okuyun; aracın ne yaptığını ve neyi denemeniz gerektiğini söyler.",
      "Cevabı önce kendiniz bulun, sonra denetleyin. Yanlışsa çözümü açmadan bir kez daha deneyin.",
      "Bir türde üst üste 3 doğru yaptıysanız o konu hazırdır; zayıf olduğunuz türe geçin.",
    ],
  },
};
const HOWTO_EN = {
  week: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>How to study this page",
    steps: [
      "Spend a minute on the <b><span class='ic ic-target' aria-hidden='true'></span>exam map</b>: it says what is asked from this week and where the points come from. It is fine if you do not know the terms yet.",
      "Read the sections <b>from top to bottom</b>. Each one starts with a yellow <b><span class='ic ic-idea' aria-hidden='true'></span>intuition</b> box: understand the idea first, the formula comes after.",
      "The <b>“How to read it”</b> lines under each formula explain the symbols one by one. If a <span class=\"term-demo\">dotted</span> word stops you, hover over it or tap it to see a short definition.",
      "Read the purple-framed <b><span class='ic ic-guide' aria-hidden='true'></span>tool guide</b> and use the tool: do the “Try this” steps and check the “What should you see?” sentence for yourself.",
      "Solve the <b><span class='ic ic-try' aria-hidden='true'></span>Try it now</b> questions without opening the answer; if you cannot, go back one paragraph.",
      "The <b><span class='ic ic-recipe' aria-hidden='true'></span>Recipe</b> boxes tell you step by step what to write on paper in the exam; solve the exam-style problems with them.",
      "Finally go through the <b>common mistakes</b> list and the <b>check questions</b>. The contents on the right show where you are; when you finish, tick “I have studied this page”.",
    ],
  },
  exam: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>How to use this page",
    steps: [
      "Solve the question on paper yourself first (time it), then open the solution and compare step by step.",
      "Next to the steps there are links to the week's page: go back to the <span class='ic ic-idea' aria-hidden='true'></span>intuition and <span class='ic ic-recipe' aria-hidden='true'></span>recipe boxes there.",
      "The tools inside a solution come loaded with the same data: change a number and see how the result changes.",
    ],
  },
  tool: {
    title: "<span class='ic ic-book' aria-hidden='true'></span>How to use this page",
    steps: [
      "Read the <span class='ic ic-guide' aria-hidden='true'></span>box above the tool: it says what the tool does and what to try.",
      "Find your answer yourself first, then check it; if it is wrong, try once more before opening the solution.",
      "Three right answers in a row on one type means that topic is ready; move to your weakest type.",
    ],
  },
};
const HOWTO = EN ? HOWTO_EN : HOWTO_TR;
const HOWTO_KIND = { "exam-midterm": "exam", "exam-final": "exam", drill: "tool", hyper: "tool" };
export function buildHowto(id, info) {
  const kind = HOWTO_KIND[id] || (info?.week ? "week" : null);
  if (!kind) return null;
  const k = HOWTO[kind];
  const open = store.get("howto-open-" + kind, false);
  const d = h("details", { class: "howto", open }, h("summary", { html: k.title }), h("ol", {}, k.steps.map((st) => h("li", { html: st }))));
  d.addEventListener("toggle", () => store.set("howto-open-" + kind, d.open));
  return d;
}

/**
 * The top of a week page used to be a wall of boxes before the first section. Keep the five-sentence summary open
 * right under the title; fold "what is asked in the exam", "where this week comes from" and "how this page works"
 * into one row of closed boxes the reader opens on demand.
 */
export function compactIntro(content, howto) {
  const anchor = $(":scope > .studied", content) || $(":scope > .lead", content);
  if (!anchor) return;
  const essence = $(":scope > .essence", content);
  if (essence) anchor.after(essence);
  const fold = (el, title, cls) => {
    if (!el) return null;
    const d = h("details", { class: "pre " + cls }, h("summary", {}, title));
    d.append(...[...el.childNodes].filter((n) => !(n.classList && (n.classList.contains("callout-title") || n.classList.contains("bridge-title")))));
    el.replaceWith(d);
    return d;
  };
  const exam = fold($(":scope > .callout.exam", content), t("Sınavda bu haftadan ne çıkar?", "What the exam asks from this week"), "pre-exam");
  const bridge = fold($(":scope > .bridge", content), t("Nereden geldik, nereye gidiyoruz?", "Where we came from, where we are going"), "pre-bridge");
  const row = h("div", { class: "pre-row" });
  for (const d of [bridge, exam, howto]) if (d) { d.classList.add("pre"); row.append(d); }
  (essence || anchor).after(row);
  const words = $(":scope > .words", content);
  if (words) row.after(words);
  // opening one box widens it to the full row; the others stay compact
  row.addEventListener("toggle", () => row.classList.toggle("has-open", !![...row.children].some((d) => d.open)), true);
}

/** "Words you will learn here": every glossary term taught this week, generated so no week falls behind. */
export async function buildWords(content, week, href) {
  const { TERMS } = await import("./glossary-data.js");
  const terms = TERMS.filter((x) => x.week === week).sort((a, b) => a.term.localeCompare(b.term, "tr"));
  if (!terms.length) return;
  const old = $(":scope > .words", content);
  const box = h("div", { class: "words" },
    h("div", { class: "words-title" }, t(`Bu hafta öğreneceğiniz ${terms.length} terim`, `${terms.length} terms you learn this week`), h("span", { class: "words-hint" }, t(" · tanım için üzerine gelin, sözlük için tıklayın", " · hover for the definition, click for the glossary"))),
    h("div", { class: "words-list" }, terms.map((x) => EN
      ? h("a", { href: `${href("sozluk")}#${x.id}`, class: "word-chip no-gl", title: x.defEn || x.def }, x.en || x.term)
      : h("a", { href: `sozluk.html#${x.id}`, class: "word-chip no-gl", title: `${x.def}${x.en ? ` (${x.en})` : ""}` }, x.term, x.en ? h("span", { class: "en-tag" }, x.en) : null))));
  if (old) old.replaceWith(box);
  else ($(":scope > .pre-row", content) || $(":scope > .essence", content) || $(":scope > .lead", content))?.after(box);
}
