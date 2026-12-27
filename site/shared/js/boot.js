// Classic script in the <head> of every page, before the first paint: the stored light/dark choice (so the page never
// flashes) and the address of the site root, which the modules need even in the downloaded copy opened from file://.
// data-lang="runtime" marks a course whose pages switch language in place (?lang=tr or the stored choice).
(function () {
  var script = document.currentScript, root = document.documentElement;
  window.SITE_ROOT = script.src.replace(/shared\/js\/boot\.js.*$/, "");
  window.SITE_VERSION = (/\?.*$/.exec(script.src) || [""])[0]; // "?v=…" in the built site
  function stored(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  var theme = stored("theme") || (stored("hola_theme") || "").replace(/"/g, ""); // the Spanish site used to keep its own
  if (theme === "light" || theme === "dark") root.setAttribute("data-theme", theme);
  if (script.dataset.lang === "runtime") {
    var asked = /[?&]lang=(tr|en)\b/.exec(location.search);
    root.lang = asked ? asked[1] : stored("lang") === "tr" ? "tr" : "en";
  }
})();
