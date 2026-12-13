"use strict";
/* Listing photo gallery: cards slide sideways (swipe or arrows) and tapping a photo opens it big. */
(() => {
  const CSS = `
.mb-gal-track{display:flex;overflow-x:auto;scroll-snap-type:x mandatory;-webkit-overflow-scrolling:touch;scrollbar-width:none;overscroll-behavior-x:contain}
.mb-gal-track::-webkit-scrollbar{display:none}
.mb-gal-track>*{flex:0 0 100%;min-width:100%;scroll-snap-align:start;scroll-snap-stop:always}
.mb-gal-track img{cursor:zoom-in}
.mb-gal-arrow{position:absolute;top:50%;transform:translateY(-50%);z-index:3;width:34px;height:34px;border-radius:50%;border:0;background:rgba(255,255,255,.92);color:#1e4a2a;display:grid;place-items:center;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,.28);opacity:0;transition:opacity .15s}
.mb-gal-arrow[data-dir="-1"]{left:8px}.mb-gal-arrow[data-dir="1"]{right:8px}
.mb-gal:hover .mb-gal-arrow,.mb-gal-arrow:focus-visible{opacity:1}
@media (hover:none){.mb-gal-arrow{display:none}}
.mb-gal-dots{position:absolute;left:0;right:0;bottom:8px;z-index:3;display:flex;justify-content:center;gap:5px;pointer-events:none}
.mb-gal-dots i{width:7px;height:7px;border-radius:50%;background:rgba(255,255,255,.55);box-shadow:0 0 3px rgba(0,0,0,.45)}
.mb-gal-dots i.on{background:#fff;transform:scale(1.25)}
.mb-gal-count{position:absolute;right:8px;bottom:8px;z-index:3;padding:2px 9px;border-radius:999px;background:rgba(0,0,0,.55);color:#fff;font-size:.72rem;font-weight:700}
.mb-lb{position:fixed;inset:0;z-index:99990;background:rgba(5,10,7,.94);display:flex;align-items:center;justify-content:center;touch-action:pan-y}
.mb-lb img{max-width:94vw;max-height:84vh;object-fit:contain;border-radius:10px;user-select:none;-webkit-user-drag:none}
.mb-lb button{position:absolute;border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:50%;width:46px;height:46px;display:grid;place-items:center;cursor:pointer}
.mb-lb button:hover{background:rgba(255,255,255,.28)}
.mb-lb .x{top:14px;right:14px}.mb-lb .p{left:14px;top:50%;transform:translateY(-50%)}.mb-lb .n{right:14px;top:50%;transform:translateY(-50%)}
.mb-lb .c{position:absolute;bottom:18px;left:0;right:0;text-align:center;color:#e6eee3;font-weight:700;font-size:.9rem}
.mb-lb-thumbs{position:absolute;bottom:48px;left:0;right:0;display:flex;justify-content:center;gap:8px;padding:0 12px;overflow-x:auto}
.mb-lb-thumbs img{width:54px;height:54px;max-width:none;max-height:none;object-fit:cover;border-radius:8px;opacity:.55;cursor:pointer;border:2px solid transparent}
.mb-lb-thumbs img.on{opacity:1;border-color:#8fd0a0}
`;
  function css() { if (document.getElementById("mbGalCss")) return; const s = document.createElement("style"); s.id = "mbGalCss"; s.textContent = CSS; document.head.appendChild(s); }
  const ARROW = d => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;
  const LEFT = "M15 5l-7 7 7 7", RIGHT = "M9 5l7 7-7 7", CLOSE = "M6 6l12 12M18 6L6 18";

  function openBox(urls, start, from) {
    css();
    let i = Math.max(0, Math.min(start || 0, urls.length - 1));
    const box = document.createElement("div");
    box.className = "mb-lb"; box.setAttribute("role", "dialog"); box.setAttribute("aria-modal", "true"); box.setAttribute("aria-label", "Photos");
    const img = document.createElement("img"); img.alt = "Product photo";
    const mk = (cls, label, d) => { const b = document.createElement("button"); b.type = "button"; b.className = cls; b.setAttribute("aria-label", label); b.innerHTML = ARROW(d); return b; };
    const x = mk("x", "Close photos", CLOSE), p = mk("p", "Previous photo", LEFT), n = mk("n", "Next photo", RIGHT);
    const c = document.createElement("div"); c.className = "c";
    const th = document.createElement("div"); th.className = "mb-lb-thumbs";
    const thumbs = urls.map((u, k) => { const t = document.createElement("img"); t.src = u; t.alt = "Photo " + (k + 1); t.addEventListener("click", e => { e.stopPropagation(); go(k); }); return t; });
    if (urls.length > 1) th.append(...thumbs);
    function go(k) {
      i = (k + urls.length) % urls.length; img.src = urls[i]; c.textContent = urls.length > 1 ? (i + 1) + " / " + urls.length : "";
      thumbs.forEach((t, j) => t.classList.toggle("on", j === i));
      p.hidden = n.hidden = urls.length < 2;
    }
    function close() { box.remove(); document.removeEventListener("keydown", key); document.body.style.overflow = prev; if (from && from.focus) from.focus(); }
    function key(e) { if (e.key === "Escape") close(); else if (e.key === "ArrowLeft") go(i - 1); else if (e.key === "ArrowRight") go(i + 1); }
    const prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    x.addEventListener("click", close); p.addEventListener("click", e => { e.stopPropagation(); go(i - 1); }); n.addEventListener("click", e => { e.stopPropagation(); go(i + 1); });
    box.addEventListener("click", e => { if (e.target === box) close(); });
    let sx = null;
    box.addEventListener("pointerdown", e => { sx = e.clientX; });
    box.addEventListener("pointerup", e => { if (sx !== null && urls.length > 1 && Math.abs(e.clientX - sx) > 50) go(i + (e.clientX < sx ? 1 : -1)); sx = null; });
    document.addEventListener("keydown", key);
    box.append(img, th, c, p, n, x); document.body.append(box); go(i); x.focus();
  }

  /* wrap = .product-image-wrap, first = its <img>, urls = all photo links */
  function enhance(wrap, first, urls) {
    css();
    urls = (urls || []).filter(Boolean);
    const open = idx => openBox(urls.length ? urls : [first.currentSrc || first.src], idx, wrap);
    if (urls.length < 2) {
      first.style.cursor = "zoom-in";
      first.addEventListener("click", () => { if (first.isConnected && first.tagName === "IMG" && (first.currentSrc || first.src)) open(0); });
      return;
    }
    wrap.classList.add("mb-gal");
    const track = document.createElement("div"); track.className = "mb-gal-track";
    first.replaceWith(track); track.appendChild(first);
    urls.slice(1).forEach((u, k) => {
      const im = document.createElement("img"); im.className = first.className; im.src = u; im.loading = "lazy"; im.decoding = "async";
      im.alt = (first.alt || "Product photo").replace(/photo$/, "") + "photo " + (k + 2);
      im.addEventListener("error", () => im.remove(), { once: true }); track.appendChild(im);
    });
    const dots = document.createElement("div"); dots.className = "mb-gal-dots";
    const count = document.createElement("div"); count.className = "mb-gal-count";
    const slides = () => [...track.children];
    function sync() {
      const n = slides().length, k = Math.max(0, Math.min(n - 1, Math.round(track.scrollLeft / Math.max(1, track.clientWidth))));
      dots.replaceChildren(...slides().map((_, j) => { const d = document.createElement("i"); if (j === k) d.className = "on"; return d; }));
      count.textContent = (k + 1) + "/" + n;
    }
    const arrow = dir => { const b = document.createElement("button"); b.type = "button"; b.className = "mb-gal-arrow"; b.dataset.dir = dir; b.setAttribute("aria-label", dir < 0 ? "Previous photo" : "Next photo"); b.innerHTML = ARROW(dir < 0 ? LEFT : RIGHT); b.addEventListener("click", e => { e.stopPropagation(); track.scrollBy({ left: dir * track.clientWidth, behavior: "smooth" }); }); return b; };
    wrap.append(arrow(-1), arrow(1), dots, count);
    track.addEventListener("scroll", () => { clearTimeout(track._t); track._t = setTimeout(sync, 60); }, { passive: true });
    track.addEventListener("click", () => { const k = Math.round(track.scrollLeft / Math.max(1, track.clientWidth)); open(k); });
    sync();
  }
  window.MBGallery = { enhance, open: openBox };
})();
