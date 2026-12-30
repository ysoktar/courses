// The button beside a program that hands it to the real compiler, and what comes back from there.
import { h, t, button, show } from "../ui.js";
import { COMPILERS, compileAndRun } from "./compiler.js";

const SIGNAL = { 134: "SIGABRT", 136: "SIGFPE", 137: "SIGKILL", 139: "SIGSEGV", 141: "SIGPIPE" };
const said = (s) => h("pre", { class: "jout g-text", tabindex: "0" }, s.split("\n").map((l, i, a) => [/: (fatal )?error: |^collect2|undefined reference/.test(l) ? h("span", { class: "je" }, l) : /: warning: /.test(l) ? h("span", { class: "jw" }, l) : l, i < a.length - 1 && "\n"]));
const printed = (r) => h("pre", { class: "jout" }, r.out || (r.err ? null : h("span", { class: "muted" }, t("(çıktı yok)", "(no output)"))), r.err && h("span", { class: "je" }, `${r.out && !r.out.endsWith("\n") ? "\n" : ""}${r.err}`));

/**
 * which: a key of COMPILERS; program(): { files, flags, stdin, args }; out: where the result goes; begin(): called first, gives alive().
 * explain(r): the page's own explanation of the messages. checks: { label: flags } further ways to run it, offered under the result.
 */
export function realButton(which, { program, out, begin = () => () => true, explain = () => null, checks = {} }) {
  const c = COMPILERS[which];
  const go = async (more = "", how = "") => {
    const alive = begin(), p = program(), flags = [p.flags, more].filter(Boolean).join(" "), command = [c.command(p.files, flags), ...(p.args ?? []).map((a) => (/[^\w.\/-]/.test(a) ? `"${a}"` : a))].join(" ");
    show(out, h("p", { class: "small muted", role: "status" }, t(`${c.name} derliyor ve çalıştırıyor…`, `${c.name} compiles and runs it…`)));
    let r;
    try { r = await compileAndRun(which, p.files, { ...p, flags }); } catch (e) {
      if (alive()) show(out, h("p", { class: "say no" }, e.message), h("p", { class: "small muted" }, t("Kendi bilgisayarınızda: ", "On your own computer: "), h("code", {}, command)));
      return;
    }
    if (!alive()) return;
    show(out, h("p", { class: "small muted jreal", role: "status" }, h("b", {}, c.name), how && ` · ${how}`, t(" · Compiler Explorer'da çalıştı: ", " · ran on Compiler Explorer: "), h("code", {}, command)),
      !r.ok && h("p", { class: "say no" }, t("Derlenmedi.", "Does not compile.")), r.text && (explain(r) || said(r.text)),
      r.ok && [printed(r), r.timedOut && h("p", { class: "say no" }, t("Program çok uzun sürdü ve durduruldu.", "The program ran too long and was stopped.")), r.code !== 0 && h("p", { class: "small muted" }, t("Çıkış kodu: ", "Exit code: "), String(r.code), SIGNAL[r.code] && ` (${SIGNAL[r.code]})`)],
      r.ok && Object.keys(checks).length > 0 && h("div", { class: "btn-row" }, Object.entries(checks).filter(([, f]) => f !== more).map(([label, f]) => button(label, () => go(f, label), "small"))));
  };
  const b = button(t(`Gerçek ${c.short}`, `Real ${c.short}`), () => go(), "small");
  b.title = t(`Program Compiler Explorer'a (godbolt.org) gönderilir; ${c.name} ile derlenip orada çalıştırılır.`, `The program is sent to Compiler Explorer (godbolt.org), compiled with ${c.name} and run there.`);
  return b;
}
