// Light, dark or the system's choice, shared by all courses (localStorage "theme"; boot.js applies it before paint).
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { raw } from "./store.js";
import { ICONS } from "./icons.js";

const ORDER = ["auto", "light", "dark"];
const NAMES = { auto: ["Otomatik", "Auto"], light: ["Açık", "Light"], dark: ["Koyu", "Dark"] };
const listeners = new Set();

export const getTheme = () => (ORDER.includes(raw.get("theme")) ? raw.get("theme") : "auto");
export const isDark = () => {
  const set = document.documentElement.dataset.theme;
  return set ? set === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
};
/** Show a theme without storing it (printing uses the light one). */
export function showTheme(theme) {
  if (theme === "auto") delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = theme;
}
export function setTheme(theme) {
  raw.set("theme", theme === "auto" ? null : theme);
  showTheme(theme);
  for (const fn of listeners) fn(theme);
}
/** fn runs whenever the reader changes the theme, or the system does while the choice is "auto". */
export function onThemeChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
if (typeof matchMedia === "function") matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => { if (getTheme() === "auto") for (const fn of listeners) fn("auto"); });
// another tab changed it
if (typeof addEventListener === "function") addEventListener("storage", (e) => { if (e.key === "theme") { showTheme(getTheme()); for (const fn of listeners) fn(getTheme()); } });

/** The header button: auto → light → dark. Several may exist; all show the same state. */
export function themeButton(attrs = {}) {
  const b = h("button", { type: "button", ...attrs, class: `icon-btn theme-btn ${attrs.class || ""}`.trim() });
  const paint = () => {
    const now = getTheme(), name = t(...NAMES[now]), label = `${t("Tema", "Theme")}: ${name}`;
    b.innerHTML = `${ICONS[`theme-${now}`]}<span class="label">${name}</span>`;
    b.setAttribute("aria-label", label);
    b.title = `${label} ${t("(değiştirmek için tıklayın)", "(click to change)")}`;
  };
  b.addEventListener("click", () => setTheme(ORDER[(ORDER.indexOf(getTheme()) + 1) % ORDER.length]));
  onThemeChange(paint);
  paint();
  return b;
}
