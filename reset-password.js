/* MavunoBridge: finish a password reset from the emailed link. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var msg = $("rpMsg"), form = $("rpForm");
  var client = null, ready = false;

  function say(t) { msg.textContent = t; }

  try {
    client = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY,
      { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
  } catch (e) { say("Could not start. Please refresh the page."); return; }

  function showForm() { ready = true; form.hidden = false; say("Type your new password (at least 8 characters)."); }

  client.auth.onAuthStateChange(function (event) {
    if (event === "PASSWORD_RECOVERY") showForm();
  });
  // If the link was opened and the event already fired, or the link is old:
  setTimeout(async function () {
    if (ready) return;
    var s = await client.auth.getSession();
    if (s.data && s.data.session) showForm();
    else say("This reset link is not valid or has expired. Go back to sign in and tap Forgot password to get a new one.");
  }, 2500);

  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var a = $("rpPass").value, b = $("rpPass2").value;
    if (a.length < 8) return say("Use at least 8 characters.");
    if (a !== b) return say("The two passwords are not the same.");
    $("rpGo").disabled = true;
    var r = await client.auth.updateUser({ password: a });
    if (r.error) { say(r.error.message || "Could not save. Please try again."); $("rpGo").disabled = false; return; }
    form.hidden = true;
    say("Your password was changed. Taking you to sign in...");
    try { await client.auth.signOut(); } catch (_) { /* ignore */ }
    setTimeout(function () { location.href = "login.html"; }, 2000);
  });
})();
