/* MavunoBridge: type-to-search dropdowns and dark mode readability fixes */
(function () {
  "use strict";
  const DARK = 'html[data-theme="dark"]';
  const style = document.createElement("style");
  style.textContent = `
    ${DARK} .form-error { background:#3a1c1a !important; color:#ffd5d0 !important; border-color:#7a3b34 !important; }
    ${DARK} .text-btn, ${DARK} .text-link { color:#9fd08d !important; }
    ${DARK} .sa-photo-preview { background:#1a271e !important; }
    ${DARK} .sa-photo-details strong, ${DARK} .sa-photo-details p { color:#e6eee3 !important; }
    ${DARK} #app h2, ${DARK} #mbConsent h2 { color:#e6eee3 !important; }
    ${DARK} .box p { color:#b6c5ba !important; }
    .mb-pick { width:min(440px,calc(100vw - 24px)); max-height:80dvh; margin:6dvh auto auto; padding:12px; border:1px solid #c9d8c5; border-radius:16px; background:#fff; color:#16281c; font:inherit; }
    .mb-pick::backdrop { background:rgba(0,0,0,.55); }
    .mb-pick input { box-sizing:border-box; width:100%; min-height:46px; padding:8px 12px; border:1px solid #9db498; border-radius:10px; background:#fff; color:#16281c; font:inherit; font-size:16px; }
    .mb-pick-list { max-height:55dvh; overflow-y:auto; margin-top:8px; }
    .mb-pick button { display:block; width:100%; min-height:44px; padding:10px 12px; border:0; border-radius:8px; background:transparent; color:inherit; font:inherit; text-align:left; cursor:pointer; }
    .mb-pick button:hover, .mb-pick button:focus-visible, .mb-pick button.on { background:#e4f1dc; }
    ${DARK} .mb-pick { background:#16231b; color:#e6eee3; border-color:#2f4a37; }
    ${DARK} .mb-pick input { background:#0e1510; color:#e6eee3; border-color:#3b6244; }
    ${DARK} .mb-pick button:hover, ${DARK} .mb-pick button:focus-visible, ${DARK} .mb-pick button.on { background:#24432c; }`;
  document.head.append(style);

  if (!window.HTMLDialogElement) return; // very old browsers keep the normal dropdown
  const clean = s => String(s).toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, "");
  // Only long lists get search. Short ones stay as they are.
  const wanted = node => {
    const s = node?.closest?.("select");
    return s && !s.disabled && !s.multiple && s.options.length > 5 ? s : null;
  };

  function open(select) {
    if (document.querySelector("dialog.mb-pick")) return;
    const sw = /^sw/.test(document.documentElement.lang);
    const box = document.createElement("dialog");
    box.className = "mb-pick";
    const input = document.createElement("input");
    input.type = "search";
    input.placeholder = sw ? "Andika kutafuta..." : "Type to search...";
    input.setAttribute("aria-label", input.placeholder);
    const list = document.createElement("div");
    list.className = "mb-pick-list";
    const cancel = document.createElement("button");
    cancel.type = "button";
    cancel.textContent = sw ? "Funga" : "Close";
    box.append(input, list, cancel);

    const shut = () => { box.close(); box.remove(); select.focus({ preventScroll: true }); };
    const pick = option => {
      select.value = option.value;
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
      shut();
    };
    const draw = () => {
      const words = clean(input.value).split(" ").filter(Boolean);
      list.textContent = "";
      Array.from(select.options)
        .filter(o => !o.disabled && words.every(w => clean(o.text).includes(w)))
        .forEach(o => {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = o.text;
          if (o.value === select.value) b.className = "on";
          b.addEventListener("click", () => pick(o));
          list.append(b);
        });
      if (!list.children.length) list.textContent = sw ? "Hakuna kinacholingana" : "No match";
    };
    input.addEventListener("input", draw);
    input.addEventListener("keydown", e => {
      if (e.key === "Enter") { e.preventDefault(); list.querySelector("button")?.click(); }
    });
    cancel.addEventListener("click", shut);
    // Keep Escape and clicks from also closing the form underneath.
    box.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") { e.preventDefault(); shut(); } });
    box.addEventListener("click", e => { e.stopPropagation(); if (e.target === box) shut(); });
    box.addEventListener("cancel", e => { e.preventDefault(); shut(); });
    document.body.append(box);
    draw();
    box.showModal();
    input.focus();
  }

  document.addEventListener("mousedown", e => {
    const s = wanted(e.target);
    if (s && e.button === 0) { e.preventDefault(); open(s); }
  }, true);
  // Phones: open on a tap, but not when the finger is scrolling the page.
  let start;
  document.addEventListener("touchstart", e => { start = e.touches[0]; }, { capture: true, passive: true });
  document.addEventListener("touchend", e => {
    const s = wanted(e.target), t = e.changedTouches[0];
    if (!s || !start || Math.hypot(t.clientX - start.clientX, t.clientY - start.clientY) > 10) return;
    e.preventDefault();
    open(s);
  }, { capture: true, passive: false });
  document.addEventListener("keydown", e => {
    const s = wanted(e.target);
    if (s && ["Enter", " ", "ArrowDown", "ArrowUp"].includes(e.key)) { e.preventDefault(); open(s); }
  }, true);
})();

