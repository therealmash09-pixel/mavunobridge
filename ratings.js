"use strict";

/* Shows each real seller's average rating on the marketplace cards.
   It watches the listing grid (which the page redraws often), asks the database once for the
   listings it has not seen yet, and writes "4.5/5 · 3 reviews" into each card. */
(() => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  const cache = {};            // listingId -> { avg, count } or null when there are no reviews
  const asked = new Set();
  let timer = null;

  function db() {
    return window.mavunoDb || null;
  }

  function paint(grid) {
    grid.querySelectorAll(".product-card").forEach(card => {
      const id = card.dataset.listingId;
      if (!UUID.test(id || "") || !(id in cache)) return;
      const target = card.querySelector(".seller-review-summary");
      if (!target) return;
      const info = cache[id];
      target.textContent = info
        ? "⭐ " + info.avg.toFixed(1) + "/5 · " + info.count + " review" + (info.count === 1 ? "" : "s") + " from buyers"
        : "No reviews yet";
    });
  }

  async function refresh(grid) {
    paint(grid);
    const client = db();
    if (!client) return;
    const missing = [...grid.querySelectorAll(".product-card")]
      .map(card => card.dataset.listingId)
      .filter(id => UUID.test(id || "") && !(id in cache) && !asked.has(id));
    if (!missing.length) return;
    missing.forEach(id => asked.add(id));

    try {
      const { data, error } = await client
        .from("listing_ratings")
        .select("listing_id,avg_rating,review_count")
        .in("listing_id", missing);
      if (error) throw error;
      missing.forEach(id => { cache[id] = null; });
      (data || []).forEach(row => {
        cache[row.listing_id] = { avg: Number(row.avg_rating), count: Number(row.review_count) };
      });
      paint(grid);
    } catch (error) {
      console.warn("Could not load seller ratings", error);
    }
  }

  function start() {
    const grid = document.getElementById("listingGrid");
    if (!grid) return;
    const schedule = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => refresh(grid), 60);
    };
    new MutationObserver(schedule).observe(grid, { childList: true });
    schedule();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
