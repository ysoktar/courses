const T = (page, id, tr, en, m, me, d, e, on) => ({ page, id, tr, en, m: m.split("|"), me: me.split("|"), d, e, on });
export const TERMS = [
  T("arrays", "dizi", "Dizi", "Array", "dizi(?!m)", "arrays?", "x", "x"),
];
