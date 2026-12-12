"use strict";

(() => {
  const $ = selector => document.querySelector(selector);
  const db = window.mavunoDb;
  let me = null;
  let categories = [];
  let selected = "all";

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  const stars = avg => {
    const r = Math.max(0, Math.min(5, Math.round(Number(avg) || 0)));
    return "★".repeat(r) + "☆".repeat(5 - r);
  };

  function profileLink(id, name, className) {
    const a = el("a", className || "ts-name", name);
    a.href = "profile.html?id=" + encodeURIComponent(id);
    return a;
  }

  function renderChips() {
    const box = $("#tsChips");
    box.replaceChildren();
    const all = [{ id: "all", name: "Best overall" }, ...categories];
    all.forEach(cat => {
      const b = el("button", "ts-chip" + (cat.id === selected ? " active" : ""), cat.name);
      b.type = "button";
      b.setAttribute("role", "tab");
      b.setAttribute("aria-selected", String(cat.id === selected));
      b.addEventListener("click", () => { selected = cat.id; renderChips(); loadList(); });
      box.append(b);
    });
  }

  function categoryName() {
    const found = categories.find(c => c.id === selected);
    return found ? found.name : "overall";
  }

  function initials(name) {
    return String(name || "?").trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join("") || "?";
  }

  // The top three stand on a green podium: 2nd on the left, 1st in the middle, 3rd on the right.
  function renderPodium(rows) {
    const wrap = el("div", "ts-podium");
    wrap.setAttribute("aria-label", "Top three sellers");
    [1, 0, 2].forEach(i => {
      const r = rows[i];
      if (!r) return;
      const col = el("div", "ts-pod ts-pod-" + (i + 1) + (r.seller_id === me ? " mine" : ""));
      const avatar = el("div", "ts-pod-avatar", initials(r.display_name));
      col.append(avatar);
      col.append(profileLink(r.seller_id, r.display_name, "ts-pod-name"));
      col.append(el("div", "ts-pod-meta", Number(r.avg_rating).toFixed(1) + " \u2605 \u00b7 " + r.review_count + " review" + (Number(r.review_count) === 1 ? "" : "s")));
      if (r.is_verified) col.append(el("span", "ts-verified", "Verified"));
      col.append(el("div", "ts-pod-block", String(i + 1)));
      wrap.append(col);
    });
    return wrap;
  }

  function renderList(rows) {
    const list = $("#tsList");
    const mine = $("#tsMine");
    mine.hidden = true;
    list.replaceChildren();

    if (!rows.length) {
      list.append(el("p", "ex-sub", "No rated sellers here yet. Ratings come from buyers: open a seller's profile and leave one."));
      return;
    }

    list.append(renderPodium(rows));
    let podiumMine = rows.slice(0, 3).findIndex(r => r.seller_id === me);
    if (podiumMine > -1) {
      mine.textContent = "You are ranked #" + (podiumMine + 1) + (selected === "all" ? " overall." : " in " + categoryName() + ".");
      mine.hidden = false;
    }

    rows.forEach((r, i) => {
      if (i < 3) return;
      const row = el("article", "ts-row" + (r.seller_id === me ? " mine" : ""));
      row.append(el("div", "ts-place", String(i + 1)));

      const info = el("div");
      const nameLine = el("div");
      nameLine.append(profileLink(r.seller_id, r.display_name));
      if (r.is_verified) nameLine.append(el("span", "ts-verified", "Verified"));
      const rating = el("div", "ts-meta");
      const s = el("span", "ts-stars", stars(r.avg_rating));
      rating.append(s, " " + Number(r.avg_rating).toFixed(1) + " · " + r.review_count + " review" + (Number(r.review_count) === 1 ? "" : "s"));
      const meta = el("div", "ts-meta", r.active_listings + " live listing" + (Number(r.active_listings) === 1 ? "" : "s") + (r.main_category ? " · " + r.main_category : ""));
      info.append(nameLine, rating, meta);
      row.append(info);

      const cta = el("a", "outline-btn ts-cta", "View and rate");
      cta.href = "profile.html?id=" + encodeURIComponent(r.seller_id);
      row.append(cta);

      list.append(row);

      if (r.seller_id === me) {
        mine.textContent = "You are ranked #" + (i + 1) + (selected === "all" ? " overall." : " in " + categoryName() + ".");
        mine.hidden = false;
      }
    });
  }

  async function loadList() {
    $("#tsList").replaceChildren(el("p", "ex-sub", "Loading sellers..."));
    const { data, error } = await db.rpc("get_top_sellers", {
      p_category: selected === "all" ? null : selected,
      p_limit: 50
    });
    if (error) {
      $("#tsList").replaceChildren(el("p", "ex-msg err", "Could not load the leaderboard: " + error.message));
      return;
    }
    renderList(data || []);
  }

  async function loadLeaders() {
    const box = $("#tsLeaders");
    const { data, error } = await db.rpc("get_category_leaders", { p_per: 3 });
    box.replaceChildren();
    if (error || !data || !data.length) {
      box.append(el("p", "ex-sub", error ? "Could not load category leaders." : "Category leaders appear once sellers have ratings."));
      return;
    }
    const groups = new Map();
    data.forEach(r => {
      if (!groups.has(r.category_id)) groups.set(r.category_id, { name: r.category_name, rows: [] });
      groups.get(r.category_id).rows.push(r);
    });
    groups.forEach(group => {
      const card = el("div", "ts-leader");
      card.append(el("h3", "", group.name));
      const ol = el("ol");
      group.rows.forEach(r => {
        const li = el("li");
        li.append(profileLink(r.seller_id, r.display_name));
        li.append(" · " + Number(r.avg_rating).toFixed(1) + " ★ (" + r.review_count + ")");
        if (r.seller_id === me) li.append(" — you");
        ol.append(li);
      });
      card.append(ol);
      box.append(card);
    });
  }

  async function init() {
    if (!db) { $("#tsList").replaceChildren(el("p", "ex-msg err", "Could not connect. Please refresh.")); return; }
    const [session, cats] = await Promise.all([
      db.auth.getSession(),
      db.from("categories").select("id,name,sort_order").order("sort_order", { ascending: true })
    ]);
    me = session.data && session.data.session ? session.data.session.user.id : null;
    categories = (cats.data || []).map(c => ({ id: c.id, name: c.name }));
    renderChips();
    loadList();
    loadLeaders();
  }

  init();
})();
