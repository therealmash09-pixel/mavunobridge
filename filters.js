"use strict";
/* Marketplace discovery: phone filter drawer, price / quantity / verified filters, filter chips,
   natural-language search ("bulk maize Trans Nzoia under 5000") and shareable filter links. */
(() => {
  const $ = s => document.querySelector(s), $$ = s => [].slice.call(document.querySelectorAll(s));
  const panel = $(".filters"), search = $("#searchInput");
  if (!panel || !search) return;
  const app = () => window.MBApp;
  const norm = s => String(s || "").toLowerCase().replace(/['’`]/g, "").replace(/\s+/g, " ").trim();

  /* ---------- 1. build the extra controls ---------- */
  const sortLabel = $("#sortFilter") && $("#sortFilter").closest("label");
  const extra = document.createElement("div"); extra.className = "fx-extra";
  extra.innerHTML =
    '<label class="filter-control fx-price"><span>Price (KSh)</span><div class="fx-pair"><input id="priceMin" type="number" inputmode="numeric" min="0" placeholder="Min" aria-label="Lowest price"><input id="priceMax" type="number" inputmode="numeric" min="0" placeholder="Max" aria-label="Highest price"></div></label>' +
    '<label class="filter-control"><span>Minimum quantity</span><input id="minQty" type="number" inputmode="numeric" min="0" placeholder="e.g. 50" aria-label="Minimum quantity available"></label>' +
    '<label class="fx-check"><input id="verifiedFilter" type="checkbox"><span>Verified sellers only</span></label>';
  if (sortLabel) sortLabel.before(extra); else panel.append(extra);

  /* ---------- 2. top bar: search + Filters button, chips ---------- */
  const top = document.createElement("div"); top.className = "fx-top";
  const searchBox = search.closest(".search-box");
  panel.before(top); if (searchBox) top.append(searchBox);
  const btn = document.createElement("button"); btn.type = "button"; btn.id = "fxOpen"; btn.className = "fx-open outline-btn";
  btn.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 6h16M7 12h10M10 18h4"/></svg><span>Filters</span><b id="fxCount" hidden>0</b>';
  top.append(btn);
  const chips = document.createElement("div"); chips.id = "fxChips"; chips.className = "fx-chips"; chips.setAttribute("aria-label", "Active filters");
  top.after(chips);
  // sheet header / footer (shown on phones only)
  const head = document.createElement("div"); head.className = "fx-sheet-head";
  head.innerHTML = '<strong>Filters</strong><button type="button" class="fx-x" aria-label="Close filters"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>';
  panel.prepend(head);
  const foot = document.createElement("div"); foot.className = "fx-sheet-foot";
  foot.innerHTML = '<button type="button" class="fx-clear outline-btn">Clear all</button><button type="button" class="fx-done primary-btn">Show results</button>';
  panel.append(foot);
  const back = document.createElement("div"); back.id = "fxBack"; document.body.append(back);

  const openSheet = () => { document.body.classList.add("fx-open-sheet"); };
  const closeSheet = () => { document.body.classList.remove("fx-open-sheet"); };
  btn.addEventListener("click", openSheet);
  back.addEventListener("click", closeSheet);
  head.querySelector(".fx-x").addEventListener("click", closeSheet);
  foot.querySelector(".fx-done").addEventListener("click", closeSheet);
  foot.querySelector(".fx-clear").addEventListener("click", () => { app() && app().clear(); });
  document.addEventListener("keydown", e => { if (e.key === "Escape") closeSheet(); });

  /* ---------- 3. chips ---------- */
  const val = id => { const e = document.getElementById(id); return e ? e.value : ""; };
  const optText = id => { const e = document.getElementById(id); return e && e.selectedOptions[0] ? e.selectedOptions[0].textContent.trim() : ""; };
  function active() {
    const out = [];
    if (val("searchInput").trim()) out.push({ label: "“" + val("searchInput").trim() + "”", clear() { search.value = ""; } });
    if (val("categoryFilter") && val("categoryFilter") !== "All") out.push({ label: val("categoryFilter"), clear() { app().selectCategory("All"); }, own: true });
    if (val("locationFilter") && val("locationFilter") !== "All") out.push({ label: val("locationFilter"), clear() { $("#locationFilter").value = "All"; } });
    if (val("saleFilter") && val("saleFilter") !== "All") out.push({ label: optText("saleFilter"), clear() { $("#saleFilter").value = "All"; } });
    if (val("fairPriceFilter") && val("fairPriceFilter") !== "All") out.push({ label: optText("fairPriceFilter"), clear() { $("#fairPriceFilter").value = "All"; } });
    const lo = val("priceMin"), hi = val("priceMax");
    if (lo || hi) out.push({ label: "KSh " + (lo || "0") + (hi ? " – " + hi : "+"), clear() { $("#priceMin").value = ""; $("#priceMax").value = ""; } });
    if (val("minQty")) out.push({ label: "At least " + val("minQty") + " in stock", clear() { $("#minQty").value = ""; } });
    if (window.MBSaved && window.MBSaved.only()) out.push({ label: "Saved only", clear() { window.MBSaved.setOnly(false); } });
    if ($("#verifiedFilter").checked) out.push({ label: "Verified sellers", clear() { $("#verifiedFilter").checked = false; } });
    return out;
  }
  function paintChips() {
    const list = active();
    chips.replaceChildren();
    list.forEach(a => {
      const c = document.createElement("button"); c.type = "button"; c.className = "fx-chip";
      c.setAttribute("aria-label", "Remove filter " + a.label);
      c.append(document.createTextNode(a.label + " "));
      const x = document.createElement("span"); x.setAttribute("aria-hidden", "true"); x.textContent = "×"; c.append(x);
      c.addEventListener("click", () => { a.clear(); if (!a.own) app() && app().render(); });
      chips.append(c);
    });
    if (list.length > 1) { const all = document.createElement("button"); all.type = "button"; all.className = "fx-chip fx-all"; all.textContent = "Clear all"; all.addEventListener("click", () => app() && app().clear()); chips.append(all); }
    const n = list.filter(a => a.label[0] !== "“").length;
    const badge = $("#fxCount"); badge.textContent = String(n); badge.hidden = n === 0;
    syncUrl();
  }

  /* ---------- 4. shareable links ---------- */
  const MAP = { q: "searchInput", cat: "categoryFilter", county: "locationFilter", sale: "saleFilter", fair: "fairPriceFilter", min: "priceMin", max: "priceMax", qty: "minQty", sort: "sortFilter" };
  let urlTimer;
  function syncUrl() {
    clearTimeout(urlTimer);
    urlTimer = setTimeout(() => {
      try {
        const u = new URL(location.href);
        Object.keys(MAP).forEach(k => { const v = val(MAP[k]); const dflt = (v === "All" || v === "recommended"); if (v && !dflt) u.searchParams.set(k, v); else u.searchParams.delete(k); });
        if ($("#verifiedFilter").checked) u.searchParams.set("ver", "1"); else u.searchParams.delete("ver");
        history.replaceState(null, "", u.pathname + u.search + u.hash);
      } catch (e) { /* ignore */ }
    }, 250);
  }
  function applyUrl() {
    const p = new URLSearchParams(location.search); let any = false;
    Object.keys(MAP).forEach(k => {
      const v = p.get(k); const el = document.getElementById(MAP[k]); if (!v || !el) return;
      if (el.tagName === "SELECT") { if ([...el.options].some(o => o.value === v)) { el.value = v; any = true; } } else { el.value = v; any = true; }
    });
    if (p.get("ver") === "1") { $("#verifiedFilter").checked = true; any = true; }
    if (p.get("cat") && app()) app().selectCategory(p.get("cat"));
    if (any && app()) app().render();
  }

  /* ---------- 5. natural-language search ---------- */
  function understand() {
    let text = " " + norm(search.value) + " ";
    if (text.trim().length < 3) return;
    let changed = false;
    const county = $("#locationFilter");
    if (county) [...county.options].filter(o => o.value !== "All").sort((a, b) => b.value.length - a.value.length).some(o => {
      const k = " " + norm(o.value) + " "; if (text.includes(k)) { county.value = o.value; text = text.replace(k, " "); changed = true; return true; } return false;
    });
    const cat = $("#categoryFilter");
    if (cat) [...cat.options].filter(o => o.value !== "All").sort((a, b) => b.value.length - a.value.length).some(o => {
      const k = " " + norm(o.value) + " "; if (text.includes(k)) { app() && app().selectCategory(o.value); text = text.replace(k, " "); changed = true; return true; } return false;
    });
    const sale = $("#saleFilter");
    if (sale) {
      if (/ (bulk|wholesale) /.test(text)) { sale.value = "Bulk"; text = text.replace(/ (bulk|wholesale) /, " "); changed = true; }
      else if (/ retail /.test(text)) { sale.value = "Retail"; text = text.replace(/ retail /, " "); changed = true; }
    }
    let m = text.match(/ (under|below|less than|max|cheaper than) (?:ksh |kes )?(\d[\d,]*) /);
    if (m) { $("#priceMax").value = m[2].replace(/,/g, ""); text = text.replace(m[0], " "); changed = true; }
    m = text.match(/ (over|above|more than|min|from) (?:ksh |kes )?(\d[\d,]*) /);
    if (m) { $("#priceMin").value = m[2].replace(/,/g, ""); text = text.replace(m[0], " "); changed = true; }
    if (/ (fresh|new|recent|recently|latest|newest) /.test(text)) { $("#sortFilter").value = "newest"; text = text.replace(/ (fresh|new|recent|recently|latest|newest|harvested|listed) /g, " "); changed = true; }
    if (!changed) return;
    text = text.replace(/ (in|at|near|for|sale|available|from|the|a) /g, " ").replace(/\s+/g, " ").trim();
    search.value = text;
    app() && app().render();
  }
  search.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); understand(); search.blur(); } });
  search.addEventListener("search", understand);

  /* ---------- wiring ---------- */
  ["input", "change"].forEach(ev => { panel.addEventListener(ev, () => setTimeout(paintChips, 0)); search.addEventListener(ev, () => setTimeout(paintChips, 0)); });
  document.addEventListener("mb-filters-changed", paintChips);
  const grid = $("#listingGrid"); if (grid) new MutationObserver(() => { clearTimeout(grid._fx); grid._fx = setTimeout(paintChips, 60); }).observe(grid, { childList: true });
  // the county list is filled after the page loads: apply a shared link once it is ready
  let tries = 0; const wait = setInterval(() => { const c = $("#locationFilter"); if ((c && c.options.length > 1 && app()) || ++tries > 30) { clearInterval(wait); applyUrl(); paintChips(); } }, 200);
})();
