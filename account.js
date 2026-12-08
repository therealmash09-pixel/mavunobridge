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
