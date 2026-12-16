"use strict";
/* Saved searches: remember a set of filters on THIS device and re-apply it with one tap. No alerts, nothing sent to a server. */
(() => {
  const KEY = "mavunobridge_searches_v1", MAX = 10;
  const MAP = { q: "searchInput", cat: "categoryFilter", county: "locationFilter", sale: "saleFilter", fair: "fairPriceFilter", min: "priceMin", max: "priceMax", qty: "minQty", sort: "sortFilter" };
  const $ = id => document.getElementById(id);
  const chipsEl = $("fxChips"); if (!chipsEl) return;
  let list = [];
  try { const a = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(a)) list = a.filter(x => x && typeof x.name === "string" && x.f && typeof x.f === "object").slice(0, MAX); } catch (e) { /* ignore */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* ignore */ } };

  function current() {
    const f = {};
    Object.keys(MAP).forEach(k => { const e = $(MAP[k]); const v = e ? String(e.value || "").trim() : ""; if (v && v !== "All" && v !== "recommended") f[k] = v; });
    if ($("verifiedFilter") && $("verifiedFilter").checked) f.ver = "1";
    return f;
  }
  const same = (a, b) => JSON.stringify(Object.keys(a).sort().map(k => [k, a[k]])) === JSON.stringify(Object.keys(b).sort().map(k => [k, b[k]]));
  function nameOf() { return [...chipsEl.querySelectorAll(".fx-chip:not(.fx-all)")].map(c => c.firstChild ? c.firstChild.textContent.trim() : "").filter(Boolean).join(" · ").slice(0, 70) || "My search"; }

  function apply(f) {
    Object.keys(MAP).forEach(k => {
      const e = $(MAP[k]); if (!e) return;
      const v = f[k];
      if (e.tagName === "SELECT") { const want = v || (k === "sort" ? "recommended" : "All"); if ([...e.options].some(o => o.value === want)) e.value = want; }
      else e.value = v || "";
    });
    if ($("verifiedFilter")) $("verifiedFilter").checked = f.ver === "1";
    if (window.MBApp) { if (f.cat) window.MBApp.selectCategory(f.cat); else window.MBApp.selectCategory("All"); window.MBApp.render(); }
    document.dispatchEvent(new CustomEvent("mb-filters-changed"));
    const m = $("marketplace"); if (m) m.scrollIntoView({ behavior: "smooth" });
  }

  const st = document.createElement("style");
  st.textContent = ".ss-bar{margin:0 0 12px}.ss-row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.ss-btn{min-height:44px;padding:0 14px;border-radius:999px;border:1px solid rgba(120,150,125,.5);background:transparent;color:inherit;font:inherit;font-weight:700;cursor:pointer}.ss-btn.pri{background:#2f6b3c;border-color:#2f6b3c;color:#fff}" +
    ".ss-list{list-style:none;margin:8px 0 0;padding:0;border:1px solid rgba(120,150,125,.35);border-radius:14px;overflow:hidden}.ss-list li{display:flex;align-items:center;gap:6px;border-bottom:1px solid rgba(120,150,125,.25)}.ss-list li:last-child{border:0}.ss-list .ss-go{flex:1;min-width:0;min-height:48px;padding:0 14px;text-align:left;background:transparent;border:0;color:inherit;font:inherit;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ss-list .ss-del{min-width:48px;min-height:48px;background:transparent;border:0;color:inherit;font-size:1.2rem;cursor:pointer}.ss-note{font-size:.78rem;opacity:.7;margin:6px 2px 0}";
  document.head.appendChild(st);

  const bar = document.createElement("div"); bar.className = "ss-bar";
  const row = document.createElement("div"); row.className = "ss-row";
  const saveBtn = document.createElement("button"); saveBtn.type = "button"; saveBtn.className = "ss-btn pri"; saveBtn.textContent = "Save this search";
  const openBtn = document.createElement("button"); openBtn.type = "button"; openBtn.className = "ss-btn"; openBtn.setAttribute("aria-expanded", "false");
  const box = document.createElement("div"); box.hidden = true;
  row.append(saveBtn, openBtn); bar.append(row, box);
  chipsEl.parentNode.insertBefore(bar, chipsEl.nextSibling);

  function paintList() {
    box.textContent = "";
    if (!list.length) { const p = document.createElement("p"); p.className = "ss-note"; p.textContent = "No saved searches yet. Choose some filters, then tap Save this search."; box.append(p); return; }
    const ul = document.createElement("ul"); ul.className = "ss-list";
    list.forEach(s => {
      const li = document.createElement("li");
      const go = document.createElement("button"); go.type = "button"; go.className = "ss-go"; go.textContent = s.name; go.addEventListener("click", () => apply(s.f));
      const del = document.createElement("button"); del.type = "button"; del.className = "ss-del"; del.textContent = "×"; del.setAttribute("aria-label", "Delete saved search " + s.name);
      del.addEventListener("click", () => { list = list.filter(x => x.id !== s.id); store(); paint(); });
      li.append(go, del); ul.append(li);
    });
    const note = document.createElement("p"); note.className = "ss-note"; note.textContent = "Saved on this device only. Open one to see today's matches. Alerts are not available yet.";
    box.append(ul, note);
  }
  function paint() {
    const cur = current();
    const has = Object.keys(cur).length > 0, dup = list.some(s => same(s.f, cur));
    saveBtn.hidden = !has || dup;
    openBtn.textContent = "Saved searches" + (list.length ? " (" + list.length + ")" : "");
    bar.hidden = !has && !list.length;
    if (!box.hidden) paintList();
  }
  saveBtn.addEventListener("click", () => {
    const f = current(); if (!Object.keys(f).length) return;
    list = [{ id: String(Date.now()), name: nameOf(), f }].concat(list).slice(0, MAX); store();
    box.hidden = false; openBtn.setAttribute("aria-expanded", "true"); paintList(); paint();
  });
  openBtn.addEventListener("click", () => { box.hidden = !box.hidden; openBtn.setAttribute("aria-expanded", String(!box.hidden)); if (!box.hidden) paintList(); });
  new MutationObserver(() => setTimeout(paint, 0)).observe(chipsEl, { childList: true });
  paint();
})();
