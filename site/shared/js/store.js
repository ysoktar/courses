// Small per-reader values kept in this browser. Never throws: private windows and full storage just forget.
const read = (area, k) => { try { return area().getItem(k); } catch { return null; } };
const write = (area, k, v) => { try { if (v == null) area().removeItem(k); else area().setItem(k, v); } catch { /* storage unavailable */ } };
const parse = (s, d) => { if (s == null) return d; try { return JSON.parse(s); } catch { return d; } };
const local = () => localStorage, session = () => sessionStorage;

/** JSON values in localStorage. */
export const store = {
  get: (k, d) => parse(read(local, k), d),
  set: (k, v) => write(local, k, v == null ? null : JSON.stringify(v)),
};
/** Plain strings in localStorage; writing null removes the key. */
export const raw = { get: (k) => read(local, k), set: (k, v) => write(local, k, v) };
/** A JSON value handed to the next page of this tab; reading it removes it. */
export const handoff = {
  put: (k, v) => write(session, k, JSON.stringify(v)),
  take: (k) => { const v = parse(read(session, k), null); write(session, k, null); return v; },
};
