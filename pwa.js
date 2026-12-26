/* pwa.js — lets people install MavunoBridge like an app (free, no app store). */
(function () {
  "use strict";

  const DISMISS_KEY = "mavunobridge_install_dismissed_at";
  const DISMISS_DAYS = 1; // "Not now" hides it for a day; the footer "Install app" link brings it back any time

  const standalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;

  // Register the service worker (needs https, which GitHub Pages gives us).
  if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("sw.js").catch(err => console.warn("MavunoBridge: service worker failed", err));
    });
  }

  if (standalone) {
    document.querySelectorAll("[data-mb-install]").forEach(el => { el.hidden = true; });
    return; // already installed
  }

  function recentlyDismissed() {
    try {
      const at = Number(localStorage.getItem(DISMISS_KEY) || 0);
      return at && Date.now() - at < DISMISS_DAYS * 86400000;
    } catch (e) { return false; }
  }
  function remember() { try { localStorage.setItem(DISMISS_KEY, String(Date.now())); } catch (e) {} }

  let deferred = null;
  let bar = null;

  const css = document.createElement("style");
  css.textContent = `
    .mb-install{position:fixed;left:12px;bottom:12px;z-index:9998;width:min(380px,calc(100% - 96px));
      display:flex;gap:12px;align-items:center;padding:12px 14px;border-radius:16px;background:#fff;
      border:1px solid #cfe0cb;box-shadow:0 10px 30px rgba(23,52,33,.22);font:14px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#173421}
    .mb-install img{width:44px;height:44px;border-radius:10px;flex:0 0 auto}
    .mb-install-text{flex:1;min-width:0}
    .mb-install-text strong{display:block;font-size:14px}
    .mb-install-text span{font-size:12px;color:#4a5d4d}
    .mb-install-actions{display:flex;flex-direction:column;gap:6px;flex:0 0 auto}
    .mb-install button{font:inherit;font-size:13px;font-weight:700;border-radius:999px;cursor:pointer;padding:7px 14px}
    .mb-install .mb-yes{background:#21432d;color:#fff;border:0}
    .mb-install .mb-no{background:transparent;color:#4a5d4d;border:0;font-weight:600;padding:2px 8px}
    @media (max-width:599px){
      .mb-install{left:max(10px,env(safe-area-inset-left));right:max(10px,env(safe-area-inset-right));bottom:calc(10px + env(safe-area-inset-bottom));width:auto;gap:10px;padding:8px 10px}
      .mb-install img{width:32px;height:32px}
      .mb-install-text span{display:none}
      .mb-install-actions{flex-direction:row;align-items:center;gap:4px}
      .mb-install button{min-height:40px}
      .mb-install .mb-no{width:40px;padding:0;font-size:0}
      .mb-install .mb-no::after{content:"\\00d7";font-size:24px;line-height:1}
    }
    @media (max-width:339px){.mb-install img{display:none}}
    /* while the prompt is open: lift the assistant button and leave room at the end of the page */
    html.mb-install-open .ma-fab{bottom:calc(var(--mb-install-h) + 20px + env(safe-area-inset-bottom))}
    html.mb-install-open body{padding-bottom:calc(var(--mb-install-h) + 20px)}`;
  document.head.appendChild(css);

  const root = document.documentElement;
  function measure() { if (bar) root.style.setProperty("--mb-install-h", bar.offsetHeight + "px"); }
  window.addEventListener("resize", measure);
  function hide() { if (bar) { bar.remove(); bar = null; root.classList.remove("mb-install-open"); } }

  function show(text, buttonLabel, onYes, force) {
    if (bar || (!force && recentlyDismissed())) return;
    // Never sit on top of the cookie question: wait until the visitor has answered it.
    if (!force && document.getElementById("mbConsent")) { setTimeout(() => show(text, buttonLabel, onYes, force), 2500); return; }
    bar = document.createElement("div");
    bar.className = "mb-install";
    bar.setAttribute("role", "dialog");
    bar.setAttribute("aria-label", "Install MavunoBridge");
    bar.innerHTML =
      '<img src="images/icon-192.png" alt="">' +
      '<div class="mb-install-text"><strong>Install MavunoBridge</strong><span></span></div>' +
      '<div class="mb-install-actions"><button type="button" class="mb-yes"></button>' +
      '<button type="button" class="mb-no">Not now</button></div>';
    bar.querySelector("span").textContent = text;
    bar.querySelector(".mb-yes").textContent = buttonLabel;
    bar.querySelector(".mb-yes").addEventListener("click", onYes);
    bar.querySelector(".mb-no").addEventListener("click", () => { remember(); hide(); });
    bar.querySelector(".mb-no").setAttribute("aria-label", "Not now");
    // The one-line phone layout hides the sentence, so keep the iPhone steps visible.
    if (!deferred) bar.querySelector("span").style.display = "block";
    document.body.appendChild(bar);
    measure();
    root.classList.add("mb-install-open");
  }

  // Android / Chrome / Edge: the browser tells us the app can be installed.
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    deferred = event;
    setTimeout(() => {
      show("Add it to your home screen. Opens like an app and loads faster.", "Install", async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (e) {}
        deferred = null;
        hide();
      });
    }, 4000);
  });

  window.addEventListener("appinstalled", () => { hide(); remember(); });

  // iPhone / iPad (Safari has no install prompt, so show the steps).
  const ua = navigator.userAgent || "";
  const isIos = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
  if (isIos && isSafari) {
    setTimeout(() => {
      show("Tap the Share button, then “Add to Home Screen”.", "Got it", () => { remember(); hide(); });
    }, 5000);
  }

  function openInstall() {
    if (deferred) {
      show("Add it to your home screen. Opens like an app and loads faster.", "Install", async () => {
        if (!deferred) return;
        deferred.prompt();
        try { await deferred.userChoice; } catch (e) {}
        deferred = null;
        hide();
      }, true);
    } else if (isIos && isSafari) {
      show("Tap the Share button, then “Add to Home Screen”.", "Got it", () => { remember(); hide(); }, true);
    } else {
      show("Open your browser menu (the three dots) and choose “Install app” or “Add to Home screen”.", "Got it", () => { hide(); }, true);
    }
  }

  // Any "Install app" link or button can use this.
  window.MBInstall = {
    prompt() { return deferred ? deferred.prompt() : null; },
    available() { return !!deferred; },
    open: openInstall
  };
  document.addEventListener("click", event => {
    const link = event.target.closest && event.target.closest("[data-mb-install]");
    if (!link) return;
    event.preventDefault();
    openInstall();
  });
})();
