"use strict";
/* MavunoBridge click guard: stops accidental double clicks and rapid-fire clicking, and asks before a few risky actions.
   Display/behaviour only. The database has its own limits; this just protects people from slips. */
(() => {
  const SKIP = ".mb-heart,.mb-cmp,.mb-gal-arrow,.mb-gal-dot,.modal-close,.cart-qty button,[data-no-guard],input,select,textarea,.fx-chip,.cat-chip,.pc-close,#themeToggle,.theme-toggle,.menu-toggle,.main-nav a,summary";
  const last = new WeakMap();
  const GAP = 700; // ms: a second click this soon on the same button is ignored
  const ASK = [
    { re: /^\s*(sign out|toka)\s*$/i, msg: "Sign out of MavunoBridge?" },
    { re: /^\s*decline\s*$/i, msg: "Decline this order request? The buyer will be told." }
  ];
  const sw = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") === "sw"; } catch (e) { return false; } };
  const SWMSG = { "Sign out of MavunoBridge?": "Toka kwenye MavunoBridge?", "Decline this order request? The buyer will be told.": "Kataa ombi hili la oda? Mnunuzi ataambiwa." };

  document.addEventListener("click", e => {
    const b = e.target.closest && e.target.closest("button,a.button,a.small,.primary-btn,.outline-btn,[role=button]");
    if (!b || b.disabled || (b.matches && b.matches(SKIP)) || e.__mbGuarded) return;
    const now = Date.now(), prev = last.get(b) || 0;
    if (now - prev < GAP) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    const text = (b.textContent || "").trim();
    for (const a of ASK) {
      if (a.re.test(text) && !b.dataset.mbAsked) {
        e.preventDefault(); e.stopImmediatePropagation();
        if (window.confirm(sw() ? SWMSG[a.msg] : a.msg)) {
          b.dataset.mbAsked = "1"; last.set(b, 0);
          try { b.click(); } finally { delete b.dataset.mbAsked; }
        }
        return;
      }
    }
    last.set(b, now);
  }, true);

  // A form can only be submitted once every 1.5 seconds (stops double posts and double orders).
  const sent = new WeakMap();
  document.addEventListener("submit", e => {
    const f = e.target; if (!f || f.matches("[data-no-guard]")) return;
    const now = Date.now();
    if (now - (sent.get(f) || 0) < 1500) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    sent.set(f, now);
  }, true);
})();
