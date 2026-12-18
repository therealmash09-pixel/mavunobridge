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

  // 3D depth + surface layers (visual only). Added once the page's own stylesheets are parsed so they sit last in the cascade.
  function addDepth() {
    const depth = document.createElement("link");
    depth.rel = "stylesheet";
    depth.href = "depth.css?v=2";
    document.head.appendChild(depth);
    const surfaces = document.createElement("link");
    surfaces.rel = "stylesheet";
    surfaces.href = "surfaces.css?v=1";
    document.head.appendChild(surfaces);
    const depthJs = document.createElement("script");
    depthJs.src = "depth.js?v=1";
    depthJs.defer = true;
    document.head.appendChild(depthJs);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", addDepth);
  else addDepth();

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
