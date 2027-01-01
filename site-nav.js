/* MavunoBridge shared header.
   Every page gets the same top bar as the marketplace: menu button, logo, language, sign in / name, cart.
   It swaps the page's own header in place (this script sits right after it), so nothing flashes. */
(function () {
  "use strict";
  var old = document.querySelector("header.topbar");
  if (!old || document.getElementById("cartModal") || old.hasAttribute("data-site-nav")) return; // the marketplace builds its own

  var LINKS = [
    ["index.html#marketplace", "Marketplace", "Soko", "index"],
    ["my-listings.html", "My Listings", "Matangazo Yangu", "my-listings"],
    ["orders.html", "Orders", "Oda", "orders"],
    ["deliveries.html", "Deliveries", "Usafirishaji", "deliveries"],
    ["top-sellers.html", "Top Sellers", "Wauzaji Bora", "top-sellers"],
    ["recap.html", "Your Recap", "Muhtasari wako", "recap"],
    ["smart-assist.html", "Your Farm", "Shamba Langu", "smart-assist"],
    ["sacco.html", "SACCO Hub", "Kituo cha SACCO", "sacco"],
    ["buyer-requests.html", "Buyer Requests", "Maombi ya Wanunuzi", "buyer-requests"],
    ["messages.html", "Messages", "Ujumbe", "messages"],
    ["friends.html", "Friends", "Marafiki", "friends"],
    ["group-buys.html", "Group buys", "Ununuzi wa kikundi", "group-buys"],
    ["public-group-buys.html", "Public group buys", "Ununuzi wa kikundi wa wazi", "public-group-buys"],
    ["account.html", "My Account", "Akaunti Yangu", "account"],
    ["settings.html", "Settings", "Mipangilio", "settings"],
    ["download.html", "Get the app", "Pata programu", "download"]
  ];
  var WORDS = { signin: ["Sign in", "Ingia"], signout: ["Sign out", "Toka"], cart: ["Cart", "Kikapu"], lang: ["Language", "Lugha"] };

  function readLang() {
    try { var r = (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, ""); return r === "sw" || r === "en" ? r : "mix"; } catch (e) { return "mix"; }
  }
  function readUser() {
    try { var u = JSON.parse(localStorage.getItem("mavunobridge_demo_user_v1")); return u && u.name ? u : null; } catch (e) { return null; }
  }
  function cartCount() {
    try { var c = JSON.parse(localStorage.getItem("mavunobridge_cart_v6")); return Array.isArray(c) ? c.length : 0; } catch (e) { return 0; }
  }
  var page = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";

  var h = document.createElement("header");
  h.className = "topbar"; h.id = "top"; h.setAttribute("data-site-nav", "1");
  h.innerHTML =
    '<a href="index.html" class="brand" aria-label="MavunoBridge home"><span class="brand-mark" aria-hidden="true">M</span>' +
    '<span class="brand-name">Mavuno<span class="brand-green">Bridge</span></span></a>' +
    '<button id="menuButton" class="menu-button" type="button" aria-label="Open navigation" aria-expanded="false" aria-controls="mainNav"><span aria-hidden="true">☰</span></button>' +
    '<nav class="main-nav" id="mainNav" aria-label="Main navigation">' +
    LINKS.map(function (l) { return '<a href="' + l[0] + '"' + (l[3] === page ? ' aria-current="page"' : "") + ' data-en="' + l[1] + '" data-sw="' + l[2] + '">' + l[1] + "</a>"; }).join("") +
    "</nav>" +
    '<div class="header-actions">' +
    '<div class="language-control"><label class="language-label" for="languageSelect" data-w="lang">Language</label>' +
    '<select id="languageSelect" aria-label="Choose language"><option value="mix">Sheng</option><option value="en">English</option><option value="sw">Kiswahili</option></select></div>' +
    '<a href="login.html" id="authLink" class="outline-btn" data-w="signin">Sign in</a>' +
    '<div id="userChip" class="user-chip hidden"><span id="userGreeting"></span><button type="button" id="signOutButton" class="text-btn" data-w="signout">Sign out</button></div>' +
    '<button type="button" id="cartButton" class="cart-button outline-btn"><span aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M3 4h2.4l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.76L20 8H6.2"/><circle cx="9.5" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/></svg></span><span data-w="cart">Cart</span><span id="cartCount" class="cart-count">0</span></button>' +
    "</div>";
  old.replaceWith(h);

  var sel = h.querySelector("#languageSelect"), auth = h.querySelector("#authLink"), chip = h.querySelector("#userChip");
  function paint() {
    var lang = readLang(), sw = lang !== "en";
    sel.value = lang;
    [].forEach.call(h.querySelectorAll("[data-w]"), function (n) { n.textContent = WORDS[n.getAttribute("data-w")][sw ? 1 : 0]; });
    [].forEach.call(h.querySelectorAll("#mainNav a"), function (a) { a.textContent = a.getAttribute(sw ? "data-sw" : "data-en"); });
    var u = readUser();
    auth.classList.toggle("hidden", !!u); chip.classList.toggle("hidden", !u);
    if (u) h.querySelector("#userGreeting").textContent = (sw ? "Habari, " : lang === "en" ? "Hi, " : "Sasa, ") + String(u.name).trim().split(/\s+/)[0].slice(0, 18);
    h.querySelector("#cartCount").textContent = String(cartCount());
  }
  paint();
  window.addEventListener("storage", paint);
  window.addEventListener("pageshow", paint);

  sel.addEventListener("change", function () {
    try { localStorage.setItem("mavunobridge_language_v2", JSON.stringify(sel.value)); } catch (e) {}
    paint();
  });

  h.querySelector("#cartButton").addEventListener("click", function () { location.href = "index.html?cart=1"; });

  var btn = h.querySelector("#menuButton"), nav = h.querySelector("#mainNav");
  function setOpen(o) { nav.classList.toggle("open", o); btn.setAttribute("aria-expanded", String(o)); btn.setAttribute("aria-label", o ? "Close navigation" : "Open navigation"); }
  btn.addEventListener("click", function (e) { e.stopImmediatePropagation(); setOpen(!nav.classList.contains("open")); });  // stops a page script toggling it a second time
  nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
  document.addEventListener("click", function (e) { if (!h.contains(e.target)) setOpen(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });

  h.querySelector("#signOutButton").addEventListener("click", function () {
    try { localStorage.removeItem("mavunobridge_demo_user_v1"); } catch (e) {}
    function done() { location.reload(); }
    function out(db) { try { db.auth.signOut().then(done, done); } catch (e) { done(); } }
    if (window.mavunoDb) return out(window.mavunoDb);
    // This page does not load the database library, so load it just for signing out.
    var s1 = document.createElement("script"); s1.src = "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2";
    s1.onload = function () {
      var s2 = document.createElement("script"); s2.src = "supabase-config.js";
      s2.onload = function () { var s3 = document.createElement("script"); s3.src = "mb-db.js?v=1"; s3.onload = function () { window.mavunoDb ? out(window.mavunoDb) : done(); }; s3.onerror = done; document.head.appendChild(s3); };
      s2.onerror = done; document.head.appendChild(s2);
    };
    s1.onerror = done; document.head.appendChild(s1);
  });
})();
