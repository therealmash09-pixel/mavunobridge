"use strict";
/* Hover preview (like YouTube): rest the mouse on a listing card for a moment and a larger card with the full details
   floats up. Mouse devices only. It shows only what the listing already contains (nothing invented). Clicking opens the full window. */
(() => {
  const grid = document.getElementById("listingGrid");
  if (!grid || !window.matchMedia || !matchMedia("(hover:hover) and (pointer:fine)").matches) return;
  const DELAY = 650, W = 340;
  let timer = 0, peek = null, src = null, cycle = 0, leaveT = 0;

  function kill() {
    clearTimeout(timer); clearTimeout(leaveT); clearInterval(cycle); cycle = 0;
    if (peek) { peek.remove(); peek = null; } src = null;
  }
  const blocked = () => !!document.querySelector("body>.product-card.pc-open") || [].some.call(document.querySelectorAll("#cmpModal, .modal:not(.hidden)"), m => getComputedStyle(m).display !== "none");

  function show(card) {
    if (blocked() || !card.isConnected) return;
    kill(); src = card;
    const c = card.cloneNode(true);
    c.classList.add("pc-peek"); c.removeAttribute("data-listing-id"); c.setAttribute("aria-hidden", "true");
    c.querySelectorAll(".mb-gal-arrow,.mb-gal-dots,.mb-gal-count").forEach(n => n.remove());
    c.querySelectorAll("[id]").forEach(n => n.removeAttribute("id"));
    // photos: show one at a time, rotate when there is more than one
    const imgs = [].slice.call(c.querySelectorAll(".product-image-wrap img"));
    imgs.forEach((im, i) => { im.style.display = i ? "none" : ""; im.loading = "eager"; });
    // actions: Add to cart (forwarded to the real button) + See full details
    const acts = c.querySelector(".card-actions");
    if (acts) [].slice.call(acts.children).forEach(b => { if (!b.hasAttribute("data-add-cart")) b.remove(); });
    const more = document.createElement("button"); more.type = "button"; more.className = "pc-peek-more"; more.textContent = "See full details";
    (acts || c.querySelector(".product-body") || c).appendChild(more);
    document.body.appendChild(c); peek = c;
    // place: centred over the card, kept inside the screen
    const r = card.getBoundingClientRect(), vw = innerWidth, vh = innerHeight;
    c.style.width = W + "px";
    const h = Math.min(c.offsetHeight, vh - 20);
    let left = r.left + r.width / 2 - W / 2, top = r.top + r.height / 2 - h / 2;
    left = Math.max(10, Math.min(left, vw - W - 10)); top = Math.max(10, Math.min(top, vh - h - 10));
    c.style.left = left + "px"; c.style.top = top + "px"; c.style.maxHeight = (vh - 20) + "px";
    requestAnimationFrame(() => c.classList.add("on"));
    if (imgs.length > 1) { let i = 0; cycle = setInterval(() => { imgs[i].style.display = "none"; i = (i + 1) % imgs.length; imgs[i].style.display = ""; }, 1300); }

    c.addEventListener("mouseenter", () => clearTimeout(leaveT));
    c.addEventListener("mouseleave", () => { leaveT = setTimeout(kill, 120); });
    c.addEventListener("click", e => {
      const id = card.dataset.listingId, btn = e.target.closest("button");
      const fwd = e.target.closest(".mb-heart,.mb-cmp"); // Save heart / Compare: press the real one, then copy its state
      if (fwd) {
        const o = card.querySelector(fwd.classList.contains("mb-heart") ? ".mb-heart" : ".mb-cmp");
        if (o) { o.click(); setTimeout(() => { fwd.className = o.className; ["aria-pressed", "aria-label", "title"].forEach(a => { if (o.hasAttribute(a)) fwd.setAttribute(a, o.getAttribute(a)); }); fwd.innerHTML = o.innerHTML; }, 60); }
        return;
      }
      if (btn && btn.hasAttribute("data-add-cart")) { const o = card.querySelector("[data-add-cart]"); if (o) o.click(); return; }
      kill(); if (window.MBCards && id) window.MBCards.open(id);
    });
  }

  grid.addEventListener("mouseover", e => {
    const card = e.target.closest(".product-card");
    if (!card || card.classList.contains("pc-hole") || card.classList.contains("pc-open")) return;
    // never pop up while the mouse is on a control (heart, compare, buttons, links): the person is about to click it
    if (e.target.closest(".mb-heart,.mb-cmp,button,a,input,select,label")) { clearTimeout(timer); return; }
    if (card === src) { clearTimeout(leaveT); return; }
    clearTimeout(timer); timer = setTimeout(() => show(card), peek ? 150 : DELAY);
  });
  grid.addEventListener("mouseout", e => {
    const to = e.relatedTarget;
    if (to && (to.closest && (to.closest(".pc-peek") || to.closest(".product-card") === e.target.closest(".product-card")))) return;
    clearTimeout(timer); leaveT = setTimeout(() => { if (peek && !peek.matches(":hover")) kill(); }, 140);
  });
  grid.addEventListener("click", kill, true);
  addEventListener("scroll", kill, { passive: true }); addEventListener("resize", kill);
  document.addEventListener("keydown", e => { if (e.key === "Escape") kill(); });
  document.addEventListener("mb-listings-rendered", kill);
})();
