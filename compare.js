"use strict";
/* Compare up to 3 listings side by side. Uses only real listing data; nothing is stored on a server. */
(() => {
  const KEY = "mavunobridge_compare_v1", MAX = 3;
  let ids = [];
  try { const a = JSON.parse(sessionStorage.getItem(KEY)); if (Array.isArray(a)) ids = a.filter(x => typeof x === "string").slice(0, MAX); } catch (e) { /* ignore */ }
  const save = () => { try { sessionStorage.setItem(KEY, JSON.stringify(ids)); } catch (e) { /* ignore */ } };
  const all = () => (window.MBApp && window.MBApp.listings ? window.MBApp.listings() : []);
  const find = id => all().find(x => x.id === id);
  const money = n => "KSh " + Number(n || 0).toLocaleString("en-KE");

  const st = document.createElement("style");
  st.textContent = ".mb-cmp{position:absolute;left:6px;bottom:6px;z-index:5;min-height:32px;padding:0 10px;border-radius:999px;border:1px solid rgba(255,255,255,.7);background:rgba(16,26,20,.72);color:#fff;font-family:inherit;font-weight:700;font-size:.72rem;line-height:1;cursor:pointer}.mb-cmp[aria-pressed=true]{background:#2f6b3c;border-color:#2f6b3c}" +
    "#cmpTray{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(14px + env(safe-area-inset-bottom));z-index:99940;display:none;align-items:center;gap:10px;max-width:calc(100vw - 24px);padding:10px 12px;border-radius:16px;background:#101a14;color:#f5f7f4;box-shadow:0 10px 40px rgba(0,0,0,.4)}#cmpTray.on{display:flex}" +
    "#cmpTray span{font-size:.85rem;font-weight:700;white-space:nowrap}#cmpTray button{min-height:44px;padding:0 14px;border-radius:12px;border:1px solid #39a66a;background:#267c4a;color:#fff;font-weight:700;cursor:pointer}#cmpTray .cmp-x{background:transparent;border-color:rgba(255,255,255,.4)}" +
    "#cmpModal{position:fixed;inset:0;z-index:99990;display:none;background:rgba(5,12,8,.65);padding:16px;overflow:auto}#cmpModal.on{display:block}" +
    "#cmpModal .cmp-box{max-width:900px;margin:20px auto;background:#fff;color:#1b2b1f;border-radius:18px;padding:18px;overflow-x:auto}html[data-theme=dark] #cmpModal .cmp-box{background:#101a14;color:#f5f7f4}" +
    "#cmpModal h2{margin:0 0 12px;font-size:1.2rem}#cmpModal table{border-collapse:collapse;width:100%;min-width:0;table-layout:fixed}@media(max-width:600px){#cmpModal th,#cmpModal td{padding:8px 5px;font-size:.78rem;word-break:break-word}#cmpModal th{width:30%;font-size:.72rem;word-break:normal}}#cmpModal th,#cmpModal td{text-align:left;padding:10px;border-bottom:1px solid rgba(120,150,125,.3);vertical-align:top;font-size:.9rem}#cmpModal th{font-weight:700;opacity:.75;width:26%}" +
    "#cmpModal .cmp-close{float:right;min-width:44px;min-height:44px;border-radius:12px;border:1px solid rgba(120,150,125,.5);background:transparent;color:inherit;cursor:pointer}";
  document.head.appendChild(st);

  const tray = document.createElement("div"); tray.id = "cmpTray"; tray.setAttribute("role", "region"); tray.setAttribute("aria-label", "Compare listings");
  const trayText = document.createElement("span"), go = document.createElement("button"), clr = document.createElement("button");
  go.type = clr.type = "button"; go.textContent = "Compare"; clr.textContent = "Clear"; clr.className = "cmp-x";
  tray.append(trayText, go, clr);
  const modal = document.createElement("div"); modal.id = "cmpModal"; modal.setAttribute("role", "dialog"); modal.setAttribute("aria-modal", "true"); modal.setAttribute("aria-label", "Compare listings");
  document.body.append(tray, modal);

  function paint() {
    document.querySelectorAll(".product-card[data-listing-id]").forEach(card => {
      const wrap = card.querySelector(".product-image-wrap"); if (!wrap) return;
      let b = wrap.querySelector(".mb-cmp");
      if (!b) {
        b = document.createElement("button"); b.type = "button"; b.className = "mb-cmp";
        b.addEventListener("click", e => { e.stopPropagation(); toggle(card.dataset.listingId); });
        wrap.appendChild(b);
      }
      const on = ids.includes(card.dataset.listingId);
      b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Added" : "Compare";
      b.setAttribute("aria-label", (on ? "Remove from comparison: " : "Add to comparison: ") + (card.querySelector("h3,h4") ? card.querySelector("h3,h4").textContent : "listing"));
    });
    tray.classList.toggle("on", ids.length > 0);
    trayText.textContent = ids.length + " of " + MAX + " selected";
    go.disabled = ids.length < 2; go.style.opacity = ids.length < 2 ? ".5" : "1";
  }
  function toggle(id) {
    if (ids.includes(id)) ids = ids.filter(x => x !== id);
    else if (ids.length >= MAX) { if (window.showToastMB) window.showToastMB("You can compare up to 3 listings"); return; }
    else ids.push(id);
    save(); paint();
  }
  function show() {
    const items = ids.map(find).filter(Boolean); if (items.length < 2) return;
    modal.textContent = "";
    const box = document.createElement("div"); box.className = "cmp-box";
    const x = document.createElement("button"); x.type = "button"; x.className = "cmp-close"; x.textContent = "Close"; x.setAttribute("aria-label", "Close comparison"); x.addEventListener("click", hide);
    const h = document.createElement("h2"); h.textContent = "Compare listings";
    const t = document.createElement("table");
    const rows = [
      ["Product", i => i.name],
      ["Price", i => money(i.price) + " / " + i.unit],
      ["Available quantity", i => i.qty || "Not stated"],
      ["Location", i => [i.town, i.county].filter(Boolean).join(", ") || "Not stated"],
      ["Condition", i => i.condition || "Not stated"],
      ["Sale type", i => i.sale || "Not stated"],
      ["Seller", i => i.seller || "Not stated"],
      ["Verification", i => i.verified ? "Verified seller" : "Not verified"]
    ];
    const thead = t.createTHead().insertRow(); thead.appendChild(document.createElement("th"));
    items.forEach(() => { const c = document.createElement("th"); thead.appendChild(c); });
    const tb = t.createTBody();
    rows.forEach(r => { const tr = tb.insertRow(); const th = document.createElement("th"); th.scope = "row"; th.textContent = r[0]; tr.appendChild(th); items.forEach(i => { tr.insertCell().textContent = String(r[1](i)); }); });
    t.deleteTHead();
    box.append(x, h, t); modal.append(box); modal.classList.add("on"); x.focus();
  }
  function hide() { modal.classList.remove("on"); }
  go.addEventListener("click", show);
  clr.addEventListener("click", () => { ids = []; save(); paint(); });
  modal.addEventListener("click", e => { if (e.target === modal) hide(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") hide(); });
  document.addEventListener("mb-listings-rendered", paint);
  paint();
})();
