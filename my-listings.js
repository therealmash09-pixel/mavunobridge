"use strict";

/* MY LISTINGS — a seller's dashboard.
   Reads every listing owned by the signed-in user (RLS lets owners see
   their own sold/hidden listings too) and lets them edit, mark sold,
   relist or delete. The database enforces ownership; this page is just UI. */

(() => {
  const listEl = document.querySelector("#mlList");
  const statusEl = document.querySelector("#mlStatus");

  const UNITS = ["kg", "piece", "bag", "bunch", "tray", "litre", "animal", "service", "unit"];
  const CONDITIONS = ["Fresh", "Dry", "Processed", "Used", "Other"];
  const LOW_KEY = "mavunobridge_lowstock_v1";
  const lowLimit = () => { try { const n = Number(localStorage.getItem(LOW_KEY)); return Number.isFinite(n) && n >= 0 && localStorage.getItem(LOW_KEY) !== null ? n : 10; } catch (e) { return 10; } };
  const stockNumber = q => { const m = String(q || "").trim().match(/^\d+(?:[.,]\d+)?/); return m ? Number(m[0].replace(",", ".")) : null; };
  const isLow = row => { const n = stockNumber(row.quantity_available); return n !== null && n <= lowLimit(); };
  const SALE_TYPES = [["Retail", "Retail"], ["Bulk", "Bulk"], ["Both", "Retail + bulk"]];

  let client = null;
  let userId = null;
  let rows = [];
  const categoryNames = {};
  const countyNames = {};

  function setStatus(message, isError = false) {
    statusEl.textContent = message || "";
    statusEl.classList.toggle("error", Boolean(isError));
  }

  function money(value) {
    return "KSh " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
  }

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function button(label, className, onClick) {
    const b = el("button", className || "small", label);
    b.type = "button";
    b.addEventListener("click", onClick);
    return b;
  }

  const DAY_MS = 86400000;
  const STALE_AFTER_DAYS = 7;
  function daysSince(iso) {
    const t = Date.parse(iso || "");
    return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / DAY_MS)) : 0;
  }
  // "confirmed" = the last time the seller edited the listing or tapped "Still available"
  function confirmedDaysAgo(row) { return daysSince(row.updated_at || row.created_at); }
  function listingUrl(row) {
    return location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?listing=" + encodeURIComponent(row.id);
  }
  function shareOnWhatsApp(row) {
    const where = [row.town, countyNames[row.county_id]].filter(Boolean).join(", ");
    const text = row.product_name + " for sale: " + money(row.price) + " per " + (row.price_unit || "unit") +
      (where ? ", " + where : "") + ". See it on MavunoBridge: " + listingUrl(row);
    window.open("https://wa.me/?text=" + encodeURIComponent(text), "_blank", "noopener");
  }

  async function loadLookups() {
    const [cats, counties] = await Promise.all([
      client.from("categories").select("id,name"),
      client.from("counties").select("*")
    ]);
    (cats.data || []).forEach(row => { categoryNames[row.id] = row.name; });
    (counties.data || []).forEach(row => {
      countyNames[row.id] = row.name || row.county_name || row.title || "";
    });
  }

  async function loadMine() {
    const base = "id,category_id,county_id,product_name,town,price,price_unit,quantity_available,sale_type,condition,description,image_url,status,created_at,updated_at";
    const run = cols => client.from("listings").select(cols).eq("user_id", userId).order("created_at", { ascending: false });
    let { data, error } = await run(base + ",availability,expected_harvest");
    if (error) ({ data, error } = await run(base)); // harvest columns not added yet
    if (error) throw error;
    rows = data || [];
  }

  function emptyState(message, linkText, href) {
    listEl.replaceChildren();
    const box = el("div", "panel ml-empty");
    box.append(el("p", "", message));
    if (linkText) {
      const a = el("a", "button primary", linkText);
      a.href = href;
      box.append(a);
    }
    listEl.append(box);
  }

  async function updateListing(row, changes, successMessage) {
    setStatus("Saving...");
    const { error } = await client.from("listings").update(changes).eq("id", row.id).eq("user_id", userId);
    if (error) {
      console.error(error);
      setStatus(
        error.code === "23514"
          ? "The database didn't accept that value (" + error.message + ")."
          : "Could not save: " + error.message,
        true
      );
      return false;
    }
    Object.assign(row, changes);
    setStatus(successMessage);
    render();
    return true;
  }

  async function deleteListing(row) {
    if (!window.confirm(`Delete "${row.product_name}"? This cannot be undone.`)) return;
    setStatus("Deleting...");
    const { error } = await client.from("listings").delete().eq("id", row.id).eq("user_id", userId);
    if (error) {
      console.error(error);
      setStatus("Could not delete: " + error.message, true);
      return;
    }
    rows = rows.filter(r => r.id !== row.id);
    setStatus("Listing deleted.");
    render();
  }

  function buildEditor(row, card) {
    const form = el("form", "ml-edit");

    const nameLabel = el("label", "", "Product name");
    const nameInput = el("input");
    nameInput.value = row.product_name || "";
    nameInput.maxLength = 120;
    nameInput.required = true;
    nameLabel.append(nameInput);

    const priceLabel = el("label", "", "Price (KSh)");
    const priceInput = el("input");
    priceInput.type = "number";
    priceInput.min = "1";
    priceInput.step = "any";
    priceInput.value = row.price;
    priceInput.required = true;
    priceLabel.append(priceInput);

    const unitLabel = el("label", "", "Price unit");
    const unitSelect = el("select");
    const units = UNITS.includes(row.price_unit) ? UNITS : [...UNITS, row.price_unit].filter(Boolean);
    units.forEach(u => unitSelect.add(new Option("Per " + u, u)));
    unitSelect.value = row.price_unit || "kg";
    unitLabel.append(unitSelect);

    const qtyLabel = el("label", "", "Quantity available");
    const qtyInput = el("input");
    qtyInput.value = row.quantity_available || "";
    qtyInput.maxLength = 60;
    qtyLabel.append(qtyInput);

    const saleLabel = el("label", "", "Sale type");
    const saleSelect = el("select");
    SALE_TYPES.forEach(([value, label]) => saleSelect.add(new Option(label, value)));
    saleSelect.value = row.sale_type || "Both";
    saleLabel.append(saleSelect);

    const condLabel = el("label", "", "Condition");
    const condSelect = el("select");
    CONDITIONS.forEach(c => condSelect.add(new Option(c, c)));
    if (row.condition && !CONDITIONS.includes(row.condition)) condSelect.add(new Option(row.condition, row.condition));
    condSelect.value = row.condition || "Fresh";
    condLabel.append(condSelect);

    const hasHarvest = "availability" in row;
    const availLabel = el("label", "", "Availability");
    const availSelect = el("select");
    availSelect.add(new Option("In stock now (confirmed)", "available"));
    availSelect.add(new Option("Harvest expected (estimate)", "harvest_soon"));
    availSelect.value = row.availability === "harvest_soon" ? "harvest_soon" : "available";
    availLabel.append(availSelect);
    const dateLabel = el("label", "", "Expected harvest date");
    const dateInput = el("input"); dateInput.type = "date"; dateInput.value = row.expected_harvest || "";
    dateLabel.append(dateInput);
    const syncDate = () => { dateLabel.hidden = availSelect.value !== "harvest_soon"; };
    availSelect.addEventListener("change", syncDate); syncDate();

    const descLabel = el("label", "", "Description");
    const descInput = el("textarea");
    descInput.rows = 3;
    descInput.maxLength = 600;
    descInput.value = row.description || "";
    descLabel.append(descInput);

    const actions = el("div", "ml-actions");
    actions.style.padding = "0";
    const save = el("button", "small primary", "Save changes");
    save.type = "submit";
    actions.append(save, button("Cancel", "small", () => render()));

    form.append(nameLabel, priceLabel, unitLabel, qtyLabel, saleLabel, condLabel, ...(hasHarvest ? [availLabel, dateLabel] : []), descLabel, actions);

    form.addEventListener("submit", async event => {
      event.preventDefault();
      const price = Number(priceInput.value);
      if (!nameInput.value.trim()) { setStatus("Please enter a product name.", true); return; }
      if (!Number.isFinite(price) || price <= 0) { setStatus("Please enter a valid price.", true); return; }
      if (hasHarvest && availSelect.value === "harvest_soon" && !dateInput.value) { setStatus("Please choose the expected harvest date.", true); return; }
      await updateListing(row, {
        ...(hasHarvest ? { availability: availSelect.value, expected_harvest: availSelect.value === "harvest_soon" ? dateInput.value : null } : {}),
        product_name: nameInput.value.trim(),
        price,
        price_unit: unitSelect.value,
        quantity_available: qtyInput.value.trim() || null,
        sale_type: saleSelect.value,
        condition: condSelect.value,
        description: descInput.value.trim() || null
      }, "Listing updated.");
    });

    card.append(form);
  }

  function buildQuick(row) {
    const f = el("form", "ml-edit ml-quick");
    f.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;align-items:end;padding:0 14px 8px";
    const mk = (label, val, type) => { const l = el("label", "", label); l.style.cssText = "flex:1 1 90px;min-width:0;margin:0"; const i = el("input"); i.type = type; i.value = val; if (type === "number") { i.min = "1"; i.step = "any"; } else i.maxLength = 60; i.style.cssText = "width:100%;min-width:0;box-sizing:border-box"; l.append(i); return [l, i]; };
    const [pl, pi] = mk("Price (KSh)", row.price, "number"), [ql, qi] = mk("Stock", row.quantity_available || "", "text");
    const b = el("button", "small primary", "Update"); b.type = "submit";
    f.append(pl, ql, b);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      const price = Number(pi.value);
      if (!Number.isFinite(price) || price <= 0) { setStatus("Please enter a valid price.", true); return; }
      await updateListing(row, { price, quantity_available: qi.value.trim() || null }, "Price and stock updated.");
    });
    return f;
  }

  function lowBar() {
    const bar = el("div", "ml-lowbar");
    bar.style.cssText = "grid-column:1/-1;display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 12px;font-size:.9rem";
    const n = rows.filter(r => (r.status || "active") === "active" && isLow(r)).length;
    bar.append(el("span", "", n ? n + " listing" + (n === 1 ? "" : "s") + " low on stock." : "No listings low on stock."));
    const l = el("label", "", "Remind me at or below: "); const i = el("input"); i.type = "number"; i.min = "0"; i.value = lowLimit(); i.style.cssText = "width:80px;min-height:40px;margin-left:6px";
    i.addEventListener("change", () => { try { localStorage.setItem(LOW_KEY, String(Math.max(0, Number(i.value) || 0))); } catch (e) { /* ignore */ } render(); });
    l.append(i); bar.append(l);
    return bar;
  }

  function buildCard(row) {
    const card = el("article", "ml-card");

    if (row.image_url) {
      const img = el("img");
      img.src = row.image_url;
      img.alt = `${row.product_name} photo`;
      img.loading = "lazy";
      img.addEventListener("error", () => img.replaceWith(el("div", "ml-noimg", "Photo not available")), { once: true });
      card.append(img);
    } else {
      card.append(el("div", "ml-noimg", "No photo"));
    }

    const body = el("div", "ml-body");
    const status = row.status || "active";
    const badge = el("span", "ml-badge" + (status === "sold" ? " sold" : status === "active" ? "" : " hidden-status"),
      status === "active" ? "Live" : status === "sold" ? "Sold" : status);

    body.append(
      badge,
      ...(status === "active" && isLow(row) ? [el("span", "ml-badge hidden-status", "Low stock")] : []),
      el("h3", "", row.product_name),
      el("p", "ml-price", `${money(row.price)} / ${row.price_unit || "unit"}`),
      el("p", "ml-meta", [categoryNames[row.category_id], [row.town, countyNames[row.county_id]].filter(Boolean).join(", ")].filter(Boolean).join(" · ")),
      el("p", "ml-meta", `${row.quantity_available || "Quantity not set"} · posted ${new Date(row.created_at).toLocaleDateString("en-KE")}`),
      ...(status === "active" && confirmedDaysAgo(row) >= STALE_AFTER_DAYS
        ? [el("p", "ml-stale", `Last confirmed ${confirmedDaysAgo(row)} days ago. Is it still available?`)]
        : [])
    );
    card.append(body);

    if (status === "active") card.append(buildQuick(row));
    const actions = el("div", "ml-actions");
    actions.append(button("Edit", "small", () => {
      card.querySelector(".ml-actions")?.remove();
      buildEditor(row, card);
    }));
    if (status === "active") {
      actions.append(button("Share on WhatsApp", "small ml-wa", () => shareOnWhatsApp(row)));
      if (confirmedDaysAgo(row) >= STALE_AFTER_DAYS) {
        actions.append(button("Yes, still available", "small ml-fresh",
          () => updateListing(row, { updated_at: new Date().toISOString() }, "Thank you. Your listing is marked as confirmed today.")));
      }
      actions.append(button("Mark sold / unavailable", "small", () => updateListing(row, { status: "sold" }, "Marked as sold / unavailable.")));
    } else {
      actions.append(button("Relist", "small primary", () => updateListing(row, { status: "active" }, "Listing is live again.")));
    }
    actions.append(button("Delete", "small danger", () => deleteListing(row)));
    card.append(actions);

    return card;
  }

  function render() {
    if (!rows.length) {
      emptyState("You haven't posted any listings yet.", "+ Post your first listing", "index.html#marketplace");
      return;
    }
    listEl.replaceChildren(lowBar(), ...rows.map(buildCard));
  }

  async function start() {
    if (!window.supabase || !window.MAVUNO_SUPABASE_URL || !window.MAVUNO_SUPABASE_ANON_KEY) {
      setStatus("Could not connect to the database. Please refresh the page.", true);
      return;
    }
    client = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });

    try {
      const { data } = await client.auth.getSession();
      const session = data?.session;
      if (!session) {
        emptyState("Please sign in to see your listings.", "Sign in", "login.html");
        return;
      }
      userId = session.user.id;

      setStatus("Loading your listings...");
      await loadLookups();
      await loadMine();
      setStatus("");
      render();
    } catch (error) {
      console.error("MavunoBridge: could not load my listings", error);
      setStatus("Could not load your listings: " + (error.message || "unknown error"), true);
    }
  }

  start();
})();
