// Wildcards and regular expressions, tried on lines of text; and the nine permission bits.
import { h, t, button, choice, field, show, tool } from "../../../shared/js/ui.js";
import { decode } from "../sys/fs.js";
import { HOME, runScript } from "../sys/machine.js";
import { SETUPS } from "../setups.js";

const CLASS = { digit: ["bir rakam", "a digit"], upper: ["bir büyük harf", "an upper-case letter"], lower: ["bir küçük harf", "a lower-case letter"], alpha: ["bir harf", "a letter"], alnum: ["bir harf ya da rakam", "a letter or digit"], punct: ["bir noktalama işareti", "a punctuation mark"], space: ["bir boşluk karakteri", "a white-space character"] };
/** The pieces of a pattern: [text, Turkish, English] */
export function pieces(p, kind) {
  const out = [], glob = kind === "glob", ext = kind === "egrep";
  for (let i = 0; i < p.length;) {
    const c = p[i], n = p[i + 1];
    if (c === "\\" && n) { const special = !ext && !glob && "(){}|+?".includes(n); if (!special) { out.push([c + n, `“${n}” karakterinin kendisi`, `the character “${n}” itself`]); i += 2; continue; } }
    if (c === "[") {
      let j = i + 1; if (p[j] === "^" || (glob && p[j] === "!")) j++; if (p[j] === "]") j++; while (j < p.length && p[j] !== "]") { if (p.startsWith("[:", j)) { const e = p.indexOf(":]", j); if (e > 0) { j = e + 2; continue; } } j++; }
      const s = p.slice(i, j + 1), neg = s[1] === "^" || (glob && s[1] === "!"), inner = s.slice(neg ? 2 : 1, -1), cls = /^\[:(\w+):\]$/.exec(inner);
      out.push([s, neg ? `“${inner}” dışında tek bir karakter` : cls && CLASS[cls[1]] ? CLASS[cls[1]][0] : `“${inner}” içinden tek bir karakter`, neg ? `one character that is not in “${inner}”` : cls && CLASS[cls[1]] ? CLASS[cls[1]][1] : `one character out of “${inner}”`]); i = j + 1; continue;
    }
    const esc = c === "\\", x = esc ? n : c, on = ext || esc, len = esc ? 2 : 1, take = (tr, en) => { out.push([p.slice(i, i + len), tr, en]); i += len; };
    if (glob) { if (c === "*") take("herhangi bir metin, boş da olabilir", "any text, also none"); else if (c === "?") take("tam bir karakter", "exactly one character"); else if (c === "{") { const e = p.indexOf("}", i); if (e > 0) { out.push([p.slice(i, e + 1), "virgülle ayrılanların her biri için ayrı bir kelime", "a word of its own for each alternative"]); i = e + 1; } else take("“{” karakteri", "the character “{”"); } else lit(); continue; }
    if (c === "." && !esc) take("herhangi tek bir karakter", "any one character"); else if (c === "*" && !esc) take("öncekinden sıfır ya da daha çok", "zero or more of the one before"); else if (x === "+" && on) take("öncekinden bir ya da daha çok", "one or more of the one before"); else if (x === "?" && on) take("öncekinden sıfır ya da bir", "zero or one of the one before");
    else if (c === "^" && !esc) take("satırın başı", "the beginning of the line"); else if (c === "$" && !esc) take("satırın sonu", "the end of the line"); else if (x === "|" && on) take("ya da", "or"); else if (x === "(" && on) take("grup başlar", "a group begins"); else if (x === ")" && on) take("grup biter", "the group ends");
    else if (x === "{" && on) { const e = p.indexOf("}", i), s = p.slice(i, e + 1), [a, b] = s.replace(/[\\{}]/g, "").split(","); if (e < 0) { lit(); continue; } i = e + 1; out.push([s, b === undefined ? `öncekinden tam ${a} tane` : b ? `öncekinden ${a} ile ${b} arasında` : `öncekinden en az ${a} tane`, b === undefined ? `exactly ${a} of the one before` : b ? `${a} to ${b} of the one before` : `at least ${a} of the one before`]); }
    else lit();
    function lit() { let j = i + 1; const stop = glob ? /[*?[{\\]/ : ext ? /[.*+?|(){}[\\^$]/ : /[.*[\\^$]/; while (j < p.length && !stop.test(p[j]) && !(p[j + 1] && /[*+?{]/.test(p[j + 1]) && !glob)) j++; out.push([p.slice(i, j), `“${p.slice(i, j)}”`, `“${p.slice(i, j)}”`]); i = j; }
  }
  return out;
}
/** Which lines the real command prints, and which parts match. kind: grep, egrep (options "wixv") or glob (the lines are file names) */
export function tryPattern(pattern, kind, opts, list) {
  const q = `'${pattern.replaceAll("'", "'\\''")}'`;
  if (kind === "glob") { const k = runScript(`mkdir d; cd d; ${list.map((n) => `: > '${n}'`).join("; ")}\nfor f in ${pattern}; do printf '%s\\n' "$f"; done`), got = k.stdout.split("\n"); return { lines: list.map((n) => ({ hit: got.includes(n), spans: got.includes(n) ? [[0, n.length]] : [] })), error: list.some((n) => got.includes(n)) ? "" : k.text.startsWith("bash") || /script/.test(k.text) ? k.text : "" }; }
  const files = { f: `${list.join("\n")}\n` }, flags = opts ? `-${opts}` : "", a = runScript(`${kind} ${flags} -n -- ${q} f`, { files }), hit = new Set(a.stdout.split("\n").map((l) => parseInt(l))), b = runScript(`${kind} ${flags.replace("v", "") === "-" ? "" : flags.replace("v", "")} -no -- ${q} f`, { files }), spans = list.map(() => []);
  for (const l of decode(b.stdout).split("\n")) { const m = /^(\d+):([\s\S]*)$/.exec(l); if (!m || !m[2]) continue; const i = m[1] - 1, last = spans[i].at(-1)?.[1] ?? 0, at = list[i].indexOf(m[2], last); if (at >= 0) spans[i].push([at, at + m[2].length]); }
  return { lines: list.map((_, i) => ({ hit: hit.has(i + 1), spans: spans[i] })), error: a.out.filter((o) => o.fd === 2).map((o) => decode(o.s)).join("") };
}
const colour = (s, spans) => { const out = []; let at = 0; for (const [a, b] of spans) { out.push(s.slice(at, a), h("mark", {}, s.slice(a, b))); at = b; } return [...out, s.slice(at)]; };

/** data-pattern, data-kind (grep | egrep | glob), data-opts="w", data-lines="…|…"; as a puzzle: data-yes="a|b" data-no="c|d" data-sol="…" */
export function regex(host) {
  const d = host.dataset, puzzle = d.yes != null, un = (s) => s.split("¦"), yes = puzzle ? un(d.yes) : [], no = puzzle ? un(d.no) : [], list = () => (puzzle ? [...yes, ...no] : area.value.split("\n").filter((l) => l)), out = h("div", { class: "jresult" });
  const go = () => {
    const l = list(), r = !p.value ? { lines: l.map(() => ({ hit: false, spans: [] })), error: "" } : tryPattern(p.value, kind.value, [...flags].filter(([, b]) => b.checked).map(([n]) => n).join(""), l), good = puzzle && l.every((_, i) => r.lines[i].hit === i < yes.length);
    show(out, r.error ? h("p", { class: "say no" }, r.error) : h("div", { class: "rx-lines" }, l.map((s, i) => h("div", { class: puzzle ? (r.lines[i].hit === i < yes.length ? "ok" : "no") : r.lines[i].hit ? "hit" : "" }, puzzle && h("small", {}, i < yes.length ? t("uymalı ", "must match ") : t("uymamalı ", "must not ")), h("code", {}, colour(s, r.lines[i].spans))))),
      puzzle && !r.error && h("p", { class: `say ${good ? "ok" : "no"}`, role: "status" }, good ? t("✓ Hepsi istendiği gibi.", "✓ Everything as wanted.") : t("Henüz değil.", "Not yet.")),
      p.value && h("details", { class: "disclosure", open: !puzzle }, h("summary", {}, t("Desenin okunuşu", "The pattern in words")), h("table", { class: "simple rx-words" }, h("tbody", {}, pieces(p.value, kind.value).map(([s, tr, en]) => h("tr", {}, h("td", {}, h("code", {}, s)), h("td", {}, t(tr, en))))))));
  };
  const p = field({ label: t("Desen", "Pattern"), value: d.pattern ?? "", width: 22, onInput: go }), kind = choice({ label: t("Komut", "Command"), options: [["egrep", "egrep"], ["grep", "grep"], ["glob", t("dosya adı (*)", "file names (*)")]].filter(([k]) => !d.only || d.only.split(" ").includes(k)), value: d.kind ?? "egrep", onChange: () => { opts.hidden = kind.value === "glob"; go(); } });
  const flags = [["w", t("bütün kelime", "whole word")], ["i", t("büyük/küçük fark etmez", "ignore case")], ["x", t("bütün satır", "whole line")], ["v", t("uymayanlar", "invert")]].map(([n, text]) => { const b = h("input", { type: "checkbox", checked: (d.opts ?? "").includes(n), onchange: () => go() }); return [n, b, h("label", { class: "rx-flag" }, b, h("code", {}, `-${n}`), ` ${text}`)]; }), opts = h("div", { class: "rx-flags" }, flags.map((f) => f[2])), area = h("textarea", { class: "jstdin", rows: 8, spellcheck: "false", "aria-label": t("Satırlar", "Lines"), oninput: () => go() }, (d.lines ? un(d.lines) : SETUPS.words.split("\n").slice(1, -1)).join("\n"));
  opts.hidden = kind.value === "glob"; if (puzzle) opts.hidden = true;
  const sol = d.sol && button(t("Çözüm", "Solution"), () => { p.value = d.sol; go(); }, "small");
  host.replaceChildren(); tool(host, { title: d.title || (puzzle ? t("Deseni bulun", "Find the pattern") : t("Desen deneyin", "Try a pattern")), sub: d.sub, controls: [p.el, !(d.only && !d.only.includes(" ")) && kind.el, sol], body: [opts, out, !puzzle && h("label", { class: "small muted" }, t("Metin", "Text"), area)], note: d.note }); go();
}

// ------------------------------------------------------------ permissions
const WHO = [["user", "u", "sahip", "owner"], ["group", "g", "grup", "group"], ["others", "o", "diğerleri", "others"]], BITS = [["r", 4], ["w", 2], ["x", 1]];
export const modeString = (m) => [6, 3, 0].map((s) => BITS.map(([c, b]) => ((m >> s) & b ? c : "-")).join("")).join("");
export function permissions(host) {
  const d = host.dataset; let mode = parseInt(d.mode ?? "644", 8), dir = d.type === "dir"; const out = h("div", { class: "jresult" }), boxes = WHO.map(() => BITS.map(() => null));
  const grid = h("table", { class: "simple pm-grid" }, h("thead", {}, h("tr", {}, h("th", {}), BITS.map(([c, b]) => h("th", {}, h("code", {}, c), ` ${b}`)), h("th", {}, t("rakam", "digit")))), h("tbody", {}, WHO.map(([, u, tr, en], i) => h("tr", {}, h("th", {}, t(tr, en), " ", h("code", {}, u)), BITS.map(([c, b], j) => h("td", {}, boxes[i][j] = h("input", { type: "checkbox", "aria-label": `${t(tr, en)} ${c}`, onchange: (e) => { const x = b << (6 - 3 * i); mode = e.target.checked ? mode | x : mode & ~x; draw(); } }))), h("td", { class: "pm-digit" })))));
  const cmd = field({ label: "chmod", value: d.cmd ?? "", width: 14 }), said = h("span", { class: "small", role: "status" }), apply = () => { const q = cmd.value.replaceAll("'", ""), k = runScript(`${dir ? "mkdir f" : ": > f"}; chmod ${mode.toString(8).padStart(3, "0")} f; chmod '${q}' f`), node = k.fs.find("f", HOME); said.textContent = decode(k.text).replace(/^chmod: /, ""); mode = node.mode & 0o777; draw(); };
  cmd.input.addEventListener("keydown", (e) => { if (e.key === "Enter") apply(); });
  const can = (i) => { const m = (mode >> (6 - 3 * i)) & 7, y = (b) => (b ? "✓" : "✗"), list = dir ? [[m & 4, t("adları listeler (ls)", "list the names (ls)")], [m & 1, t("içine girer, içindekine ulaşır (cd)", "enter it, reach what is inside (cd)")], [(m & 3) === 3, t("içinde dosya oluşturur ve siler", "create and delete files in it")]] : [[m & 4, t("okur (cat)", "read (cat)")], [m & 2, t("içeriğini değiştirir", "change the contents")], [m & 1, t("program olarak çalıştırır", "run it as a program")]]; return h("ul", { class: "pm-can" }, list.map(([ok, s]) => h("li", { class: ok ? "ok" : "no" }, `${y(ok)} ${s}`))); };
  const draw = () => {
    boxes.forEach((r, i) => r.forEach((b, j) => { b.checked = Boolean((mode >> (6 - 3 * i)) & BITS[j][1]); })); grid.querySelectorAll(".pm-digit").forEach((c, i) => { c.textContent = String((mode >> (6 - 3 * i)) & 7); });
    show(out, h("p", { class: "pm-line" }, h("code", {}, `${dir ? "d" : "-"}${modeString(mode)}`), " = ", h("code", {}, `chmod ${mode.toString(8).padStart(3, "0")}`)), h("div", { class: "pm-who" }, WHO.map(([, , tr, en], i) => h("div", {}, h("b", {}, t(tr, en)), can(i)))));
  };
  const kind = choice({ label: t("Bu bir", "It is a"), options: [["file", t("dosya", "file")], ["dir", t("dizin", "directory")]], value: dir ? "dir" : "file", onChange: (v) => { dir = v === "dir"; draw(); } });
  host.replaceChildren(); tool(host, { title: t("Dokuz izin biti", "The nine permission bits"), sub: t("Kutuları işaretleyin ya da bir chmod komutu yazın: 750, u+x, go-w, a=r …", "Tick the boxes or type a chmod command: 750, u+x, go-w, a=r …"), controls: [kind.el, cmd.el, button(t("Uygula", "Apply"), apply, "small"), said], body: [h("div", { class: "scroll-x" }, grid), out] }); draw();
}
