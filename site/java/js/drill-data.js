// The question types of the practice generator. Answers about a program are not written down here: the program is compiled and
// run (lib/java), and the wrong options come from changed programs or from typical slips.
import { t } from "../../shared/js/ui.js";
import { compile, run } from "./lib/java/index.js";

const G = (page, tr, en, make) => ({ page, get name() { return t(tr, en); }, make });
const shuffle = (r, list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = r.num(0, i, 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const some = (r, list, n) => shuffle(r, list).slice(0, n);
const NO = () => t("Derlenmez", "Does not compile"), YES = () => t("Derlenir", "Compiles"), THROWS = (x) => t(`${x} fırlatır`, `Throws ${x}`);
/** An exact number. */
const exact = (q, code, answer, steps) => ({ q, code, answer, unit: "", steps, tol: 0 });
/** One right option among three wrong ones, in random order; the solution ends in the right one. */
const choose = (r, q, code, right, wrong, steps) => { const others = some(r, new Set(wrong.filter((w) => w !== right)), 3), options = shuffle(r, [right, ...others]); return { q, code, options, answer: options.indexOf(right), steps: [...steps, `→ ${right}`] }; };
const two = (q, code, options, first, steps) => ({ q, code, options, answer: first ? 0 : 1, steps });

const pad = (s, n) => s.split("\n").map((l) => (l ? " ".repeat(n) + l : l)).join("\n");
/** A whole program: statements of main, classes before it, members of Main beside it. */
export const program = (body, { classes = "", members = "", imports = "", throws = "" } = {}) => `${imports && `${imports}\n\n`}${classes && `${classes}\n\n`}public class Main {\n${members && `${pad(members, 2)}\n\n`}  public static void main(String[] args)${throws && ` throws ${throws}`} {${body ? `\n${pad(body, 4)}\n ` : ""} }\n}`;
const compiles = (src) => compile(src).errors.length === 0;
/** What a program does, on one line. */
export function outcome(src) {
  const { errors, program: p } = compile(src);
  if (errors.length) return NO();
  const m = run(p), out = m.stdout.trim().replace(/\s*\n\s*/g, " / "), thrown = /Exception in thread "main" (?:[\w.]*\.)?([\w$]+)/.exec(m.stderr)?.[1];
  return thrown ? (out ? `${out}, ${t("sonra", "then")} ${thrown}` : THROWS(thrown)) : out;
}
const PRINTS = () => t("Program ne yazdırır?", "What does the program print?"), OK = () => t("Bu program derlenir mi?", "Does this program compile?");
const prints = (r, code, wrong, steps, q = PRINTS()) => choose(r, q, code, outcome(code), wrong, steps);
const number = (code, steps, q = PRINTS()) => { const a = outcome(code); return exact(q, code, Number(a), [...steps, `→ ${a}`]); };
const does = (code, steps) => two(OK(), code, [YES(), NO()], compiles(code), [...steps, `→ ${compiles(code) ? YES() : NO()}`]);
const bools = (n) => (n ? bools(n - 1).flatMap((x) => [`${x}true `, `${x}false `]) : [""]);
const allBools = (n) => bools(n).map((x) => x.trim());
const orders = (l) => (l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map((q) => [x, ...q])));
const joined = (l) => l.join(" ");

const KIN = [["Animal", "Dog", "Cat"], ["Shape", "Circle", "Square"], ["Vehicle", "Car", "Bus"], ["Person", "Student", "Teacher"], ["Account", "Savings", "Current"]];
const WORDS = ["kiwi", "plum", "pear", "fig", "lime", "date", "apple", "melon"];

export const DRILLS = [
  // ---- 1 recursion
  G("recursion", "Dönüş değeri", "The value returned", (r) => {
    const n = r.num(4, 7, 1), c = r.num(0, 3, 1);
    const [body, start, why, whyEn] = r.pick([
      [`if (n == 0) return ${c};\nreturn n + f(n - 1);`, n, `${n} + ${n - 1} + … + 1, üstüne taban durumundan ${c}.`, `${n} + ${n - 1} + … + 1, plus ${c} from the base case.`],
      [`if (n <= 1) return ${c + 1};\nreturn 2 * f(n - 1) + 1;`, n, `Tabandan yukarı çıkın: ${c + 1}, sonra her seferinde iki katı artı 1.`, `Climb up from the base case: ${c + 1}, then double and add 1 each time.`],
      [`if (n < 2) return ${c + 1};\nreturn f(n - 1) + f(n - 2);`, n, `f(0) = f(1) = ${c + 1}; her değer önceki ikisinin toplamıdır.`, `f(0) = f(1) = ${c + 1}; every value is the sum of the two before it.`],
      ["if (n < 10) return n;\nreturn n % 10 + f(n / 10);", r.num(1111, 9999, 1), "n % 10 son basamaktır, n / 10 onu siler: basamakların toplamı.", "n % 10 is the last digit and n / 10 removes it: the sum of the digits."],
      ["if (n == 1) return 0;\nreturn 1 + f(n / 2);", r.num(9, 70, 1), "n kaç kez ikiye bölünürse 1 olur?", "How often can n be halved until it is 1?"],
    ]);
    return number(program(`System.out.println(f(${start}));`, { members: `static int f(int n) {\n${pad(body, 2)}\n}` }), [t(why, whyEn)]);
  }),
  G("recursion", "Çağrıdan önce mi, sonra mı?", "Before or after the call?", (r) => {
    const n = r.num(3, 4, 1), k = r.pick([0, 1, 2]), P = 'System.out.print(n + " ");', make = (x, step = 1) => program(`f(${n});`, { members: `static void f(int n) {\n  if (n == 0) return;\n${x === 1 ? "" : `  ${P}\n`}  f(n - ${step});\n${x === 0 ? "" : `  ${P}\n`}}` });
    const down = Array.from({ length: n }, (_, i) => n - i), up = [...down].reverse();
    return prints(r, make(k), [down, up, [...down, ...up], [...up, ...down], [...down, ...down], [...down, 0]].map(joined), [t("Çağrıdan önceki satır inerken, sonraki satır dönerken çalışır.", "A line before the call runs on the way down, a line after it on the way back.")]);
  }),
  G("recursion", "Kaç çağrı?", "How many calls?", (r) => {
    const n = r.num(3, 6, 1), [body, tr, en] = r.pick([["if (n < 2) return;\nf(n - 1);\nf(n - 2);", "C(n) = 1 + C(n − 1) + C(n − 2), C(0) = C(1) = 1", "C(n) = 1 + C(n − 1) + C(n − 2), C(0) = C(1) = 1"], ["if (n == 0) return;\nf(n - 1);\nf(n - 1);", "Her düzeyde çağrı sayısı ikiye katlanır: 2^(n+1) − 1.", "The number of calls doubles at every level: 2^(n+1) − 1."], ["if (n <= 0) return;\nf(n - 2);", "n ikişer azalır; tabandaki son çağrı da sayılır.", "n goes down by two; the last call, the base case, counts too."]]);
    return number(program(`f(${n});\nSystem.out.println(calls);`, { members: `static int calls = 0;\n\nstatic void f(int n) {\n  calls++;\n${pad(body, 2)}\n}` }), [t(tr, en)]);
  }),
  G("recursion", "İkili arama nereye bakar?", "Where does binary search look?", (r) => {
    const a = shuffle(r, Array.from({ length: 40 }, (_, i) => i + 1)).slice(0, 9).sort((x, y) => x - y), key = r.pick(a), make = (m, k = key) => program(`int[] a = {${a.join(", ")}};\nfind(a, ${k}, 0, a.length - 1);`, { members: `static boolean find(int[] a, int x, int lo, int hi) {\n  if (lo > hi) return false;\n  int mid = ${m};\n  System.out.print(a[mid] + " ");\n  if (a[mid] == x) return true;\n  return x < a[mid] ? find(a, x, lo, mid - 1) : find(a, x, mid + 1, hi);\n}` });
    return prints(r, make("(lo + hi) / 2"), [outcome(make("(lo + hi + 1) / 2")), outcome(make("lo")), outcome(make("hi")), ...a.map((k) => outcome(make("(lo + hi) / 2", k)))], [t("Orta = (lo + hi) / 2, tam sayı bölmesi. Küçükse sola, büyükse sağa.", "The middle is (lo + hi) / 2, an integer division. Smaller goes left, larger goes right.")]);
  }),
  // ---- 2 classes
  G("classes", "static mi, nesnenin mi?", "static or per object?", (r) => {
    const n = r.num(2, 4, 1), k = r.num(2, 5, 1), at = r.num(0, n - 1, 1), names = ["a", "b", "c", "d"].slice(0, n), make = (s1, s2) => program(`${names.map((x) => `Counter ${x} = new Counter();`).join("\n")}\nfor (int i = 0; i < ${k}; i++) ${names[at]}.hit();\n${names[(at + 1) % n]}.hit();\nSystem.out.println(${names[at]}.mine + " " + ${names[at]}.all);`, { classes: `class Counter {\n  ${s1}int mine = 0;\n  ${s2}int all = 0;\n  void hit() { mine++; all++; }\n}` });
    return prints(r, make("", "static "), [outcome(make("", "")), outcome(make("static ", "static ")), outcome(make("static ", "")), `1 ${k + 1}`, `${k} ${k + 2}`], [t("mine her nesnede ayrıdır, static all bütün nesnelerde ortaktır.", "Every object has its own mine; the static all is shared by all.")]);
  }),
  G("classes", "Aynı nesneyi gösteren iki değişken", "Two variables, one object", (r) => {
    const [x, y, z] = [r.num(1, 5, 1), r.num(6, 9, 1), r.num(10, 15, 1)], mid = r.pick(["b = new Point();\nb.x = Z;", "b.x = Z;", "a = new Point();\na.x = Z;"]).replace("Z", z);
    return prints(r, program(`Point a = new Point();\na.x = ${x};\nPoint b = a;\nb.x = ${y};\n${mid}\nSystem.out.println(a.x + " " + b.x);`, { classes: "class Point {\n  int x;\n}" }), [`${x} ${y}`, `${y} ${z}`, `${z} ${y}`, `${z} ${z}`, `${x} ${z}`, `${y} ${y}`], [t("b = a nesneyi değil, başvuruyu kopyalar. new ise yeni bir nesne üretir.", "b = a copies the reference, not the object. new makes a new object.")]);
  }),
  G("classes", "Metoda verilen değişken", "Passing a variable to a method", (r) => {
    const [a, b, c] = [r.num(1, 9, 1), r.num(1, 9, 1), r.num(11, 19, 1)], late = r.pick([true, false]), lines = ["p[0] = Z;", "p = new int[] {7};"];
    const code = program(`int n = ${a};\nint[] arr = {${b}};\nchange(n, arr);\nSystem.out.println(n + " " + arr[0]);`, { members: `static void change(int n, int[] p) {\n  n = ${c};\n  ${(late ? [...lines].reverse() : lines).join("\n  ").replace("Z", c)}\n}` });
    return prints(r, code, [`${a} ${b}`, `${a} ${c}`, `${c} ${c}`, `${c} ${b}`, `${a} 7`], [t("Java değeri kopyalar. int için kopya değişir. Dizi için başvurunun kopyası verilir: p[0] = … aynı diziyi değiştirir, p = … yalnızca kopyayı başka yere çevirir.", "Java copies the value. For an int the copy changes. For an array the reference is copied: p[0] = … changes the same array, p = … only turns the copy elsewhere.")]);
  }),
  G("classes", "Kuruluş sırası", "The order of construction", (r) => {
    const [s, i, c] = some(r, ["A", "B", "C", "D", "E"], 3), times = r.num(1, 2, 1), parts = shuffle(r, [`static { System.out.print("${s} "); }`, `{ System.out.print("${i} "); }`, `Box() { System.out.print("${c} "); }`]), one = [i, c], all = (n, o) => Array.from({ length: n }, () => o).flat();
    return prints(r, program(all(times, "new Box();").join("\n"), { classes: `class Box {\n  ${parts.join("\n  ")}\n}` }), [[s, ...all(times, [c, i])], all(times, [s, i, c]), [...all(times, one), s], [i, s, ...all(times, [c])], [c, i, s], [s, i, c], [s, c, i]].map(joined), [t("static blok bir kez, sınıf ilk kullanıldığında çalışır.", "The static block runs once, when the class is first used."), t("Her nesnede önce örnek blokları, sonra yapıcının gövdesi. Yazılış sırası yapıcıyı öne almaz.", "For every object the instance blocks run first, then the body of the constructor, wherever it is written.")]);
  }),
  // ---- 3 inheritance
  G("inheritance", "Yapıcı zinciri", "The chain of constructors", (r) => {
    const [A, B] = r.pick(KIN), n = r.num(1, 9, 1), kind = r.pick(["none", "super", "this"]), b = { none: `${B}() { System.out.print("${B[0]} "); }`, super: `${B}() { super(${n}); System.out.print("${B[0]} "); }`, this: `${B}() { this(${n}); System.out.print("${B[0]} "); }\n  ${B}(int x) { System.out.print("${B[0]}" + x + " "); }` }[kind];
    const a0 = `${A[0]}`, a1 = `${A[0]}${n}`, b0 = B[0], b1 = `${b0}${n}`;
    return prints(r, program(`new ${B}();`, { classes: `class ${A} {\n  ${A}() { System.out.print("${a0} "); }\n  ${A}(int x) { System.out.print("${A[0]}" + x + " "); }\n}\nclass ${B} extends ${A} {\n  ${b}\n}` }), [[a0, b0], [a1, b0], [b0, a0], [a0, b1, b0], [b1, b0], [a1, b1, b0], [b0]].map(joined), [t("Her yapıcı önce üst sınıfınkini çalıştırır; siz yazmazsanız derleyici super() ekler.", "Every constructor first runs one of the superclass; if you write none, the compiler adds super()."), t("this(…) varsa super() çağrısını çağrılan yapıcı yapar.", "With this(…), the constructor called makes the super() call.")]);
  }),
  G("inheritance", "super ile ezmek", "Overriding with super", (r) => {
    const [A, B] = r.pick(KIN), [a, k, m] = [r.num(2, 9, 1), r.num(2, 5, 1), r.num(1, 9, 1)], op = r.pick([`super.value() * ${k}`, `super.value() + ${k}`, `${k}`]);
    return number(program(`${r.pick([A, B])} x = new ${B}();\nSystem.out.println(x.value() + x.twice());`, { classes: `class ${A} {\n  int value() { return ${a}; }\n  int twice() { return 2 * value() + ${m}; }\n}\nclass ${B} extends ${A} {\n  @Override int value() { return ${op}; }\n}` }), [t(`value() burada ${B} sınıfınınkidir: ${op.replace("super.value()", a)}.`, `value() is that of ${B}: ${op.replace("super.value()", a)}.`), t("twice() üst sınıfta yazılıdır ama içindeki value() yine ezilmiş olanı çağırır.", "twice() is written in the superclass, yet the value() inside it still calls the overriding one.")]);
  }),
  G("inheritance", "Erişilir mi, ezilir mi?", "May it be used, may it be overridden?", (r) => {
    const [A, B] = r.pick(KIN), [sup, sub, tr, en] = r.pick([
      ["private int x = 1;", "int get() { return x; }", "private alan kalıtımla gelir ama alt sınıf adını kullanamaz.", "A private field is there, but the subclass may not name it."],
      ["protected int x = 1;", "int get() { return x; }", "protected alan alt sınıfta kullanılabilir.", "A protected field may be used in a subclass."],
      ["public void run() { }", "void run() { }", "Ezen metot daha dar erişimli olamaz.", "An overriding method may not have narrower access."],
      ["protected void run() { }", "@Override public void run() { }", "Ezen metot erişimi genişletebilir.", "An overriding method may widen the access."],
      ["int size() { return 1; }", "long size() { return 2; }", "Aynı imza, uyumsuz dönüş türü: ne ezme ne aşırı yükleme.", "Same signature with another return type: neither overriding nor overloading."],
      ["int size() { return 1; }", "long size(int k) { return 2; }", "Parametreleri farklı: bu bir aşırı yüklemedir, dönüş türü serbesttir.", "Different parameters: this is overloading, so the return type is free."],
      ["void f(Object o) { }", "@Override void f(String s) { }", "Parametre türü farklı: ezme değil, @Override bunu yakalar.", "A different parameter type is no overriding, and @Override catches it."],
      [`${A}(int x) { }`, `${B}() { }`, "Derleyici super() ekler, ama üst sınıfta parametresiz yapıcı yoktur.", "The compiler adds super(), but the superclass has no constructor without parameters."],
      [`${A}(int x) { }`, `${B}() { super(1); }`, "Üst sınıfın var olan yapıcısı çağrılıyor.", "An existing constructor of the superclass is called."],
      ["final void run() { }", "void run() { }", "final metot ezilemez.", "A final method cannot be overridden."],
    ]);
    return does(program(`new ${B}();`, { classes: `class ${A} {\n  ${sup}\n}\nclass ${B} extends ${A} {\n  ${sub}\n}` }), [t(tr, en)]);
  }),
  // ---- 4 object
  G("object", "== ve equals", "== and equals", (r) => {
    const own = r.pick([true, false]), same = r.pick([true, false]), n = r.num(1, 9, 1), str = r.pick([`"a${n}" == new String("a${n}")`, `"a${n}".equals(new String("a${n}"))`, `"a${n}" == "a" + ${n}`]);
    return prints(r, program(`Coin a = new Coin(${n}), b = ${same ? "a" : `new Coin(${n})`};\nSystem.out.println((a == b) + " " + a.equals(b) + " " + (${str}));`, { classes: `class Coin {\n  private final int value;\n  Coin(int value) { this.value = value; }${own ? "\n  @Override public boolean equals(Object o) { return o instanceof Coin c && c.value == value; }" : ""}\n}` }), allBools(3), [t("== aynı nesne mi diye sorar.", "== asks whether it is the same object."), own ? t("equals burada değeri karşılaştırıyor.", "Here equals compares the value.") : t("equals ezilmemiş: Object'inki == ile aynıdır.", "equals is not overridden, so Object's version, which is ==, is used."), t("Sabit metinler (derlenirken birleşenler de) havuzda tektir; new String her zaman yeni nesnedir.", "Constant strings, including those joined by the compiler, exist once in the pool; new String is always a new object.")]);
  }),
  G("object", "final neyi yasaklar?", "What does final forbid?", (r) => {
    const n = r.num(2, 9, 1), [body, classes, tr, en] = r.pick([
      [`final int[] a = {1, ${n}};\na[0] = ${n};`, "", "final yalnızca değişkeni bağlar; dizinin içi değişebilir.", "final binds only the variable; the contents of the array may change."],
      [`final int[] a = {1, ${n}};\na = new int[${n}];`, "", "final değişkene ikinci kez atanamaz.", "A final variable cannot be assigned twice."],
      [`final int x;\nx = ${n};\nSystem.out.println(x);`, "", "final değişkene bir kez atanır; ilk atama sonradan da olabilir.", "A final variable is assigned once, and that may happen later."],
      [`final StringBuilder s = new StringBuilder();\ns.append(${n});`, "", "Nesne değişiyor, değişken değil.", "The object changes, not the variable."],
      ["new Box();", `class Box {\n  private final int x;\n  Box() { }\n  Box(int x) { this.x = x; }\n}`, "Her yapıcı final alana değer vermelidir.", "Every constructor must give the final field a value."],
      [`new Box(${n});`, "class Box {\n  private final int x;\n  Box() { this(0); }\n  Box(int x) { this.x = x; }\n}", "this(0) alanı dolduruyor: her yolda tam bir atama var.", "this(0) fills the field: there is exactly one assignment on every path."],
      ["new B();", "final class A { }\nclass B extends A { }", "final sınıftan türetilemez.", "A final class cannot be extended."],
      [`for (final int x : new int[] {1, ${n}}) System.out.println(x);`, "", "Döngünün her turunda yeni bir x vardır.", "Every round of the loop has a new x."],
    ]);
    return does(program(body, { classes }), [t(tr, en)]);
  }),
  // ---- 5 polymorphism
  G("polymorphism", "Alan mı, metot mu?", "Field or method?", (r) => {
    const [A, B] = r.pick(KIN), [d, c] = r.pick([[A, A], [A, B], [B, B], [A, B]]), [p, q] = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2), cls = (n, ext, v, s) => `class ${n}${ext} {\n  int f = ${v};\n  int m() { return ${v}; }\n  ${s}\n}`;
    const code = program(`${d} x = new ${c}();\nSystem.out.println(x.f + " " + x.m() + " " + x.who());`, { classes: `${cls(A, "", p, "int who() { return f; }")}\n${cls(B, ` extends ${A}`, q, "int other() { return f; }")}` });
    return prints(r, code, [p, q].flatMap((x) => [p, q].flatMap((y) => [p, q].map((z) => `${x} ${y} ${z}`))), [t(`Alan bildirilen türe bakar (${d}), ezilen metot gerçek türe (${c}).`, `A field follows the declared type (${d}), an overridden method the actual type (${c}).`), t(`who() ${A} içinde yazılıdır; oradaki f, ${A} sınıfının alanıdır.`, `who() is written in ${A}; the f in it is the field of ${A}.`)]);
  }),
  G("polymorphism", "Aşırı yükleme ve ezme bir arada", "Overloading together with overriding", (r) => {
    const [A, B] = r.pick(KIN), T = () => r.pick([A, B]), [d1, d2] = [T(), T()], v = (n, a, b) => `  void meet(${A} o) { System.out.print("${n}-${a} "); }\n  void meet(${B} o) { System.out.print("${n}-${b} "); }`;
    return prints(r, program(`${d1} x = new ${B}();\n${d2} y = new ${B}();\nx.meet(y);`, { classes: `class ${A} {\n${v(A[0], A[0], B[0])}\n}\nclass ${B} extends ${A} {\n${v(B[0], A[0], B[0])}\n}` }), [A, B].flatMap((x) => [A, B].map((y) => `${x[0]}-${y[0]}`)), [t(`İmza derlenirken, bildirilen türe göre seçilir: y'nin türü ${d2}, yani meet(${d2}).`, `The compiler picks the signature by the declared type: y is a ${d2}, so meet(${d2}).`), t(`Hangi sınıfın gövdesi, çalışırken gerçek türe göre belirlenir: ${B}.`, `Whose body runs is decided at run time by the actual type: ${B}.`)]);
  }),
  G("polymorphism", "Dönüşüm", "Casts", (r) => {
    const [A, B, C] = r.pick(KIN), [d, c] = r.pick([[A, A], [A, B], [A, C], [B, B], ["Object", B], ["Object", "String"]]), to = r.pick([B, C, "String"]), arg = c === "String" ? '("s")' : "()";
    return choose(r, t("Ne olur?", "What happens?"), program(`${d} x = new ${c}${arg};\n${to} y = (${to}) x;\nSystem.out.println("ok");`, { classes: `class ${A} { }\nclass ${B} extends ${A} { }\nclass ${C} extends ${A} { }` }), outcome(program(`${d} x = new ${c}${arg};\n${to} y = (${to}) x;\nSystem.out.println("ok");`, { classes: `class ${A} { }\nclass ${B} extends ${A} { }\nclass ${C} extends ${A} { }` })), ["ok", NO(), THROWS("ClassCastException"), t("y null olur, ok yazar", "y becomes null, prints ok")], [t(`Derleyici: ${d} ve ${to} aynı soyda olabilir mi? Olamazsa derlenmez.`, `Compiler: can ${d} and ${to} be related? If not, it does not compile.`), t(`Çalışırken: nesne gerçekte ${c}. Bir ${to} mi?`, `Run time: the object really is a ${c}. Is it a ${to}?`)]);
  }),
  // ---- 6 abstract
  G("abstract", "Şablon metot", "The template method", (r) => {
    const [a, b] = some(r, ["Tea", "Coffee", "Soup", "Cake"], 2), w = r.pick([a, b]), hook = r.pick([true, false]);
    const code = program(`Recipe x = new ${w}();\nx.make();`, { classes: `abstract class Recipe {\n  final void make() { System.out.print("start "); step(); if (last()) System.out.print("extra "); }\n  abstract void step();\n  boolean last() { return ${hook}; }\n}\nclass ${a} extends Recipe {\n  void step() { System.out.print("${a.toLowerCase()} "); }\n}\nclass ${b} extends Recipe {\n  void step() { System.out.print("${b.toLowerCase()} "); }\n  @Override boolean last() { return ${!hook}; }\n}` });
    return prints(r, code, [a, b].flatMap((x) => [`start ${x.toLowerCase()}`, `start ${x.toLowerCase()} extra`]).concat("start", NO()), [t(`make() üst sınıfta sabittir; step() ve last() gerçek türden gelir: ${w}.`, `make() is fixed in the superclass; step() and last() come from the actual type: ${w}.`)]);
  }),
  G("abstract", "abstract kuralları", "The rules of abstract", (r) => {
    const [A, B] = r.pick(KIN), [classes, body, tr, en] = r.pick([
      [`abstract class ${A} { }`, `new ${A}();`, "Soyut sınıftan nesne üretilemez, soyut metodu olmasa da.", "An abstract class cannot be instantiated, even without abstract methods."],
      [`abstract class ${A} { }`, `${A}[] a = new ${A}[3];`, "Dizi üretmek nesne üretmek değildir: üç null.", "Creating an array creates no object: three nulls."],
      [`class ${A} {\n  abstract void f();\n}`, "", "Soyut metodu olan sınıf da abstract olmalıdır.", "A class with an abstract method must be abstract itself."],
      [`abstract class ${A} {\n  abstract void f() { }\n}`, "", "Soyut metodun gövdesi olmaz.", "An abstract method has no body."],
      [`abstract class ${A} {\n  abstract void f();\n}\nclass ${B} extends ${A} { }`, "", "Somut sınıf bütün soyut metotları yazmalıdır.", "A concrete class must write all abstract methods."],
      [`abstract class ${A} {\n  abstract void f();\n}\nabstract class ${B} extends ${A} { }`, "", "Soyut bir alt sınıf borcu bir sonrakine bırakabilir.", "An abstract subclass may leave the debt to the next one."],
      [`abstract class ${A} {\n  private final int x;\n  ${A}(int x) { this.x = x; }\n}\nclass ${B} extends ${A} {\n  ${B}() { super(1); }\n}`, `${A} a = new ${B}();`, "Soyut sınıfın yapıcısı olabilir; alt sınıf super(…) ile çağırır.", "An abstract class may have a constructor; the subclass calls it by super(…)."],
      [`abstract class ${A} {\n  abstract private void f();\n}`, "", "private metot ezilemez, oysa abstract ezilmek zorundadır.", "A private method cannot be overridden, yet an abstract one must be."],
      [`abstract class ${A} {\n  abstract void f();\n}`, `new ${A}() { void f() { } }.f();`, "Bu, adsız bir alt sınıfın nesnesidir.", "This is an object of an anonymous subclass."],
    ]);
    return does(program(body, { classes }), [t(tr, en)]);
  }),
  // ---- 7 interfaces
  G("interfaces", "Karşılaştırıcıyla sıralamak", "Sorting with a comparator", (r) => {
    const w = some(r, WORDS, 4), [by, tr, en] = r.pick([["Comparator.comparing(String::length)", "Kısadan uzuna; eşit uzunluklar geliş sırasını korur (kararlı sıralama).", "Short to long; equal lengths keep their order (the sort is stable)."], ["Comparator.comparing(String::length).reversed()", "Uzundan kısaya; eşitler yine geliş sırasında.", "Long to short; ties still keep their order."], ["Comparator.reverseOrder()", "Ters alfabe sırası.", "Reverse alphabetical order."], ["Comparator.comparing(String::length).thenComparing(Comparator.naturalOrder())", "Önce uzunluk, eşitse alfabe.", "First by length, ties alphabetically."], ["(a, b) -> b.length() - a.length()", "Sonuç negatifse a öndedir: b uzunsa pozitif çıkar ve b öne geçer.", "Negative means a goes first: if b is longer the result is positive, so b goes first."]]);
    return prints(r, program(`List<String> l = new ArrayList<>(List.of(${w.map((x) => `"${x}"`).join(", ")}));\nl.sort(${by});\nSystem.out.println(String.join(" ", l));`, { imports: "import java.util.*;" }), [...some(r, orders(w), 8).map(joined), joined([...w].sort())], [t(tr, en)]);
  }),
  G("interfaces", "Kim uygular, kim ezer?", "Who implements, who overrides?", (r) => {
    const a = r.pick([true, false]), b = r.pick([true, false]), ext = r.pick([true, false]), n = r.num(1, 9, 1);
    const code = program("Named x = new Item();\nSystem.out.println(x.name() + x.twice());", { classes: `interface Named {\n  default String name() { return "N${n}"; }\n  default String twice() { return "(" + name() + ")"; }\n}\nclass Base {${a ? `\n  public String name() { return "B${n}"; }\n` : " "}}\nclass Item ${ext ? "extends Base " : ""}implements Named {${b ? `\n  @Override public String name() { return "I${n}"; }\n` : " "}}` });
    return prints(r, code, ["N", "B", "I"].flatMap((x) => ["N", "B", "I"].map((y) => `${x}${n}(${y}${n})`)), [t("Sınıfta yazılı metot (kalıtımla gelen de) default metoda üstün gelir.", "A method written in a class, also an inherited one, beats a default method."), t("default metodun içindeki name() de aynı kurala uyar.", "The name() inside the default method follows the same rule.")]);
  }),
  G("interfaces", "Arayüz kuralları", "The rules of interfaces", (r) => {
    const [classes, body, tr, en] = r.pick([
      ["interface Runner {\n  void run();\n}\nclass Dog implements Runner {\n  void run() { }\n}", "", "Arayüz metotları public'tir; uygulayan daraltamaz.", "Interface methods are public; the implementation may not narrow that."],
      ["interface Runner {\n  void run();\n}\nclass Dog implements Runner {\n  public void run() { }\n}", "Runner r = new Dog();", "Uygulama public: sözleşme tamam.", "The implementation is public: the contract holds."],
      ["interface Limits {\n  int MAX = 10;\n}", "Limits.MAX = 20;", "Arayüzdeki alanlar kendiliğinden public static final'dır.", "Fields of an interface are public static final by themselves."],
      ["interface A {\n  default int f() { return 1; }\n}\ninterface B {\n  default int f() { return 2; }\n}\nclass C implements A, B { }", "", "İki default çakışıyor; C f()'yi kendisi yazmalıdır.", "Two defaults clash; C must write f() itself."],
      ["interface A {\n  default int f() { return 1; }\n}\ninterface B {\n  default int f() { return 2; }\n}\nclass C implements A, B {\n  public int f() { return A.super.f(); }\n}", "new C().f();", "Çakışma C'de çözülmüş.", "C settles the clash."],
      ["interface A {\n  void f();\n  void g();\n}", "A a = () -> { };", "Lambda için arayüzde tam bir soyut metot olmalıdır.", "A lambda needs an interface with exactly one abstract method."],
      ["interface A {\n  void f();\n  default void g() { }\n}", "A a = () -> { };", "default metotlar sayılmaz: tek soyut metot var.", "Default methods do not count: there is one abstract method."],
      ["interface A { }\ninterface B { }\ninterface C extends A, B { }", "", "Bir arayüz birden çok arayüzden türeyebilir.", "An interface may extend several interfaces."],
      ["interface A { }", "new A();", "Arayüzden nesne üretilemez.", "An interface cannot be instantiated."],
      ["interface A { }", "A a = new A() { };", "Süslü ayraç adsız bir sınıf tanımlar; onun nesnesi üretilir.", "The braces define an anonymous class, and that is what gets created."],
    ]);
    return does(program(body, { classes }), [t(tr, en)]);
  }),
  // ---- 8 inner classes
  G("inner-classes", "Hangi x?", "Which x?", (r) => {
    const [a, b, c] = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3), parts = some(r, ["x", "this.x", "Main.this.x"], 3), val = { x: c, "this.x": b, "Main.this.x": a };
    return prints(r, program(`new Main().new Inner().show(${c});`, { members: `private int x = ${a};\n\nclass Inner {\n  private int x = ${b};\n  void show(int x) { System.out.println(${parts.join(' + " " + ')}); }\n}` }), orders([a, b, c]).map(joined), parts.map((p) => t(`${p} → ${val[p]} (${{ x: "parametre", "this.x": "iç nesnenin alanı", "Main.this.x": "dış nesnenin alanı" }[p]})`, `${p} → ${val[p]} (${{ x: "the parameter", "this.x": "field of the inner object", "Main.this.x": "field of the outer object" }[p]})`)));
  }),
  G("inner-classes", "İç sınıf kuralları", "The rules of inner classes", (r) => {
    const n = r.num(2, 9, 1), [members, body, tr, en] = r.pick([
      ["class Inner { }", "new Inner();", "main static'tir: bağlanacak bir dış nesne yok.", "main is static: there is no outer object to attach to."],
      ["class Inner { }", "new Main().new Inner();", "Dış nesne açıkça verildi.", "The outer object is given explicitly."],
      ["static class Inner { }", "new Inner();", "static iç sınıf dış nesne istemez.", "A static nested class needs no outer object."],
      ["private int x;\nstatic class Inner {\n  int get() { return x; }\n}", "", "static iç sınıfın dış nesnesi yoktur; x kimin x'i?", "A static nested class has no outer object; whose x would it be?"],
      ["private int x;\nclass Inner {\n  int get() { return x; }\n}", "", "Üye iç sınıf dıştaki private alanı bile görür.", "A member inner class sees even the private fields outside."],
      ["", `int n = ${n};\nRunnable r = () -> System.out.println(n);\nr.run();`, "n hiç değişmiyor: fiilen final.", "n never changes: it is effectively final."],
      ["", `int n = ${n};\nn++;\nRunnable r = () -> System.out.println(n);`, "n iki kez değer alıyor; lambda yakalayamaz.", "n is assigned twice, so a lambda cannot capture it."],
      ["", `int[] n = {${n}};\nRunnable r = () -> n[0]++;\nr.run();`, "Değişken değil, dizinin içi değişiyor.", "The contents of the array change, not the variable."],
      ["private static int x;\nstatic class Inner {\n  int get() { return x; }\n}", "new Inner().get();", "static alan için dış nesne gerekmez.", "A static field needs no outer object."],
    ]);
    return does(program(body, { members }), [t(tr, en)]);
  }),
  // ---- 9 exceptions
  G("exceptions", "try, catch, finally izlemek", "Tracing try, catch, finally", (r) => {
    const d = r.pick([0, 0, 2]), [fault, caught] = [r.pick(["10 / d", '"abc".charAt(d + 5)', 'Integer.parseInt("x" + d)']), r.pick(["ArithmeticException", "RuntimeException", "IndexOutOfBoundsException", "IllegalArgumentException"])], code = program(`int d = ${d};\ntry {\n  System.out.print("A ");\n  int x = ${fault};\n  System.out.print("B ");\n} catch (${caught} e) {\n  System.out.print("C ");\n} finally {\n  System.out.print("D ");\n}\nSystem.out.print("E ");`);
    const right = outcome(code), name = /(\w+Exception)/.exec(right)?.[1] ?? "ArithmeticException";
    return prints(r, code, ["A C D E", "A B D E", "A D E", "A C E", "A B C D E", `A D, ${t("sonra", "then")} ${name}`, `A, ${t("sonra", "then")} ${name}`], [t("Hata çıkan satırdan sonra try'ın kalanı atlanır.", "After the line that fails, the rest of the try block is skipped."), t("catch yalnızca kendi türünü ve alt türlerini yakalar; finally her durumda çalışır.", "A catch takes only its own type and subtypes; finally runs in any case."), t("Yakalanmazsa finally'den sonra program biter ve E yazılmaz.", "If nobody catches it, the program ends after finally and E is never printed.")]);
  }),
  G("exceptions", "Çağrılar arasında fırlatmak", "Throwing through calls", (r) => {
    const where = r.pick(["f", "main"]), n = r.pick([-1, 5]), g = 'static void g(int n) {\n  if (n < 0) throw new IllegalArgumentException("neg");\n  System.out.print("g ");\n}', f = where === "f" ? 'static void f(int n) {\n  try { g(n); } catch (IllegalArgumentException e) { System.out.print(e.getMessage() + " "); }\n  System.out.print("f ");\n}' : 'static void f(int n) {\n  g(n);\n  System.out.print("f ");\n}';
    return prints(r, program(where === "f" ? 'f(N);\nSystem.out.print("end");'.replace("N", n) : `try {\n  f(${n});\n} catch (RuntimeException e) {\n  System.out.print(e.getMessage() + " ");\n}\nSystem.out.print("end");`, { members: `${g}\n\n${f}` }), ["neg f end", "neg end", "g f end", "neg g f end", "g end", "f end", "neg"], [t("Fırlatılan nesne, onu yakalayan ilk çağrıya kadar yığından çıkar; aradaki metotların kalanı çalışmaz.", "The thrown object climbs out of the stack to the first call that catches it; the rest of the methods in between does not run.")]);
  }),
  G("exceptions", "Denetlenen durumlar", "Checked exceptions", (r) => {
    const [members, body, tr, en] = r.pick([
      ["static void f() { throw new IOException(); }", "", "IOException denetlenir: yakalayın ya da throws yazın.", "IOException is checked: catch it or declare it with throws."],
      ["static void f() throws IOException { throw new IOException(); }", "f();", "main onu ne yakalıyor ne bildiriyor.", "main neither catches nor declares it."],
      ["static void f() throws IOException { throw new IOException(); }", "try { f(); } catch (Exception e) { }", "Exception, IOException'ın üst türüdür: yakalar.", "Exception is a supertype of IOException, so it catches it."],
      ["static void f() { throw new IllegalStateException(); }", "", "RuntimeException'dan türeyenler bildirilmez.", "Subtypes of RuntimeException need no declaration."],
      ["", 'try { System.out.println("x"); } catch (IOException e) { }', "try bloğu IOException fırlatamaz; derleyici bunu bilir.", "The try block cannot throw an IOException, and the compiler knows it."],
      ["static void f() throws IOException { }", "try { f(); } catch (Exception e) { } catch (IOException e) { }", "İkinci catch'e hiç ulaşılamaz: önce özel, sonra genel.", "The second catch can never be reached: specific first, general last."],
      ["static void f() throws IOException { }", "try { f(); } catch (IOException e) { } catch (Exception e) { }", "Özelden genele: doğru sıra.", "From specific to general: the right order."],
      ["static class MyException extends Exception { }\nstatic void f() { throw new MyException(); }", "", "Exception'dan türeyen kendi türünüz de denetlenir.", "Your own type is checked too if it extends Exception."],
      ["static class MyException extends RuntimeException { }\nstatic void f() { throw new MyException(); }", "", "RuntimeException'dan türediği için denetlenmez.", "It extends RuntimeException, so it is unchecked."],
    ]);
    return does(program(body, { members, imports: "import java.io.*;" }), [t(tr, en)]);
  }),
  // ---- 10 text files
  G("text-files", "Scanner ne okur?", "What does Scanner read?", (r) => {
    const n = r.num(2, 9, 1), a = r.pick(["Ada", "Can", "Ece", "Ali"]), b = r.num(20, 60, 1), nl = "\\n", [calls, tr, en] = r.pick([
      ["s.nextInt()|s.nextLine()", "nextInt satır sonunu bırakır; nextLine kalan boş satırı okur.", "nextInt leaves the end of the line; nextLine reads the empty rest."],
      ["s.nextInt()|s.next()", "next boşlukları ve satır sonunu atlar, bir sözcük okur.", "next skips spaces and line ends and reads one word."],
      ["s.nextLine()|s.nextLine()", "Her nextLine tam bir satır alır.", "Every nextLine takes one whole line."],
      ["s.next()|s.nextLine()", "next ilk sözcükte durur; nextLine satırın kalanını (boş) alır.", "next stops after the first word; nextLine takes the rest of the line, which is empty."],
    ]), [x, y] = calls.split("|"), make = (p, q) => program(`Scanner s = new Scanner("${n}${nl}${a} ${b}${nl}");\nSystem.out.println("[" + ${p} + "] [" + ${q} + "]");`, { imports: "import java.util.*;" });
    return prints(r, make(x, y), [`[${n}] []`, `[${n}] [${a}]`, `[${n}] [${a} ${b}]`, `[${n}] [${b}]`, THROWS("InputMismatchException")], [t(tr, en)]);
  }),
  G("text-files", "split kaç parça verir?", "How many parts does split give?", (r) => {
    const w = some(r, WORDS, 4), line = r.pick([`${w[0]};${w[1]};;`, `${w[0]};;${w[1]}`, `;${w[0]};${w[1]}`, `${w[0]};${w[1]};${w[2]}`, `;;${w[0]};`, `${w[0]};;;${w[1]};${w[2]};`, `${w[0]}`]);
    return number(program(`String line = "${line}";\nSystem.out.println(line.split(";").length);`), [t("Aradaki ve baştaki boş parçalar sayılır, sondakiler atılır.", "Empty parts at the start and in the middle count; those at the end are dropped.")]);
  }),
  G("text-files", "Üzerine yazmak ve eklemek", "Overwriting and appending", (r) => {
    const [a, b, c] = [r.num(1, 4, 1), r.num(1, 4, 1), r.num(1, 3, 1)], f1 = r.pick([true, false]), f2 = r.pick([true, false]);
    return number(program(`write(${a}, false);\nwrite(${b}, ${f1});\nwrite(${c}, ${f2});\nint lines = 0;\ntry (Scanner s = new Scanner(new File("log.txt"))) {\n  while (s.hasNextLine()) { s.nextLine(); lines++; }\n}\nSystem.out.println(lines);`, { imports: "import java.io.*;\nimport java.util.*;", throws: "IOException", members: 'static void write(int n, boolean append) throws IOException {\n  try (PrintWriter out = new PrintWriter(new FileWriter("log.txt", append))) {\n    for (int i = 0; i < n; i++) out.println(i);\n  }\n}' }), [t("append = false dosyayı baştan yazar ve eskisini siler; true sonuna ekler.", "append = false starts the file afresh and loses the old text; true adds to the end."), t(`${a} → ${f1 ? a + b : b} → ${f2 ? (f1 ? a + b : b) + c : c}`, `${a} → ${f1 ? a + b : b} → ${f2 ? (f1 ? a + b : b) + c : c}`)]);
  }),
  // ---- 11 binary files
  G("binary-files", "Dosya kaç bayt?", "How many bytes?", (r) => {
    const w = r.pick(WORDS), k = [["writeInt(1000)", 4], ["writeInt(7)", 4], ["writeDouble(0.5)", 8], ["writeLong(1L)", 8], ["writeBoolean(true)", 1], ["writeChar('A')", 2], [`writeUTF("${w}")`, 2 + w.length], ["writeByte(3)", 1]], pick = some(r, k, r.num(2, 4, 1));
    return number(program(`try (DataOutputStream out = new DataOutputStream(new FileOutputStream("d.bin"))) {\n${pick.map(([c]) => `  out.${c};`).join("\n")}\n}\nSystem.out.println(new File("d.bin").length());`, { imports: "import java.io.*;", throws: "IOException" }), [t("int 4, long ve double 8, char 2, boolean ve byte 1 bayttır; writeUTF önce 2 bayt uzunluk yazar.", "int takes 4 bytes, long and double 8, char 2, boolean and byte 1; writeUTF first writes 2 bytes for the length."), `${pick.map(([, n]) => n).join(" + ")} = ${pick.reduce((s, [, n]) => s + n, 0)}`]);
  }),
  G("binary-files", "seek nereye gider?", "Where does seek go?", (r) => {
    const v = some(r, Array.from({ length: 40 }, (_, i) => i + 10), 5), i = r.num(0, 3, 1), again = r.pick([true, false]);
    return number(program(`try (RandomAccessFile f = new RandomAccessFile("n.bin", "rw")) {\n  for (int x : new int[] {${v.join(", ")}}) f.writeInt(x);\n  f.seek(${4 * i});${again ? "\n  f.readInt();" : ""}\n  System.out.println(f.readInt());\n}`, { imports: "import java.io.*;", throws: "IOException" }), [t(`Her int 4 bayt: ${4 * i} / 4 = ${i}, yani ${i + 1}. sayı.`, `Every int takes 4 bytes: ${4 * i} / 4 = ${i}, so number ${i + 1}.`), again && t("Her okuma işaretçiyi 4 bayt ilerletir.", "Every read moves the pointer 4 bytes on.")].filter(Boolean));
  }),
  G("binary-files", "Neler geri gelir?", "What comes back?", (r) => {
    const n = r.num(2, 9, 1), a = r.pick(["Ada", "Ece", "Can"]), [t1, t2, ser] = [r.pick([true, false]), r.pick([true, false]), r.num(1, 5, 1) > 1];
    return prints(r, program(`User u = new User("${a}", ${n});\ntry (ObjectOutputStream out = new ObjectOutputStream(new FileOutputStream("u.bin"))) { out.writeObject(u); }\ntry (ObjectInputStream in = new ObjectInputStream(new FileInputStream("u.bin"))) {\n  User v = (User) in.readObject();\n  System.out.println(v.name + " " + v.age + " " + (u == v));\n}`, { imports: "import java.io.*;", throws: "Exception", classes: `class User${ser ? " implements Serializable" : ""} {\n  ${t1 ? "transient " : ""}String name;\n  ${t2 ? "transient " : ""}int age;\n  User(String name, int age) { this.name = name; this.age = age; }\n}` }), [`${a} ${n} false`, `null 0 false`, `null ${n} false`, `${a} 0 false`, `${a} ${n} true`, THROWS("NotSerializableException")], [ser ? t("transient alan yazılmaz; geri gelince varsayılan değerini alır: null ya da 0.", "A transient field is not written and comes back with its default: null or 0.") : t("Sınıf Serializable değil.", "The class is not Serializable."), t("Okunan her zaman yeni bir nesnedir.", "What you read is always a new object.")]);
  }),
  // ---- 12 generics
  G("generics", "Tür denetimi", "Checking the types", (r) => {
    const [body, members, tr, en] = r.pick([
      ['List<Integer> l = new ArrayList<>();\nl.add("5");', "", "Integer listesine String konmaz: hata derlenirken yakalanır.", "No String into a list of Integer: the compiler catches it."],
      ["List<int> l = new ArrayList<>();", "", "Tür parametresi yerine ilkel tür yazılamaz; Integer kullanın.", "A primitive type cannot replace a type parameter; use Integer."],
      ["List<Integer> l = new ArrayList<>();\nl.add(5);\nint x = l.get(0);", "", "Kutulama ve kutudan çıkarma kendiliğinden olur.", "Boxing and unboxing happen by themselves."],
      ["List<Double> l = new ArrayList<>();\nl.add(5);", "", "5 bir int'tir; Integer'a kutulanır, Double'a değil.", "5 is an int; it boxes to Integer, not to Double."],
      ["", "static <T> T make() { return new T(); }", "Tür silinir; T'nin yapıcısı bilinmez.", "The type is erased; nobody knows a constructor of T."],
      ["", "static class Box<T> {\n  static T last;\n}", "static alan bütün Box'larda ortaktır, T ise her nesnede başkadır.", "A static field is shared by every Box, while T differs from object to object."],
      ["", "static <T> void show(T[] a) { for (T x : a) System.out.print(x); }", "Üreysel metodun tür parametresi dönüş türünden önce yazılır.", "The type parameter of a generic method comes before the return type."],
      ["Box<String> b = new Box<>();\nb.x = 3;", "static class Box<T> { T x; }", "Box<String> içinde x bir String'dir.", "In a Box<String>, x is a String."],
      ["Object o = new ArrayList<String>();\nif (o instanceof List<String> l) System.out.println(l);", "", "Çalışırken <String> bilgisi yoktur; List<?> sorulabilir.", "At run time <String> is gone; you may ask for List<?>."],
      ["Pair<String, Integer> p = new Pair<>(\"a\", 1);\nInteger x = p.b;", "static class Pair<A, B> {\n  A a;\n  B b;\n  Pair(A a, B b) { this.a = a; this.b = b; }\n}", "b'nin türü B = Integer; dönüşüm gerekmez.", "b has type B = Integer; no cast is needed."],
    ]);
    return does(program(body, { members, imports: "import java.util.*;" }), [t(tr, en)]);
  }),
  G("generics", "T ne olur?", "What does T become?", (r) => {
    const T = r.pick(["Integer", "String", "Double"]), v = { Integer: "7", String: '"a"', Double: "1.5" }[T], all = ["int", "Integer", "String", "Double", "Object"], ok = (x) => compiles(program(`${x} y = first(new ${T}[] {${v}});`, { members: "static <T> T first(T[] a) { return a[0]; }" })), good = all.filter(ok), bad = all.filter((x) => !ok(x)), right = r.pick(good);
    const code = program(`??? y = first(new ${T}[] {${v}});`, { members: "static <T> T first(T[] a) { return a[0]; }" });
    return bad.length >= 3 ? choose(r, t("??? yerine hangisi derlenir?", "Which type may replace ??? ?"), code, right, bad, [t(`Dizi ${T}[] olduğundan T = ${T}; değer ona ya da bir üst türüne atanır.`, `The array is a ${T}[], so T = ${T}; the value fits it or a supertype.`)]) : choose(r, t("??? yerine hangisi derlenmez?", "Which type may not replace ??? ?"), code, bad[0], good, [t(`T = ${T}. Kutudan çıkarma ve üst türe atama serbesttir.`, `T = ${T}. Unboxing and assigning to a supertype are allowed.`)]);
  }),
  // ---- 13 wildcards
  G("wildcards", "Bu listeyle ne yapılır?", "What can you do with this list?", (r) => {
    const ty = r.pick(["Number", "Integer", "?", "? extends Number", "? super Integer"]), [op, name, nameEn] = r.pick([["l.add(1);", "yazmak", "writing"], ["Number x = l.get(0);", "Number olarak okumak", "reading as a Number"], ["Object x = l.get(0);", "Object olarak okumak", "reading as an Object"], ["l.add(null);", "null eklemek", "adding null"], ["l.add(2.5);", "Double eklemek", "adding a Double"]]);
    const why = { Number: ["Bir Number listesi: her sayı girer, Number çıkar.", "A list of Number: any number goes in, a Number comes out."], Integer: ["Bir Integer listesi: yalnızca Integer girer, Number olarak da okunur.", "A list of Integer: only an Integer goes in, and it can be read as a Number."], "?": ["Bilinmeyen tür: yalnızca Object okunur, yalnızca null yazılır.", "Unknown type: only Object can be read, only null written."], "? extends Number": ["Number'ın bilinmeyen bir alt türü: okunur, ama yazılamaz (null dışında).", "Some unknown subtype of Number: you can read, but not write (except null)."], "? super Integer": ["Integer'ın bir üst türü: Integer yazılır, ama yalnızca Object okunur.", "Some supertype of Integer: an Integer can be written, but only Object read."] }[ty];
    return does(program("", { members: `static void f(List<${ty}> l) {\n  ${op}\n}`, imports: "import java.util.*;" }), [t(`İşlem: ${name}.`, `The operation: ${nameEn}.`), t(...why)]);
  }),
  G("wildcards", "Hangi liste geçer?", "Which list fits?", (r) => {
    const all = ["Integer", "Double", "Number", "Object", "String"], p = r.pick(["Number", "? extends Number", "? super Integer", "? super Number", "Object", "Integer"]), m = { members: `static void f(List<${p}> l) { }`, imports: "import java.util.*;" }, ok = (x) => compiles(program(`f(new ArrayList<${x}>());`, m)), good = all.filter(ok), bad = all.filter((x) => !ok(x)), pos = bad.length >= 3, name = (x) => `ArrayList<${x}>`;
    return choose(r, pos ? t("Bu metoda hangisi verilebilir?", "Which one can be passed to this method?") : t("Bu metoda hangisi verilemez?", "Which one cannot be passed to this method?"), program("", m), name(r.pick(pos ? good : bad)), (pos ? bad : good).map(name), [t("Joker yoksa tür tam olarak aynı olmalıdır: List<Integer>, List<Number> değildir.", "Without a wildcard the type must match exactly: a List<Integer> is no List<Number>."), t(`Uyanlar: ${good.map(name).join(", ")}`, `These fit: ${good.map(name).join(", ")}`)]);
  }),
  G("wildcards", "Sınırlı tür parametresi", "Bounded type parameters", (r) => {
    const [b, use] = r.pick([["T extends Comparable<T>", "a.compareTo(b) > 0 ? a : b"], ["T extends Number", "a.doubleValue() > b.doubleValue() ? a : b"], ["T", "a.compareTo(b) > 0 ? a : b"], ["T", "a.equals(b) ? a : b"]]), arg = r.pick(["1, 2", '"x", "y"', "2.5, 1.5", "new int[1], new int[2]"]);
    const inside = compiles(program("", { members: `static <${b}> T max(T a, T b) { return ${use}; }` }));
    return does(program(`max(${arg});`, { members: `static <${b}> T max(T a, T b) { return ${use}; }` }), [inside ? t("Metodun içi doğru: kullanılan metot sınırda (ya da Object'te) var.", "The body is fine: the bound (or Object) has the method it uses.") : t("Sınırsız T yalnızca Object'in metotlarını bilir; compareTo onda yok.", "An unbounded T knows only the methods of Object, and compareTo is not one of them."), t(`Çağrıda T, sınıra uymalı: ${b}.`, `In the call T must respect the bound: ${b}.`)]);
  }),
  // ---- 14 linked structures
  G("linked-structures", "Düğümleri yeniden bağlamak", "Relinking nodes", (r) => {
    const [a, b, c, d] = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4), [op, tr, en, bad] = r.pick([
      [`Node x = new Node(${d}, head.next);\nhead.next = x;`, "x önce kalan listeyi gösterir, sonra araya girer.", "x first points to the rest, then goes in between.", [a, d, b, c]],
      [`head = new Node(${d}, head);`, "Yeni düğüm başa geçer.", "The new node becomes the head.", [d, a, b, c]],
      ["head.next = head.next.next;", "İkinci düğüm atlanır; onu artık kimse göstermez.", "The second node is skipped; nothing points to it any more.", [a, c]],
      [`Node x = new Node(${d}, null);\nhead.next = x;`, "x'in ardında null var: listenin kalanı kaybolur.", "x is followed by null: the rest of the list is lost.", [a, d]],
      ["head = head.next;", "İlk düğüm bırakılır.", "The first node is dropped.", [b, c]],
      ["Node p = head;\nhead = head.next;\np.next = head.next;\nhead.next = p;", "İlk iki düğüm yer değiştirir.", "The first two nodes change places.", [b, a, c]],
      ["Node p = head;\nwhile (p.next != null) p = p.next;\np.next = new Node(" + d + ", null);", "p son düğüme kadar yürür; yeni düğüm sona eklenir.", "p walks to the last node; the new one goes to the end.", [a, b, c, d]],
    ]);
    return prints(r, program(`Node head = new Node(${a}, new Node(${b}, new Node(${c}, null)));\n${op}\nfor (Node p = head; p != null; p = p.next) System.out.print(p.value + " ");`, { classes: "class Node {\n  int value;\n  Node next;\n  Node(int value, Node next) { this.value = value; this.next = next; }\n}" }), [bad, [a, b, c], [a, d, b, c], [d, a, b, c], [a, c], [a, d], [b, c], [b, a, c], [a, b, c, d]].map(joined), [t(tr, en)]);
  }),
  G("linked-structures", "Ağacı dolaşmak", "Walking a tree", (r) => {
    const a = some(r, Array.from({ length: 30 }, (_, i) => i + 1), 6), k = r.pick([0, 1, 2]), V = 'System.out.print(n.value + " ");', L = "walk(n.left);", R = "walk(n.right);", make = (o) => program(`Node root = null;\nfor (int v : new int[] {${a.join(", ")}}) root = add(root, v);\nwalk(root);`, { classes: "class Node {\n  int value;\n  Node left, right;\n  Node(int value) { this.value = value; }\n}", members: `static Node add(Node n, int v) {\n  if (n == null) return new Node(v);\n  if (v < n.value) n.left = add(n.left, v); else n.right = add(n.right, v);\n  return n;\n}\n\nstatic void walk(Node n) {\n  if (n == null) return;\n  ${o.join("\n  ")}\n}` }), O = [[L, V, R], [V, L, R], [L, R, V], [R, V, L]];
    return prints(r, make(O[k]), [...O.map((o) => outcome(make(o))), joined(a), joined([...a].reverse())], [t(["inorder: sol, kök, sağ. Arama ağacında hep küçükten büyüğe.", "preorder: kök, sol, sağ.", "postorder: sol, sağ, kök. Kök en sonda."][k], ["inorder: left, root, right. In a search tree always in ascending order.", "preorder: root, left, right.", "postorder: left, right, root. The root comes last."][k])]);
  }),
  G("linked-structures", "Ağacın yüksekliği", "The height of a tree", (r) => {
    const a = some(r, Array.from({ length: 50 }, (_, i) => i + 1), r.num(5, 8, 1));
    return number(program(`Node root = null;\nfor (int v : new int[] {${a.join(", ")}}) root = add(root, v);\nSystem.out.println(height(root));`, { classes: "class Node {\n  int value;\n  Node left, right;\n  Node(int value) { this.value = value; }\n}", members: "static Node add(Node n, int v) {\n  if (n == null) return new Node(v);\n  if (v < n.value) n.left = add(n.left, v); else n.right = add(n.right, v);\n  return n;\n}\n\nstatic int height(Node n) {\n  return n == null ? 0 : 1 + Math.max(height(n.left), height(n.right));\n}" }), [t("Ağacı çizin: küçükler sola, büyükler sağa. En uzun yoldaki düğümleri sayın.", "Draw the tree: smaller to the left, larger to the right. Count the nodes on the longest path.")]);
  }),
  // ---- 15 hashing
  G("hashing", "Kova numarası", "The number of the bucket", (r) => {
    const cap = r.pick([8, 10, 16]), kind = r.pick(["int", "str", "neg"]);
    if (kind === "str") { const w = r.pick(["ab", "ba", "ca", "bb", "ac"]), [x, y] = [...w].map((c) => c.charCodeAt(0)), hc = 31 * x + y; return number(program(`System.out.println("${w}".hashCode() % ${cap});`), [t(`'a' = 97, 'b' = 98, 'c' = 99. hashCode = 31 · ${x} + ${y} = ${hc}`, `'a' = 97, 'b' = 98, 'c' = 99. hashCode = 31 · ${x} + ${y} = ${hc}`), `${hc} % ${cap} = ${hc % cap}`]); }
    const n = r.num(17, 99, 1) * (kind === "neg" ? -1 : 1);
    return number(program(`Integer key = ${n};\nSystem.out.println(Math.floorMod(key.hashCode(), ${cap}));`), [t("Integer'ın hashCode'u sayının kendisidir.", "The hashCode of an Integer is the number itself."), kind === "neg" ? t(`% burada negatif bir sayı verirdi (${n % cap}); floorMod ${cap} ekler.`, `% would give a negative number (${n % cap}); floorMod adds ${cap}.`) : `${n} = ${Math.floor(n / cap)} · ${cap} + ${n % cap}`]);
  }),
  G("hashing", "Kümede kaç öğe var?", "How many elements in the set?", (r) => {
    const v = Array.from({ length: 5 }, () => r.num(1, 4, 1)), eq = r.num(1, 4, 1) > 1, hash = eq, less = r.pick([true, false]);
    return number(program(`Set<Tag> s = new HashSet<>();\nfor (int v : new int[] {${v.join(", ")}}) s.add(new Tag(v));\nSystem.out.println(s.size());`, { imports: "import java.util.*;", classes: `class Tag {\n  private final int v;\n  Tag(int v) { this.v = v; }${eq ? "\n  @Override public boolean equals(Object o) { return o instanceof Tag t && t.v == v; }" : ""}${hash ? `\n  @Override public int hashCode() { return ${less ? "1" : "v"}; }` : ""}\n}` }), [eq ? t(`Eşit etiketler bir kez girer: {${[...new Set(v)].sort().join(", ")}}.${less ? " hashCode hep 1: yavaş ama doğru." : ""}`, `Equal tags enter once: {${[...new Set(v)].sort().join(", ")}}.${less ? " hashCode is always 1: slow but correct." : ""}`) : t("equals ezilmemiş: her new Tag ötekilerden farklıdır.", "equals is not overridden: every new Tag differs from the others.")]);
  }),
  G("hashing", "Tablo ne zaman büyür?", "When does the table grow?", (r) => {
    const cap = r.pick([4, 8, 16]), n = r.num(3, 40, 1); let c = cap; const steps = [];
    for (let k = 1; k <= n; k++) if (k > 0.75 * c) { steps.push(t(`${k}. öğede ${k} > 0,75 · ${c} = ${0.75 * c}: kapasite ${2 * c}`, `at element ${k}: ${k} > 0.75 · ${c} = ${0.75 * c}: capacity ${2 * c}`)); c *= 2; }
    return exact(t(`Bir hash tablosu ${cap} kovayla başlıyor. Öğe sayısı kapasitenin 0,75 katını aşınca kova sayısı ikiye katlanıyor. ${n} farklı anahtar eklendikten sonra kaç kova var?`, `A hash table starts with ${cap} buckets. When the number of elements exceeds 0.75 times the capacity, the buckets double. How many buckets are there after adding ${n} different keys?`), undefined, c, [...(steps.length ? steps : [t(`${n} ≤ 0,75 · ${cap}: hiç büyümez.`, `${n} ≤ 0.75 · ${cap}: it never grows.`)]), `→ ${c}`]);
  }),
  // ---- 16 collections
  G("collections", "Hangi sırayla çıkar?", "In which order do they come out?", (r) => {
    const base = some(r, [11, 22, 33, 44, 55, 66, 77, 88], 4), a = shuffle(r, [...base, base[r.num(0, 3, 1)]]), all = ["ArrayList", "LinkedHashSet", "TreeSet"], k = r.pick(all), make = (c) => program(`Collection<Integer> c = new ${c}<>(List.of(${a.join(", ")}));\nfor (int x : c) System.out.print(x + " ");`, { imports: "import java.util.*;" }), up = [...base].sort((x, y) => x - y);
    return prints(r, make(k), [...all.map((c) => outcome(make(c))), joined([...a].sort((x, y) => x - y)), joined([...up].reverse()), joined([...new Set([...a].reverse())]), joined([...a].reverse()), joined([...a].sort((x, y) => y - x))], [t({ ArrayList: "ArrayList her şeyi geliş sırasıyla tutar, tekrarları da.", LinkedHashSet: "LinkedHashSet tekrarı almaz, ilk geliş sırasını korur.", TreeSet: "TreeSet tekrarı almaz ve sıralı dolaşır." }[k], { ArrayList: "An ArrayList keeps everything in order of arrival, duplicates too.", LinkedHashSet: "A LinkedHashSet refuses duplicates and keeps the order of first arrival.", TreeSet: "A TreeSet refuses duplicates and walks in sorted order." }[k])]);
  }),
  G("collections", "Yığın, kuyruk, öncelik kuyruğu", "Stack, queue, priority queue", (r) => {
    const a = some(r, [1, 2, 3, 4, 5, 6, 7, 8, 9], 4), all = [["Deque", "ArrayDeque", "push", "pop"], ["Queue", "LinkedList", "add", "remove"], ["Queue", "PriorityQueue", "add", "remove"]], k = r.num(0, 2, 1), make = ([i, c, p, g]) => program(`${i}<Integer> q = new ${c}<>();\nq.${p}(${a[0]});\nq.${p}(${a[1]});\nq.${p}(${a[2]});\nSystem.out.print(q.${g}() + " ");\nq.${p}(${a[3]});\nwhile (!q.isEmpty()) System.out.print(q.${g}() + " ");`, { imports: "import java.util.*;" });
    return prints(r, make(all[k]), [...all.map((x) => outcome(make(x))), joined([...a].reverse()), joined([...a].sort()), joined([a[1], a[0], a[2], a[3]]), joined([a[3], a[1], a[2], a[0]])], [t(["Yığın: son giren ilk çıkar.", "Kuyruk: ilk giren ilk çıkar.", "Öncelik kuyruğu: o an içinde olanların en küçüğü çıkar."][k], ["A stack: last in, first out.", "A queue: first in, first out.", "A priority queue: the smallest of those inside at that moment comes out."][k])]);
  }),
  G("collections", "remove(int) mi, remove(Object) mi?", "remove(int) or remove(Object)?", (r) => {
    const a = shuffle(r, [0, 1, 2, 3]), x = r.num(0, 3, 1), k = r.pick([0, 1]), make = (o) => program(`List<Integer> l = new ArrayList<>(List.of(${a.join(", ")}));\nl.remove(${o ? `Integer.valueOf(${x})` : x});\nl.add(1, 9);\nSystem.out.println(l);`, { imports: "import java.util.*;" });
    const no = a.filter((_, i) => i !== x), nv = a.filter((v) => v !== x), ins = (l, i) => `[${[...l.slice(0, i), 9, ...l.slice(i)].join(", ")}]`;
    return prints(r, make(k), [ins(no, 1), ins(nv, 1), ins(no, 0), ins(nv, 0), ins(no, 3), ins(nv, 3), ins(a, 1)], [k ? t(`remove(Object): değeri ${x} olan ilk öğe silinir.`, `remove(Object): the first element equal to ${x} goes.`) : t(`remove(int): ${x}. indeksteki öğe silinir.`, `remove(int): the element at index ${x} goes.`), t("add(1, 9): 9, 1. indekse girer, ötekiler kayar.", "add(1, 9): 9 goes to index 1 and the others move on.")]);
  }),
  G("collections", "Map ile saymak", "Counting with a Map", (r) => {
    const l = some(r, ["a", "b", "c", "d"], 3), w = Array.from({ length: 6 }, () => r.pick(l)), op = r.pick(["m.merge(x, 1, Integer::sum);", "m.put(x, m.getOrDefault(x, 0) + 1);", "m.put(x, x.length());", "m.putIfAbsent(x, m.size());"]), n = (f) => `{${[...new Set(w)].sort().map((x) => `${x}=${f(x)}`).join(", ")}}`, first = [...new Set(w)], cnt = (x) => w.filter((y) => y === x).length;
    return prints(r, program(`Map<String, Integer> m = new TreeMap<>();\nfor (String x : "${w.join(" ")}".split(" ")) ${op}\nSystem.out.println(m);`, { imports: "import java.util.*;" }), [n(cnt), n(() => 1), n((x) => first.indexOf(x)), n((x) => cnt(x) - 1), n((x) => w.lastIndexOf(x)), n((x) => cnt(x) + 1), n(() => 0)], [t("put eski değerin üstüne yazar; merge onunla birleştirir; putIfAbsent varsa dokunmaz.", "put overwrites the old value; merge combines with it; putIfAbsent leaves it alone if there is one.")]);
  }),
  // ---- 17 streams
  G("streams", "Boru hattının sonucu", "The result of a pipeline", (r) => {
    const a = Array.from({ length: 6 }, () => r.num(1, 9, 1)), k = r.num(3, 6, 1), mid = some(r, [".filter(x -> x % 2 == 0)", `.filter(x -> x > ${k})`, ".map(x -> x * x)", ".distinct()", ".limit(4)", ".skip(2)", ".map(x -> x + 1)"], 2), end = r.pick([".sum()", ".sum()", ".count()", ".reduce(0, (x, y) -> x + y)", ".reduce(1, (x, y) -> x * y)"]);
    const list = (n) => outcome(program(`System.out.println(IntStream.of(${a.join(", ")})${mid.slice(0, n).join("")}.boxed().toList());`, { imports: "import java.util.stream.*;" }));
    return number(program(`System.out.println(IntStream.of(${a.join(", ")})\n    ${mid.join("\n    ")}\n    ${end});`, { imports: "import java.util.stream.*;" }), [`${mid[0]} → ${list(1)}`, `${mid[1]} → ${list(2)}`, end]);
  }),
  G("streams", "Tembel akış", "A lazy stream", (r) => {
    const a = some(r, [1, 2, 3, 4, 5, 6, 7, 8], 4), k = r.num(3, 5, 1), end = r.pick([`.anyMatch(x -> x > ${k})`, ".limit(2).forEach(x -> { })", `.filter(x -> x > ${k}).findFirst()`, "", ".forEach(x -> { })", `.allMatch(x -> x < ${k})`]);
    return prints(r, program(`List.of(${a.join(", ")}).stream()\n    .peek(x -> System.out.print(x + " "))${end && `\n    ${end}`};\nSystem.out.print("end");`, { imports: "import java.util.*;" }), [0, 1, 2, 3, 4].map((n) => joined([...a.slice(0, n), "end"])), [end ? t("Öğeler tek tek akar; uç işlem yanıtı bulunca gerisi hiç işlenmez.", "Elements flow one at a time; once the terminal operation knows the answer, the rest is never touched.") : t("Uç işlem yok: hiçbir öğe akmaz.", "There is no terminal operation: nothing flows.")]);
  }),
  G("streams", "Gruplamak ve birleştirmek", "Grouping and joining", (r) => {
    const w = some(r, WORDS, 4), [end, tr, en] = r.pick([["Collectors.groupingBy(String::length, TreeMap::new, Collectors.counting())", "Uzunluk → o uzunluktaki sözcük sayısı.", "Length → the number of words of that length."], ['Collectors.joining("+")', "Aralarına + koyarak tek metin.", "One string with + in between."], ["Collectors.groupingBy(String::length, TreeMap::new, Collectors.toList())", "Uzunluk → sözcüklerin listesi, geliş sırasıyla.", "Length → the list of words in order of arrival."], ["Collectors.partitioningBy(x -> x.length() > 4)", "İki küme: önce false, sonra true.", "Two groups: first false, then true."]]);
    const c = (e, src = "l.stream()") => program(`List<String> l = List.of(${w.map((x) => `"${x}"`).join(", ")});\nvar result = ${src}\n    .collect(${e});\nSystem.out.println(result);`, { imports: "import java.util.*;\nimport java.util.stream.*;" });
    return prints(r, c(end), ["Collectors.groupingBy(String::length, TreeMap::new, Collectors.counting())", 'Collectors.joining("+")', 'Collectors.joining("+", "+", "+")', "Collectors.groupingBy(String::length, TreeMap::new, Collectors.toList())", "Collectors.partitioningBy(x -> x.length() > 4)", "Collectors.partitioningBy(x -> x.length() > 4, Collectors.counting())"].map((e) => outcome(c(e))), [t(tr, en)]);
  }),
  // ---- 18 windows and events
  G("gui", "Izgara kaç sütun?", "How many columns?", (r) => {
    const n = r.num(4, 12, 1), rows = r.num(0, 4, 1), c = rows ? r.num(0, 4, 1) : r.num(2, 4, 1), cols = rows ? Math.ceil(n / rows) : c;
    return exact(t(`Panele ${n} düğme ekleniyor. Kaç sütun görünür?`, `The panel gets ${n} buttons. How many columns are shown?`), `JPanel p = new JPanel(new GridLayout(${rows}, ${c}));\nfor (int i = 0; i < ${n}; i++) p.add(new JButton("" + i));`, cols, [t("Satır sayısı 0 değilse sütun sayısı yok sayılır ve öğelerden hesaplanır; satır 0 ise sütun sayısı geçerlidir.", "If the number of rows is not 0, the column count is ignored and worked out from the elements; if rows is 0, the columns count."), rows ? `⌈${n} / ${rows}⌉ = ${cols}` : `→ ${cols}`]);
  }),
  G("gui", "Hangi düğmeler görünür?", "Which buttons are visible?", (r) => {
    const where = Array.from({ length: 5 }, () => r.pick([null, "CENTER", "NORTH", "SOUTH", "EAST"])), last = new Map(); where.forEach((w, i) => last.set(w ?? "CENTER", i));
    return exact(t("Pencerede kaç düğme görünür?", "How many buttons are visible in the window?"), `JFrame f = new JFrame();\n${where.map((w, i) => `f.add(new JButton("${i}")${w ? `, BorderLayout.${w}` : ""});`).join("\n")}\nf.setSize(300, 200);\nf.setVisible(true);`, last.size, [t("JFrame'in varsayılanı BorderLayout'tur; bölge yazılmazsa CENTER.", "A JFrame uses a BorderLayout; without a region it means CENTER."), t("Her bölge tek bileşen gösterir: sonradan gelen öncekini örter.", "Every region shows a single component: a later one replaces the earlier one."), `→ ${last.size}: ${[...last].map(([w, i]) => `${w} "${i}"`).join(", ")}`]);
  }),
  G("gui", "Dinleyiciler ne zaman çalışır?", "When do listeners run?", (r) => {
    const n = r.num(1, 3, 1), before = r.num(0, 2, 1), clicks = (k) => (k ? `for (int i = 0; i < ${k}; i++) b.doClick();\n` : ""), code = program(`JButton b = new JButton("ok");\n${clicks(before)}b.addActionListener(e -> System.out.print("L "));\nSystem.out.print("ready ");\n${clicks(n)}System.out.print("end");`, { imports: "import javax.swing.*;" }), L = (k) => Array.from({ length: k }, () => "L");
    return prints(r, code, [["ready", ...L(n), "end"], ["L", "ready", ...L(n), "end"], [...L(before), "ready", ...L(n), "end"], ["ready", "end", ...L(n)], ["ready", ...L(n + before), "end"], ["ready", "end"], ["ready", ...L(n + 1), "end"]].map(joined), [t("doClick() bir tıklama yapar.", "doClick() performs a click."), t("Kaydetmek çalıştırmak değildir; dinleyici yalnızca kaydedildikten sonraki tıklamalarda çalışır.", "Registering is not running; the listener runs only for clicks after it was registered.")]);
  }),
  // ---- 19 drawing
  G("drawing", "Merkezden kutuya", "From the centre to the box", (r) => {
    const [cx, cy, d] = [r.num(60, 200, 10), r.num(60, 200, 10), r.num(20, 80, 10)], f = (a) => `g.fillOval(${a.join(", ")});`;
    return choose(r, t(`Merkezi (${cx}, ${cy}), yarıçapı ${d / 2} olan daireyi hangisi çizer?`, `Which call draws the circle with centre (${cx}, ${cy}) and radius ${d / 2}?`), undefined, f([cx - d / 2, cy - d / 2, d, d]), [f([cx, cy, d / 2, d / 2]), f([cx, cy, d, d]), f([cx - d, cy - d, d, d]), f([cx - d / 2, cy - d / 2, d / 2, d / 2]), f([cx - d / 2, cy + d / 2, d, d])], [t("fillOval saran kutuyu ister: sol üst köşe, genişlik, yükseklik.", "fillOval wants the bounding box: top left corner, width, height."), t(`Köşe = merkez − yarıçap, genişlik = 2 · yarıçap.`, "Corner = centre − radius, width = 2 · radius.")]);
  }),
  G("drawing", "Top nerede?", "Where is the ball?", (r) => {
    const x = r.num(0, 30, 5), v = r.num(5, 15, 5), W = r.pick([60, 80, 100]), k = r.num(4, 9, 1);
    return number(program(`int x = ${x}, dx = ${v};\nfor (int frame = 1; frame <= ${k}; frame++) {\n  x += dx;\n  if (x < 0 || x > ${W}) dx = -dx;\n}\nSystem.out.println(x);`), [t("Önce hareket, sonra denetim: top sınırı bir adım aşar, sonra geri döner.", "First it moves, then it checks: the ball goes one step past the edge and then turns back.")], t(`Timer ${k} kez çalışınca x kaç olur?`, `What is x after ${k} ticks of the timer?`));
  }),
  G("drawing", "Ekran koordinatları", "Screen coordinates", (r) => {
    const p = some(r, Array.from({ length: 36 }, (_, i) => [10 + 30 * (i % 6), 10 + 30 * Math.floor(i / 6)]), 12), k = r.pick([0, 1, 2, 3]), key = [([, y]) => y, ([, y]) => -y, ([x]) => x, ([x]) => -x][k], seen = new Set(), four = p.filter((q) => !seen.has(key(q)) && seen.add(key(q))).slice(0, 4), s = ([x, y]) => `(${x}, ${y})`, best = four.reduce((a, b) => (key(b) < key(a) ? b : a));
    return choose(r, t(`Hangi nokta ekranda en ${["yukarıda", "aşağıda", "solda", "sağda"][k]}?`, `Which point is ${["highest", "lowest", "furthest left", "furthest right"][k]} on the screen?`), undefined, s(best), four.map(s), [t("(0, 0) sol üst köşedir; x sağa, y aşağıya doğru artar.", "(0, 0) is the top left corner; x grows to the right and y downwards.")]);
  }),
  // ---- 20 threads
  G("threads", "Olanaksız çıktı", "The impossible output", (r) => {
    const a = ["A", "B", "C"].slice(0, r.num(2, 3, 1)), b = ["1", "2"], all = orders([...a, ...b]), ok = (o) => a.every((x, i) => !i || o.indexOf(a[i - 1]) < o.indexOf(x)) && o.indexOf("1") < o.indexOf("2"), good = all.filter(ok), bad = all.filter((o) => !ok(o)), right = r.pick(bad), print = (l) => l.map((x) => `System.out.println("${x}");`).join(" ");
    return choose(r, t("Hangi çıktı olanaksızdır?", "Which output is impossible?"), program(`new Thread(() -> { ${print(a)} }).start();\nnew Thread(() -> { ${print(b)} }).start();`), joined(right), good.map(joined), [t(`Her iş parçacığı kendi sırasını korur: ${a.join(" → ")} ve 1 → 2. Araya girmek serbesttir.`, `Every thread keeps its own order: ${a.join(" → ")} and 1 → 2. Cutting in between is allowed.`)]);
  }),
  G("threads", "Kaç farklı çıktı?", "How many different outputs?", (r) => {
    const a = r.num(1, 4, 1), b = r.num(1, 3, 1), wait = r.pick([false, false, false, true]), c = (n, k) => (k ? (c(n - 1, k - 1) * n) / k : 1), list = (ch, n) => Array.from({ length: n }, (_, i) => `System.out.println("${ch}${i + 1}");`).join(" "), n = wait ? 1 : c(a + b, a);
    return exact(t("Bu program kaç farklı sırayla yazdırabilir?", "In how many different orders can this program print?"), program(`Thread x = new Thread(() -> { ${list("A", a)} });\nThread y = new Thread(() -> { ${list("B", b)} });\nx.start();${wait ? "\nx.join();" : ""}\ny.start();`, { throws: "InterruptedException" }), n, wait ? [t("join: y, x bittikten sonra başlar. Tek sıra vardır: 1.", "join: y starts only after x is over. There is a single order: 1.")] : [t(`${a + b} satırın hangileri ilk iş parçacığından? Seçmek sırayı belirler.`, `Which of the ${a + b} lines belong to the first thread? That choice fixes the order.`), `C(${a + b}, ${a}) = ${n}`]);
  }),
  G("threads", "Kim çalıştırıyor?", "Who runs it?", (r) => {
    const n = r.pick(["worker", "loader", "timer"]), seq = r.pick([["t.start();", "t.join();", "t.run();"], ["t.run();", "t.start();", "t.join();"], ["t.run();", "t.run();"], ["t.start();", "t.join();"], ["t.run();"], ["t.start();", "t.join();", "t.start();"], ["t.run();", "t.start();", "t.join();", "t.run();"]]);
    return prints(r, program(`Thread t = new Thread(() -> System.out.print(Thread.currentThread().getName() + " "), "${n}");\n${seq.join("\n")}`, { throws: "InterruptedException" }), [`main ${n}`, `${n} main`, "main main", `${n} ${n}`, "main", n, `${n}, ${t("sonra", "then")} IllegalThreadStateException`, `main ${n} main`], [t("run() sıradan bir çağrıdır: çağıran çalıştırır. start() yeni iş parçacığı açar.", "run() is an ordinary call, run by the caller. start() opens a new thread."), seq.filter((x) => x === "t.start();").length > 1 && t("Bir iş parçacığı yalnızca bir kez başlatılabilir.", "A thread can be started only once.")].filter(Boolean));
  }),
  G("threads", "Ne kadar sürer?", "How long does it take?", (r) => {
    const s = [r.num(1, 9, 1), r.num(1, 9, 1), r.num(1, 4, 1)].map((x) => x * 100), par = r.pick([true, true, false]);
    const n = par ? Math.max(s[0], s[1]) + s[2] : s[0] + s[1] + s[2];
    return exact(t("main yaklaşık kaç milisaniyede biter?", "After about how many milliseconds does main end?"), program(`${`Thread a = new Thread(() -> pause(${s[0]}));\nThread b = new Thread(() -> pause(${s[1]}));\n`}${par ? "a.start();\nb.start();\na.join();\nb.join();" : "a.start();\na.join();\nb.start();\nb.join();"}\npause(${s[2]});`, { throws: "InterruptedException", members: "static void pause(int ms) {\n  try { Thread.sleep(ms); } catch (InterruptedException e) { }\n}" }), n, par ? [t("İkisi aynı anda uyur: uzun olanı sayılır.", "Both sleep at the same time: the longer one counts."), `max(${s[0]}, ${s[1]}) + ${s[2]} = ${n}`] : [t("a bitmeden b başlamıyor: süreler toplanır.", "b does not start before a is over: the times add up."), `${s[0]} + ${s[1]} + ${s[2]} = ${n}`]);
  }),
  // ---- 21 synchronization
  G("synchronization", "x'in olası son değerleri", "The possible final values of x", (r) => {
    const x = r.num(2, 9, 1), a = r.num(2, 9, 1), b = r.num(2, 4, 1), lock = r.pick([true, false]), set = (...l) => [...new Set(l)].sort((p, q) => p - q).join(", "), one = (x + a) * b, other = x * b + a, m = lock ? "synchronized " : "";
    return choose(r, t("İki iş parçacığı bitince x hangi değerleri almış olabilir?", "Which values can x have when both threads are over?"), program("new Thread(Main::add).start();\nnew Thread(Main::times).start();", { members: `static int x = ${x};\n\nstatic ${m}void add() { x = x + ${a}; }\nstatic ${m}void times() { x = x * ${b}; }` }), lock ? set(one, other) : set(one, other, x + a, x * b), [set(one, other), set(one, other, x + a, x * b), set(one), set(x + a, x * b), set(one, other, x)], [t(`Sırayla: (${x} + ${a}) · ${b} = ${one} ya da ${x} · ${b} + ${a} = ${other}.`, `One after the other: (${x} + ${a}) · ${b} = ${one} or ${x} · ${b} + ${a} = ${other}.`), lock ? t("Aynı kilit: araya girilemez.", "The same lock: nobody can cut in.") : t(`Kilit yok: ikisi de ${x} okursa sonra yazan ötekini siler: ${x + a} ya da ${x * b}.`, `No lock: if both read ${x}, the later write wipes out the other: ${x + a} or ${x * b}.`)]);
  }),
  G("synchronization", "Kilitlenebilir mi?", "Can it deadlock?", (r) => {
    const L = some(r, ["a", "b", "c"], 3), p = some(r, L, 2), q = r.pick([p, [p[1], p[0]], [p[1], p[0]], [p[0], L.find((x) => !p.includes(x))]]), nest = r.num(1, 4, 1) > 1, body = ([x, y]) => (nest ? `synchronized (${x}) { synchronized (${y}) { work(); } }` : `synchronized (${x}) { work(); }\n  synchronized (${y}) { work(); }`), dead = nest && q[0] === p[1] && q[1] === p[0];
    return two(t("Bu iki iş parçacığı birbirini sonsuza dek bekletebilir mi?", "Can these two threads keep each other waiting forever?"), `// ${t("1. iş parçacığı", "thread 1")}\n${body(p).replaceAll("\n  ", "\n")}\n\n// ${t("2. iş parçacığı", "thread 2")}\n${body(q).replaceAll("\n  ", "\n")}`, [t("Evet", "Yes"), t("Hayır", "No")], dead, dead ? [t(`Biri ${p[0]}'yı tutup ${p[1]}'yı, öteki ${p[1]}'yı tutup ${p[0]}'yı bekleyebilir.`.replaceAll("b'yı", "b'yi").replaceAll("c'yı", "c'yi"), `One can hold ${p[0]} and wait for ${p[1]} while the other holds ${p[1]} and waits for ${p[0]}.`)] : [nest ? t("Kilitler halka oluşturacak ters sırada alınmıyor.", "The locks are not taken in opposite orders, so no circle can form.") : t("Hiçbiri bir kilidi tutarken ötekini istemiyor.", "Neither asks for one lock while holding another.")]);
  }),
  G("synchronization", "Birbirlerini bekletirler mi?", "Do they make each other wait?", (r) => {
    const K = { inst: ["synchronized void put() { … }", (o) => o], block: ["void put() { synchronized (this) { … } }", (o) => o], stat: ["static synchronized void put() { … }", () => "class"], priv: ["void put() { synchronized (new Object()) { … } }", () => null], none: ["void put() { … }", () => null] }, k1 = r.pick(["inst", "block", "stat"]), k2 = r.pick(Object.keys(K)), same = r.pick([true, true, false]), l1 = K[k1][1]("p"), l2 = K[k2][1](same ? "p" : "q"), yes = l1 !== null && l1 === l2;
    const lock = (l) => (l === null ? t("ortak bir kilit yok", "no shared lock") : l === "class" ? t("sınıfın kilidi", "the lock of the class") : t(`${l} nesnesinin kilidi`, `the lock of object ${l}`));
    return two(t("Biri put() içindeyken öteki get() içine girmek için beklemek zorunda mı?", "While one is inside put(), must the other wait to enter get()?"), `class Store {\n  ${K[k1][0]}\n  ${K[k2][0].replace("put", "get")}\n}\n\n// ${t("p ve q iki farklı Store nesnesi", "p and q are two different Store objects")}\n// ${t("1. iş parçacığı", "thread 1")}: ${k1 === "stat" ? "Store" : "p"}.put();\n// ${t("2. iş parçacığı", "thread 2")}: ${k2 === "stat" ? "Store" : same ? "p" : "q"}.get();`, [t("Evet", "Yes"), t("Hayır", "No")], yes, [`put(): ${lock(l1)}`, `get(): ${lock(l2)}`, yes ? t("Aynı kilit: bekler.", "The same lock: it waits.") : t("Aynı kilit değil: ikisi birlikte çalışır.", "Not the same lock: both run at once.")]);
  }),
];
