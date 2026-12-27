// Service worker of the whole platform: makes it installable and usable offline.
// The build fills VERSION and FILES (hub and shared files under "", then one list per course). In the source tree the
// lists are empty and pages are saved as they are visited. The MySQL engine of the database course is not here: that
// course keeps it in its own cache (js/lib/db.js), and the downloadable zips are for computers.
const VERSION = "dev";
const FILES = {};
const PREFIX = "courses-", CACHE = PREFIX + VERSION;
const NET_WAIT = 3500; // ms a page may wait for the network before the saved copy is shown (slow or flaky mobile data)
const SAVED = new URL("__saved", self.location).href; // the courses this device keeps offline, as a cached JSON list

const urlOf = (f) => new URL(f, self.location).href;
async function broadcast(msg) { for (const c of await self.clients.matchAll({ includeUncontrolled: true })) c.postMessage(msg); }
const savedCourses = async (cache) => (await (await cache.match(SAVED))?.json()) ?? [];

async function missing(cache, course) {
  const have = new Set((await cache.keys()).map((r) => r.url));
  return (FILES[course] ?? []).filter((f) => !have.has(urlOf(f)));
}

// Download one by one (not cache.addAll, which throws everything away when one request fails on a shaky connection); a
// second pass retries what failed.
async function fill(cache, course) {
  const total = (FILES[course] ?? []).length, todo = await missing(cache, course);
  for (let pass = 0; pass < 2 && todo.length; pass++) {
    for (const f of [...todo]) {
      try {
        const res = await fetch(f, { cache: "reload" });
        if (!res.ok) continue;
        await cache.put(f, res);
        todo.splice(todo.indexOf(f), 1);
        if (todo.length % 8 === 0) await broadcast({ type: "progress", course, done: total - todo.length, total });
      } catch { /* offline or dropped: retried in the next pass or on the next visit */ }
    }
  }
  return { done: total - todo.length, total };
}

const filling = new Map();
/** Save a course; two pages asking at once share one download. */
function keep(cache, course) {
  if (!filling.has(course)) filling.set(course, (async () => {
    const list = await savedCourses(cache);
    if (!list.includes(course)) await cache.put(SAVED, new Response(JSON.stringify([...list, course])));
    return fill(cache, course);
  })().finally(() => filling.delete(course)));
  return filling.get(course);
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE), courses = new Set();
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) for (const c of await savedCourses(await caches.open(k))) courses.add(c);
    // Take over only with a complete copy of what this device already had, so an update never breaks offline use.
    for (const c of ["", ...courses]) {
      const r = c ? await keep(cache, c) : await fill(cache, "");
      if (r.done < r.total) throw new Error(`offline copy incomplete: ${c || "platform"} ${r.done}/${r.total}`);
    }
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith(PREFIX) && k !== CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});

// Pages ask how much of their course is saved, or ask to save it.
self.addEventListener("message", (event) => {
  const { type, course } = event.data ?? {};
  if ((type !== "status" && type !== "fill") || !course) return;
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE), total = (FILES[course] ?? []).length;
    if (!total) return;
    const r = type === "fill" ? await keep(cache, course) : { done: total - (await missing(cache, course)).length, total };
    await broadcast({ type: "status", course, ...r });
  })());
});

/** The saved copy of a page: the address without its query, then a folder's index.html. */
async function savedPage(cache, req) {
  const url = new URL(req.url);
  url.hash = url.search = "";
  return (await cache.match(url.href)) || (await cache.match(url.href.replace(/\/?$/, "/index.html")));
}

self.addEventListener("fetch", (event) => {
  const req = event.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return; // e.g. the local code runner
  if (/\.(wasm|zip)$|\/vendor\/mysql\//.test(url.pathname)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    if (req.mode === "navigate") {
      // Pages: the network when it answers quickly (fresh content), otherwise the saved copy.
      const net = fetch(req).then((res) => {
        if (res.ok && !res.redirected) cache.put(req.url.replace(/[?#].*$/, ""), res.clone());
        return res;
      });
      const saved = await savedPage(cache, req);
      // An unknown address: the network's answer, its 404 page included; offline, the hub.
      if (!saved) return net.catch(async () => (await cache.match(urlOf("index.html"))) || Response.error());
      try {
        const res = await Promise.race([net, new Promise((ok) => setTimeout(ok, NET_WAIT))]);
        if (res && (res.ok || res.status === 404)) return res;
      } catch { /* offline */ }
      event.waitUntil(net.catch(() => null)); // let a slow download still refresh the saved copy
      return saved;
    }
    // Everything else: the saved copy first; versioned files never change under the same address.
    const hit = (await cache.match(req)) || (VERSION !== "dev" && !url.search.startsWith("?v=") ? await cache.match(req, { ignoreSearch: true }) : undefined);
    if (hit && VERSION !== "dev") return hit;
    try {
      const res = await fetch(req);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch (e) {
      const any = hit || (await cache.match(req, { ignoreSearch: true }));
      if (any) return any;
      throw e;
    }
  })());
});
