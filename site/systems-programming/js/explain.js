// What the messages of gcc and the findings of the machine mean: [pattern, Turkish, English].
import { t } from "../../shared/js/i18n.js";

const GCC = [
  [/^expected ‘;’/, "Bir önceki deyimin sonunda noktalı virgül yok. Derleyici eksikliği ancak sonraki simgeye geldiğinde fark eder.", "The statement before has no semicolon at its end. The compiler notices only when it reaches the next token."],
  [/undeclared/, "Bu ad daha önce bildirilmedi: yazım hatası, eksik değişken tanımı ya da eksik bir #include olabilir.", "This name was not declared before: a typing mistake, a missing variable or a missing #include."],
  [/implicit declaration/, "Fonksiyon, prototipi görülmeden çağrıldı. Prototipi ya da doğru başlık dosyasını ekleyin.", "The function was called before its prototype was seen. Add the prototype or the right header."],
  [/unused variable|set but not used/, "Değişken tanımlandı ama değeri hiç kullanılmadı.", "The variable was defined but its value is never used."],
  [/makes pointer from integer|makes integer from pointer|incompatible pointer/, "Bir adresle başka bir tür karıştı. Eksik ya da fazla bir & veya * arayın.", "An address was mixed up with another type. Look for a missing or extra & or *."],
  [/^format ‘.*expects argument/, "Biçim ile verilen değerin türü uyuşmuyor. scanf'te & unutulmuş olabilir; %d int, %f double, %s char * ister.", "The conversion does not fit the type of the value. In scanf an & may be missing; %d wants an int, %f a double, %s a char *."],
  [/^format ‘.*matching|too many arguments for format/, "Biçim metnindeki % sayısı ile verilen değerlerin sayısı farklı.", "The number of % in the format and the number of values differ."],
  [/assignment used as truth value/, "Koşulda = var. Karşılaştırmak istiyorsanız == yazın; atama bilerek yapıldıysa fazladan bir ayraç içine alın.", "There is a = in the condition. Write == to compare; put an extra pair of parentheses around it when the assignment is meant."],
  [/lvalue required/, "Sol tarafta bellekte yeri olan bir şey (değişken, *p, a[i]) olmalı.", "The left side has to be something with a place in memory (a variable, *p, a[i])."],
  [/array type$/, "Dizi adına atama yapılamaz. Eleman eleman ya da strcpy/memcpy ile kopyalayın.", "An array name cannot be assigned to. Copy element by element or with strcpy/memcpy."],
  [/address of local variable/, "Yerel değişken fonksiyon bitince yok olur; adresi artık geçersizdir.", "The local variable is gone when the function ends; its address is no longer valid."],
  [/too (few|many) arguments to function/, "Çağrıdaki argüman sayısı prototiptekiyle aynı değil.", "The number of arguments differs from the prototype."],
  [/conflicting types/, "Aynı ad iki farklı biçimde bildirilmiş. Prototip ile tanımı karşılaştırın.", "The same name is declared in two ways. Compare the prototype with the definition."],
  [/redefinition|redeclaration/, "Aynı ad aynı kapsamda ikinci kez tanımlandı.", "The same name is defined twice in one scope."],
  [/is a pointer; did you mean/, "Yapının kendisi değil, ona bir işaretçi var: üyeye -> ile ulaşın.", "This is a pointer to a structure, not a structure: reach the member with ->."],
  [/no member named|request for member/, "Yapıda böyle bir üye yok ya da nokta bir yapıya uygulanmıyor.", "There is no such member, or the dot is not applied to a structure."],
  [/read-only/, "const bir şey değiştirilmek isteniyor.", "Something const is being changed."],
  [/discards ‘const’/, "const veri, onu değiştirebilecek bir işaretçiye verildi.", "Constant data is given to a pointer that could change it."],
  [/invalid type argument/, "* ya da -> yalnız işaretçilere uygulanır.", "* and -> only work on pointers."],
  [/uninitialized/, "Değişkenin değeri okunmadan önce verilmemiş: içinde ne olduğu belli değil.", "The variable is read before it got a value: what is in it is anybody's guess."],
  [/reaches end of non-void|no value, in function/, "Fonksiyon bir değer döndüreceğini söylüyor ama bazı yollarda return yok.", "The function promises a value, but some way through it has no return."],
  [/No such file or directory/, "#include edilen dosya bulunamadı.", "The included file was not found."],
  [/overflow in conversion|too large for its type/, "Değer bu türe sığmıyor; en alttaki bitleri kalır.", "The value does not fit the type; only its lowest bits stay."],
  [/different signedness/, "İşaretli ile işaretsiz karşılaştırılıyor: negatif sayı önce çok büyük bir sayıya döner.", "Signed is compared with unsigned: a negative number first becomes a huge one."],
  [/undefined reference to `main'/, "Programda main yok.", "The program has no main."],
  [/undefined reference/, "Prototip var ama fonksiyonun gövdesi derlenen dosyaların hiçbirinde yok. Eksik .c dosyasını ya da kütüphaneyi (-lm gibi) ekleyin.", "There is a prototype, but none of the compiled files has the body. Add the missing .c file or library (like -lm)."],
  [/multiple definition/, "Aynı ad iki dosyada tanımlanmış. Başlığa yalnız bildirim (extern, prototip) koyun.", "Two files define the same name. Put only declarations (extern, prototypes) into the header."],
  [/^expected /, "Yazım kuralı bozuldu. Bu satıra ve bir öncekine bakın: eksik ayraç, noktalı virgül ya da fazladan bir simge.", "The grammar is broken here. Look at this line and the one before: a missing bracket or semicolon, or an extra token."],
  [/missing terminating/, "Tırnak kapanmamış.", "The quote is not closed."],
  [/stray ‘/, "Bu karakter C'de yok. Belgeden kopyalanan eğik tırnaklar (“ ”) sık görülen nedendir.", "This character does not exist in C. Curly quotes (“ ”) copied from a document are a common cause."],
];
/** One sentence on a message of the compiler, or null. */
export const gcc = (text) => { const x = GCC.find(([re]) => re.test(text)); return x ? t(x[1], x[2]) : null; };

const q = (n) => (n.name ? `‘${n.name}’ ` : "");
const FOUND = {
  uninit: (n) => [`${q(n)}değeri verilmeden okundu. İçinde önceden kalan ne varsa o çıkar.`, `${q(n)}is read before it was given a value. Whatever was left there comes out.`],
  readfreed: () => ["free ile geri verilen bellek okundu (sarkan işaretçi).", "Memory that was given back with free is read (a dangling pointer)."],
  writefreed: () => ["free ile geri verilen belleğe yazıldı (sarkan işaretçi).", "Memory that was given back with free is written (a dangling pointer)."],
  readoutside: (n) => [`malloc ile alınan ${n.size ?? "?"} baytlık bloğun dışı okundu.`, `Reading outside the block of ${n.size ?? "?"} bytes from malloc.`],
  writeoutside: (n) => [`malloc ile alınan ${n.size ?? "?"} baytlık bloğun dışına yazıldı. Başkasının verisini bozar.`, `Writing outside the block of ${n.size ?? "?"} bytes from malloc. It destroys what is there.`],
  overrun: (n) => [`${q(n)}dizisinin sınırı aşıldı.`, `${q(n)}: the end of the array was passed.`],
  double: () => ["Aynı blok ikinci kez free edildi.", "The same block is given to free a second time."],
  badfree: () => ["free'ye malloc'tan gelmeyen bir adres verildi.", "free got an address that did not come from malloc."],
  null: () => ["NULL işaretçinin gösterdiği yere gidildi. Adres 0'da program için bellek yoktur: Segmentation fault.", "The program followed a NULL pointer. There is no memory for it at address 0: segmentation fault."],
  nullfile: () => ["NULL bir FILE * kullanıldı: fopen başarısız oldu ve denetlenmedi.", "A NULL FILE * was used: fopen failed and nobody checked."],
  badfile: () => ["Kapatılmış ya da hiç açılmamış bir dosya kullanıldı.", "A file was used that is closed or was never opened."],
  closedfile: () => ["Kapatılmış bir dosya kullanıldı.", "A closed file was used."],
  readonly: () => ["Değiştirilemeyen belleğe yazıldı. \"…\" biçimindeki metin sabitleri böyledir; değiştirmek için char s[] = \"…\" yazın.", "Read-only memory was written. String literals \"…\" are like that; write char s[] = \"…\" to change it."],
  segv: () => ["Programa ait olmayan bir adrese gidildi: Segmentation fault.", "The program went to an address that is not its own: segmentation fault."],
  div0: () => ["Tam sayı sıfıra bölündü.", "An integer was divided by zero."],
  stack: () => ["Yığın taştı: durmayan bir özyineleme ya da çok büyük bir yerel dizi.", "The stack overflowed: a recursion that does not stop or a huge local array."],
  novalue: () => ["Değer döndürmesi gereken fonksiyon return görmeden bitti ve sonucu kullanıldı.", "A function that should return a value ended without return, and its result was used."],
  badcall: () => ["Fonksiyon olmayan bir adres çağrıldı.", "An address that is not a function was called."],
  argvend: () => ["exec'e verilen liste NULL ile bitmiyor.", "The list given to exec does not end with NULL."],
  memory: () => ["Program izin verilenden çok bellek istedi.", "The program asked for more memory than allowed."],
};
export const found = (n) => (FOUND[n.kind] ? t(...FOUND[n.kind](n)) : null);
export const SIGNALS = { 2: "Interrupt", 6: "Aborted (core dumped)", 8: "Floating point exception (core dumped)", 9: "Killed", 10: "User defined signal 1", 11: "Segmentation fault (core dumped)", 12: "User defined signal 2", 13: "Broken pipe", 14: "Alarm clock", 15: "Terminated" };