/* PHONE LAYOUT (760px and below)
   1. Top bar: only menu, logo, bell, account and cart. Language, easy mode and sign out move into the menu.
   2. Category circles come out of the filter sheet and sit on the page, swiping sideways.
   Everything goes back to its old place on a wider screen. Elements are moved, not copied, so they keep working. */
(() => {
  "use strict";
  const phone = window.matchMedia("(max-width: 760px)");
  const homes = new Map(); // element -> marker left where it came from
  const move = (el, target, before) => {
    if (!el || !target || homes.has(el)) return;
    const mark = document.createComment("mbm"); el.before(mark); homes.set(el, mark);
    target.insertBefore(el, before || null);
  };
  const restore = () => { homes.forEach((mark, el) => { if (mark.isConnected) mark.replaceWith(el); }); homes.clear(); };

  function layout() {
    if (!phone.matches) { restore(); return; }
    const header = document.querySelector("header.topbar"), nav = header && header.querySelector(".main-nav");
    if (nav) {
      let box = nav.querySelector(".mbm-extra");
      if (!box) { box = document.createElement("div"); box.className = "mbm-extra"; nav.appendChild(box); }
      move(header.querySelector(".header-actions .language-control"), box);
      move(header.querySelector(".header-actions .mb-easy-toggle"), box);
      move(header.querySelector("#userChip #signOutButton"), box);
      const out = box.querySelector("#signOutButton"), chip = header.querySelector("#userChip");
      if (out && chip) out.hidden = chip.classList.contains("hidden");
    }
    const cats = document.querySelector(".fx-cats"), head = document.querySelector("#marketplace .section-heading");
    if (cats && head) move(cats, head.parentNode, head.nextSibling);
  }

  // Keep the swipe row where the user left it when the tiles are redrawn.
  function keepScroll() {
    const grid = document.getElementById("categoryGrid"); if (!grid) return;
    let left = 0;
    grid.addEventListener("scroll", () => { if (grid.querySelector(".category-card")) left = grid.scrollLeft; }, { passive: true });
    new MutationObserver(() => { if (phone.matches) grid.scrollLeft = left; }).observe(grid, { childList: true });
  }

  function start() {
    layout(); keepScroll();
    const header = document.querySelector("header.topbar");
    // the easy-mode button and the signed-in chip appear a moment after the page loads
    if (header) new MutationObserver(layout).observe(header, { subtree: true, childList: true, attributes: true, attributeFilter: ["class"] });
    [300, 1200, 3000].forEach(ms => setTimeout(layout, ms));
    if (phone.addEventListener) phone.addEventListener("change", layout);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
