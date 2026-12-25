(() => {
  "use strict";

  /* =========================================================
     MAVUNOBRIDGE — SELLER SEARCH + PROFILE LINKS
     1. Search box: find a farmer/seller by name.
     2. Every listing card gets a clickable seller name and a
        "Seller profile" button that open profile.html?id=...
     Does not touch app.js.
  ========================================================= */

  const $ = selector => document.querySelector(selector);
  const escapeHTML = value => String(value ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#039;");

  let client = null;
  function getDb() {
    if (client) return client;
    if (window.mavunoDb) { client = window.mavunoDb; return client; }
    if (!window.supabase || !window.MAVUNO_SUPABASE_URL || !window.MAVUNO_SUPABASE_ANON_KEY) return null;
    client = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    return client;
  }

  function addStyles() {
    if ($("#sellerProfileStyles")) return;
    const style = document.createElement("style");
    style.id = "sellerProfileStyles";
    style.textContent = `
      .seller-search { position: relative; max-width: 460px; margin: 0 0 18px; }
      .seller-search .search-box { width: 100%; }
      .seller-search-results { position: absolute; left: 0; right: 0; top: 100%; margin-top: 6px; z-index: 60; overflow: hidden; border: 1px solid #dfe7dc; border-radius: 14px; background: #fff; box-shadow: 0 12px 30px rgba(20, 48, 28, .14); }
      .seller-search-results.hidden { display: none; }
      .seller-result { display: flex; align-items: center; gap: 12px; padding: 11px 14px; border-bottom: 1px solid #eef3ec; color: inherit; text-decoration: none; }
      .seller-result:last-child { border-bottom: 0; }
      .seller-result:hover, .seller-result:focus { background: #f4f8f1; }
      .seller-result-avatar { display: flex; align-items: center; justify-content: center; flex-shrink: 0; width: 36px; height: 36px; border-radius: 50%; background: #2f6b3d; color: #fff; font-weight: 800; }
      .seller-result-name { font-weight: 700; color: #1e402b; }
      .seller-search-empty { padding: 14px; color: #6d796e; font-size: .85rem; }
      .seller-name-link { color: inherit; font-weight: 700; text-decoration: underline; text-decoration-color: #a9c7a0; text-underline-offset: 2px; }
      .seller-name-link:hover { color: #2f6b3d; }
    `;
    document.head.appendChild(style);
  }

  /* ---------------- 1. SELLER SEARCH ---------------- */
  function bindSearch() {
    const input = $("#sellerSearchInput");
    const box = $("#sellerSearchResults");
    if (!input || !box) return;

    let timer = null;
    let lastQuery = "";

    function hideBox() { box.classList.add("hidden"); }

    async function runSearch(query) {
      const db = getDb();
      if (!db) return;
      lastQuery = query;

      // % and _ are wildcards in ilike, so escape them.
      const safe = query.replace(/[%_\\]/g, match => "\\" + match);
      const { data, error } = await db
        .from("profiles")
        .select("id,display_name")
        .ilike("display_name", `%${safe}%`)
        .limit(8);

      if (query !== lastQuery) return; // a newer search is already running

      if (error) {
        console.warn("MavunoBridge: seller search failed", error);
        box.innerHTML = '<div class="seller-search-empty">Search is unavailable right now.</div>';
      } else if (!data || !data.length) {
        box.innerHTML = '<div class="seller-search-empty">No sellers found with that name.</div>';
      } else {
        box.innerHTML = data
          .filter(row => row.display_name)
          .map(row => {
            const name = String(row.display_name);
            return `<a class="seller-result" href="profile.html?id=${encodeURIComponent(row.id)}">
              <span class="seller-result-avatar">${escapeHTML(name.charAt(0).toUpperCase())}</span>
              <span class="seller-result-name">${escapeHTML(name)}</span>
            </a>`;
          }).join("") || '<div class="seller-search-empty">No sellers found with that name.</div>';
      }
      box.classList.remove("hidden");
    }

    input.addEventListener("input", () => {
      window.clearTimeout(timer);
      const query = input.value.trim();
      if (query.length < 2) { hideBox(); return; }
      timer = window.setTimeout(() => runSearch(query), 250);
    });

    input.addEventListener("focus", () => {
      if (box.innerHTML && input.value.trim().length >= 2) box.classList.remove("hidden");
    });

    document.addEventListener("click", event => {
      if (!$("#sellerSearch")?.contains(event.target)) hideBox();
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") hideBox();
    });
  }

  /* ---------------- 2. SELLER LINKS ON LISTING CARDS ---------------- */
  const ownerByListing = {}; // listing id -> seller user id (cached between re-renders)
  let linkTimer = null;

  async function linkSellers() {
    const grid = $("#listingGrid");
    if (!grid) return;

    const cards = [...grid.querySelectorAll(".product-card[data-listing-id]")]
      .filter(card => !card.dataset.sellerLinked);
    if (!cards.length) return;

    const missing = cards
      .map(card => card.dataset.listingId)
      .filter(id => id && !(id in ownerByListing) && !id.startsWith("demo-"));

    if (missing.length) {
      const db = getDb();
      if (db) {
        const { data, error } = await db.from("listings").select("id,user_id").in("id", missing);
        if (!error) (data || []).forEach(row => { ownerByListing[row.id] = row.user_id; });
        else console.warn("MavunoBridge: could not look up sellers", error);
      }
    }

    cards.forEach(card => {
      const ownerId = ownerByListing[card.dataset.listingId];
      if (!ownerId) return;
      card.dataset.sellerLinked = "1";
      const url = "profile.html?id=" + encodeURIComponent(ownerId);

      // "50 kg · Seller name"  ->  "50 kg · <a>Seller name</a>"
      const quantity = card.querySelector(".quantity");
      if (quantity && !quantity.querySelector("a") && quantity.firstChild && quantity.firstChild.nodeType === 3) {
        // Only the first text piece ("50 kg · Name"), so the verified badge and posted date stay as they are.
        const text = quantity.firstChild.textContent;
        const cut = text.lastIndexOf(" · ");
        if (cut !== -1) {
          const link = document.createElement("a");
          link.className = "seller-name-link";
          link.href = url;
          link.title = "View seller profile";
          link.textContent = text.slice(cut + 3);
          quantity.firstChild.textContent = text.slice(0, cut + 3);
          quantity.firstChild.after(link);
        }
      }

      // A clear button in the card actions as well.
      const actions = card.querySelector(".card-actions");
      if (actions && !actions.querySelector(".seller-profile-link")) {
        const button = document.createElement("a");
        button.className = "small seller-profile-link";
        button.href = url;
        button.textContent = "Seller profile";
        actions.appendChild(button);
      }
    });
  }

  function watchGrid() {
    const grid = $("#listingGrid");
    if (!grid || !("MutationObserver" in window)) return;
    // Only direct children (the cards): our own edits inside a card do not retrigger this.
    new MutationObserver(() => {
      window.clearTimeout(linkTimer);
      linkTimer = window.setTimeout(linkSellers, 80);
    }).observe(grid, { childList: true });
    linkSellers();
  }

  function init() {
    addStyles();
    bindSearch();
    watchGrid();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
