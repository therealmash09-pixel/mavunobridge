/* MavunoBridge admin page. The database refuses everything unless you are an admin. */
(function () {
  "use strict";
  var db = window.mavunoDb;
  var $ = function (id) { return document.getElementById(id); };
  var REASON = { scam: "Looks like a scam", fake_photo: "Fake photo", wrong_category: "Wrong category", fake_price: "Fake price", abuse: "Abusive seller", other: "Other", dispute: "Order dispute" };
  var tab = "open";

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function tag(text, cls) { return el("span", "ad-tag " + (cls || ""), text); }
  function safeImg(u) { return /^https:\/\//i.test(String(u || "")) ? u : ""; }
  function status(msg) { var s = $("adStatus"); s.hidden = !msg; s.textContent = msg || ""; }
  function fail(e) { alert((e && e.message) || "Something went wrong."); }

  async function start() {
    if (!db) return status("Could not start. Refresh the page.");
    var s = await db.auth.getSession();
    if (!s.data.session) { location.href = "login.html"; return; }
    var r = await db.rpc("admin_counts");
    if (r.error) return status("This page is for MavunoBridge admins only.");
    status("");
    $("adApp").hidden = false;
    counts(r.data && r.data[0]);
    show("open");
  }

  function counts(c) {
    c = c || {};
    var box = $("adCounts");
    box.textContent = "";
    [["Open reports", c.open_reports], ["Suspended", c.suspended], ["Verified", c.verified]].forEach(function (x) {
      var d = el("div"); d.append(el("b", "", String(x[1] == null ? 0 : x[1])), document.createTextNode(x[0])); box.appendChild(d);
    });
  }
  async function refreshCounts() { var r = await db.rpc("admin_counts"); if (!r.error) counts(r.data && r.data[0]); }

  function show(t) {
    tab = t;
    document.querySelectorAll(".ad-tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.tab === t); });
    $("adUsers").hidden = t !== "users";
    $("adReports").hidden = t === "users";
    if (t !== "users") loadReports();
  }

  async function loadReports() {
    var box = $("adReports");
    box.textContent = "Loading...";
    var r = await db.rpc("admin_list_reports", { p_status: tab });
    if (r.error) { box.textContent = r.error.message; return; }
    box.textContent = "";
    if (!r.data.length) { box.appendChild(el("p", "ad-empty", "Nothing here.")); return; }
    r.data.forEach(function (x) { box.appendChild(reportCard(x)); });
  }

  function reportCard(x) {
    var c = el("div", "ad-card");
    var u = safeImg(x.listing_image);
    if (u) { var im = el("img"); im.src = u; im.alt = ""; im.loading = "lazy"; c.appendChild(im); }
    var b = el("div", "ad-body");
    b.appendChild(el("h4", "", x.listing_name || "(user report)"));
    if (x.listing_id && x.listing_exists) { var lk = el("a", "ad-link", "Open listing"); lk.href = "index.html?listing=" + encodeURIComponent(x.listing_id); lk.target = "_blank"; lk.rel = "noopener"; b.appendChild(lk); }
    var tags = el("div");
    tags.appendChild(tag(REASON[x.reason] || x.reason));
    if (x.reports_against > 1) tags.appendChild(tag(x.reports_against + " reports on this seller"));
    if (x.seller_suspended) tags.appendChild(tag("Suspended", "grey"));
    if (x.seller_verified) tags.appendChild(tag("Verified", "good"));
    if (x.listing_id && !x.listing_exists) tags.appendChild(tag("Listing removed", "grey"));
    b.appendChild(tags);
    if (x.details) b.appendChild(el("p", "ad-meta", "“" + x.details + "”"));
    b.appendChild(el("p", "ad-meta", "Seller: " + x.reported_name + (x.reported_phone ? " · " + x.reported_phone : "")));
    b.appendChild(el("p", "ad-meta", "Reported by " + x.reporter_name + " · " + new Date(x.created_at).toLocaleString()));
    if (x.status !== "open") b.appendChild(el("p", "ad-meta", "Result: " + (x.action_taken || x.status)));

    if (x.status === "open") {
      var act = el("div", "ad-act");
      function act1(label, action, cls, confirmText, needsNote) {
        var btn = el("button", cls || "", label);
        btn.onclick = async function () {
          if (confirmText && !confirm(confirmText)) return;
          var note = needsNote ? prompt("Short note (optional):", "") : null;
          if (needsNote && note === null) return;
          act.querySelectorAll("button").forEach(function (z) { z.disabled = true; });
          var r = await db.rpc("admin_resolve_report", { p_id: x.id, p_action: action, p_note: note });
          if (r.error) { fail(r.error); loadReports(); return; }
          loadReports(); refreshCounts();
        };
        act.appendChild(btn);
      }
      act1("Dismiss (not a problem)", "dismiss", "", null, true);
      act1("Warn only (resolved)", "warn", "", null, true);
      if (x.listing_id && x.listing_exists) act1("Remove listing", "remove_listing", "", "Remove this listing for good?", true);
      if (x.reported_user_id && !x.seller_suspended) act1("Suspend user", "suspend_seller", "danger", "Suspend this seller? Their listings are hidden and they cannot post.", true);
      b.appendChild(act);
    }
    c.appendChild(b);
    return c;
  }

  async function search(q) {
    var box = $("adUserList");
    box.textContent = "Searching...";
    var r = await db.rpc("admin_find_users", { p_query: q });
    if (r.error) { box.textContent = r.error.message; return; }
    box.textContent = "";
    if (!r.data.length) { box.appendChild(el("p", "ad-empty", "No one found.")); return; }
    r.data.forEach(function (u) {
      var c = el("div", "ad-card");
      var b = el("div", "ad-body");
      b.appendChild(el("h4", "", u.display_name || "(no name)"));
      var tags = el("div");
      if (u.verified) tags.appendChild(tag("Verified", "good"));
      if (u.suspended) tags.appendChild(tag("Suspended", "grey"));
      if (u.reports_against) tags.appendChild(tag(u.reports_against + " reports"));
      b.appendChild(tags);
      b.appendChild(el("p", "ad-meta", (u.phone || "no phone") + " · " + u.active_listings + " active listings"));
      var act = el("div", "ad-act");
      var v = el("button", "", u.verified ? "Remove verified" : "Mark verified");
      v.onclick = async function () {
        var note = u.verified ? null : prompt("How did you check them? (optional, e.g. 'met in person')", "");
        if (!u.verified && note === null) return;
        var r = await db.rpc("admin_set_verified", { p_user: u.id, p_verified: !u.verified, p_note: note });
        if (r.error) return fail(r.error);
        search($("adQuery").value); refreshCounts();
      };
      var s = el("button", u.suspended ? "" : "danger", u.suspended ? "Unsuspend" : "Suspend");
      s.onclick = async function () {
        var reason = null;
        if (!u.suspended) { reason = prompt("Reason (optional):", ""); if (reason === null) return; }
        var r = await db.rpc("admin_set_suspended", { p_user: u.id, p_suspended: !u.suspended, p_reason: reason });
        if (r.error) return fail(r.error);
        search($("adQuery").value); refreshCounts();
      };
      act.append(v, s);
      b.appendChild(act);
      c.appendChild(b);
      box.appendChild(c);
    });
  }

  document.querySelectorAll(".ad-tabs button").forEach(function (b) { b.onclick = function () { show(b.dataset.tab); }; });
  $("adSearch").addEventListener("submit", function (e) { e.preventDefault(); search($("adQuery").value); });
  start();
})();
