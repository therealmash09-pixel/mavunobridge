"use strict";
/* Saved items (heart) and Recently viewed. Kept on THIS device only: nothing is sent to a server. */
(() => {
  const SAVED = "mavunobridge_saved_v1", RECENT = "mavunobridge_recent_v1";
  const read = k => { try { const a = JSON.parse(localStorage.getItem(k)); return Array.isArray(a) ? a.filter(x => typeof x === "string").slice(0, 200) : []; } catch (e) { return []; } };
  const write = (k, a) => { try { localStorage.setItem(k, JSON.stringify(a)); } catch (e) { /* ignore */ } };
  let saved = read(SAVED), only = false;

  const HEART = filled => '<svg viewBox="0 0 24 24" width="20" height="20" fill="' + (filled ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20.5s-8-4.9-9.6-10C1.3 7 3.5 4.5 6.5 4.5c2.2 0 4.2 1.1 5.5 3 1.3-1.9 3.3-3 5.5-3 3 0 5.2 2.5 4.1 6-1.6 5.1-9.6 10-9.6 10z"/></svg>';

  const api = {
    has: id => saved.includes(id),
    only: () => only,
    setOnly(v) { only = !!v; paintBar(); if (window.MBApp) window.MBApp.render(); },
    toggle(id) { saved = saved.includes(id) ? saved.filter(x => x !== id) : [id].concat(saved).slice(0, 200); write(SAVED, saved); paintHearts(); paintBar(); if (only && window.MBApp) window.MBApp.render(); return saved.includes(id); },
    count: () => saved.length,
    viewed(id) { const r = [id].concat(read(RECENT).filter(x => x !== id)).slice(0, 12); write(RECENT, r); },
    recent: () => read(RECENT)
  };
  window.MBSaved = api;

  function css() {
    if (document.getElementById("mbSavedCss")) return;
    const s = document.createElement("style"); s.id = "mbSavedCss";
    s.textContent = ".mb-heart{position:absolute;top:4px;right:4px;z-index:5;width:44px;height:44px;border:0;background:transparent;color:#fff;display:grid;place-items:center;cursor:pointer}" +
      ".mb-heart svg{filter:drop-shadow(0 1px 3px rgba(0,0,0,.6));width:22px;height:22px}.mb-heart[aria-pressed=true]{color:#2f6b3c}.mb-heart[aria-pressed=true] svg{filter:none;box-sizing:border-box;width:32px;height:32px;padding:5px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.28)}html[data-theme=dark] .mb-heart[aria-pressed=true]{color:#fff}html[data-theme=dark] .mb-heart[aria-pressed=true] svg{background:transparent;box-shadow:none;padding:0;width:22px;height:22px;filter:drop-shadow(0 1px 3px rgba(0,0,0,.6))}" +
      ".mb-saved-btn{flex:0 0 auto;min-height:54px;padding:0 14px;border-radius:16px;display:inline-flex;align-items:center;gap:8px;font-weight:700}.mb-saved-btn[aria-pressed=true]{background:#2f6b3c;color:#fff;border-color:#2f6b3c}html[data-theme=dark] .mb-saved-btn[aria-pressed=true]{background:#fff;color:#14301f;border-color:#fff}";
    document.head.appendChild(s);
  }
  function paintHearts() {
    document.querySelectorAll(".product-card[data-listing-id]").forEach(card => {
      const wrap = card.querySelector(".product-image-wrap"); if (!wrap) return;
      const id = card.dataset.listingId; let b = wrap.querySelector(".mb-heart");
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = "mb-heart";
        b.addEventListener("click", e => { e.stopPropagation(); const on = api.toggle(id); if (window.showToastMB) window.showToastMB(on ? "Saved on this device" : "Removed from saved"); });
        wrap.appendChild(b);
      }
      const on = api.has(id);
      b.setAttribute("aria-pressed", String(on)); b.setAttribute("aria-label", on ? "Remove from saved items" : "Save this listing"); b.innerHTML = HEART(on);
    });
  }
  let bar;
  function paintBar() {
    if (!bar) {
      const top = document.querySelector(".fx-top"); if (!top) return;
      bar = document.createElement("button"); bar.type = "button"; bar.className = "mb-saved-btn outline-btn";
      bar.addEventListener("click", () => api.setOnly(!only));
      top.append(bar);
    }
    bar.setAttribute("aria-pressed", String(only));
    bar.innerHTML = HEART(only).replace('width="20" height="20"', 'width="18" height="18"') + '<span>Saved' + (saved.length ? " (" + saved.length + ")" : "") + "</span>";
  }
  css();
  document.addEventListener("mb-listings-rendered", () => { paintHearts(); paintBar(); });
  paintBar();
})();
