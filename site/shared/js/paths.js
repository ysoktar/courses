// Where the site lives. boot.js records the root before the modules run (also under file://, where the bundled copy has
// no import.meta.url); the fallback serves modules loaded without it.
export const ROOT = globalThis.SITE_ROOT ?? new URL("../../", import.meta.url).href;
export const fromRoot = (path) => new URL(path, ROOT).href;
export const REPO = "https://github.com/ysoktar/courses";
export const ONLINE = "https://ysoktar.github.io/courses/";
/** The downloaded copy (scripts/lib/offline.mjs) holds one course and runs without a server. */
export const OFFLINE_COPY = !!globalThis.OFFLINE_COPY;
