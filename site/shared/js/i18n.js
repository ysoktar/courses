// The language of the page is <html lang="…">; the shared scripts read it from there. Node (the tests, the build) gets
// Turkish.
//   t("Çalıştır", "Run")     a string in the page's language
//   tx(item, "title")        item.title_en on English pages when it exists, else item.title
export const LANG = typeof document !== "undefined" && document.documentElement.lang === "en" ? "en" : "tr";
export const EN = LANG === "en";
export const t = (tr, en) => (EN ? en : tr);
export const tx = (obj, key, lang = LANG) => (lang === "en" && obj?.[`${key}_en`] != null ? obj[`${key}_en`] : obj?.[key]);
