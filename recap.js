"use strict";
/* MavunoBridge recap: a "Wrapped"-style story of the last full week, month or year.
   Numbers come only from the database (get_period_recap). Nothing is made up: with no data it says so. */
(() => {
  const $ = s => document.querySelector(s);
  const db = window.mavunoDb;
  const reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const SLIDE_MS = 6000;
  const NAMES = { week: "week", month: "month", year: "year" };

  const qs = new URLSearchParams(location.search);
  if (qs.get("embed") === "1") document.documentElement.classList.add("rc-embed");
  let period = ["week", "month", "year"].includes(qs.get("p")) ? qs.get("p") : "week";
  if (period !== "week") document.querySelectorAll("#rcTabs button").forEach(x => x.setAttribute("aria-selected", String(x.dataset.p === period)));
  let data = null, slides = [], idx = 0, timer = 0, startAt = 0, elapsed = 0, held = false;

  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const initials = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join("") || "?";

  function rangeLabel() {
    const fmt = (d, o) => new Date(d).toLocaleDateString("en-KE", Object.assign({ timeZone: "Africa/Nairobi" }, o));
    const s = new Date(data.start), e = new Date(new Date(data.end).getTime() - 1000);
    if (period === "year") return fmt(s, { year: "numeric" });
    if (period === "month") return fmt(s, { month: "long", year: "numeric" });
    return fmt(s, { day: "numeric", month: "short" }) + " – " + fmt(e, { day: "numeric", month: "short", year: "numeric" });
  }

  function countUp(node, to) {
    if (reduced || to < 2) { node.textContent = String(to); return; }
    const t0 = performance.now(), dur = 900;
    (function step(now) {
      const p = Math.min(1, (now - t0) / dur);
      node.textContent = String(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1 && node.isConnected) requestAnimationFrame(step);
    })(t0);
  }

  function buildSlides() {
    const p = NAMES[period];
    const list = [];
    const orders = Number(data.orders_completed) || 0;

    list.push(() => {
      const f = document.createDocumentFragment();
      f.append(el("div", "rc-eyebrow", "MAVUNOBRIDGE RECAP"));
      const big = el("h2", "rc-big", "Your marketplace, last " + p);
      big.append(el("small", "", rangeLabel()));
      f.append(big);
      return f;
    });

    if (!orders) {
      list.push(() => {
        const f = document.createDocumentFragment();
        f.append(el("div", "rc-eyebrow", "QUIET " + p.toUpperCase()));
        f.append(el("h2", "rc-big", "No completed orders yet"));
        f.append(el("p", "rc-text", "When buyers and sellers mark orders as completed, this recap fills up with real numbers. Be one of the first on the board."));
        const go = el("a", "rc-btn", "Browse the marketplace"); go.href = "index.html#marketplace"; go.style.textDecoration = "none"; go.style.display = "inline-block";
        f.append(go);
        return f;
      });
    } else {
      list.push(() => {
        const f = document.createDocumentFragment();
        f.append(el("div", "rc-eyebrow", "THE NUMBERS"));
        [[data.orders_completed, "orders completed"], [data.active_sellers, "sellers made a sale"], [data.new_listings, "new listings posted"]].forEach(([n, label]) => {
          const row = el("div", "rc-stat"); const b = el("b", "", "0"); row.append(b, el("span", "", label)); f.append(row);
          setTimeout(() => countUp(b, Number(n) || 0), 120);
        });
        return f;
      });

      if ((data.top_products || []).length) {
        list.push(() => {
          const f = document.createDocumentFragment();
          f.append(el("div", "rc-eyebrow", "WHAT PEOPLE BOUGHT"));
          f.append(el("h2", "rc-big", "Most ordered"));
          const max = Math.max(...data.top_products.map(x => x.orders));
          data.top_products.forEach(x => {
            const row = el("div", "rc-bar-row"); const top = el("div", "rc-bar-top");
            top.append(el("span", "", x.product_name), el("span", "", x.orders + (x.orders === 1 ? " order" : " orders")));
            const bar = el("div", "rc-bar"); const i = el("i"); bar.append(i); row.append(top, bar); f.append(row);
            setTimeout(() => { i.style.width = Math.max(8, Math.round(x.orders / max * 100)) + "%"; }, 150);
          });
          return f;
        });
      }

      const top = data.top_sellers || [];
      if (top.length) {
        list.push(() => {
          const f = document.createDocumentFragment();
          f.append(el("div", "rc-eyebrow", "ON THE PODIUM"));
          f.append(el("h2", "rc-big", "Top sellers of the " + p));
          const pod = el("div", "rc-podium");
          [1, 0, 2].forEach(i => {
            const r = top[i]; if (!r) return;
            const c = el("div", "rc-pod p" + (i + 1));
            c.append(el("div", "av", initials(r.display_name)), el("div", "nm", r.display_name), el("div", "ct", r.completed_orders + (r.completed_orders === 1 ? " order" : " orders")), el("div", "bk", String(i + 1)));
            pod.append(c);
          });
          f.append(pod);
          return f;
        });
        list.push(() => {
          const f = document.createDocumentFragment();
          f.append(el("div", "rc-eyebrow", "TOP " + Math.min(10, top.length)));
          f.append(el("h2", "rc-big", "The leaderboard"));
          const ol = el("ol", "rc-list");
          top.forEach((r, i) => {
            const li = el("li"); li.append(el("span", "n", String(i + 1)), el("span", "w", r.display_name + (r.is_verified ? " ✓" : "")), el("span", "c", r.completed_orders + (r.completed_orders === 1 ? " order" : " orders")));
            ol.append(li);
          });
          f.append(ol);
          return f;
        });
      }
    }

    list.push(() => {
      const f = document.createDocumentFragment();
      f.append(el("div", "rc-eyebrow", "SEE YOU NEXT " + p.toUpperCase()));
      f.append(el("h2", "rc-big", "Keep growing your biashara"));
      f.append(el("p", "rc-text", "Complete your orders and earn good reviews to climb the board."));
      const row = el("div");
      const share = el("button", "rc-btn", "Share this recap"); share.type = "button"; share.addEventListener("click", shareRecap);
      const top = el("a", "rc-btn alt", "Top sellers"); top.href = "top-sellers.html";
      row.append(share, top); f.append(row);
      return f;
    });
    return list;
  }

  async function shareRecap() {
    const p = NAMES[period], top = (data.top_sellers || [])[0];
    const text = "MavunoBridge recap, last " + p + " (" + rangeLabel() + "): " + (Number(data.orders_completed) || 0) + " orders completed" + (top ? ", top seller " + top.display_name : "") + ".";
    const url = location.origin + location.pathname;
    try { if (navigator.share) { await navigator.share({ title: "MavunoBridge recap", text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(text + " " + url); $("#rcHint").textContent = "Copied. Paste it anywhere to share."; } catch (e) { $("#rcHint").textContent = text; }
  }

  function bars() {
    const box = $("#rcBars"); box.replaceChildren();
    slides.forEach((_, i) => { const s = el("span", i < idx ? "done" : ""); s.append(el("i")); box.append(s); });
  }

  function show(i) {
    idx = Math.max(0, Math.min(slides.length - 1, i));
    const slide = $("#rcSlide");
    const fresh = slide.cloneNode(false); // restarts the entrance animation
    fresh.append(slides[idx]());
    slide.replaceWith(fresh);
    bars();
    clearTimeout(timer); elapsed = 0;
    if (!reduced && idx < slides.length - 1) run(SLIDE_MS);
  }

  function run(ms) {
    startAt = performance.now(); held = false;
    const fill = document.querySelectorAll("#rcBars span i")[idx];
    if (fill) { fill.style.transition = "none"; fill.style.width = (elapsed / SLIDE_MS * 100) + "%"; void fill.offsetWidth; fill.style.transition = "width " + ms + "ms linear"; fill.style.width = "100%"; }
    timer = setTimeout(() => show(idx + 1), ms);
  }
  function pause() {
    if (reduced || held || idx >= slides.length - 1) return;
    held = true; clearTimeout(timer); elapsed += performance.now() - startAt;
    const fill = document.querySelectorAll("#rcBars span i")[idx];
    if (fill) { const w = fill.getBoundingClientRect().width / fill.parentElement.getBoundingClientRect().width; fill.style.transition = "none"; fill.style.width = (w * 100) + "%"; }
  }
  function resume() { if (!held) return; held = false; run(Math.max(300, SLIDE_MS - elapsed)); }

  async function load() {
    clearTimeout(timer);
    $("#rcSlide").replaceChildren(el("p", "rc-text", "Loading your recap…"));
    $("#rcBars").replaceChildren();
    if (!db) { $("#rcSlide").replaceChildren(el("p", "rc-text", "Could not connect. Please refresh.")); return; }
    const { data: d, error } = await db.rpc("get_period_recap", { p_period: period });
    if (error || !d) { $("#rcSlide").replaceChildren(el("p", "rc-text", "The recap is not ready yet. Please check back soon.")); return; }
    data = d; slides = buildSlides(); show(0);
  }

  $("#rcTabs").addEventListener("click", e => {
    const b = e.target.closest("button[data-p]"); if (!b) return;
    period = b.dataset.p;
    document.querySelectorAll("#rcTabs button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
    load();
  });
  $("#rcNext").addEventListener("click", () => { if (data) show(idx + 1); });
  $("#rcPrev").addEventListener("click", () => { if (data) show(idx - 1); });
  ["pointerdown"].forEach(ev => $("#rcStory").addEventListener(ev, pause));
  ["pointerup", "pointerleave", "pointercancel"].forEach(ev => $("#rcStory").addEventListener(ev, resume));
  document.addEventListener("keydown", e => { if (!data) return; if (e.key === "ArrowRight") show(idx + 1); if (e.key === "ArrowLeft") show(idx - 1); });
  document.addEventListener("visibilitychange", () => { document.hidden ? pause() : resume(); });
  if (reduced) $("#rcHint").textContent = "Use the sides, or the arrow keys, to move through the recap.";
  load();
})();
