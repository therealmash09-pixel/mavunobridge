/* download.js — the Download page: picks the visitor's device and runs the install button. */
(function () {
  "use strict";
  const button = document.getElementById("dlInstall");
  const note = document.getElementById("dlNote");
  const tabs = [...document.querySelectorAll("#dlTabs button")];
  const panels = [...document.querySelectorAll("[data-panel]")];
  const words = [...document.querySelectorAll("[data-sw]")];
  words.forEach(n => { n.dataset.en = n.textContent; });

  const english = () => {
    try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") === "en"; } catch (e) { return false; }
  };
  const say = (en, sw) => { note.dataset.en = en; note.dataset.swText = sw; note.textContent = english() ? en : sw; };

  function paint() {
    words.forEach(n => { n.textContent = english() ? n.dataset.en : n.dataset.sw; });
    if (note.dataset.en) say(note.dataset.en, note.dataset.swText);
  }

  const ua = navigator.userAgent || "";
  const ios = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const device = ios ? "ios" : /android/i.test(ua) ? "android" : /windows/i.test(ua) ? "windows" : /mac/i.test(ua) ? "mac" : "linux";

  function choose(os) {
    tabs.forEach(t => t.setAttribute("aria-pressed", String(t.dataset.os === os)));
    panels.forEach(p => { p.hidden = p.dataset.panel !== os; });
  }
  tabs.forEach(t => t.addEventListener("click", () => choose(t.dataset.os)));
  choose(device);

  function installed() {
    button.disabled = true;
    button.dataset.en = "Installed";
    button.dataset.sw = "Imesakinishwa";
    button.textContent = english() ? "Installed" : "Imesakinishwa";
  }
  if (window.matchMedia("(display-mode: standalone)").matches || navigator.standalone) installed();
  window.addEventListener("appinstalled", installed);

  button.addEventListener("click", async () => {
    if (window.MBInstall && window.MBInstall.available()) {
      try { await window.MBInstall.prompt(); return; } catch (e) { /* already asked once: show the steps */ }
    }
    choose(device);
    say("Follow the steps below for your device.", "Fuata hatua zilizo hapa chini kwa kifaa chako.");
    document.getElementById("dlTabs").scrollIntoView({ behavior: "smooth", block: "center" });
  });

  paint();
  document.addEventListener("change", event => { if (event.target.id === "languageSelect") setTimeout(paint, 0); });
})();
