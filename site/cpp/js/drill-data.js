// The question types of the practice generator. A question about a program carries q.prints = { d: declarations, b: statements, out }:
// the page works the answer out here, and the test compiles every program with the real g++ and compares.
// q.compiles = [[declarations, statements, does it compile?], …] is checked the same way.
import { t, fmt } from "../../shared/js/ui.js";
import { G, shuffle, some, exact, choose, two } from "../../shared/js/questions.js";

const show = (d, b) => [d, b].filter(Boolean).join("\n\n");
/** What does it print? Numbers near the right one fill up the options. */
const P = (r, d, b, out, wrong, steps, ask = t("Ekranda ne görünür?", "What appears on the screen?")) => {
  out = String(out); const others = new Set(wrong.map(String).filter((w) => w !== out && w)), m = /(-?\d+)(?!.*\d)/.exec(out);
  for (let k = 1; others.size < 3 && m; k = k > 0 ? -k : -k + 1) others.add(out.slice(0, m.index) + (Number(m[1]) + k) + out.slice(m.index + m[1].length));
  return { ...choose(r, ask, show(d, b), out, [...others], steps), prints: { d, b, out } };
};
/** A number the program prints, typed by the reader. */
const N = (d, b, out, steps) => ({ ...exact(t("Program hangi sayıyı yazdırır?", "Which number does the program print?"), show(d, b), out, [...steps, `→ ${out}`]), prints: { d, b, out: String(out) } });
/** A double as std::cout writes it. */
const g = (x) => String(Number(x.toPrecision(6)));
const OUT = "std::cout << ", sum = (a) => a.reduce((x, y) => x + y, 0), pick2 = (r, lo, hi) => { const a = r.num(lo, hi, 1); let b = a; while (b === a) b = r.num(lo, hi, 1); return [a, b]; };
/** One of a list of cases, and the four fixed answers they are sorted into. */
const sorted = (r, q, cases, answers, langOf = (x) => x) => { const [code, k, tr, en] = r.pick(cases), options = answers.map(([a, b]) => t(a, b)); return { q, code: langOf(code), options, answer: k, steps: [t(tr, en), `→ ${options[k]}`] }; };

const NOISY = 'struct S {\n  char c;\n  S(char c) : c{c} { std::cout << "+" << c << " "; }\n  ~S() { std::cout << "-" << c << " "; }\n};';
const COPY = 'struct C {\n  C() { std::cout << "new "; }\n  C(const C&) { std::cout << "copy "; }\n  C& operator=(const C&) { std::cout << "assign "; return *this; }\n};';

