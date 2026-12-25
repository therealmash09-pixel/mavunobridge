"use strict";
/* Home rows built ONLY from real listings. A row with fewer than 2 items is not shown. */
(() => {
  const grid = document.getElementById("listingGrid"); if (!grid) return;
  const money = n => "KSh " + Number(n || 0).toLocaleString("en-KE");
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => (/^(https:\/\/|data:image\/|images\/)/.test(u || "") ? u : "");

  const wrap = document.createElement("div"); wrap.className = "mbs-wrap"; wrap.id = "mbsWrap";
  const sk = document.createElement("div"); sk.className = "mbs-sk"; sk.id = "skGrid"; sk.setAttribute("aria-hidden", "true");
  sk.innerHTML = "<i></i><i></i><i></i><i></i><i></i><i></i>";
  grid.parentNode.insertBefore(sk, grid); grid.parentNode.insertBefore(wrap, sk);
  let rendered = false;
  // put the category pictures inside the filter box (replaces the Category dropdown look)
  (function moveCats() {
    const cg = document.getElementById("categoryGrid"), panel = document.querySelector(".filters");
    if (!cg || !panel || cg.closest(".fx-cats")) return;
    const box = document.createElement("div"); box.className = "fx-cats";
    const lab = document.createElement("span"); lab.className = "fx-cats-title"; lab.innerHTML = "<b>Explore Categories</b><small>Discover products, produce and agricultural services.</small>";
    box.append(lab, cg);
    const first = panel.querySelector(".filter-control");
    panel.insertBefore(box, first);
    const sel = document.getElementById("categoryFilter");
    if (sel) { const l = sel.closest("label"); if (l) l.classList.add("fx-hide"); }
  })();

  const filtering = () => {
    if (window.MBSaved && window.MBSaved.only()) return true;
    const chips = document.querySelectorAll("#fxChips > *").length;
    const q = (document.getElementById("searchInput") || {}).value;
    return chips > 0 || !!(q && q.trim());
  };
  const rules = [
    { title: "Recently viewed", pick: (all, ids) => ids.map(id => all.find(x => x.id === id)).filter(Boolean) , recent: true },
    { title: "Recently listed", pick: all => all.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 12) },
    { title: "Best bulk deals", pick: all => all.filter(x => /bulk|wholesale/i.test(x.sale || "")).slice(0, 12), see: { sale: "Bulk" } },
    { title: "Fresh from the farm", pick: all => all.filter(x => Date.now() - (x.createdAt || 0) < 7 * 864e5 && /fresh/i.test(x.condition || "")).slice(0, 12) },
    { title: "Inputs and equipment", pick: all => all.filter(x => /input|seed|fertili[sz]er|equipment|tool|machin/i.test(x.category || "")).slice(0, 12), cat: true },
    { title: "Farm services", pick: all => all.filter(x => /service|transport|storage|vet/i.test(x.category || "")).slice(0, 12), cat: true }
  ];

  function tile(x) {
    const img = safeUrl(window.MBApp.photo ? window.MBApp.photo(x) : x.image);
    return '<button type="button" class="mbs-tile" data-id="' + esc(x.id) + '">' + (img ? '<img src="' + esc(img) + '" alt="" loading="lazy" decoding="async" width="180" height="180">' : "") +
      "<span>" + esc(x.name) + "</span><b>" + money(x.price) + "/" + esc(x.unit) + "</b></button>";
  }
  function build() {
    if (!window.MBApp || !window.MBApp.listings) return;
    if (!rendered) { rendered = true; sk.remove(); }
    if (filtering()) { wrap.innerHTML = ""; return; }
    const all = window.MBApp.listings().filter(x => !x.demo);
    const ids = window.MBSaved ? window.MBSaved.recent() : [];
    let html = "";
    rules.forEach((r, i) => {
      const items = r.pick(all, ids); if (items.length < 2 || (!r.recent && items.length >= all.length && all.length <= 12)) return;
      html += '<section class="mbs-row"><div class="mbs-head"><h3>' + r.title + "</h3>" +
        (r.see ? '<button type="button" data-see="' + i + '">See all</button>' : "") + '</div><div class="mbs-track">' + items.map(tile).join("") + "</div></section>";
    });
    wrap.innerHTML = html;
  }
  wrap.addEventListener("click", e => {
    const t = e.target.closest(".mbs-tile"); if (t) { window.MBApp.showListing(t.dataset.id); return; }
    const s = e.target.closest("[data-see]");
    if (s) { const sel = document.getElementById("saleFilter"); if (sel) { sel.value = "Bulk"; sel.dispatchEvent(new Event("change", { bubbles: true })); } }
  });
  document.addEventListener("mb-listings-rendered", build);
  document.addEventListener("input", () => setTimeout(build, 0));
  document.addEventListener("mb-filters-changed", () => setTimeout(build, 0));
  setTimeout(() => { if (!rendered) sk.remove(); }, 12000);
})();
