"use strict";
/* MavunoBridge account types: Buyer, Farmer, Both (and Service provider).
   Shows who you are (badge + colour), trims the menu, and explains what each page is for.
   This only changes what is SHOWN. What a person may actually do is still decided by the database rules. */
(() => {
  const KEY = "mavunobridge_role_v1", USER = "mavunobridge_demo_user_v1";
  const NAMES = {
    buyer: ["Buyer", "Mnunuzi"], farmer: ["Farmer", "Mkulima"], both: ["Buyer + Farmer", "Mnunuzi + Mkulima"], service_provider: ["Service provider", "Mtoa huduma"]
  };
  const COLORS = { buyer: "#2f7fc4", farmer: "#3f7a4a", both: "#c9902c", service_provider: "#7c5cc4" };
  const MENU = { // who sees which menu item (others hidden); anything not listed is for everyone
    "my-listings.html": ["farmer", "both", "service_provider"],
    "sacco.html": ["farmer", "both"],
    "smart-assist.html": ["farmer", "both"] // "Your Farm"
  };
  const $$ = s => [].slice.call(document.querySelectorAll(s));
  const sw = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") !== "en"; } catch (e) { return false; } };

  function valid(r) { return NAMES[r] ? r : null; }
  function read() {
    let u = null;
    try { u = JSON.parse(localStorage.getItem(USER)); } catch (e) { return null; }
    if (!u || !u.name) return null;
    let r = null; // the role saved from the real profile wins; the sign-in form's guess is only a fallback
    try { r = valid(localStorage.getItem(KEY)); } catch (e) { /* ignore */ }
    return r || valid(u.role);
  }
  let role = read();

  function css() {
    if (document.getElementById("mbRoleCss")) return;
    const s = document.createElement("style"); s.id = "mbRoleCss";
    s.textContent =
      "header.topbar{border-bottom:3px solid var(--mb-role,transparent)}" +
      ".mb-role-badge{display:inline-block;margin-left:8px;padding:2px 10px;border-radius:999px;background:var(--mb-role);color:#fff;font-size:.7rem;font-weight:800;letter-spacing:.02em;white-space:nowrap;vertical-align:middle}" +
      ".mb-role-strip{margin:0 0 16px;padding:12px 16px;border:1px solid var(--mb-role);border-left-width:6px;border-radius:14px;background:color-mix(in srgb,var(--mb-role) 10%,transparent);font-size:.9rem;line-height:1.5}" +
      ".mb-role-strip b{color:var(--mb-role)}" +
      "html[data-theme=dark] .mb-role-strip{color:#e6eee3}";
    document.head.appendChild(s);
  }

  function apply() {
    document.documentElement.dataset.role = role || "";
    if (!role) { document.documentElement.style.removeProperty("--mb-role"); $$(".mb-role-badge").forEach(n => n.remove()); return; }
    document.documentElement.style.setProperty("--mb-role", COLORS[role]);
    css();
    // badge next to the name
    $$("#userGreeting").forEach(g => {
      let b = g.parentNode.querySelector(".mb-role-badge");
      if (!b) { b = document.createElement("span"); b.className = "mb-role-badge"; g.after(b); }
      b.textContent = NAMES[role][sw() ? 1 : 0];
    });
    // menu: hide what does not fit this account type
    $$("#mainNav a").forEach(a => {
      const href = (a.getAttribute("href") || "").split("#")[0];
      const allow = MENU[href];
      a.hidden = !!(allow && !allow.includes(role));
    });
    // home page cards that are only for farm accounts
    $$("[data-farm-only]").forEach(n => { n.hidden = !!(MENU[n.getAttribute("data-farm-only")] && !MENU[n.getAttribute("data-farm-only")].includes(role)); });
    guard();
    strips();
  }

  // Pages a buyer-only account does not use: show a friendly note instead (display only; the database rules still decide).
  function guard() {
    const page = (location.pathname.split("/").pop() || "index.html");
    const allow = MENU[page], main = document.querySelector("main");
    let note = document.getElementById("mbRoleLock");
    const locked = !!(allow && main && !allow.includes(role));
    if (!locked) {
      if (note) { note.remove(); [].slice.call(main.children).forEach(n => { if (n.dataset.mbLocked) { n.hidden = false; delete n.dataset.mbLocked; } }); }
      return;
    }
    if (note) return;
    [].slice.call(main.children).forEach(n => { if (!n.hidden) { n.hidden = true; n.dataset.mbLocked = "1"; } });
    note = document.createElement("section");
    note.id = "mbRoleLock"; note.className = "mb-role-strip";
    note.style.cssText = "max-width:640px;margin:28px auto;padding:22px";
    const need = page === "sacco.html" ? ["SACCO Hub", "SACCO Hub"] : page === "my-listings.html" ? ["My Listings", "Orodha Yangu"] : ["Your Farm", "Shamba Langu"];
    note.innerHTML = "<b>" + need[sw() ? 1 : 0] + "</b><p style=\"margin:8px 0 14px\">" +
      (sw() ? "Ukurasa huu ni kwa akaunti za Mkulima na Mnunuzi + Mkulima. Akaunti yako (" + NAMES[role][1] + ") inaweza kutumia soko, maombi ya wanunuzi, oda, ujumbe na ununuzi wa kikundi."
            : "This page is for Farmer and Buyer + Farmer accounts. Your account (" + NAMES[role][0] + ") can use the marketplace, buyer requests, orders, messages and group buys.") +
      "</p><a class=\"primary-btn\" href=\"index.html#marketplace\" style=\"display:inline-block;min-height:44px;line-height:44px;padding:0 18px\">" + (sw() ? "Rudi sokoni" : "Back to the marketplace") + "</a>";
    main.prepend(note);
  }

  function strip(where, html) {
    if (!where || where.querySelector(":scope > .mb-role-strip")) return;
    const d = document.createElement("div"); d.className = "mb-role-strip"; d.innerHTML = html; where.prepend(d);
  }
  function strips() {
    const page = (location.pathname.split("/").pop() || "index.html");
    const main = document.querySelector("main") || document.body;
    const label = "<b>" + NAMES[role][0] + " account.</b> ";
    if (page === "buyer-requests.html") {
      const panel = document.getElementById("demandForm") && document.getElementById("demandForm").closest(".panel");
      if (role === "farmer") {
        strip(main.querySelector(".page-section") || main, label + "These are buyers looking for produce. Open a request and chat the buyer if you can supply it. Posting requests is for Buyer and Buyer + Farmer accounts.");
        if (panel) panel.hidden = true;
      } else if (role === "buyer") {
        strip(main.querySelector(".page-section") || main, label + "Post what you need below. Farmers who grow it will see your request and reach out.");
      } else if (role === "both") {
        strip(main.querySelector(".page-section") || main, label + "Post what you need as a buyer, and answer other buyers' requests as a farmer.");
      } else if (role === "service_provider") {
        strip(main.querySelector(".page-section") || main, label + "Browse requests to find buyers who need farm services or transport.");
        if (panel) panel.hidden = true;
      }
    }
    if (page === "orders.html") {
      strip(main, label + (role === "buyer" ? "Orders you place appear here." : role === "farmer" ? "Orders buyers place on your produce appear here." : role === "both" ? "Orders you place and orders you receive appear here." : "Orders linked to your services appear here."));
    }
  }

  async function refresh(tries) { // learn the real role from the profile, remember it, and fix the guess saved at sign-in
    const db = window.mavunoDb;
    if (!db || !db.auth) { if ((tries || 0) < 25) setTimeout(() => refresh((tries || 0) + 1), 400); return; }
    try {
      const { data } = await db.auth.getSession(); const id = data && data.session && data.session.user && data.session.user.id;
      if (!id) return;
      const res = await db.from("profiles").select("role").eq("id", id).maybeSingle();
      const r = valid(res && res.data && res.data.role);
      if (!r) return;
      try {
        localStorage.setItem(KEY, r);
        const u = JSON.parse(localStorage.getItem(USER));
        if (u && u.role !== r) { u.role = r; localStorage.setItem(USER, JSON.stringify(u)); }
      } catch (e) { /* ignore */ }
      if (r !== role) { role = r; apply(); }
    } catch (e) { /* keep what we have */ }
  }

  // For Mavuno and the guide: the "sorry" message if this account cannot use a page, otherwise "".
  const FEATURES = { "sacco.html": ["SACCO Hub", "SACCO Hub"], "smart-assist.html": ["Your Farm", "Shamba Langu"], "my-listings.html": ["Selling and My Listings", "Kuuza na Orodha Yangu"] };
  function blocked(page, asRole) {
    const r = valid(asRole) || role, allow = MENU[page], f = FEATURES[page];
    if (!r || !allow || !f || allow.includes(r)) return "";
    const who = allow.map(a => NAMES[a][sw() ? 1 : 0]).join(sw() ? " au " : " or ");
    return sw() ? "Samahani, " + f[1] + " haipatikani kwa akaunti yako ya " + NAMES[r][1] + ". Ni ya akaunti za " + who + "."
                : "Sorry, " + f[0] + " is not available for your " + NAMES[r][0] + " account. It is for " + who + " accounts.";
  }

  window.MBRole = { get: () => role, blocked };
  apply();
  setTimeout(apply, 600); setTimeout(apply, 1800);
  window.addEventListener("storage", () => { role = read(); apply(); });
  window.addEventListener("pageshow", () => { role = read() || role; apply(); });
  refresh();
})();