export const DRILLS = [
  // ---- 1 start
  G("start", "Zincirleme çıktı", "Chained output", (r) => {
    const [a, b] = [r.num(2, 9, 1), r.num(2, 9, 1)], op = r.pick(["+", "*"]), v = op === "+" ? a + b : a * b;
    return P(r, "", `int a = ${a}, b = ${b};\n${OUT}"a" << "${op}" << b << "=" << a ${op} b;`, `a${op}${b}=${v}`, [`${a}${op}${b}=${v}`, `a${op}b=${v}`, `a${op}${b}=a${op}b`, `a${op}${b}=${a}${op}${b}`], [t("Tırnak içi olduğu gibi yazılır, tırnaksız ad değerini verir.", "What is in quotes is written as it is; a name without quotes gives its value.")]);
  }),
  G("start", "Hatayı kim söyler?", "Who reports the mistake?", (r) => sorted(r, t("Bu hata ne zaman ortaya çıkar?", "When does this mistake come to light?"), [
    ['int main() {\n  int n = 3\n  std::cout << n;\n}', 0, "Noktalı virgül eksik: söz dizimi hatası.", "A semicolon is missing: a syntax error."],
    ['int main() {\n  std::string s = 5;\n}', 0, "int'ten std::string'e dönüşüm yok; türleri derleyici denetler.", "An int does not convert to a std::string; the compiler checks types."],
    ['int area(int w, int h);\n\nint main() {\n  std::cout << area(2, 3);\n}', 1, "Bildirim var, gövde hiçbir dosyada yok: undefined reference.", "There is a declaration but no body in any file: undefined reference."],
    ['int main() {\n  std::vector<int> v;\n  std::cout << v.at(0);\n}', 2, "Kod kurallı; boş vektörde at(0) çalışırken istisna fırlatır.", "The code is legal; at(0) on an empty vector throws while running."],
    ['int main() {\n  int n = std::stoi("abc");\n  std::cout << n;\n}', 2, "Derleyici metnin içine bakmaz; stoi çalışırken istisna fırlatır.", "The compiler does not look into the text; stoi throws while running."],
    ['// ortalama / mean\ndouble mean(int a, int b) { return (a + b) / 2; }', 3, "Tam sayı bölmesi kurallı C++'tır; yanlış sonucu ancak bir test yakalar.", "Integer division is legal C++; only a test catches the wrong result."],
    ['// daire alanı / area of a circle\ndouble area(double r) { return 2 * 3.14159 * r; }', 3, "Formül yanlış (çevre). Dil bunu bilemez.", "The formula is wrong (the circumference). The language cannot know."],
  ], [["Derleyici", "The compiler"], ["Bağlayıcı", "The linker"], ["Çalışırken program durur", "The program stops while running"], ["Hiçbiri: sonuç yanlış çıkar", "Nobody: the result is wrong"]])),
  // ---- 2 types
  G("types", "Kesilen ondalık", "The part that is cut off", (r) => {
    const w = r.num(2, 9, 1), f = r.pick([0.5, 0.6, 0.75, 0.9]), k = r.num(2, 3, 1), d = w + f;
    return P(r, "", `double d = ${d};\nint n = d;\n${OUT}n * ${k} << " " << d * ${k};`, `${w * k} ${g(d * k)}`, [`${g(d * k)} ${g(d * k)}`, `${Math.round(d) * k} ${g(d * k)}`, `${Math.floor(d * k)} ${g(d * k)}`, `${w * k} ${w * k}`, `${w} ${g(d * k)}`], [t(`int'e atarken kesir atılır, yuvarlanmaz: n = ${w}.`, `Assigning to an int drops the fraction, it does not round: n = ${w}.`)]);
  }),
  G("types", "Sekiz bitlik sayaç", "An eight-bit counter", (r) => {
    const a = r.num(200, 250, 1), k = r.num(20, 90, 1);
    return N("", `std::uint8_t c = ${a};\nc += ${k};\n${OUT}int(c);`, (a + k) % 256, [t(`uint8_t 0–255 arasındadır; ${a} + ${k} = ${a + k}, 256'ya göre kalan alınır.`, `A uint8_t holds 0 to 255; ${a} + ${k} = ${a + k}, taken modulo 256.`)]);
  }),
  G("types", "Hangisi derlenmez?", "Which one does not compile?", (r) => {
    const good = some(r, ["int a = 2.5;", "double b{3};", "auto c = 4.5;", "const int d = 7;", "int e{};", "long long f{5};", "bool g = 3;", "char h = 65;"], 3), bad = r.pick([["int n{2.5};", "Süslü ayraç daraltan dönüşümü kabul etmez.", "Braces refuse a narrowing conversion."], ["const int n;", "const bir int'e başta değer verilmek zorunda.", "A const int must get its value at once."], ["auto n;", "auto'nun türü çıkaracağı bir değer yok.", "auto has no value to take the type from."], ["std::uint8_t n{300};", "300 sığmaz ve süslü ayraç bunu reddeder.", "300 does not fit, and braces refuse it."]]);
    return { ...choose(r, t("Hangi satır derlenmez?", "Which line does not compile?"), "", bad[0], good, [t(bad[1], bad[2])]), compiles: [["", bad[0], false], ...good.map((s) => ["", s, true])] };
  }),
  // ---- 3 expressions
  G("expressions", "Bölüm ve kalan", "Quotient and remainder", (r) => {
    const a = r.num(17, 60, 1), b = r.num(3, 9, 1), s = r.pick([1, 1, -1]), q = Math.trunc((s * a) / b), m = (s * a) % b;
    return P(r, "", `int a = ${s * a}, b = ${b};\n${OUT}a / b << " " << a % b;`, `${q} ${m || 0}`, [`${Math.floor((s * a) / b)} ${(((s * a) % b) + b) % b}`, `${g((s * a) / b)} ${m || 0}`, `${q} ${Math.abs(m) + 1}`, `${q + 1} ${m || 0}`, `${q} ${-m || 0}`, `${q - 1} ${m || 0}`], [t("Tam sayı bölmesi sıfıra doğru keser; kalan, bölünenin işaretini alır.", "Integer division cuts towards zero; the remainder takes the sign of the dividend."), `${b} · (${q}) + (${m || 0}) = ${s * a}`]);
  }),
  G("expressions", "Dönüşüm nerede?", "Where is the conversion?", (r) => {
    const b = r.pick([2, 4, 8]), a = b * r.num(1, 6, 1) + r.num(1, b - 1, 1), early = r.pick([true, false]), exactly = g(a / b), cut = String(Math.trunc(a / b));
    return P(r, "", `int a = ${a}, b = ${b};\n${OUT}${early ? "static_cast<double>(a) / b" : "static_cast<double>(a / b)"};`, early ? exactly : cut, [exactly, cut, `${cut}.0`, String(Math.trunc(a / b) + 1), g(b / a)], [early ? t("Önce a dönüşür; double / int bölmesi ondalıklıdır.", "a is converted first; double / int is a floating-point division.") : t("Parantez içi önce: tam sayı bölmesi yapılmış, kesir gitmiştir. cout .0 da yazmaz.", "The parentheses come first: the integer division is done and the fraction is gone. cout does not write .0 either.")]);
  }),
  G("expressions", "++ önce mi, sonra mı?", "++ before or after", (r) => {
    const i = r.num(2, 7, 1), k = r.num(2, 3, 1);
    return P(r, "", `int i = ${i};\nint a = i++ * ${k};\nint b = ++i * ${k};\n${OUT}a << " " << b << " " << i;`, `${i * k} ${(i + 2) * k} ${i + 2}`, [`${(i + 1) * k} ${(i + 2) * k} ${i + 2}`, `${i * k} ${(i + 1) * k} ${i + 1}`, `${i * k} ${(i + 1) * k} ${i + 2}`, `${(i + 1) * k} ${(i + 1) * k} ${i + 2}`], [t("i++ eski değeri verir ve sonra artırır; ++i önce artırır.", "i++ gives the old value and then adds one; ++i adds first.")]);
  }),
  G("expressions", "Bitler", "Bits", (r) => {
    const x = r.num(20, 120, 1), s = r.num(1, 3, 1), m = r.pick([3, 7, 5]), k = r.num(0, 3, 1), [e, v, why] = r.pick([[`(x >> ${s}) & ${m}`, (x >> s) & m, `>> ${s}: ${x >> s} = ${(x >> s).toString(2)}₂`], [`x | (1 << ${k})`, x | (1 << k), `1 << ${k} = ${1 << k}`], [`x ^ ${m}`, x ^ m, `^ : 1 ≠ 0`]]);
    return N("", `int x = ${x};               // ${x.toString(2).padStart(7, "0")}\n${OUT}(${e});`, v, [`x = ${x.toString(2)}₂; ${why}`, `${v.toString(2)}₂ = ${v}`]);
  }),
  // ---- 4 control
  G("control", "break ve continue", "break and continue", (r) => {
    const n = r.num(6, 9, 1), a = r.num(2, 3, 1), stop = r.num(5, n, 1); let s = 0; const seen = []; for (let i = 1; i <= n; i++) { if (i % a === 0) continue; if (i === stop) break; s += i; seen.push(i); }
    return N("", `int s = 0;\nfor (int i = 1; i <= ${n}; ++i) {\n  if (i % ${a} == 0) continue;\n  if (i == ${stop}) break;\n  s += i;\n}\n${OUT}s;`, s, [t(`continue ${a}'e bölünenleri atlar${stop % a ? `, break ${stop}'te döngüyü bitirir` : `; ${stop} de atlandığı için break hiç çalışmaz`}.`, `continue skips multiples of ${a}${stop % a ? `, break ends the loop at ${stop}` : `; ${stop} is skipped too, so break never runs`}.`), seen.join(" + ")]);
  }),
  G("control", "break'siz switch", "A switch without break", (r) => {
    const x = r.num(1, 4, 1), at = r.num(1, 3, 1), W = ["one", "two", "three"], body = W.map((w, i) => `  case ${i + 1}: ${OUT}"${w} ";${i + 1 === at ? " break;" : ""}`).join("\n"), run = (x, at) => (x > 3 ? "other" : [...W.slice(x - 1, at >= x ? at : 3), ...(at >= x ? [] : ["other"])].join(" "));
    return P(r, "", `switch (${x}) {\n${body}\n  default: ${OUT}"other";\n}`, run(x, at), [W[x - 1] ?? "one", run(x, 0), run(1, at), run(2, at), run(3, at), "one two three", "one two three other", "three other", "two"], [t("Eşleşen yerden girilir, break'e ya da sonuna kadar düşülür.", "It enters at the matching case and falls through to a break or the end.")]);
  }),
  G("control", "İç içe döngü", "Nested loops", (r) => {
    const n = r.num(4, 8, 1), kind = r.pick([["j = 0; j < i", (i) => i], ["j = i; j < n", (i) => n - i], ["j = 1; j <= i; j *= 2", (i) => (i ? Math.floor(Math.log2(i)) + 1 : 0)]]), per = Array.from({ length: n }, (_, i) => kind[1](i)), head = kind[0].split("; ").length === 3 ? kind[0] : `${kind[0]}; ++j`;
    return N("", `int n = ${n}, c = 0;\nfor (int i = 0; i < n; ++i)\n  for (int ${head})\n    ++c;\n${OUT}c;`, sum(per), [t("Her i için iç döngünün kaç kez döndüğünü yazıp toplayın.", "Write down for each i how often the inner loop runs, and add up."), per.join(" + ")]);
  }),
  // ---- 5 functions
  G("functions", "Kopya mı, başvuru mu?", "Copy or reference", (r) => {
    const [a, b, c] = [r.num(1, 9, 1), r.num(1, 9, 1), r.num(1, 5, 1)], ref = shuffle(r, [true, false]);
    const run = (ra, rb) => `${ra ? a + c : a} ${rb ? b * 2 : b}`;
    return P(r, `void f(int${ref[0] ? "&" : ""} p, int${ref[1] ? "&" : ""} q) {\n  p += ${c};\n  q *= 2;\n}`, `int a = ${a}, b = ${b};\nf(a, b);\n${OUT}a << " " << b;`, run(...ref), [run(true, true), run(false, false), run(!ref[0], !ref[1]), `${a + c} ${b + 2}`], [t("& ile alınan parametre çağıranın değişkenidir; ötekisi bir kopyadır.", "A parameter taken with & is the caller's variable; the other one is a copy.")]);
  }),
  G("functions", "Hangi aşırı yükleme?", "Which overload?", (r) => {
    const all = [["3", "i"], ["'a'", "i"], ["true", "i"], ["2.5", "d"], ["2.5f", "d"], ['"no"', "s"], ['std::string("no")', "s"]], calls = some(r, all, 3), out = calls.map((c) => c[1]).join("");
    return P(r, 'void f(int) { std::cout << "i"; }\nvoid f(double) { std::cout << "d"; }\nvoid f(const std::string&) { std::cout << "s"; }', calls.map(([c]) => `f(${c});`).join("\n"), out, ["iii", "ddd", "ids", "dis", "sid", "iis", "idd", "sdi"].concat([...out].map((_, i) => out.slice(0, i) + (out[i] === "i" ? "d" : "i") + out.slice(i + 1))), [t("char ve bool int'e, float double'a yükseltilir; bu, öteki dönüşümlerden önce gelir.", "char and bool are promoted to int, float to double; a promotion beats any other conversion.")]);
  }),
  // ---- 6 strings
  G("strings", "find ve substr", "find and substr", (r) => {
    const [s, c] = r.pick([["ada@mail.org", "@"], ["report-2024", "-"], ["key=value", "="], ["src/main.cpp", "/"], ["left:right", ":"]]), i = s.indexOf(c), n = r.num(2, 3, 1);
    return P(r, "", `std::string s = "${s}";\nauto i = s.find('${c}');\n${OUT}i << " " << s.substr(i + 1, ${n});`, `${i} ${s.substr(i + 1, n)}`, [`${i + 1} ${s.substr(i + 1, n)}`, `${i} ${s.substr(i, n)}`, `${i} ${s.slice(i + 1)}`, `${i + 1} ${s.substr(i, n)}`], [t("Sıra numarası 0'dan başlar; substr(yer, uzunluk) alır.", "Positions start at 0; substr takes (position, length).")]);
  }),
  G("strings", "Akımdan okumak", "Reading from a stream", (r) => {
    const a = r.num(10, 99, 1), b = r.num(100, 999, 1), w = r.pick(["ab", "cm", "kg"]);
    return P(r, "", `std::istringstream in("${a}  ${b}${w} end");\nint x, y;\nstd::string s;\nin >> x >> y >> s;\n${OUT}x + y << s;`, `${a + b}${w}`, [`${a + b}`, `${a + b}end`, `${a}${w}`, `${a + b}${w} end`, `${a}${b}${w}`], [t(`>> boşlukları atlar ve sayıya uymayan ilk karakterde durur: y = ${b}, s = "${w}".`, `>> skips spaces and stops at the first character that does not fit a number: y = ${b}, s = "${w}".`)]);
  }),
  // ---- 7 vectors
  G("vectors", "Ekle, sil", "Insert and erase", (r) => {
    const v = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4), i = r.num(0, 2, 1), j = r.num(0, 3, 1), x = r.num(10, 20, 1), a = [...v]; a.splice(i, 1); const mid = [...a]; a.splice(Math.min(j, 3), 0, x); const w = (l) => l.join(" "), wrong = [[...v.toSpliced(j, 0, x)], [...v.toSpliced(i + 1, 1).toSpliced(j, 0, x)], [...mid.toSpliced(Math.max(j - 1, 0), 0, x)], [...mid, x], [x, ...mid], v.toSpliced(i, 1, x)].map(w);
    return P(r, "", `std::vector<int> v{${v.join(", ")}};\nv.erase(v.begin() + ${i});\nv.insert(v.begin() + ${j}, ${x});\nfor (int e : v) ${OUT}e << " ";`, w(a), wrong, [`erase → ${w(mid)}`, t("insert, verilen yerin önüne koyar.", "insert puts it before the given place.")]);
  }),
  G("vectors", "Kaç taşıma?", "How many moves?", (r) => {
    const n = r.num(9, 70, 1), g = []; for (let c = 1; c < n; c *= 2) g.push(c);
    return exact(t(`Boş bir vector'ün kapasitesi 1, 2, 4, 8, … diye ikiye katlanıyor. ${n} push_back boyunca eski elemanlar toplam kaç kez yeni bloğa taşınır?`, `The capacity of an empty vector doubles: 1, 2, 4, 8, … During ${n} push_back calls, how many moves of old elements into a new block are there in total?`), "", sum(g), [t("Kapasite dolunca (1, 2, 4, … eleman varken) hepsi taşınır.", "Whenever it is full (with 1, 2, 4, … elements), all of them move."), `${g.join(" + ")} = ${sum(g)}`, t(`reserve(${n}) ile bu 0 olurdu.`, `With reserve(${n}) it would be 0.`), `→ ${sum(g)}`]);
  }),
  // ---- 8 exceptions
  G("exceptions", "Hangi satırlar çalışır?", "Which lines run?", (r) => {
    const x = r.pick([-1, 0, 3]), d = `void f(int x) {\n  S s('f');\n  if (x < 0) throw std::runtime_error("bad");\n  ${OUT}"ok ";\n}`, run = (bad) => (bad ? "1 +f -f caught 3" : "1 +f ok -f 2 3");
    return P(r, `${NOISY}\n${d}`, `try {\n  ${OUT}"1 ";\n  f(${x});\n  ${OUT}"2 ";\n} catch (const std::exception&) {\n  ${OUT}"caught ";\n}\n${OUT}"3";`, run(x < 0), [run(x >= 0), "1 +f caught 3", "1 +f caught -f 3", "1 +f -f caught 2 3", "1 +f ok -f 2 caught 3"], [x < 0 ? t("throw fonksiyondan çıkar; yığın çözülürken s yıkılır, sonra uygun catch çalışır. “2” atlanır.", "throw leaves the function; s is destroyed while the stack unwinds, then the matching catch runs. “2” is skipped.") : t("İstisna yok: catch atlanır.", "There is no exception: catch is skipped.")]);
  }),
  G("exceptions", "Hangi catch yakalar?", "Which catch gets it?", (r) => {
    const [x, up] = r.pick([["std::out_of_range", "logic"], ["std::invalid_argument", "logic"], ["std::overflow_error", "runtime"], ["std::runtime_error", "runtime"]]), int = r.pick([false, false, true]);
    const code = `try {\n  throw ${int ? "42" : `${x}("x")`};\n} catch (const std::logic_error&) {\n  ${OUT}"logic";\n} catch (const std::exception&) {\n  ${OUT}"exception";\n} catch (...) {\n  ${OUT}"anything";\n}`;
    return P(r, "", code, int ? "anything" : up === "logic" ? "logic" : "exception", ["logic", "exception", "anything", "logicexception"], [int ? t("42 bir std::exception değildir; yalnız catch (...) uyar.", "42 is not a std::exception; only catch (...) fits.") : t(`Bloklar sırayla denenir. ${x}, std::${up}_error'dan türer${up === "logic" ? "." : "; o da logic_error değil, exception'dır."}`, `The blocks are tried in order. ${x} derives from std::${up}_error${up === "logic" ? "." : ", which is an exception but not a logic_error."}`)]);
  }),
  // ---- 9 headers
  G("headers", "Çok dosyada ne olur?", "What happens with several files?", (r) => sorted(r, t("g++ main.cpp util.cpp ne der? (util.h iki dosyada da #include ediliyor.)", "What does g++ main.cpp util.cpp say? (util.h is included in both.)"), [
    ["--- util.h\n#pragma once\nint twice(int x) { return 2 * x; }", 1, "Gövde iki dosyaya da kopyalanır. inline yazın ya da gövdeyi util.cpp'ye taşıyın.", "The body is copied into both files. Write inline or move the body to util.cpp."],
    ["--- util.h\n#pragma once\ninline int twice(int x) { return 2 * x; }", 3, "inline, aynı gövdenin birden çok dosyada bulunmasına izin verir.", "inline allows the same body in several files."],
    ["--- util.h\n#pragma once\nint twice(int x);\n--- util.cpp\n#include \"util.h\"", 0, "Bildirim var, gövde yok; main.cpp çağırıyorsa bağlayıcı bulamaz.", "There is a declaration but no body; if main.cpp calls it, the linker cannot find it."],
    ["--- util.h\n#pragma once\nint count = 0;", 1, "Başlıktaki değişken tanımı iki kez yapılır. inline int count = 0; doğrusudur.", "The variable is defined twice. inline int count = 0; is right."],
    ["--- util.h\n#pragma once\nint twice(int x);\n--- util.cpp\nint twise(int x) { return 2 * x; }", 0, "Ad farklı yazılmış: twice'ın gövdesi yok.", "The name is misspelt: twice has no body."],
    ["--- util.h\n#pragma once\nstruct Point { int x, y; };\n--- util.cpp\nint sum(Point p) { return p.x + p.y; }", 2, "util.cpp başlığı almamış (bu dosyada #include yok): Point bilinmiyor.", "util.cpp does not include the header here: Point is unknown."],
    ["--- util.h\n#pragma once\ntemplate <typename T> T twice(T x) { return x + x; }", 3, "Şablon gövdesi başlıkta durmalıdır; tekrarı sorun olmaz.", "The body of a template belongs in the header; repeating it is no problem."],
  ].map(([c, k, tr, en]) => [c, k, tr, en]), [["undefined reference", "undefined reference"], ["multiple definition", "multiple definition"], ["was not declared (derleyici)", "was not declared (compiler)"], ["Sorun yok", "No problem"]])),
  G("headers", "Hangi x?", "Which x?", (r) => {
    const [a, b, c] = some(r, [1, 2, 3, 4, 5, 6, 7], 3), use = r.pick([["x", c], ["shop::x", b]]), after = r.pick([true, false]);
    return P(r, `int x = ${a};\nnamespace shop { int x = ${b}; }`, `{\n  int x = ${c};\n  ${OUT}${use[0]} << " ";\n}\n${OUT}${after ? "x" : "shop::x"};`, `${use[1]} ${after ? a : b}`, [`${a} ${a}`, `${c} ${c}`, `${b} ${c}`, `${use[1]} ${c}`, `${a} ${b}`, `${c} ${a}`, `${b} ${b}`], [t("Önekli ad ad alanına, öneksiz ad en içteki kapsama bakar. Blok bitince iç x yok olur.", "A name with a prefix looks into the namespace, one without looks at the innermost scope. After the block the inner x is gone.")]);
  }),
  // ---- 10 classes
  G("classes", "Ortak mı, nesnenin mi?", "Shared or per object", (r) => {
    const h = [r.num(1, 4, 1), r.num(1, 4, 1)], make = (s) => `struct Door {\n  ${s ? "inline static " : ""}int opened = 0;\n  inline static int all = 0;\n  void open() { ++opened; ++all; }\n};`, stat = r.pick([true, false]), T = h[0] + h[1];
    return P(r, make(stat), `Door a, b;\nfor (int i = 0; i < ${h[0]}; ++i) a.open();\nfor (int i = 0; i < ${h[1]}; ++i) b.open();\n${OUT}a.opened << " " << Door::all;`, `${stat ? T : h[0]} ${T}`, [`${h[0]} ${T}`, `${T} ${T}`, `${h[0]} ${h[0]}`, `${h[1]} ${T}`, `${h[0]} ${h[1]}`], [t("static üye sınıfta bir tanedir; ötekinden her nesnede bir tane vardır.", "There is one static member for the class; of the other one every object has its own.")]);
  }),
  G("classes", "const nesne neyi çağırabilir?", "What may a const object call?", (r) => {
    const d = "struct Lamp {\n  int level() const { return level_; }\n  void up() { ++level_; }\n  int count = 0;\n  int level_ = 1;\n};", good = some(r, ["c.level();", "a.up();", "a.level();", "int n = c.count;", "Lamp b = c;", "a = c;", "a.count = 4;"], 3), bad = r.pick(["c.up();", "c.count = 2;", "Lamp& r = c;", "++c.level_;", "c = a;"]);
    return { ...choose(r, t("Lamp a; const Lamp c; tanımlı. Hangi satır derlenmez?", "Lamp a; and const Lamp c; are defined. Which line does not compile?"), d, bad, good, [t("const nesne değiştirilemez: yalnız const metotlar çağrılır, & ile de const'suz bağlanamaz. Kopyası serbesttir.", "A const object cannot change: only const methods can be called, and no plain & can refer to it. A copy of it is free.")]), compiles: [[d, `Lamp a; const Lamp c; ${bad}`, false], ...good.map((x) => [d, `Lamp a; const Lamp c; ${x}`, true])] };
  }),
  // ---- 11 operators
  G("operators", "Öncelik değişmez", "Precedence stays", (r) => {
    const d = 'struct E { std::string s; };\nE operator+(E a, E b) { return {"(" + a.s + "+" + b.s + ")"}; }\nE operator*(E a, E b) { return {"(" + a.s + "*" + b.s + ")"}; }', [ops, out] = r.pick([[["+", "*"], "(a+(b*c))"], [["*", "+"], "((a*b)+c)"], [["+", "+"], "((a+b)+c)"], [["*", "*"], "((a*b)*c)"]]);
    return P(r, d, `E a{"a"}, b{"b"}, c{"c"};\n${OUT}(a ${ops[0]} b ${ops[1]} c).s;`, out, [`((a${ops[0]}b)${ops[1]}c)`, `(a${ops[0]}(b${ops[1]}c))`, `(a${ops[0]}b${ops[1]}c)`, `(c${ops[1]}(b${ops[0]}a))`, `((c${ops[1]}b)${ops[0]}a)`], [t("İşlecin anlamını siz verirsiniz; önceliği ve soldan bağlanması dildeki gibi kalır.", "You give the operator its meaning; its precedence and its grouping from the left stay as in the language.")]);
  }),
  G("operators", "Üye üye karşılaştırma", "Comparing member by member", (r) => {
    const v = () => [r.num(1, 2, 1), r.num(0, 9, 1), r.num(0, 9, 1)], a = v(), b = r.pick([v(), [a[0], ...v().slice(1)], [a[0], a[1], r.num(0, 9, 1)]]), c = a[0] - b[0] || a[1] - b[1] || a[2] - b[2], W = (x) => `${x < 0 ? 1 : 0}${x === 0 ? 1 : 0}${x >= 0 ? 1 : 0}`;
    return P(r, "struct Version {\n  int major, minor, patch;\n  auto operator<=>(const Version&) const = default;\n};", `Version a{${a.join(", ")}}, b{${b.join(", ")}};\n${OUT}(a < b) << (a == b) << (a >= b);`, W(c), ["100", "011", "001", "010", "101", "110"], [t("= default, üyeleri yazılış sırasıyla karşılaştırır; ilk fark sonucu belirler.", "= default compares the members in the order written; the first difference decides.")]);
  }),
  // ---- 12 pointers
  G("pointers", "Oku izleyin", "Follow the arrow", (r) => {
    const [a, b] = pick2(r, 1, 9), c = r.num(10, 20, 1), L = shuffle(r, [["*p = Z;", (s) => { s[s.p] = c; }], ["p = &b;", (s) => { s.p = "b"; }], ["*p += 1;", (s) => { s[s.p]++; }], ["b = *p;", (s) => { s.b = s[s.p]; }]]).slice(0, 3), run = (l) => { const s = { a, b, p: "a" }; l.forEach((x) => x[1](s)); return `${s.a} ${s.b}`; };
    return P(r, "", `int a = ${a}, b = ${b};\nint* p = &a;\n${L.map((x) => x[0].replace("Z", c)).join("\n")}\n${OUT}a << " " << b;`, run(L), [run([...L].reverse()), run(L.slice(0, 2)), run(L.slice(1)), `${a} ${b}`, `${c} ${b}`, `${a} ${c}`, `${c} ${c}`], [t("p = … oku çevirir, *p = … okun gösterdiği değişkeni değiştirir.", "p = … turns the arrow, *p = … changes the variable it points to.")]);
  }),
  G("pointers", "Dizide yürümek", "Walking along an array", (r) => {
    const v = some(r, [2, 3, 5, 7, 11, 13, 17, 19], 6), i = r.num(1, 3, 1), k = r.num(1, 2, 1), neg = r.pick([true, false]);
    return P(r, "", `int v[] = {${v.join(", ")}};\nint* p = v + ${i};\nint* q = p + ${k};\n${OUT}*q << " " << ${neg ? "p[-1]" : "*p + 1"} << " " << q - v;`, `${v[i + k]} ${neg ? v[i - 1] : v[i] + 1} ${i + k}`, [`${v[i + k]} ${neg ? v[i] - 1 : v[i + 1]} ${i + k}`, `${v[i + k - 1]} ${neg ? v[i - 1] : v[i] + 1} ${i + k}`, `${v[i + k]} ${neg ? v[i - 1] : v[i] + 1} ${(i + k) * 4}`, `${v[i] + k} ${neg ? v[i - 1] : v[i] + 1} ${i + k}`], [t("p + k, k eleman ileridir; iki işaretçinin farkı da bayt değil eleman sayar. p[-1] bir öncekidir.", "p + k is k elements further on; the difference of two pointers counts elements too, not bytes. p[-1] is the one before.")]);
  }),
  // ---- 13 lifetime
  G("lifetime", "Kim önce gider?", "Who goes first?", (r) => {
    const [a, b, c] = some(r, ["a", "b", "c", "d", "e"], 3), form = r.pick([0, 1, 2]), code = [`S ${a}('${a}');\n{\n  S ${b}('${b}');\n}\nS ${c}('${c}');`, `S ${a}('${a}');\nS ${b}('${b}');\nS ${c}('${c}');`, `S ${a}('${a}');\n{\n  S ${b}('${b}');\n  S ${c}('${c}');\n}`][form], all = [`+${a} +${b} -${b} +${c} -${c} -${a}`, `+${a} +${b} +${c} -${c} -${b} -${a}`, `+${a} +${b} +${c} -${a} -${b} -${c}`, `+${a} +${b} -${b} +${c} -${a} -${c}`, `+${a} +${b} +${c} -${b} -${c} -${a}`];
    return P(r, NOISY, code, all[[0, 1, 1][form]], all, [t("Kapsam bitince yıkılır; aynı kapsamda sonra doğan önce gider.", "An object dies at the end of its scope; within one scope the last born goes first.")]);
  }),
  G("lifetime", "Kaç nesne sızar?", "How many leak?", (r) => {
    const n = r.num(3, 6, 1), k = r.num(2, 3, 1), freed = Math.floor((n - 1) / k) + 1;
    return exact(t("Bu parça bittiğinde silinmemiş kaç nesne kalır?", "How many objects are still not deleted when this piece ends?"), `for (int i = 0; i < ${n}; ++i) {\n  int* p = new int{i};\n  int copy = *p;\n  if (i % ${k} == 0) delete p;\n}`, n - freed, [t(`${n} kez new; delete yalnız i = ${Array.from({ length: freed }, (_, i) => i * k).join(", ")} için.`, `new runs ${n} times; delete only for i = ${Array.from({ length: freed }, (_, i) => i * k).join(", ")}.`), t("p döngü turuyla ölür, gösterdiği nesne ölmez.", "p dies with its round, the object it points to does not."), `→ ${n - freed}`]);
  }),
  // ---- 14 copying
  G("copying", "Kopya mı, atama mı?", "Copy or assignment", (r) => {
    const all = [["C b = a;", "copy"], ["C c{a};", "copy"], ["take(a);", "copy"], ["look(a);", ""], ["d = a;", "assign"], ["C& e = a;", ""], ["C f;", "new"]], L = some(r, all, 3), out = ["new new", ...L.map((x) => x[1])].filter(Boolean).join(" "), swap = (k, w) => ["new new", ...L.map((x, i) => (i === k ? w : x[1]))].filter(Boolean).join(" ");
    return P(r, `${COPY}\nvoid take(C) {}\nvoid look(const C&) {}`, `C a, d;\n${L.map((x) => x[0]).join("\n")}`, out, [0, 1, 2].flatMap((k) => ["copy", "assign", "new", ""].map((w) => swap(k, w))), [t("Yeni nesne doğuyorsa kopya kurucu, var olana yazılıyorsa atama. Başvuru hiçbirini çağırmaz.", "If a new object is born it is the copy constructor, if an existing one is overwritten it is assignment. A reference calls neither.")]);
  }),
  G("copying", "Ortak mı, ayrı mı?", "Shared or separate", (r) => {
    const [a, b] = pick2(r, 1, 9), deep = r.pick([true, false]);
    return P(r, deep ? "struct Box { std::vector<int> v; };" : "struct Box { int* v; };", deep ? `Box x{{${a}, ${a}}};\nBox y = x;\ny.v[0] = ${b};\n${OUT}x.v[0] << " " << y.v[0];` : `int data[] = {${a}, ${a}};\nBox x{data};\nBox y = x;\ny.v[0] = ${b};\n${OUT}x.v[0] << " " << y.v[0];`, `${deep ? a : b} ${b}`, [`${a} ${b}`, `${b} ${b}`, `${b} ${a}`, `${a} ${a}`], [deep ? t("vector kendi elemanlarını da kopyalar: iki ayrı dizi.", "A vector copies its elements too: two separate arrays.") : t("Üye üye kopya yalnız adresi kopyalar; ikisi aynı diziyi gösterir.", "The member-wise copy copies the address only; both point to one array.")]);
  }),
  // ---- 15 moving
  G("moving", "Sol mu, sağ mı?", "Lvalue or rvalue", (r) => {
    const all = [["f(s);", "L"], ["f(std::move(s));", "R"], ['f("hi");', "R"], ["f(s + s);", "R"], ["f(named);", "L"], ["f(std::move(c));", "L"]], L = some(r, all, 3), out = L.map((x) => x[1]).join("");
    return P(r, 'void f(const std::string&) { std::cout << "L"; }\nvoid f(std::string&&) { std::cout << "R"; }', `std::string s = "x";\nconst std::string c = "y";\nstd::string&& named = std::move(s);\n${L.map((x) => x[0]).join("\n")}`, out, ["LLL", "RRR", "LRL", "RLR", "LLR", "RRL", "LRR", "RLL"], [t("Adı olan her şey sol değerdir, türü && olsa bile. const nesneden taşınamaz: const& seçilir. Geçici nesneler sağ değerdir.", "Whatever has a name is an lvalue, even if its type is &&. A const object cannot be moved from: const& is chosen. Temporaries are rvalues.")]);
  }),
  G("moving", "Taşıdıktan sonra", "After the move", (r) => {
    const n = r.num(2, 9, 1), mv = r.pick([true, false]), how = r.pick(["b = Z;", "b.swap(a);"]), sw = how.includes("swap"), z = mv ? "std::move(a)" : "a";
    return P(r, "", `std::vector<int> a(${n}, 1), b;\n${how.replace("Z", z)}\n${OUT}a.size() << " " << b.size();`, `${sw || mv ? 0 : n} ${n}`, [`${n} ${n}`, `0 ${n}`, `${n} 0`, `0 0`, `1 ${n}`], [sw ? t("swap iki vektörün içini değiştirir; hiçbir eleman kopyalanmaz.", "swap exchanges the insides of the two vectors; no element is copied.") : mv ? t("Taşıma, dizinin sahipliğini devreder; vector'de kaynak boş kalır.", "The move hands over the array; a vector is left empty.") : t("std::move yoksa kopyalanır; a değişmez.", "Without std::move it is copied; a does not change.")]);
  }),
  // ---- 16 smart pointers
  G("smart-pointers", "Sayaç kaç?", "What is the count?", (r) => {
    const all = [["auto b = a;", 1], ["std::weak_ptr<int> w = a;", 0], ["int* raw = a.get();", 0], ["std::vector<std::shared_ptr<int>> v(3, a);", 3], ["auto& c = a;", 0], ["{ auto d = a; }", 0], ["std::shared_ptr<int> e = a, f = e;", 2]], L = some(r, all, 3), n = 1 + sum(L.map((x) => x[1]));
    return N("", `auto a = std::make_shared<int>(7);\n${L.map((x) => x[0]).join("\n")}\n${OUT}a.use_count();`, n, [t("Yalnız yaşayan shared_ptr kopyaları sayılır; weak_ptr, çıplak işaretçi ve başvuru saymaz.", "Only living copies of the shared_ptr count; a weak_ptr, a raw pointer and a reference do not."), `1 + ${L.map((x) => x[1]).join(" + ")} = ${n}`]);
  }),
  G("smart-pointers", "Ne zaman silinir?", "When is it deleted?", (r) => {
    const k = r.pick([0, 1, 2]), code = [`auto p = std::make_unique<S>('a');\np = std::make_unique<S>('b');\n${OUT}"end ";`, `auto p = std::make_unique<S>('a');\nauto q = std::move(p);\n${OUT}(p ? "full " : "empty ");\nq.reset();\n${OUT}"end ";`, `{\n  auto p = std::make_unique<S>('a');\n  auto q = std::make_unique<S>('b');\n  p.reset();\n}\n${OUT}"end ";`][k], sols = ["+a +b -a end -b", "+a empty -a end", "+a +b -a -b end"];
    return P(r, NOISY, code, sols[k], [["+a -a +b end -b", "+a +b end -b -a", "+a +b -a -b end"], ["+a full -a end", "+a empty end -a", "+a empty -a end -a"], ["+a +b -b -a end", "+a -a +b -b end", "+a +b end -b -a"]][k], [[t("Sağ taraf önce kurulur, sonra eski nesne silinir.", "The right side is built first, then the old object is deleted."), t("Taşınan unique_ptr boş kalır; reset elindekini hemen siler.", "A moved-from unique_ptr is empty; reset deletes what it holds at once."), t("reset hemen siler; q kapsam sonunda.", "reset deletes at once; q goes at the end of the scope.")][k]]);
  }),
  // ---- 17 pitfalls
  G("pitfalls", "Tanımsız mı?", "Is it undefined?", (r) => sorted(r, t("Bu parçaya ne olur?", "What about this piece?"), [
    ["std::vector<int> v{1, 2, 3};\nint x = v[3];", 0, "[ ] sınırı denetlemez.", "[ ] does not check the bounds."],
    ["std::vector<int> v{1, 2, 3};\nint x = v.at(3);", 1, "at sınırı denetler ve std::out_of_range fırlatır.", "at checks the bounds and throws std::out_of_range."],
    ["int n;\nint x = n + 1;", 0, "Başlatılmamış yerel değişkeni okumak.", "Reading an uninitialised local variable."],
    ["unsigned n = 0;\nunsigned x = n - 1;", 2, "İşaretsiz sayılar tanımlı biçimde döner: 4294967295.", "Unsigned numbers wrap around by definition: 4294967295."],
    ["int n = std::numeric_limits<int>::max();\nint x = n + 1;", 0, "İşaretli taşma tanımsızdır.", "Signed overflow is undefined."],
    ["int* p = nullptr;\ndelete p;", 2, "nullptr silmek hiçbir şey yapmaz.", "Deleting nullptr does nothing."],
    ["int* p = new int{1};\ndelete p;\ndelete p;", 0, "İkinci delete, artık sahibi olunmayan belleği siler.", "The second delete frees memory that is no longer owned."],
    ["std::vector<int> v{1};\nint& r = v[0];\nv.push_back(2);\nint x = r;", 0, "push_back belleği taşır; r eski bloğu gösterir.", "push_back moves the memory; r refers to the old block."],
    ["const int c = 1;\nc = 2;", 3, "const değişkene yazmayı derleyici reddeder.", "The compiler refuses to write to a const variable."],
    ["std::unique_ptr<int> a = std::make_unique<int>(1);\nstd::unique_ptr<int> b = a;", 3, "unique_ptr kopyalanamaz.", "A unique_ptr cannot be copied."],
    ["std::optional<int> o;\nint x = o.value();", 1, "Boş optional'da value() std::bad_optional_access fırlatır.", "value() on an empty optional throws std::bad_optional_access."],
    ["std::string s;\nchar c = s.front();", 0, "Boş metnin ilk karakteri yoktur ve front denetlemez.", "An empty text has no first character, and front does not check."],
    ["int x = std::stoi(\"7 apples\");", 2, "stoi baştaki sayıyı okur: 7.", "stoi reads the number at the start: 7."],
  ], [["Tanımsız davranış", "Undefined behaviour"], ["İstisna fırlatır", "Throws an exception"], ["Kurallı, sonucu bellidir", "Legal, with a definite result"], ["Derlenmez", "Does not compile"]])),
  G("pitfalls", "Eksiye düşen işaretsiz", "Unsigned below zero", (r) => {
    const [a, b] = [r.num(1, 9, 1), r.num(10, 30, 1)], form = r.pick([0, 1]);
    return P(r, "", form ? `std::vector<int> v(${a});\n${OUT}(v.size() - ${b} > 0 ? "big" : "small") << " " << (static_cast<int>(v.size()) - ${b});` : `unsigned a = ${a}, b = ${b};\n${OUT}(a - b > 0 ? "big" : "small") << " " << static_cast<int>(a - b);`, `big ${a - b}`, [`small ${a - b}`, `big ${b - a}`, `small ${b - a}`, "small 0"], [t("size() ve unsigned eksiye inemez: fark çok büyük bir sayıya döner. int'e çevrilince beklenen değer görünür.", "size() and unsigned cannot go below zero: the difference wraps to a huge number. Converted to int, the expected value appears.")]);
  }),
  // ---- 18 inheritance
  G("inheritance", "Kurulma ve yıkılma sırası", "Order of building and destroying", (r) => {
    const mem = r.pick([true, false]), d = `struct M { M() { ${OUT}"M"; } ~M() { ${OUT}"m"; } };\nstruct A { ${mem ? "M m; " : ""}A() { ${OUT}"A"; } ~A() { ${OUT}"a"; } };\nstruct B : A { ${mem ? "" : "M m; "}B() { ${OUT}"B"; } ~B() { ${OUT}"b"; } };`, out = mem ? "MABbam" : "AMBbma";
    return P(r, d, "B x;", out, ["MABbam", "AMBbma", "ABMmba", "BAMmab", "AMBamb", "MABmab"], [t("Önce taban, sonra üyeler, en son kurucunun gövdesi. Yıkılırken tam tersi.", "First the base, then the members, last the body of the constructor. Destruction is the exact reverse.")]);
  }),
  G("inheritance", "Dilimlenme", "Slicing", (r) => {
    const [a, b] = pick2(r, 1, 9), how = r.pick(["A", "A&", "const A&"]), v = r.pick([true, false]), cut = how === "A";
    return P(r, `struct A {\n  ${v ? "virtual " : ""}int f() const { return ${a}; }\n  ${v ? "virtual ~A() = default;\n" : ""}};\nstruct B : A {\n  int f() const { return ${b}; }\n};\nint call(${how} x) { return x.f(); }`.replace("\n  };", "\n};"), `B b;\n${OUT}b.f() << " " << call(b);`, `${b} ${v && !cut ? b : a}`, [`${b} ${b}`, `${b} ${a}`, `${a} ${a}`, `${a} ${b}`], [cut ? t("Değerle alınınca yalnız A parçası kopyalanır: artık gerçekten bir A'dır.", "Taken by value, only the A part is copied: it really is an A now.") : v ? t("Başvuru nesneyi olduğu gibi gösterir; virtual gerçek türe bakar.", "A reference shows the object as it is; virtual looks at the real type.") : t("virtual yok: bildirilen türün (A) fonksiyonu çağrılır.", "There is no virtual: the function of the declared type (A) is called.")]);
  }),
  // ---- 19 polymorphism
  G("polymorphism", "virtual kimde?", "Which one is virtual?", (r) => {
    const v = shuffle(r, [true, false]), run = (p, q) => `${p ? "D" : "B"}${q ? "D" : "B"}`;
    return P(r, `struct Base {\n  ${v[0] ? "virtual " : ""}void f() { ${OUT}"B"; }\n  ${v[1] ? "virtual " : ""}void g() { ${OUT}"B"; }\n  virtual ~Base() = default;\n};\nstruct Derived : Base {\n  void f() { ${OUT}"D"; }\n  void g() { ${OUT}"D"; }\n};`, "Derived d;\nBase& b = d;\nb.f();\nb.g();", run(...v), ["BB", "DD", "BD", "DB"], [t("virtual olan nesnenin gerçek türüne, olmayan başvurunun türüne bakar.", "The virtual one looks at the real type of the object, the other one at the type of the reference.")]);
  }),
  G("polymorphism", "Sessizce ezilmeyen fonksiyon", "Silently not overridden", (r) => {
    const [ret, why] = r.pick([["int legs() const { return 2; }", null], ["int legs() { return 2; }", ["const eksik: yeni bir fonksiyon.", "const is missing: a new function."]], ["int legs(int) const { return 2; }", ["Parametre farklı: yeni bir fonksiyon.", "Different parameters: a new function."]], ["int Legs() const { return 2; }", ["Ad farklı: yeni bir fonksiyon.", "A different name: a new function."]]]), n = r.num(1, 3, 1), m = r.num(1, 3, 1), k = why ? 4 : 2;
    return N(`struct Animal {\n  virtual int legs() const { return 4; }\n  virtual ~Animal() = default;\n};\nstruct Bird : Animal {\n  ${ret}\n};`, `std::vector<std::unique_ptr<Animal>> v;\nfor (int i = 0; i < ${n}; ++i) v.push_back(std::make_unique<Animal>());\nfor (int i = 0; i < ${m}; ++i) v.push_back(std::make_unique<Bird>());\nint s = 0;\nfor (const auto& a : v) s += a->legs();\n${OUT}s;`, 4 * n + k * m, [why ? t(`${why[0]} Kuşlar da 4 der; override yazılsaydı derlenmezdi.`, `${why[1]} The birds say 4 as well; with override it would not compile.`) : t("İmza aynı: kuşlar 2 der.", "The signature is the same: the birds say 2."), `${n} · 4 + ${m} · ${k}`]);
  }),
  // ---- 20 hierarchies
  G("hierarchies", "Elmas", "The diamond", (r) => {
    const v = r.pick(["virtual ", ""]), k = v ? 1 : 2, x = r.num(1, 4, 1);
    return N(`struct Device {\n  inline static int made = 0;\n  Device() { ++made; }\n};\nstruct Printer : ${v}Device {};\nstruct Scanner : ${v}Device {};\nstruct Copier : Printer, Scanner {};`, `Copier c[${x}];\nPrinter p;\n${OUT}Device::made;`, x * k + 1, [v ? t("virtual kalıtımda Copier'ın içinde tek Device vardır.", "With virtual inheritance a Copier contains one Device.") : t("Her Copier'da iki Device vardır: biri Printer'ın, biri Scanner'ın.", "Every Copier contains two Devices: one from Printer, one from Scanner."), `${x} · ${k} + 1`]);
  }),
  G("hierarchies", "enum değerleri", "Values of an enum", (r) => {
    const a = r.num(1, 4, 1), c = r.num(8, 15, 1);
    return P(r, `enum class Level { low = ${a}, middle, high = ${c}, top };`, `${OUT}static_cast<int>(Level::middle) << " " << static_cast<int>(Level::top);`, `${a + 1} ${c + 1}`, ["1 3", `${a + 1} ${a + 3}`, `${a} ${c}`, `${a + 1} ${c}`, `2 4`], [t("Değer yazılmayan, bir öncekinin bir fazlasıdır.", "One without a value is one more than the one before it.")]);
  }),
  // ---- 21 design
  G("design", "Hangi ilke çiğneniyor?", "Which principle is broken?", (r) => sorted(r, t("En doğrudan çiğnenen ilke hangisi?", "Which principle is broken most directly?"), [
    ["class Report {\n  void load_from_database();\n  double total() const;\n  void print_as_pdf() const;\n  void send_by_mail();\n};", 0, "Dört ayrı nedenle değişir: veri, hesap, görünüm, posta.", "It changes for four different reasons: data, calculation, layout, mail."],
    ['double price(const Item& i) {\n  if (i.kind == "book") return i.base * 1.01;\n  if (i.kind == "food") return i.base * 1.10;\n  // her yeni tür için bu fonksiyon değişir\n  // this function changes for every new kind\n}', 1, "Yeni tür eklemek için var olan kod değiştirilmek zorunda.", "Adding a kind means changing existing code."],
    ["class Bird { public: virtual void fly(); };\nclass Penguin : public Bird {\n  void fly() override { throw std::logic_error(\"no\"); }\n};", 2, "Bird bekleyen kod Penguin ile bozulur.", "Code that expects a Bird breaks with a Penguin."],
    ["class Order {\n  MySqlConnection db_;      // somut sınıf / concrete class\n  void save() { db_.query(\"…\"); }\n};", 3, "İş kuralı somut bir veritabanına bağlı; bir arayüz alması gerekir.", "The business rule depends on a concrete database; it should take an interface."],
    ["class Square : public Rectangle {\n  void set_width(int w) override { w_ = h_ = w; }\n};\n// set_width(5); set_height(3); area() == 15 ?", 2, "Dikdörtgenin sözü (kenarlar bağımsız) tutulmuyor.", "The promise of a rectangle (independent sides) is not kept."],
    ["class Player {\n  void play();\n  void write_log_file();\n  void check_for_update();\n};", 0, "Çalmak, kayıt tutmak ve güncelleme ayrı sorumluluklar.", "Playing, logging and updating are separate responsibilities."],
    ["class Alarm {\n  EmailSender sender_;\npublic:\n  void ring() { sender_.send(\"alarm\"); }\n};", 3, "Alarm belirli bir göndericiye bağlı; testte bile e-posta atar.", "The alarm depends on one particular sender; even a test sends mail."],
  ], [["Tek sorumluluk", "Single responsibility"], ["Açık/kapalı", "Open/closed"], ["Yerine geçebilme (Liskov)", "Substitution (Liskov)"], ["Bağımlılığı ters çevirme", "Dependency inversion"]])),
  G("design", "Hangi test hatayı yakalar?", "Which test finds the bug?", (r) => {
    const lo = r.num(1, 4, 1), hi = lo + r.num(5, 9, 1), right = (x) => Math.min(hi, Math.max(lo, x)), [body, f, tr, en] = r.pick([["return x < lo ? lo : x;", (x) => Math.max(lo, x), "Üst sınır unutulmuş.", "The upper bound is forgotten."], ["return x > hi ? hi : x;", (x) => Math.min(hi, x), "Alt sınır unutulmuş.", "The lower bound is forgotten."], ["return x < lo ? lo : x >= hi ? hi - 1 : x;", (x) => (x < lo ? lo : x >= hi ? hi - 1 : x), "Üst sınırda ve üstünde bir eksik veriyor.", "At and above the upper bound it gives one too little."]]);
    const cases = [lo - 3, lo, lo + 1, lo + 2, hi - 1, hi, hi + 4], say = (x) => `clamp(${x}, ${lo}, ${hi}) == ${right(x)}`, bad = cases.filter((x) => f(x) !== right(x)), good = cases.filter((x) => f(x) === right(x)), x = r.pick(bad);
    return choose(r, t("clamp, x'i [lo, hi] aralığına sıkıştırmalı. Gövdesinde hata var. Hangi test başarısız olur?", "clamp should force x into [lo, hi]. Its body has a bug. Which test fails?"), `int clamp(int x, int lo, int hi) {\n  ${body}\n}`, say(x), good.map(say), [t(`${tr} clamp(${x}, ${lo}, ${hi}) burada ${f(x)} verir.`, `${en} Here clamp(${x}, ${lo}, ${hi}) gives ${f(x)}.`)]);
  }),
  // ---- 22 function templates
  G("function-templates", "T nedir?", "What is T?", (r) => {
    const V = [["int n = 1;", "n", "int", false], ["const int c = 1;", "c", "int", true], ["const std::string s;", "s", "std::string", true], ["double d = 1;", "d", "double", false]], [def, arg, base, isC] = r.pick(V), par = r.pick(["T x", "T& x", "const T& x"]), right = par === "T& x" && isC ? `const ${base}` : base;
    const q = choose(r, t(`f(${arg}) çağrısında T hangi türdür?`, `In the call f(${arg}), which type is T?`), `template <typename T>\nvoid f(${par});\n\n${def}\nf(${arg});`, right, [base, `const ${base}`, `${base}&`, `const ${base}&`], [par === "T x" ? t("Değerle: kopya alınır, en dıştaki const düşer.", "By value: a copy is taken, the outer const is dropped.") : par === "T& x" ? t("Başvuru, kaynağın const'unu korumak zorundadır.", "A reference has to keep the const of its source.") : t("const zaten parametrede yazılı; T'ye eklenmez.", "The const is already written in the parameter; it is not added to T.")]);
    return { ...q, compiles: [[`template <typename W, typename T> void g(${par.replace(" x", "")}) { static_assert(std::is_same_v<T, W>); }`, `${def} g<${right}>(${arg});`, true]] };
  }),
  G("function-templates", "Her tür için ayrı", "One for each type", (r) => {
    const T = ["int", "double", "char"], calls = Array.from({ length: r.num(4, 6, 1) }, () => r.pick(T)), last = calls.at(-1), n = calls.filter((x) => x === last).length;
    return N("template <typename T>\nint hits() {\n  static int n = 0;\n  return ++n;\n}", `int last = 0;\n${calls.map((c) => `last = hits<${c}>();`).join("\n")}\n${OUT}last;`, n, [t(`hits<${last}> ayrı bir fonksiyondur ve kendi static n'i vardır: ${n} kez çağrıldı.`, `hits<${last}> is a function of its own with its own static n: it was called ${n} times.`)]);
  }),
  // ---- 23 class templates
  G("class-templates", "En özel olan", "The most special one", (r) => {
    const kind = (x) => (x === "int" ? "int" : x === "int*" ? "int*" : x.endsWith("*") ? "pointer" : "any"), L = some(r, ["int", "double", "int*", "char*", "std::string", "int**"], 3), out = L.map(kind).join(" ");
    return P(r, `template <typename T> struct Tag { static constexpr auto name = "any"; };\ntemplate <> struct Tag<int> { static constexpr auto name = "int"; };\ntemplate <typename T> struct Tag<T*> { static constexpr auto name = "pointer"; };\ntemplate <> struct Tag<int*> { static constexpr auto name = "int*"; };`, `${OUT}${L.map((x) => `Tag<${x}>::name`).join(' << " " << ')};`, out, L.flatMap((_, i) => ["any", "int", "pointer", "int*"].map((k) => L.map((x, j) => (i === j ? k : kind(x))).join(" "))), [t("Tam uzmanlaşma kısmiden, kısmi genelden önce gelir. int** bir işaretçidir ama int* değildir.", "A full specialisation beats a partial one, a partial one beats the general template. int** is a pointer but not int*.")]);
  }),
  G("class-templates", "Aynı tür mü?", "The same type?", (r) => {
    const n = r.num(2, 8, 1), [s, k] = r.pick([["char", 1], ["int", 4], ["double", 8]]), m = r.num(2, 5, 1);
    return N(`template <typename T, std::size_t N>\nstruct Grid {\n  T cells[N][${m}];\n  static constexpr int size = N * ${m};\n};`, `${OUT}sizeof(Grid<${s}, ${n}>) + Grid<${s}, ${n}>::size;`, n * m * k + n * m, [`N = ${n}: ${n} · ${m} = ${n * m}`, `sizeof: ${n * m} · ${k} = ${n * m * k}`, t("static üye nesnede yer kaplamaz.", "The static member takes no room in the object."), `${n * m * k} + ${n * m}`]);
  }),
  // ---- 24 lambdas
  G("lambdas", "Ne zaman okunur?", "When is it read?", (r) => {
    const a = r.num(1, 5, 1), [b, c] = [r.num(6, 9, 1), r.num(2, 5, 1)], cap = r.pick([["[k]", a], ["[&k]", b], ["[=]", a], ["[&]", b], [`[k = k + 1]`, a + 1]]);
    return N("", `int k = ${a};\nauto f = ${cap[0]}(int x) { return k * x; };\nk = ${b};\n${OUT}f(${c});`, cap[1] * c, [cap[1] === b ? t("Başvuru: çağrı anındaki değer okunur.", "By reference: the value at the time of the call is read.") : t("Kopya, lambda yazıldığı anda alınır.", "The copy is taken where the lambda is written."), `${cap[1]} · ${c}`]);
  }),
  G("lambdas", "Lambdanın hafızası", "The memory of a lambda", (r) => {
    const s = r.num(1, 9, 1), k = r.num(1, 3, 1), ref = r.pick([true, false]);
    return P(r, "", `int n = ${s};\nauto f = [${ref ? "&n" : "n"}]() ${ref ? "" : "mutable "}{ return n += ${k}; };\nf();\nauto g = f;\nf();\n${OUT}g() << " " << n;`, ref ? `${s + 3 * k} ${s + 3 * k}` : `${s + 2 * k} ${s}`, [`${s + 2 * k} ${s}`, `${s + 3 * k} ${s + 3 * k}`, `${s + k} ${s}`, `${s + 3 * k} ${s}`, `${s + 2 * k} ${s + 2 * k}`], [ref ? t("Kopyalanan lambda da aynı n'yi gösterir: üç çağrı.", "The copied lambda refers to the same n: three calls.") : t("g, f'nin o anki kopyasıdır ve kendi n'ini taşır; dıştaki n hiç değişmez.", "g is a copy of f at that moment and has an n of its own; the n outside never changes.")].concat(ref ? [t("(cout << zincirinde soldan sağa: önce g() çalışır.)", "(In a chain of << the order is left to right: g() runs first.)")] : []));
  }),
  // ---- 25 concepts
  G("concepts", "Hangi çağrı geri çevrilir?", "Which call is refused?", (r) => {
    const [c, good, bad, tr, en] = r.pick([["std::integral", ["3", "'a'", "true", "7LL"], ["2.5", 'std::string("a")', "nullptr"], "bool ve char da tam sayı türüdür.", "bool and char are integer types too."], ["std::floating_point", ["2.5", "1.0f", "3.0L"], ["3", "'a'", "true"], "int → double dönüşümü burada yapılmaz; tür int olarak çıkar.", "No conversion int → double happens here; the type is deduced as int."], ["std::totally_ordered", ["3", 'std::string("a")', "2.5", "'x'"], ["std::any(3)"], "<, <=, >, >= gerekir; std::any'nin sırası yoktur.", "It needs <, <=, >, >=; a std::any has none."]]), b = r.pick(bad), G3 = some(r, good, 3), d = `void f(const ${c} auto& x) { (void)x; }`;
    return { ...choose(r, t("Hangi çağrı derlenmez?", "Which call does not compile?"), d, `f(${b});`, G3.map((x) => `f(${x});`), [t(tr, en)]), compiles: [[d, `f(${b});`, false], ...G3.map((x) => [d, `f(${x});`, true])] };
  }),
  G("concepts", "En dar kavram kazanır", "The narrowest concept wins", (r) => {
    const all = [["3", "S"], ["3u", "I"], ["'a'", "S"], ["2.5", "O"], ['"x"', "O"], ["true", "I"], ["-4L", "S"]], L = some(r, all, 3), out = L.map((x) => x[1]).join("");
    return P(r, 'void f(auto) { std::cout << "O"; }\nvoid f(std::integral auto) { std::cout << "I"; }\nvoid f(std::signed_integral auto) { std::cout << "S"; }', L.map(([x]) => `f(${x});`).join("\n"), out, ["OOO", "III", "SSS", "SIO", "OIS", "ISO", "SSO", "IIO"].concat(L.map((_, i) => L.map((x, j) => (i === j ? { S: "I", I: "O", O: "I" }[x[1]] : x[1])).join(""))), [t("Koşulu sağlanan en dar kavram seçilir. bool ve unsigned işaretsizdir; char bu makinede işaretlidir.", "The narrowest concept that holds is chosen. bool and unsigned have no sign; char is signed on this machine.")]);
  }),
  // ---- 26 compile time
  G("compile-time", "Makro nasıl açılır?", "How does the macro expand?", (r) => {
    const [a, b, k] = [r.num(2, 5, 1), r.num(1, 4, 1), r.num(2, 4, 1)], [m, call, v, text] = r.pick([["#define DOUBLE(x) x + x", `${k} * DOUBLE(${a})`, k * a + a, `${k} * ${a} + ${a}`], ["#define SQUARE(x) x * x", `SQUARE(${a} + ${b})`, a + b * a + b, `${a} + ${b} * ${a} + ${b}`], ["#define SQUARE(x) (x) * (x)", `${a * a * k} / SQUARE(${a})`, ((a * a * k) / a) * a, `${a * a * k} / (${a}) * (${a})`], ["#define TWICE(x) ((x) + (x))", `${k} * TWICE(${a} + ${b})`, k * 2 * (a + b), `${k} * ((${a} + ${b}) + (${a} + ${b}))`]]);
    return N(m, `${OUT}${call};`, v, [t("Makro metni yerine koyar, sonra öncelikler uygulanır:", "The macro pastes the text, then precedence applies:"), text]);
  }),
  G("compile-time", "Derlerken biliniyor mu?", "Known at compile time?", (r) => {
    const d = "constexpr int twice(int x) { return 2 * x; }\nint read() { return 4; }", good = some(r, ["std::array<int, twice(3)> a;", "constexpr int n = twice(5);", "const int n = 4; std::array<int, n> a;", "static_assert(twice(2) == 4);", "int k = 3; int n = twice(k);"], 3), bad = r.pick([["int k = 3; std::array<int, k> a;", "k sıradan bir değişken; değişebilir.", "k is an ordinary variable; it could change."], ["constexpr int n = read();", "read constexpr değil.", "read is not constexpr."], ["int k = 3; constexpr int n = twice(k);", "Fonksiyon constexpr ama argümanı değil.", "The function is constexpr but its argument is not."], ["static_assert(read() == 4);", "read ancak çalışırken çağrılabilir.", "read can only be called at run time."]]);
    return { ...choose(r, t("Hangisi derlenmez?", "Which one does not compile?"), d, bad[0], good, [t(bad[1], bad[2])]), compiles: [[d, bad[0], false], ...good.map((x) => [d, x, true])] };
  }),
  // ---- 27 containers
  G("containers", "Sayan map", "A map that counts", (r) => {
    const w = r.pick(["banana", "letter", "pepper", "cocoa", "kayak", "minimum"]), c = {}; for (const x of w) c[x] = (c[x] ?? 0) + 1; const keys = Object.keys(c).sort(), miss = "xyz"[r.num(0, 2, 1)], top = keys.reduce((a, b) => (c[b] > c[a] ? b : a));
    const other = keys.find((k) => k !== top);
    return P(r, "", `std::map<char, int> m;\nfor (char c : std::string("${w}")) ++m[c];\nint z = m['${miss}'];\n${OUT}m['${top}'] << " " << z << " " << m.size();`, `${c[top]} ${c[miss] ?? 0} ${keys.length + (c[miss] ? 0 : 1)}`, [`${c[top]} 0 ${keys.length}`, `${c[top]} 0 ${w.length}`, `${c[other]} 0 ${keys.length + 1}`, `${c[top]} 1 ${keys.length + 1}`], [t(`${keys.length} farklı harf var; m['${miss}'] ise olmayan anahtarı 0 ile ekler.`, `There are ${keys.length} different letters; m['${miss}'] inserts the missing key with 0.`)]);
  }),
  G("containers", "Hangi kap?", "Which container?", (r) => { const all = [["std::vector", "vector"], ["std::map", "map"], ["std::unordered_map", "unordered_map"], ["std::deque", "deque"], ["std::priority_queue", "priority_queue"], ["std::set", "set"]], [q, en, right, tr2, en2] = r.pick([
    ["Sensörden gelen ölçümler sona eklenecek, sonra sırayla işlenecek.", "Readings from a sensor are appended and later processed in order.", 0, "Sona ekleme ve sıralı gezme: tek blok en hızlısı.", "Appending and walking in order: one block is fastest."],
    ["Öğrenci numarasından ada milyonlarca kez bakılacak; sıra önemsiz.", "Names are looked up by student number millions of times; order does not matter.", 2, "Anahtarla arama, sıra gerekmez: karma tablo.", "Lookup by key, no order needed: a hash table."],
    ["Tarihten olaya bakılacak ve iki tarih arasındakiler sırayla listelenecek.", "Events are looked up by date, and those between two dates are listed in order.", 1, "Hem anahtar hem sıra: ağaç; lower_bound aralığın başını bulur.", "Key and order: a tree; lower_bound finds the start of the interval."],
    ["Yeni işler sona gelir, en eskisi baştan alınır; ortadakilere sıra numarasıyla da bakılır.", "New jobs arrive at the back, the oldest leaves at the front, and those in between are read by index.", 3, "İki uçta da O(1), üstelik [ ] var.", "O(1) at both ends, and it has [ ]."],
    ["Hep en acil iş alınacak; aralarda yeni işler gelecek.", "The most urgent job is always taken next, while new ones keep arriving.", 4, "En büyüğü O(log n)'de verir ve ekler.", "It gives the largest and inserts in O(log n)."],
    ["Görülen kelimelerin tekrarsız, alfabetik listesi sürekli güncel tutulacak.", "An alphabetical list of the words seen, without repeats, is kept up to date all the time.", 5, "Tekrarı atar ve hep sıralıdır.", "It drops repeats and is always sorted."],
  ]); return choose(r, t(q, en), "", all[right][0], all.map((x) => x[0]), [t(tr2, en2)]); }),
  G("containers", "Sıradan çıkanlar", "What comes out?", (r) => {
    const v = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4), [T, get, order] = r.pick([["std::stack<int>", "top", [...v].reverse()], ["std::queue<int>", "front", v], ["std::priority_queue<int>", "top", [...v].sort((a, b) => b - a)], ["std::priority_queue<int, std::vector<int>, std::greater<>>", "top", [...v].sort((a, b) => a - b)]]);
    return P(r, "", `${T} q;\nfor (int x : {${v.join(", ")}}) q.push(x);\nfor (; !q.empty(); q.pop()) ${OUT}q.${get}() << " ";`, order.join(" "), [v, [...v].reverse(), [...v].sort((a, b) => a - b), [...v].sort((a, b) => b - a), [v[1], v[0], v[3], v[2]], [v[0], v[2], v[1], v[3]]].map((x) => x.join(" ")), [t("stack: son giren; queue: ilk giren; priority_queue: en büyük, greater ile en küçük.", "stack: last in; queue: first in; priority_queue: the largest, with greater the smallest.")]);
  }),
  // ---- 28 algorithms
  G("algorithms", "İkili aramanın yeri", "The place binary search gives", (r) => {
    const v = some(r, Array.from({ length: 20 }, (_, i) => i + 1), 6).sort((a, b) => a - b); v[3] = v[2]; const x = r.pick([v[2], v[2] + 1, v[4], v[0] - 1]), lo = v.filter((y) => y < x).length, hi = v.filter((y) => y <= x).length;
    return P(r, "", `std::vector<int> v{${v.sort((a, b) => a - b).join(", ")}};\nauto lo = std::lower_bound(v.begin(), v.end(), ${x});\nauto hi = std::upper_bound(v.begin(), v.end(), ${x});\n${OUT}lo - v.begin() << " " << hi - lo;`, `${lo} ${hi - lo}`, [`${lo + 1} ${hi - lo}`, `${lo} ${hi}`, `${hi} ${hi - lo}`, `${lo} ${hi - lo + 1}`, `${Math.max(lo - 1, 0)} ${hi - lo + 2}`], [t(`lower_bound: ${x}'den küçük olmayan ilk yer. İkisinin farkı ${x}'in kaç kez geçtiğidir.`, `lower_bound: the first place not less than ${x}. The difference of the two is how often ${x} occurs.`)]);
  }),
  G("algorithms", "Toplamın türü", "The type of the sum", (r) => {
    const v = Array.from({ length: 4 }, () => r.pick([0.5, 1.5, 2.5, 0.75])), z = r.pick(["0", "0.0"]), run = z === "0" ? v.reduce((s, x) => Math.trunc(s + x), 0) : sum(v);
    return P(r, "", `std::vector<double> v{${v.join(", ")}};\n${OUT}std::accumulate(v.begin(), v.end(), ${z});`, g(run), [g(sum(v)), String(v.reduce((s, x) => Math.trunc(s + x), 0)), String(Math.trunc(sum(v))), String(Math.round(sum(v)) + 1), g(sum(v) / 4)], [z === "0" ? t("Başlangıç değeri int olduğundan her adımda kesilir.", "The starting value is an int, so every step is cut.") : t("Başlangıç double: kesilme yok.", "The starting value is a double: nothing is cut.")]);
  }),
  G("algorithms", "remove ve unique neyi bırakır?", "What do remove and unique leave?", (r) => {
    const v = Array.from({ length: 7 }, () => r.num(1, 3, 1)), x = r.num(1, 3, 1), s = r.pick([true, false]), u = r.pick([true, false]), w = s ? [...v].sort() : v, left = u ? w.filter((y, i) => i === 0 || y !== w[i - 1]) : w.filter((y) => y !== x);
    return N("", `std::vector<int> v{${v.join(", ")}};\n${s ? "std::sort(v.begin(), v.end());\n" : ""}auto e = ${u ? "std::unique(v.begin(), v.end())" : `std::remove(v.begin(), v.end(), ${x})`};\n${OUT}(e - v.begin()) * 10 + v.size();`, left.length * 10 + 7, [u ? t("unique yalnız yan yana tekrarları atar.", "unique removes only neighbouring repeats.") : t("remove uymayanları öne toplar.", "remove gathers the others at the front."), `${t("Kalan", "Left")}: ${left.join(" ") || "–"}`, t("İkisi de boyutu değiştirmez: size() hâlâ 7.", "Neither changes the size: size() is still 7.")]);
  }),
  // ---- 29 ranges
  G("ranges", "Boru hattı", "A pipeline", (r) => {
    const v = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 6), n = r.num(1, 2, 1), OP = [[`rv::drop(${n})`, (a) => a.slice(n)], ["rv::filter(odd)", (a) => a.filter((x) => x % 2)], [`rv::take(${n + 2})`, (a) => a.slice(0, n + 2)], ["rv::transform(inc)", (a) => a.map((x) => x + 1)], ["rv::reverse", (a) => [...a].reverse()]], L = some(r, OP, 3), run = (l) => l.reduce((a, f) => f[1](a), v).join(" ") || "-", steps = L.map((f, i) => `${f[0]}: ${run(L.slice(0, i + 1))}`);
    return P(r, "", `namespace rv = std::views;\nauto odd = [](int x) { return x % 2 == 1; };\nauto inc = [](int x) { return x + 1; };\nstd::vector<int> v{${v.join(", ")}};\n(void)odd, (void)inc;\n${OUT}"-" << " ";\nfor (int x : v | ${L.map((f) => f[0]).join(" | ")}) ${OUT}x << " ";`.replace(/\n\(void\)odd, \(void\)inc;/, L.some((f) => /odd/.test(f[0])) && L.some((f) => /inc/.test(f[0])) ? "" : "\n(void)odd, (void)inc;"), `- ${run(L) === "-" ? "" : run(L)}`.trim(), [run([L[1], L[0], L[2]]), run([L[0], L[2], L[1]]), run([...L].reverse()), run(L.slice(0, 2)), run(L.slice(1)), run([L[0]])].map((x) => `- ${x === "-" ? "" : x}`.trim()).concat(["- 1 3 5", "- 2 4", "- 9"]), steps);
  }),
  G("ranges", "Tembel kaynak", "A lazy source", (r) => {
    const a = r.num(1, 9, 1), m = r.num(3, 6, 1), k = r.num(2, 4, 1), out = []; for (let x = a; out.length < k; x++) if (x % m === 0) out.push(x);
    return N("", `auto hit = [](int x) { return x % ${m} == 0; };\nint s = 0;\nfor (int x : std::views::iota(${a}) | std::views::filter(hit) | std::views::take(${k})) s += x;\n${OUT}s;`, sum(out), [t("iota sonsuzdur; take ilk uyanları alınca döngü biter.", "iota is endless; the loop ends once take has its elements."), out.join(" + ")]);
  }),
  // ---- 30 values
  G("values", "Boşsa ne olur?", "What if it is empty?", (r) => {
    const v = [5, 8, 12, 20].slice(0, r.num(3, 4, 1)), x = r.num(3, 24, 1), found = v.find((y) => y > x), z = -r.num(1, 3, 1), k = r.num(2, 3, 1);
    return N(`std::optional<int> first_above(const std::vector<int>& v, int x) {\n  for (int y : v)\n    if (y > x) return y;\n  return std::nullopt;\n}`, `auto r = first_above({${v.join(", ")}}, ${x});\n${OUT}(r ? *r * ${k} : 0) + r.value_or(${z});`, found ? found * k + found : z, [found ? t(`Bulunan: ${found}.`, `Found: ${found}.`) : t("Hiçbiri büyük değil: boş; ikinci terim yedek değerdir.", "None is larger: empty; the second term is the substitute."), found ? `${found} · ${k} + ${found}` : `0 + (${z})`]);
  }),
  G("values", "variant şimdi ne tutuyor?", "What does the variant hold now?", (r) => {
    const all = [["7", 0, "7"], ["2.5", 1, "2.5"], ['std::string("hi")', 2, "hi"]], L = some(r, all, 2), last = L[1];
    return P(r, "", `std::variant<int, double, std::string> v = ${L[0][0]};\nv = ${last[0]};\n${OUT}v.index() << " ";\nstd::visit([](const auto& x) { ${OUT}x; }, v);`, `${last[1]} ${last[2]}`, [`${L[0][1]} ${L[0][2]}`, `${last[1] + 1} ${last[2]}`, `${L[0][1]} ${last[2]}`, `${last[1]} ${L[0][2]}`, `0 ${last[2]}`, `3 ${last[2]}`], [t("variant bir anda tek değer tutar; index 0'dan başlar.", "A variant holds one value at a time; index starts at 0.")]);
  }),
  // ---- 31 files
  G("files", "Okuma nerede durur?", "Where does the reading stop?", (r) => {
    const a = Array.from({ length: 5 }, () => r.num(1, 9, 1)), i = r.num(2, 4, 1), bad = r.pick(["x", "?", "end"]), text = a.toSpliced(i, 1, bad), s = sum(a.slice(0, i)), clear = r.pick([true, false]);
    const rest = clear ? sum(text.slice(i + 1)) : 0;
    return N("", `std::istringstream in("${text.join(" ")}");\nint x, s = 0;\nwhile (in >> x) s += x;\nin.clear();\n${clear ? "std::string skip;\nin >> skip;\n" : ""}while (in >> x) s += x;\n${OUT}s;`, s + rest, [t(`"${bad}" bir sayı değil: okuma başarısız olur, döngü biter.`, `"${bad}" is not a number: the read fails and the loop ends.`), clear ? t("clear durumu temizler, bozuk kelime atlanır, geri kalan okunur.", "clear resets the state, the broken word is skipped, and the rest is read.") : t("clear durumu temizler ama bozuk kelime hâlâ sıradadır: ikinci döngü hemen biter.", "clear resets the state, but the broken word is still next in line: the second loop ends at once."), String(s + rest)]);
  }),
  G("files", "Süre dönüşümü", "Converting a duration", (r) => {
    const m = r.num(95, 290, 5), k = r.pick([["hours", 60, "std::chrono::duration_cast<std::chrono::hours>(d).count()"], ["rest", 60, "(d % 1h).count()"]]);
    return N("using namespace std::chrono_literals;", `auto d = ${m}min;\n${OUT}${k[2]};`, k[0] === "hours" ? Math.trunc(m / 60) : m % 60, [k[0] === "hours" ? t("Saate dönerken kesir atılır, yuvarlanmaz.", "Converting to hours drops the fraction; it does not round.") : t("% 1h tam saatleri atar, dakikalar kalır.", "% 1h drops the full hours; the minutes remain."), `${m} = ${Math.trunc(m / 60)} · 60 + ${m % 60}`]);
  }),
  // ---- 32 threads
  G("threads", "Kilitlenebilir mi?", "Can it deadlock?", (r) => {
    const L = ["a", "b", "c"], one = shuffle(r, L).slice(0, r.num(2, 3, 1)), two2 = shuffle(r, L).slice(0, 2), bad = one.some((x, i) => one.slice(i + 1).some((y) => two2.includes(x) && two2.includes(y) && two2.indexOf(y) < two2.indexOf(x))), src = (n, l) => `void ${n}() {\n${l.map((m, i) => `  std::unique_lock l${i + 1}(${m});`).join("\n")}\n  /* … */\n}`;
    return two(t("İki iş parçacığı bu fonksiyonları aynı anda çalıştırıyor (a, b, c birer std::mutex). Kilitlenme olabilir mi?", "Two threads run these functions at the same time (a, b, c are std::mutex). Can they deadlock?"), `${src("first", one)}\n${src("second", two2)}`, [t("Evet", "Yes"), t("Hayır", "No")], bad, [bad ? t("Ortak iki kilidi ters sırada alıyorlar: biri birini, öteki ötekini tutup bekleyebilir. std::scoped_lock ile ikisini birden alın.", "They take two shared locks in opposite order: each may hold one and wait for the other. Take both at once with std::scoped_lock.") : t("Ortak kilitleri aynı sırada alıyorlar ya da en çok bir kilit ortak: döngüsel bekleyiş kurulamaz.", "They take the shared locks in the same order, or share at most one: no circle of waiting can form.")]);
  }),
  G("threads", "Hangi sıra olamaz?", "Which order is impossible?", (r) => {
    const [a, b, c, d] = some(r, ["A", "B", "C", "D", "E", "F"], 4), ok = [[a, b, c, d], [a, c, b, d], [a, c, d, b], [c, d, a, b], [c, a, d, b], [c, a, b, d]], no = [[b, a, c, d], [a, d, c, b], [c, b, d, a], [d, c, a, b], [a, b, d, c]], w = (l) => l.join(" ");
    return choose(r, t("Her yazdırma bir mutex altında. Hangi çıktı hiçbir zaman görülemez?", "Every print is protected by a mutex. Which output can never appear?"), `std::jthread x([] { print("${a}"); print("${b}"); });\nstd::jthread y([] { print("${c}"); print("${d}"); });`, w(r.pick(no)), some(r, ok, 3).map(w), [t(`Her iş parçacığının kendi sırası korunur: ${a}, ${b}'den; ${c}, ${d}'den önce gelir. Aralarındaki sıra serbesttir.`, `Each thread keeps its own order: ${a} before ${b} and ${c} before ${d}. Between the threads anything goes.`)]);
  }),
  // ---- 33 tasks
  G("tasks", "Ne kadar sürer?", "How long does it take?", (r) => {
    const [a, b] = [r.num(2, 6, 1), r.num(2, 6, 1)], c = r.num(1, 7, 1), form = r.pick([0, 1, 2]), code = [`auto x = std::async(std::launch::async, work, ${a}s);\nauto y = std::async(std::launch::async, work, ${b}s);\nwork(${c}s);\nx.get();\ny.get();`, `std::async(std::launch::async, work, ${a}s).get();\nstd::async(std::launch::async, work, ${b}s).get();\nwork(${c}s);`, `auto x = std::async(std::launch::async, work, ${a}s);\nx.get();\nauto y = std::async(std::launch::async, work, ${b}s);\nwork(${c}s);\ny.get();`][form], v = [Math.max(a, b, c), a + b + c, a + Math.max(b, c)][form];
    return exact(t("work(n) n saniye sürer ve yeterince çekirdek var. Parça kaç saniyede biter?", "work(n) takes n seconds and there are enough cores. How many seconds does the piece take?"), code, v, [[t("Üç iş aynı anda sürer: en uzunu belirler.", "All three run at once: the longest decides."), t("get() hemen çağrıldığı için işler art arda gider.", "get() is called at once, so the jobs run one after another."), t("Önce x beklenir; sonra y ile work birlikte sürer.", "First x is waited for; then y and work run together.")][form], `→ ${v}`]);
  }),
  G("tasks", "Amdahl", "Amdahl", (r) => {
    const p = r.pick([0.5, 0.8, 0.9, 0.95]), n = r.pick([2, 4, 8, 16]), v = 1 / (1 - p + p / n);
    return { q: t(`İşin %${p * 100} kadarı bölünebiliyor. ${n} çekirdekle en çok kaç kat hızlanır?`, `${p * 100}% of the work can be split. How many times faster can it get on ${n} cores at most?`), code: "", answer: v, unit: "", tol: 0.02, steps: [`1 / (${fmt(1 - p)} + ${fmt(p)} / ${n})`, `≈ ${fmt(v)}`] };
  }),
  G("tasks", "Duran ve süren", "Stopping and going on", (r) => {
    const n = r.num(2, 4, 1), k = r.num(1, 3, 1);
    return choose(r, t("Generator, konu sayfasındaki gibi: başlarken durur, her next() bir sonraki co_yield'e kadar sürdürür. Ekranda ne görünür?", "Generator is the one of the topic page: it stops at the start, and each next() runs up to the next co_yield. What appears on the screen?"), `Generator numbers() {\n  std::cout << "s ";\n  for (int i = ${k}; ; ++i) {\n    co_yield i;\n    std::cout << "r ";\n  }\n}\n\nauto g = numbers();\nstd::cout << "m ";\nfor (int i = 0; i < ${n}; ++i) {\n  g.next();\n  std::cout << g.value() << " ";\n}`, `m s ${Array.from({ length: n }, (_, i) => i + k).join(" r ")}`, [`s m ${Array.from({ length: n }, (_, i) => i + k).join(" r ")}`, `m s ${Array.from({ length: n }, (_, i) => i + k).join(" ")}`, `m s ${Array.from({ length: n }, (_, i) => `${i + k} r`).join(" ")}`, `m ${Array.from({ length: n }, (_, i) => i + k).join(" r ")}`], [t("Çağrı yalnız nesneyi kurar. İlk next() “s” yazıp ilk değere gelir; sonraki her next() önce “r” yazar.", "The call only builds the object. The first next() writes “s” and reaches the first value; every later one writes “r” first.")]);
  }),
];
