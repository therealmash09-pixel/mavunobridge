/* MavunoBridge: Account and privacy page. Delete account runs the "delete-account" server function. */
(function () {
  "use strict";
  var db = window.mavunoDb;
  var $ = function (id) { return document.getElementById(id); };

  function say(text, cls) { var m = $("acctMsg"); m.textContent = text || ""; m.className = "msg " + (cls || ""); }

  async function start() {
    if (!db) { $("acctWho").textContent = "Could not start. Please refresh the page."; return; }
    var s = await db.auth.getSession();
    var session = s && s.data && s.data.session;
    if (!session) { $("acctWho").textContent = ""; $("acctSignedOut").hidden = false; return; }
    $("acctWho").textContent = "Signed in as " + (session.user.email || "your account");
    $("acctSignedIn").hidden = false;


    // ---------- Your information, correction, data download ----------
    var uid = session.user.id;
    var profile = null;
    (async function () {
      try {
        var pr = await db.from("profiles").select("*").eq("id", uid).maybeSingle();
        profile = pr && pr.data;
      } catch (e) { profile = null; }
      var box = $("acctInfo"); box.textContent = "";
      function line(k, v) { var p = document.createElement("p"); p.style.margin = "4px 0"; var b = document.createElement("strong"); b.textContent = k + ": "; p.append(b, document.createTextNode(v || "not set")); box.appendChild(p); }
      line("Email", session.user.email);
      line("Name", profile && profile.display_name);
      line("Phone", profile && profile.phone);
      line("Account type", profile && profile.role);
      line("Joined", session.user.created_at ? new Date(session.user.created_at).toLocaleDateString() : "");
      $("acctName").value = (profile && profile.display_name) || "";
      $("acctPhone").value = (profile && profile.phone) || "";
    })();

    $("acctEdit").addEventListener("submit", async function (e) {
      e.preventDefault();
      var m = $("acctEditMsg"), name = $("acctName").value.trim(), phone = $("acctPhone").value.trim();
      if (!name) { m.className = "msg err"; m.textContent = "Please enter your name."; return; }
      if (phone && !/^[+0-9 ()-]{7,20}$/.test(phone)) { m.className = "msg err"; m.textContent = "That phone number does not look right."; return; }
      $("acctSave").disabled = true; m.className = "msg"; m.textContent = "Saving...";
      var r = await db.from("profiles").update({ display_name: name, phone: phone || null }).eq("id", uid);
      $("acctSave").disabled = false;
      if (r.error) { m.className = "msg err"; m.textContent = "Could not save. Please try again or email mavunobridge@gmail.com."; return; }
      m.className = "msg ok"; m.textContent = "Saved. Thank you.";
    });

    $("acctExport").addEventListener("click", async function () {
      var m = $("acctExportMsg"), btn = $("acctExport");
      btn.disabled = true; m.className = "msg"; m.textContent = "Collecting your data...";
      var out = { exported_at: new Date().toISOString(), account: { id: uid, email: session.user.email, created_at: session.user.created_at }, notes: [] };
      function mine(rows) {
        return (rows || []).filter(function (row) { return Object.keys(row).some(function (k) { return row[k] === uid; }); });
      }
      async function grab(table, filterCol) {
        try {
          var q = db.from(table).select("*").limit(1000);
          if (filterCol) q = q.eq(filterCol, uid);
          var r = await q;
          if (r.error) { out.notes.push(table + ": not available"); return []; }
          return filterCol ? r.data : mine(r.data);
        } catch (e) { out.notes.push(table + ": not available"); return []; }
      }
      out.profile = profile;
      out.listings = await grab("listings", "user_id");
      out.buyer_requests = await grab("buyer_requests", "user_id");
      out.orders = await grab("orders");
      out.messages = await grab("messages");
      out.reviews = await grab("reviews");
      out.notifications = await grab("notifications");
      var blob = new Blob([JSON.stringify(out, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob); a.download = "mavunobridge-my-data.json";
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
      m.className = "msg ok"; m.textContent = "Your file was downloaded.";
      btn.disabled = false;
    });

    $("acctCookies").addEventListener("click", function () { if (window.MBConsent) window.MBConsent.open(); });

    var input = $("acctConfirm"), btn = $("acctDelete");
    input.addEventListener("input", function () { btn.disabled = input.value.trim() !== "DELETE"; });

    btn.addEventListener("click", async function () {
      if (btn.disabled) return;
      btn.disabled = true; input.disabled = true;     // stops double taps
      say("Deleting... please wait.", "");
      try {
        var res = await db.functions.invoke("delete-account", { body: { confirm: "DELETE" } });
        var msg = res.error && (res.error.context && res.error.context.json ? null : res.error.message);
        if (res.error) {
          // read the friendly message the server sent, if any
          try { var j = await res.error.context.json(); msg = j && j.error; } catch (_) { /* ignore */ }
          say(msg || "Could not delete your account. Please try again or email mavunobridge@gmail.com.", "err");
          input.disabled = false; btn.disabled = input.value.trim() !== "DELETE";
          return;
        }
        say("Your account and data were deleted. Goodbye, and thank you for using MavunoBridge.", "ok");
        try { await db.auth.signOut(); } catch (_) { /* account already gone */ }
        try {
          Object.keys(localStorage).forEach(function (k) { if (/^mavuno/i.test(k) || /^sb-/.test(k)) localStorage.removeItem(k); });
          sessionStorage.clear();
        } catch (_) { /* ignore */ }
        setTimeout(function () { location.href = "index.html"; }, 3500);
      } catch (e) {
        say("Network problem. Nothing was deleted. Please try again.", "err");
        input.disabled = false; btn.disabled = input.value.trim() !== "DELETE";
      }
    });
  }
  start();
})();
