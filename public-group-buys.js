"use strict";
/* Public group buys: browse, search and join open groups. */
(() => {
  const db = () => window.mavunoDb;
  const $ = id => document.getElementById(id);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const say = (t, bad) => { const m = $("pgMsg"); m.textContent = t || ""; m.style.color = bad ? "#b3261e" : ""; };
  const results = { full: "This group is full (20 people).", closed: "This group is closed.", removed: "The owner removed you from this group.", not_found: "This group is no longer available." };
  let rows = [];

  function paint() {
    const q = $("pgSearch").value.trim().toLowerCase();
    const list = $("pgList"); list.textContent = "";
    const shown = rows.filter(x => [x.product, x.area].join(" ").toLowerCase().includes(q));
    if (!shown.length) list.append(el("p", "ex-sub", rows.length ? "No groups match your search." : "No public group buys to join right now."));
    shown.forEach(x => {
      const card = el("article", "ex-card");
      card.append(el("h3", "", x.product));
      [x.quantity, x.area, x.target_date ? "Target " + x.target_date : "", "By " + x.owner_name, x.joined_count + " member" + (x.joined_count == 1 ? "" : "s")]
        .filter(Boolean).forEach(line => card.append(el("small", "", line)));
      const b = el("button", "primary-btn", "Join group"); b.type = "button";
      b.addEventListener("click", async () => {
        b.disabled = true; say("Joining...");
        const r = await db().rpc("join_public_pool", { p_pool: x.pool_id });
        if (!r.error && (r.data === "joined" || r.data === "already")) {
          location.href = "group-buys.html?pool=" + encodeURIComponent(x.pool_id);
          return;
        }
        b.disabled = false;
        say(r.error ? r.error.message : results[r.data] || "Could not join.", true);
      });
      card.append(b); list.append(card);
    });
  }

  async function init() {
    const s = await db().auth.getSession();
    if (!(s && s.data && s.data.session)) { $("pgOut").hidden = false; return; }
    $("pgIn").hidden = false;
    $("pgForm").addEventListener("submit", e => e.preventDefault());
    $("pgSearch").addEventListener("input", paint);
    say("Loading...");
    const r = await db().rpc("public_pools");
    if (r.error) return say("Could not load public groups. Please refresh and try again.", true);
    rows = r.data || []; say(""); paint();
  }
  const t = setInterval(() => { if (window.mavunoDb) { clearInterval(t); init(); } }, 250); setTimeout(() => clearInterval(t), 10000);
})();
