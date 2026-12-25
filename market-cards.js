"use strict";
/* Tap a compact listing card to open its full details window (same card, so every button keeps working). */
(() => {
  const grid = document.getElementById("listingGrid");
  if (!grid) return;
  let open = null, hole = null, back = null, closeBtn = null, lastFocus = null;

  function close() {
    if (!open) return;
    open.classList.remove("pc-open");
    if (hole) { hole.replaceWith(open); hole = null; }
    if (back) back.remove(); if (closeBtn) closeBtn.remove();
    document.body.style.overflow = "";
    const id = open.dataset.listingId; open = null; back = closeBtn = null;
    try { const u = new URL(location.href); if (u.searchParams.get("listing") === id) { u.searchParams.delete("listing"); history.replaceState(null, "", u.pathname + u.search + u.hash); } } catch (e) { /* ignore */ }
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function openCard(card) {
    if (open || !card) return;
    lastFocus = document.activeElement;
    if (window.MBSaved) window.MBSaved.viewed(card.dataset.listingId);
    hole = document.createElement("div"); hole.className = "pc-hole product-card";
    hole.style.height = card.getBoundingClientRect().height + "px";
    card.before(hole);
    document.body.append(card); // out of the grid so nothing clips it
    card.classList.add("pc-open"); card.setAttribute("role", "dialog"); card.setAttribute("aria-modal", "true");
    back = document.createElement("div"); back.id = "pcBackdrop"; back.addEventListener("click", close);
    closeBtn = document.createElement("button"); closeBtn.id = "pcClose"; closeBtn.type = "button"; closeBtn.setAttribute("aria-label", "Close details");
    closeBtn.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
    closeBtn.addEventListener("click", close);
    document.body.insertBefore(back, card); card.prepend(closeBtn);
    document.body.style.overflow = "hidden"; open = card; closeBtn.focus();
    try { const u = new URL(location.href); u.searchParams.set("listing", card.dataset.listingId); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) { /* ignore */ }
  }
  window.MBCards = { open: id => { const c = grid.querySelector('[data-listing-id="' + CSS.escape(id) + '"]'); if (c) openCard(c); return !!c; }, close };

  grid.addEventListener("click", e => {
    const card = e.target.closest(".product-card"); if (!card || card.classList.contains("pc-open") || card.classList.contains("pc-hole")) return;
    if (e.target.closest("button, a, input, select, textarea, label")) return;
    e.stopPropagation(); e.preventDefault(); openCard(card);
  }, true);
  document.addEventListener("keydown", e => { if (e.key === "Escape") close(); });

  // keyboard: Tab to a card, then Enter or Space opens its details
  document.addEventListener("mb-listings-rendered", () => {
    grid.querySelectorAll(".product-card[data-listing-id]").forEach(card => { card.tabIndex = 0; });
  });
  grid.addEventListener("keydown", e => {
    if ((e.key !== "Enter" && e.key !== " ") || !e.target.matches(".product-card")) return;
    e.preventDefault(); openCard(e.target);
  });

  // buttons inside the opened (moved) card still need the grid's handlers: forward them
  document.addEventListener("click", e => {
    if (!open || !open.contains(e.target) || grid.contains(e.target)) return;
    const t = e.target.closest("[data-add-cart],[data-chat],[data-mb-action]"); if (!t) return;
    const clone = new MouseEvent("click", { bubbles: true, cancelable: true });
    // dispatch from a stand-in inside the grid so its delegated handlers see the same dataset
    const stand = t.cloneNode(false); stand.style.display = "none"; hole.appendChild(stand); stand.dispatchEvent(clone); stand.remove();
    if (t.matches("[data-add-cart]")) setTimeout(close, 250);
  });

  // links like index.html?listing=<id> open straight to that listing once the cards are drawn
  const want = new URLSearchParams(location.search).get("listing");
  if (want) { let n = 0; const iv = setInterval(() => { if (window.MBCards.open(want) || ++n > 40) clearInterval(iv); }, 250); }
})();
