// What the reader has done in each course, for the hub page. The courses keep their own records; this file only knows
// where they are. The one shared record is the last page read, written by the chrome on every course page.
import { store, raw } from "./store.js";

const LAST = "courses:last"; // { [course]: { page, title, hash, head, lang, at } }

/** @param {{page: string, title: string, hash: string, head: string, lang: string}} place  hash and head: the section being read */
export function rememberPlace(course, place) {
  store.set(LAST, { ...store.get(LAST, {}), [course]: { ...place, at: Date.now() } });
}
export const lastPlace = (course) => { const p = store.get(LAST, null)?.[course]; return typeof p?.page === "string" ? p : null; };

/** "#section" of a remembered place; section addresses differ between languages, so none for a place read in the other one. */
export const placeHash = (place, lang = document.documentElement.lang) => (place.hash && place.lang === lang ? `#${place.hash}` : "");

/** Pages ticked with studied.js. */
const ticks = (prefix) => { try { return Object.keys(localStorage).filter((k) => k.startsWith(prefix) && raw.get(k) === "true").length; } catch { return 0; } };
const DONE = {
  "graph-theory": () => Object.values(store.get("gth-progress", {}) || {}).filter((r) => r?.n > 0 && r.d?.length >= r.n).length,
  "machine-learning": () => ticks("ml-studied:"),
  chemistry: () => ticks("chem-studied:"),
  combinatorics: () => ticks("comb-studied:"),
  java: () => ticks("java-studied:"),
  spanish: () => (store.get("hola_completed", []) || []).length,
};
/** How many pages (lessons, in Spanish) are marked as finished; null when the course does not record it. */
export const doneCount = (course) => DONE[course]?.() ?? null;
