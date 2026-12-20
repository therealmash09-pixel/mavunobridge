/* MavunoBridge Easy mode.
   1. An "Aa" switch in the header: bigger text, bigger buttons, calmer screens (styles live in easy-mode.css).
   2. When Easy mode is on, the long "Create a listing" form is shown as 5 short questions with Back / Next.
      The form itself is NOT changed: the same fields are simply shown a few at a time, so listing-guard,
      the draft saver and the publish code all keep working exactly as before.
   The choice is remembered on this device only. Loaded on every page by theme.js. */
(function () {
  "use strict";

  var KEY = "mavunobridge_easy_v1";
  var root = document.documentElement;

  function isOn() { try { return localStorage.getItem(KEY) === "1"; } catch (e) { return root.classList.contains("mb-easy"); } }
  function lang() {
    try { var r = (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, ""); return r === "sw" ? "sw" : "en"; } catch (e) { return "en"; }
  }
  var T = {
    en: {
      toggle: "Easy mode", toggleLabel: "Easy mode: bigger text and simpler screens", on: "Easy mode is on", off: "Easy mode is off",
      step: function (n, total) { return "Step " + n + " of " + total; },
      back: "Back", next: "Next",
      s1: "What are you selling?", s2: "Where are you?", s3: "How much do you have?", s4: "How can buyers reach you?", s5: "Is it ready now?", s6: "Add photos and a description"
    },
    sw: {
      toggle: "Rahisi", toggleLabel: "Hali rahisi: maandishi makubwa na skrini rahisi", on: "Hali rahisi imewashwa", off: "Hali rahisi imezimwa",
      step: function (n, total) { return "Hatua " + n + " kati ya " + total; },
      back: "Rudi", next: "Endelea",
      s1: "Unauza nini?", s2: "Uko wapi?", s3: "Una kiasi gani?", s4: "Wanunuzi wakufikie vipi?", s5: "Iko tayari sasa?", s6: "Weka picha na maelezo"
    }
  };
  function tx() { return T[lang()]; }

  /* ---------------- on / off ---------------- */
  var listeners = [];
  function set(on) {
    try { localStorage.setItem(KEY, on ? "1" : "0"); } catch (e) { /* storage blocked: still works for this visit */ }
    root.classList.toggle("mb-easy", !!on);
    paintToggles();
    listeners.forEach(function (fn) { try { fn(!!on); } catch (e) { /* keep going */ } });
  }

  /* ---------------- the "Aa" switch ---------------- */
  var toggleBtn = null;
  function paintToggles() {
    var on = isOn(), t = tx();
    if (toggleBtn) {
      toggleBtn.setAttribute("aria-pressed", on ? "true" : "false");
      toggleBtn.setAttribute("aria-label", t.toggleLabel + (on ? " (on)" : " (off)"));
      toggleBtn.title = on ? t.on : t.off;
      var s = toggleBtn.querySelector("small"); if (s) s.textContent = t.toggle;
    }
    var box = document.getElementById("stEasy");
    if (box) box.checked = on;
  }
  function addToggle() {
    if (toggleBtn || document.querySelector(".mb-easy-toggle")) return;
    var host = document.querySelector(".header-actions");
    if (!host) return;
    toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "mb-easy-toggle";
    toggleBtn.setAttribute("data-no-guard", "");
    toggleBtn.innerHTML = '<span aria-hidden="true" style="font-size:1.05rem">Aa</span><small></small>';
    toggleBtn.addEventListener("click", function () { set(!isOn()); });
    host.insertBefore(toggleBtn, host.firstChild);
    paintToggles();
  }
  function wireSettingsBox() {
    var box = document.getElementById("stEasy");
    if (!box || box.dataset.mbWired) return;
    box.dataset.mbWired = "1";
    box.checked = isOn();
    box.addEventListener("change", function () { set(box.checked); });
  }

  /* ---------------- step-by-step posting ---------------- */
  var STEPS = [
    { title: "s1", ids: ["productName", "productCategory"] },
    { title: "s2", ids: ["productCounty", "productTown"] },
    { title: "s3", ids: ["productQuantity", "productPrice", "productPriceUnit", "productSaleType"] },
    { title: "s4", ids: ["sellerName", "sellerPhone"] },
    { title: "s5", ids: ["productAvailability", "productCondition", "harvestDateWrap", "productHarvestDate"] },
    { title: "s6", ids: ["productImage", "productDescription"] }
  ];
  var wiz = null;   // { form, groups:[[label...]], bar, count, title, dots, back, next, actions, step }

  function labelFor(id) {
    var n = document.getElementById(id);
    if (!n) return null;
    return n.tagName === "LABEL" ? n : n.closest("label");
  }

  function buildWizard() {
    var form = document.getElementById("listingForm");
    if (!form || wiz) return;
    var grid = form.querySelector(".form-grid");
    var actions = form.querySelector(".modal-actions");
    if (!grid || !actions) return;

    var groups = STEPS.map(function () { return []; });
    var placed = [];
    STEPS.forEach(function (s, i) {
      s.ids.forEach(function (id) {
        var l = labelFor(id);
        if (l && placed.indexOf(l) === -1) { groups[i].push(l); placed.push(l); }
      });
    });
    // anything not listed above goes on the last step, so no field is ever lost
    [].forEach.call(grid.children, function (c) {
      if (placed.indexOf(c) === -1) { groups[groups.length - 1].push(c); placed.push(c); }
    });

    var bar = document.createElement("div");
    bar.className = "mbw-bar";
    bar.setAttribute("role", "group");
    var count = document.createElement("p"); count.className = "mbw-count"; count.setAttribute("aria-live", "polite");
    var title = document.createElement("p"); title.className = "mbw-title";
    var dots = document.createElement("p"); dots.className = "mbw-dots"; dots.setAttribute("aria-hidden", "true");
    STEPS.forEach(function () { dots.appendChild(document.createElement("span")); });
    bar.append(count, title, dots);

    var nav = document.createElement("div"); nav.className = "mbw-nav";
    // data-no-guard: the site-wide click guard ignores a 2nd tap on the same button within 0.7s, and Next is one button reused on every step
    var back = document.createElement("button"); back.type = "button"; back.className = "mbw-back"; back.setAttribute("data-no-guard", "");
    var next = document.createElement("button"); next.type = "button"; next.className = "mbw-next"; next.setAttribute("data-no-guard", "");
    nav.append(back, next);

    grid.before(bar);
    grid.after(nav);

    wiz = { form: form, grid: grid, groups: groups, bar: bar, nav: nav, count: count, title: title, dots: dots, back: back, next: next, actions: actions, step: 0 };

    back.addEventListener("click", function () { go(wiz.step - 1); });
    next.addEventListener("click", function () { advance(); });
    form.addEventListener("keydown", wizKey, true);
    form.addEventListener("submit", wizSubmit, true);
    show();
  }

  function lastStep() { return wiz.groups.length - 1; }

  function stepValid() {
    var fields = [];
    wiz.groups[wiz.step].forEach(function (l) {
      if (l.hidden || l.classList.contains("mbw-off")) return;
      [].forEach.call(l.querySelectorAll("input, select, textarea"), function (f) { fields.push(f); });
    });
    for (var i = 0; i < fields.length; i++) {
      if (!fields[i].checkValidity()) { fields[i].reportValidity(); return false; }
    }
    return true;
  }

  function advance() {
    if (!wiz) return;
    if (!stepValid()) return;
    go(wiz.step + 1);
  }

  function go(i) {
    if (!wiz) return;
    wiz.step = Math.max(0, Math.min(lastStep(), i));
    show();
    var first = wiz.groups[wiz.step].map(function (l) { return l.querySelector("input:not([type=hidden]), select, textarea"); }).filter(Boolean)[0];
    if (wiz.bar.scrollIntoView) wiz.bar.scrollIntoView({ block: "nearest" });
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }

  function show() {
    var t = tx();
    wiz.groups.forEach(function (g, i) {
      g.forEach(function (l) { l.classList.toggle("mbw-off", i !== wiz.step); });
    });
    wiz.count.textContent = t.step(wiz.step + 1, wiz.groups.length);
    wiz.title.textContent = t[STEPS[wiz.step].title];
    [].forEach.call(wiz.dots.children, function (d, i) { d.classList.toggle("on", i <= wiz.step); });
    wiz.back.textContent = t.back;
    wiz.back.disabled = wiz.step === 0;
    wiz.next.textContent = t.next;
    var last = wiz.step === lastStep();
    wiz.next.classList.toggle("mbw-off", last);
    // the normal Cancel / Publish buttons only appear on the final step
    wiz.actions.classList.toggle("mbw-off", !last);
  }

  // Enter in a text box should move to the next question, not try to publish half a form
  function wizKey(e) {
    if (!wiz || e.key !== "Enter") return;
    var tag = e.target && e.target.tagName;
    if (tag === "TEXTAREA" || tag === "BUTTON") return;
    if (wiz.step < lastStep()) { e.preventDefault(); e.stopPropagation(); advance(); }
  }
  function wizSubmit(e) {
    if (!wiz || wiz.step >= lastStep()) return;
    e.preventDefault(); e.stopImmediatePropagation(); advance();
  }

  function destroyWizard() {
    if (!wiz) return;
    wiz.groups.forEach(function (g) { g.forEach(function (l) { l.classList.remove("mbw-off"); }); });
    wiz.actions.classList.remove("mbw-off");
    wiz.form.removeEventListener("keydown", wizKey, true);
    wiz.form.removeEventListener("submit", wizSubmit, true);
    wiz.bar.remove(); wiz.nav.remove();
    wiz = null;
  }

  function syncWizard() {
    if (isOn()) buildWizard(); else destroyWizard();
  }

  // start from question 1 every time the form is opened
  function watchModal() {
    var modal = document.getElementById("listingModal");
    if (!modal || modal.dataset.mbWatch) return;
    modal.dataset.mbWatch = "1";
    new MutationObserver(function () {
      if (!modal.classList.contains("hidden") && wiz) { wiz.step = 0; show(); }
    }).observe(modal, { attributes: true, attributeFilter: ["class"] });
  }

  listeners.push(syncWizard);
  document.addEventListener("change", function (e) {
    var id = e.target && e.target.id;
    if (id === "languageSelect" || id === "stLang") setTimeout(function () { paintToggles(); if (wiz) show(); }, 60);
  });
  window.addEventListener("storage", function (e) {
    if (e.key === KEY) { root.classList.toggle("mb-easy", isOn()); paintToggles(); syncWizard(); }
    if (e.key === "mavunobridge_language_v2") { paintToggles(); if (wiz) show(); }
  });

  function init() {
    root.classList.toggle("mb-easy", isOn());
    addToggle();
    wireSettingsBox();
    watchModal();
    syncWizard();
    // headers on some pages are built a moment after load
    var tries = 0, iv = setInterval(function () { addToggle(); wireSettingsBox(); if (toggleBtn || ++tries > 20) clearInterval(iv); }, 250);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();

  window.MBEasy = { on: isOn, set: set };
})();
