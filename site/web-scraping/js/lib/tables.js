// The two tables of the SQL bench: books, and the price seen on each day.
const q = (s) => `'${String(s).replace(/'/g, "''")}'`;
export function SETUP(books, H, en) {
  const T = (a, b) => (en ? b : a), l = books.slice(0, 14), days = ["2025-01-12", "2025-01-13", "2025-01-14"], K = T("kitap", "book"), F = T("fiyat", "price");
  const at = (b, d) => Math.round(b.price * (d === 2 && b.id % 5 === 0 ? 0.9 : d > 0 && b.id % 4 === 0 ? 1.1 : 1) * 100) / 100;
  return [`CREATE TABLE ${K} (id INTEGER PRIMARY KEY, url TEXT NOT NULL UNIQUE, ${T("ad", "title")} TEXT NOT NULL, ${T("yazar", "author")} TEXT, ${T("yil", "year")} INTEGER)`, `CREATE TABLE ${F} (${K}_id INTEGER NOT NULL REFERENCES ${K}(id), ${T("gun", "day")} TEXT NOT NULL, ${T("tutar", "amount")} REAL NOT NULL, PRIMARY KEY (${K}_id, ${T("gun", "day")}))`,
    `INSERT INTO ${K} VALUES ${l.map((b) => `(${b.id}, ${q(`/${K}/${b.id}-${b.slug}`)}, ${q(b.title)}, ${q(b.author)}, ${b.year})`).join(", ")}`, `INSERT INTO ${F} VALUES ${l.flatMap((b) => days.map((d, i) => `(${b.id}, '${d}', ${at(b, i)})`)).join(", ")}`];
}
export const SAMPLES = (en) => (en ? [
  ["Books after 2020", "SELECT title, author, year\nFROM book\nWHERE year > 2020\nORDER BY year DESC, title"],
  ["Insert or update", "INSERT INTO price (book_id, day, amount)\nVALUES (101, '2025-01-14', 170)\nON CONFLICT(book_id, day)\nDO UPDATE SET amount = excluded.amount"],
  ["Prices of a book", "SELECT day, amount\nFROM price\nWHERE book_id = 104\nORDER BY day"],
  ["What got cheaper?", "SELECT b.title, a.amount AS before, c.amount AS now\nFROM book b\nJOIN price a ON a.book_id = b.id AND a.day = '2025-01-13'\nJOIN price c ON c.book_id = b.id AND c.day = '2025-01-14'\nWHERE c.amount < a.amount"],
  ["Average per author", "SELECT b.author, count(DISTINCT b.id) AS books,\n       round(avg(p.amount), 2) AS average\nFROM book b JOIN price p ON p.book_id = b.id\nGROUP BY b.author\nORDER BY average DESC"],
  ["Same key twice", "INSERT INTO price (book_id, day, amount)\nVALUES (101, '2025-01-14', 170)"],
] : [
  ["2020'den sonrakiler", "SELECT ad, yazar, yil\nFROM kitap\nWHERE yil > 2020\nORDER BY yil DESC, ad"],
  ["Ekle ya da güncelle", "INSERT INTO fiyat (kitap_id, gun, tutar)\nVALUES (101, '2025-01-14', 170)\nON CONFLICT(kitap_id, gun)\nDO UPDATE SET tutar = excluded.tutar"],
  ["Bir kitabın fiyatları", "SELECT gun, tutar\nFROM fiyat\nWHERE kitap_id = 104\nORDER BY gun"],
  ["Hangileri ucuzladı?", "SELECT k.ad, a.tutar AS once, b.tutar AS simdi\nFROM kitap k\nJOIN fiyat a ON a.kitap_id = k.id AND a.gun = '2025-01-13'\nJOIN fiyat b ON b.kitap_id = k.id AND b.gun = '2025-01-14'\nWHERE b.tutar < a.tutar"],
  ["Yazar başına ortalama", "SELECT k.yazar, count(DISTINCT k.id) AS kitap,\n       round(avg(f.tutar), 2) AS ortalama\nFROM kitap k JOIN fiyat f ON f.kitap_id = k.id\nGROUP BY k.yazar\nORDER BY ortalama DESC"],
  ["Aynı anahtar iki kez", "INSERT INTO fiyat (kitap_id, gun, tutar)\nVALUES (101, '2025-01-14', 170)"],
]);
