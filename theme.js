(() => {
  "use strict";
  const KEY = "mavunobridge_theme_v1";
  const root = document.documentElement;
  const mq = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;

  function saved() {
    try {
      const v = localStorage.getItem(KEY);
      return v === "dark" || v === "system" ? v : "light";
    } catch (_) { return "light"; }
  }
  function resolve(choice) {
    return choice === "system" ? (mq && mq.matches ? "dark" : "light") : choice;
  }
  function apply(choice) {
    const mode = resolve(choice);
    root.setAttribute("data-theme", mode);
    const scheme = document.querySelector('meta[name="color-scheme"]');
    if (scheme) scheme.setAttribute("content", mode);
    const bar = document.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute("content", mode === "dark" ? "#0e1510" : "#244b30");
  }

  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = "theme.css?v=1";
  document.head.appendChild(link);
  // Easy mode (bigger text and buttons): switch it on before the page paints so nothing jumps
  try { if (localStorage.getItem("mavunobridge_easy_v1") === "1") root.classList.add("mb-easy"); } catch (_) { /* storage blocked */ }
  const easyCss = document.createElement("link");
  easyCss.rel = "stylesheet";
  easyCss.href = "easy-mode.css?v=1";
  document.head.appendChild(easyCss);
  // Click guard (stops accidental double clicks, asks before sign out / decline)
  (function () {
    function load() { ["i18n.js?v=1", "click-guard.js?v=1", "strip.js?v=1", "easy-mode.js?v=1", "voice-input.js?v=1"].forEach(src => { const g = document.createElement("script"); g.src = src; g.defer = true; document.head.appendChild(g); }); }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", load); else load();
  })();

  apply(saved());
  document.addEventListener("DOMContentLoaded", () => apply(saved()));
  if (mq && mq.addEventListener) mq.addEventListener("change", () => { if (saved() === "system") apply("system"); });

  window.MBTheme = {
    get: saved,
    set(choice) {
      const v = choice === "dark" || choice === "system" ? choice : "light";
      try { localStorage.setItem(KEY, v); } catch (_) { /* storage blocked */ }
      apply(v);
    }
  };
})();
document.addEventListener("DOMContentLoaded", () => document.head.append(Object.assign(document.createElement("script"), { src: "ui-fixes.js?v=1" })), { once: true });
