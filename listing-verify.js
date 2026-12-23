/* MavunoBridge: category suggestions and listing check messages */
(function () {
  "use strict";

  // Order matters: the first match wins ("chicken manure" is an input, not livestock).
  const WORDS = [
    ["Farmer Services", "ploughing|plowing|kulima|tractor hire|spraying service|vet service|veterinary service|transport service|harvesting service|artificial insemination|for hire"],
    ["Agricultural Inputs", "fertiliser|fertilizer|mbolea|manure|seedling|miche|seed|mbegu|pesticide|herbicide|animal feed|chicken feed|dairy meal|bran|hay|silage"],
    ["Farm Tools & Equipment", "tractor|jembe|hoe|panga|sprayer|wheelbarrow|water pump|irrigation|drip line|chaff cutter|incubator|plough|shovel|rake"],
    ["Livestock Produce", "milk|maziwa|egg|mayai|honey|asali|meat|nyama|wool|ghee|yoghurt"],
    ["Spices", "black pepper|ginger|tangawizi|turmeric|garlic|kitunguu saumu|cinnamon|clove|cardamom|pilipili|chilli"],
    ["Vegetables", "french bean|tomato|nyanya|sukuma|kale|cabbage|kabichi|onion|kitunguu|spinach|carrot|karoti|capsicum|hoho|managu|terere"],
    ["Livestock", "cow|ng'ombe|heifer|bull|calf|goat|mbuzi|sheep|kondoo|chicken|kuku|chick|pig|nguruwe|rabbit|sungura|donkey|punda|camel"],
    ["Fruits", "banana|ndizi|mango|maembe|avocado|parachichi|orange|machungwa|pawpaw|papai|pineapple|nanasi|watermelon|tikiti|passion|dragon fruit|apple|guava"],
    ["Nuts", "groundnut|njugu|peanut|macadamia|cashew|korosho|coconut|nazi"],
    ["Legumes", "bean|maharagwe|ndengu|green gram|cowpea|kunde|pigeon pea|mbaazi|pea|lentil|soya"],
    ["Starchy Foods", "potato|viazi|cassava|muhogo|yam|nduma|arrowroot|plantain|matoke"],
    ["Cereals", "maize|mahindi|wheat|ngano|rice|mchele|sorghum|mtama|millet|wimbi|barley|oats"],
    ["Herbal Products", "moringa|aloe|neem|mwarobaini|herbal|stevia|rosemary"]
  ];

  // True when the two words differ by at most one letter.
  function near(a, b) {
    if (a === b) return true;
    if (Math.min(a.length, b.length) < 5 || Math.abs(a.length - b.length) > 1) return false;
    let i = 0, j = 0, misses = 0;
    while (i < a.length && j < b.length) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++misses > 1) return false;
      if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
    }
    return misses + (a.length - i) + (b.length - j) <= 1;
  }

  function suggest(title) {
    const words = String(title || "").toLowerCase().replace(/[^a-z' ]+/g, " ").split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const text = " " + words.join(" ") + " ";
    for (const exact of [true, false]) {
      for (const [category, list] of WORDS) {
        const hit = list.split("|").some(term => exact
          ? [term, term + "s", term + "es"].some(t => text.includes(" " + t + " "))
          : !term.includes(" ") && words.some(w => near(w, term)));
        if (hit) return { category, exact };
      }
    }
    return null;
  }
  window.MBVerify = { suggest };
  if (typeof document === "undefined") return;

  let db = window.mavunoDb;
  if (!db && window.supabase && window.MAVUNO_SUPABASE_URL) {
    db = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY);
  }

  const make = (tag, text, css) => {
    const node = document.createElement(tag);
    if (text) node.textContent = text;
    if (css) node.style.cssText = css;
    return node;
  };
  const BUTTON = "min-height:40px;padding:6px 14px;margin:6px 6px 0 0;border:1px solid currentColor;border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer";

  /* ---------- Suggestions while the seller types ---------- */
  const nameInput = document.getElementById("productName");
  const select = document.getElementById("productCategory");
  if (nameInput && select) {
    const hint = make("div", "", "font-size:.85rem;margin-top:4px");
    hint.setAttribute("aria-live", "polite");
    nameInput.closest("label").after(hint);
    let timer, autoPicked = "";
    const choose = value => {
      select.value = value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    };
    const update = () => {
      hint.textContent = "";
      const found = suggest(nameInput.value);
      const option = found && Array.from(select.options).find(o => o.value === found.category);
      if (!option) return;
      // Fill an empty box only, or change a choice that we made ourselves.
      if (found.exact && (!select.value || select.value === autoPicked)) {
        choose(option.value);
        autoPicked = option.value;
      }
      if (select.value === option.value) {
        hint.textContent = "Category: " + found.category;
      } else {
        hint.append("This looks like " + found.category + ". ");
        const use = make("button", "Use " + found.category, BUTTON);
        use.type = "button";
        use.addEventListener("click", () => { choose(option.value); update(); });
        hint.append(use);
      }
    };
    nameInput.addEventListener("input", () => { clearTimeout(timer); timer = setTimeout(update, 500); });
    select.addEventListener("change", e => { if (e.isTrusted) { autoPicked = ""; update(); } });
    nameInput.form?.addEventListener("reset", () => { hint.textContent = ""; autoPicked = ""; });
  }

  if (!db) return;

  /* ---------- Checking and results ---------- */
  const panel = make("section", "", "position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:100000;max-width:460px;max-height:55vh;overflow:auto;margin:auto;padding:14px 16px;border-radius:14px;box-shadow:0 8px 30px rgba(0,0,0,.35);background:#173d27;color:#f3fbf4;font-size:.92rem");
  panel.setAttribute("role", "status");
  panel.hidden = true;
  const list = make("div");
  const close = make("button", "Close", BUTTON);
  close.type = "button";
  close.addEventListener("click", () => { panel.hidden = true; });
  panel.append(list, close);
  document.body.append(panel);

  const cards = new Map();
  function show(row, title, lines, retry) {
    let card = cards.get(row.id);
    if (!card) {
      card = make("div", "", "margin-bottom:10px");
      cards.set(row.id, card);
      list.append(card);
    }
    card.textContent = "";
    card.append(make("strong", row.product_name + ": " + title));
    lines.forEach(line => card.append(make("div", line, "margin-top:4px")));
    if (retry) {
      const again = make("button", "Try again", BUTTON);
      again.type = "button";
      again.addEventListener("click", () => check(row));
      card.append(again);
    }
    panel.hidden = false;
  }

  const TITLES = {
    approved: "approved and live ✅",
    needs_correction: "needs a correction ⚠️",
    under_review: "waiting for a manual review ⏳",
    rejected: "not allowed ❌"
  };
  const busy = new Set();

  async function check(row) {
    if (busy.has(row.id)) return;
    busy.add(row.id);
    show(row, "checking your listing...", ["This can take up to a minute."]);
    try {
      const { data, error } = await db.functions.invoke("verify-listing", { body: { listing_id: row.id } });
      if (error) {
        const body = await error.context?.json?.().catch(() => null);
        show(row, "not checked yet", [body?.error || "Please check your internet and try again."], true);
        return;
      }
      const lines = [...(data.messages || []), ...(data.suggestions || []).map(s => "Tip: " + s)];
      if (data.status === "needs_correction" || data.status === "rejected") {
        lines.push("Fix the wording in My Listings. To change the photo or category, delete it and post again.");
      }
      show(row, TITLES[data.status] || data.status, lines);
    } finally {
      busy.delete(row.id);
    }
  }

  const onMyListings = /my-listings/.test(location.pathname);
  const seen = new Set();

  async function scan() {
    const { data: auth } = await db.auth.getSession();
    if (!auth.session) return;
    let query = db.from("listings").select("id,product_name,review_status,content_rev")
      .eq("user_id", auth.session.user.id).order("created_at", { ascending: false }).limit(10);
    // My Listings also explains why older ones are held.
    query = onMyListings ? query.neq("review_status", "approved") : query.eq("review_status", "pending");
    const { data, error } = await query;
    if (error) return;
    for (const row of data) {
      const key = row.id + ":" + row.content_rev;
      if (seen.has(key)) continue;
      seen.add(key);
      await check(row);
    }
  }

  // After publishing or saving an edit, look for the new pending listing.
  let watching;
  document.addEventListener("submit", () => {
    clearInterval(watching);
    let tries = 0;
    watching = setInterval(() => { scan(); if (++tries >= 30) clearInterval(watching); }, 4000);
  }, true);

  scan();
})();
