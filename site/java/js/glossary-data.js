// The terms of the course: id, names (tr, en), definitions (d Turkish, e English), beginnings of the words that count as the
// term in running text (m Turkish, me English) and the page that teaches it.
const T = (page, id, tr, en, m, me, d, e, on) => ({ page, id, tr, en, m: m.split("|"), me: me.split("|"), d, e, on });

export const TERMS = [
  T("recursion", "ozyineleme", "Özyineleme", "Recursion", "özyinele", "recursion|recursive", "Bir metodun kendisini daha küçük bir girdiyle çağırması.", "A method calling itself on a smaller input."),
];
