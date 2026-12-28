// A program with choices in it: <pre>… ⟪int¦long⟫ x …</pre>. Every choice compiles and runs the program again, so the reader
// sees which combinations compile, and what they print. ⟪1⟫ repeats the first choice.
import { h, t, button, show, tool } from "../../js/ui.js";
import { compile } from "../index.js";
import { Machine } from "../run.js";
import { highlight } from "../highlight.js";
import { choices } from "../../js/choices.js";
import { afterRun, consoleBox, execute, problems } from "./java.js";
import { windows } from "./window.js";

export function vary(host) {
  const { list, pick, lines, source, el } = choices(host.querySelector("pre").textContent.replace(/\s+$/, ""), () => go(), highlight), { title, sub, note } = host.dataset, out = h("div", { class: "jresult" }), say = h("p", { class: "say", role: "status" });
  let turn = 0, desk = null;
  const go = async () => {
    const mine = ++turn;
    desk?.stop();
    for (const l of lines) l.classList.remove("bad");
    const { errors, program } = compile(source());
    if (errors.length) { say.className = "say no"; say.textContent = t("✗ Derlenmez", "✗ Does not compile"); for (const e of errors) lines[e.line - 1]?.classList.add("bad"); show(out, problems(errors)); return; }
    say.className = "say ok"; say.textContent = t("✓ Derlenir", "✓ Compiles");
    if (program.lib.tops.has("JFrame")) {
      const m = new Machine(program, { realtime: true }), text = h("div", {}), paint = () => { show(text, m.out.length > 0 && consoleBox(m.out)); };
      desk = windows(m, { changed: paint, over: paint });
      show(out, desk.el, text); desk.start();
      return;
    }
    const m = await execute(program, {}, { alive: () => mine === turn });
    if (mine === turn) show(out, consoleBox(m.out), afterRun.map((f) => f(m, host.dataset)));
  };
  const all = list.reduce((n, l) => n * l.length, 1);
  host.replaceChildren();
  tool(host, { title: title || t("Seçimleri değiştirin", "Change the choices"), sub: sub || t(`${all} birleşimin her biri derlenip çalıştırılır. Önce tahmin edin.`, `Each of the ${all} combinations is compiled and run. Predict first.`), body: [el, h("div", { class: "btn-row" }, say, h("span", { class: "jspace" }), button(t("Rastgele", "Random"), () => { const was = pick.join(); do list.forEach((l, k) => { pick[k] = Math.floor(Math.random() * l.length); }); while (pick.join() === was); go(); }, "small")), out], note });
  go();
}
