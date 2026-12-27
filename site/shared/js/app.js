// Installing the site and using it offline. One service worker (sw.js at the site root) serves all courses. Opening a
// course saves that course for offline use; the "install" boxes of the pages show how far it is.
//   #install-app     button, shown when the browser offers installation
//   #offline-status  text
//   #offline-fill    button, shown when files are missing
import { t } from "./i18n.js";
import { fromRoot, OFFLINE_COPY } from "./paths.js";

const el = (id) => document.getElementById(id);
const say = (text) => { if (el("offline-status")) el("offline-status").textContent = text; };

function installButton() {
  let offer = null;
  addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); offer = e; if (el("install-app")) el("install-app").hidden = false; });
  addEventListener("appinstalled", () => { if (el("install-app")) el("install-app").hidden = true; });
  document.addEventListener("click", async (e) => {
    const button = e.target.closest("#install-app");
    if (!button || !offer) return;
    offer.prompt();
    await offer.userChoice.catch(() => null);
    offer = null;
    button.hidden = true;
  });
}

/** @param {string | null} course  the course to keep offline; null on the hub page, which only registers the worker */
export async function startApp(course) {
  if (OFFLINE_COPY) { say(t("✓ Bu kopya dosyadan açıldı: internetsiz çalışır.", "✓ This copy was opened from files: it works without internet.")); return; }
  installButton();
  if (!("serviceWorker" in navigator) || !(location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) return;
  const sw = navigator.serviceWorker, fill = el("offline-fill");
  sw.addEventListener("message", ({ data: d }) => {
    if (d?.course !== course) return;
    if (d.type === "progress") { say(t(`Çevrimdışı kullanım için indiriliyor: ${d.done}/${d.total} dosya…`, `Downloading for offline use: ${d.done}/${d.total} files…`)); return; }
    if (d.type !== "status") return;
    const ok = d.done >= d.total;
    if (fill) { fill.hidden = ok; fill.disabled = false; }
    say(ok ? t(`✓ Bu dersin tamamı bu cihazda (${d.total} dosya): internetsiz çalışır.`, `✓ This whole course is on this device (${d.total} files): it works without internet.`)
      : t(`⚠ ${d.done}/${d.total} dosya kaydedildi. İnternet varken eksikleri indirin.`, `⚠ ${d.done}/${d.total} files saved. Download the missing ones while online.`));
  });
  try {
    await sw.register(fromRoot("sw.js"), { scope: fromRoot("") });
    const { active } = await sw.ready;
    if (!course) return;
    navigator.storage?.persist?.().catch(() => null); // ask the browser not to evict the offline copy when space runs low
    const ask = (type) => active.postMessage({ type, course });
    fill?.addEventListener("click", () => { fill.disabled = true; ask("fill"); });
    ask(navigator.connection?.saveData ? "status" : "fill");
  } catch {
    say(t("Çevrimdışı kopya bu tarayıcıda kullanılamıyor (gizli pencere olabilir).", "The offline copy is not available in this browser (perhaps a private window)."));
  }
}
