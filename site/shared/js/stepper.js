// Walking through the steps of an algorithm: back, forward, play, a slider, and the arrow keys.
import { h, t, button } from "./ui.js";

const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
/**
 * @param {(i: number) => void} draw  paints step i
 * @returns {{ el: HTMLElement, load(count: number, at?: number): void, play(): void, stop(): void, at: number }}  load() starts a new list of steps
 */
export function stepper(draw, { speed = 700 } = {}) {
  let n = 0, i = 0, timer = 0;
  const range = h("input", { type: "range", min: 0, step: 1, "aria-label": t("Adım", "Step"), oninput: () => { stop(); go(Number(range.value)); } }), count = h("span", { class: "small muted", role: "status" });
  const play = button("", () => (timer ? stop() : start()), "small"), back = button("←", () => { stop(); go(i - 1); }, "small"), next = button("→", () => { stop(); go(i + 1); }, "small primary");
  back.setAttribute("aria-label", t("Önceki adım", "Previous step")); next.setAttribute("aria-label", t("Sonraki adım", "Next step"));
  const label = () => { play.textContent = timer ? t("Durdur", "Pause") : t("Oynat", "Play"); };
  const stop = () => { clearInterval(timer); timer = 0; label(); };
  const start = () => { if (i >= n - 1) go(0); timer = setInterval(() => (i < n - 1 && el.isConnected ? go(i + 1) : stop()), still() ? speed * 2 : speed); label(); };
  const go = (k) => {
    i = Math.max(0, Math.min(n - 1, k));
    range.value = i; range.style.setProperty("--fill", `${n > 1 ? (100 * i) / (n - 1) : 0}%`);
    count.textContent = `${i + 1} / ${n}`; back.disabled = i === 0; next.disabled = i === n - 1;
    draw(i);
  };
  const el = h("div", { class: "stepper", onkeydown: (e) => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && e.target !== range) { e.preventDefault(); stop(); go(i + d); } } }, back, next, play, range, count);
  label();
  return { el, load(length, at = 0) { stop(); n = length; range.max = n - 1; go(at); }, play: start, stop, get at() { return i; } };
}
