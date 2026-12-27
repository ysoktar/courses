// Glossary terms in running text: the walk over the prose, the underlined span, and one popover for definitions.
// Which words are terms, and how often one is underlined, is each course's own rule.
import { h, $ } from "./dom.js";

/** The text nodes of `root` in reading order, leaving out everything inside `skip`; onHeading(h2) is called between them. */
export function textNodes(root, { skip, onHeading }) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
    acceptNode(n) {
      if (n.nodeType === Node.TEXT_NODE) return n.nodeValue.trim() ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
      if (onHeading && n.tagName === "H2") return NodeFilter.FILTER_ACCEPT;
      return n.matches(skip) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP;
    },
  });
  const out = [];
  let inHeading = null;
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (n.nodeType !== Node.TEXT_NODE) { inHeading = n; onHeading(n, out.length); } else if (!inHeading?.contains(n)) out.push(n);
  }
  return out;
}

export const termSpan = (word, data) => h("span", { class: "term", tabindex: "0", dataset: data }, word);

/** Replace parts of a text node: hits are [index, length, ...nodes], in order. */
export function replaceHits(node, hits) {
  if (!hits.length) return;
  const text = node.nodeValue, parts = [];
  let last = 0;
  for (const [at, length, ...nodes] of hits) { parts.push(text.slice(last, at), ...nodes); last = at + length; }
  node.replaceWith(...parts, text.slice(last));
}

/**
 * One popover for all terms. Hover or keyboard focus shows it, a tap pins or closes it, Escape closes it; the pointer may
 * move into it to use its link.
 * @param {(term: HTMLElement) => (Node | string)[]} content  what to show for an underlined term
 */
export function installTermPopover(content, { width = 340 } = {}) {
  if ($("#term-pop")) return;
  const pop = h("div", { id: "term-pop", class: "term-pop", role: "tooltip", hidden: true });
  document.body.append(pop);
  let owner = null, pinned = false, timer = 0;
  const place = () => {
    const r = owner.getBoundingClientRect(), w = Math.min(width, innerWidth - 24);
    pop.style.width = `${w}px`;
    const below = r.bottom + 8 + pop.offsetHeight < innerHeight || r.top < pop.offsetHeight + 8;
    pop.style.left = `${scrollX + Math.max(12, Math.min(r.left + r.width / 2 - w / 2, innerWidth - w - 12))}px`;
    pop.style.top = `${scrollY + (below ? r.bottom + 8 : r.top - pop.offsetHeight - 8)}px`;
  };
  const hide = () => { clearTimeout(timer); owner?.removeAttribute("aria-describedby"); owner = null; pinned = false; pop.hidden = true; };
  const leave = () => { if (pinned) return; clearTimeout(timer); timer = setTimeout(hide, 220); };
  const show = (el) => {
    clearTimeout(timer);
    if (owner !== el) { hide(); pop.replaceChildren(...content(el)); }
    owner = el;
    el.setAttribute("aria-describedby", "term-pop");
    pop.hidden = false;
    place();
  };
  const term = (e) => e.target.closest?.(".term");
  document.addEventListener("mouseover", (e) => { const el = term(e); if (el && !pinned) show(el); else if (pop.contains(e.target)) clearTimeout(timer); });
  document.addEventListener("mouseout", (e) => { if ((term(e) || pop.contains(e.target)) && !pop.contains(e.relatedTarget)) leave(); });
  document.addEventListener("focusin", (e) => { const el = term(e); if (el) show(el); });
  document.addEventListener("focusout", (e) => { if ((term(e) || pop.contains(e.target)) && !pop.contains(e.relatedTarget)) leave(); });
  document.addEventListener("click", (e) => {
    const el = term(e);
    if (!el) { if (!pop.contains(e.target)) hide(); return; }
    if (owner === el && pinned) hide(); else { show(el); pinned = true; }
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") hide();
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.(".term")) { e.preventDefault(); e.target.click(); }
  });
  addEventListener("scroll", () => { if (owner) place(); }, { passive: true });
}
