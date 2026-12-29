"use strict";

(() => {
  const $ = selector => document.querySelector(selector);
  const db = window.mavunoDb;
  const LANG_KEY = "mavunobridge_language_v2";
  const USER_KEY = "mavunobridge_demo_user_v1";
  const ROLES = { buyer: "Buyer", farmer: "Farmer / seller", both: "Buyer and seller", service_provider: "Service provider" };

  let me = null;
  let authUser = null;
  let phone = "";

  function say(selector, text, kind) {
    const node = $(selector);
    if (!node) return;
    node.textContent = text || "";
    node.className = "ex-msg" + (kind ? " " + kind : "");
  }

  const cleanPhone = value => String(value || "").trim().replace(/[\s()-]/g, "");
  const phoneOk = value => /^(\+?254|0)?[17]\d{8}$/.test(cleanPhone(value));

  function infoRow(label, value) {
    const row = document.createElement("div");
    row.className = "ex-row";
    const a = document.createElement("span");
    a.textContent = label;
    const b = document.createElement("span");
    b.textContent = value || "Not set";
    row.append(a, b);
    return row;
  }

  function renderInfo(profile, verified) {
    const box = $("#stInfo");
    box.replaceChildren(
      infoRow("Name", profile && profile.display_name),
      infoRow("Email", authUser.email),
      infoRow("Phone", phone),
      infoRow("Account type", ROLES[profile && profile.role] || (profile && profile.role)),
      infoRow("County", profile && profile.county),
      infoRow("Town", profile && profile.town),
      infoRow("Signed in with", providers().includes("google") ? "Google" : "Email and password"),
      infoRow("Member since", authUser.created_at ? new Date(authUser.created_at).toLocaleDateString("en-KE", { year: "numeric", month: "long", day: "numeric" }) : ""),
      infoRow("Seller verification", verified ? "Verified by MavunoBridge" : "Not verified")
    );
  }

  function providers() {
    const meta = authUser.app_metadata || {};
    const list = Array.isArray(meta.providers) ? meta.providers : (meta.provider ? [meta.provider] : []);
    return list.length ? list : ["email"];
  }

  async function loadProfile() {
    const [profileRes, phoneRes, verifiedRes] = await Promise.all([
      db.from("profiles").select("display_name,role,county,town,created_at").eq("id", me).maybeSingle(),
      db.rpc("get_my_phone"),
      db.from("verified_sellers").select("user_id").eq("user_id", me).maybeSingle()
    ]);
    phone = phoneRes.error ? "" : (phoneRes.data || "");
    const profile = profileRes.data || {};
    $("#stName").value = profile.display_name || "";
    $("#stPhone").value = phone;
    $("#stTown").value = profile.town || "";
    renderInfo(profile, Boolean(verifiedRes.data));
    return profile;
  }

  function updatePreview() {
    const showPhone = $("#stShowPhone").checked;
    const showWa = $("#stShowWa").checked;
    const hasPhone = Boolean(cleanPhone($("#stPhone").value) || phone);
    let english = false;
    try { english = (localStorage.getItem(LANG_KEY) || "").replace(/"/g, "") === "en"; } catch (_) { /* default */ }
    const yn = on => on ? (english ? "yes" : "ndiyo") : (english ? "no" : "hapana");
    const lines = [
      "<strong>What other signed-in users see on your listings:</strong>",
      "Your name: yes",
      "Contact (call) button: " + yn(hasPhone && showPhone),
      "WhatsApp button: " + yn(hasPhone && showWa),
      "Your email: never shown to other users"
    ];
    if (!hasPhone) lines.push("Add a phone number above to turn the buttons on.");
    $("#stPreview").innerHTML = lines.join("<br>");
  }

  async function loadPrivacy() {
    const { data } = await db.from("profile_privacy").select("show_phone,show_whatsapp").eq("user_id", me).maybeSingle();
    $("#stShowPhone").checked = data ? data.show_phone : true;
    $("#stShowWa").checked = data ? data.show_whatsapp : true;
    updatePreview();
  }

  async function savePrivacy() {
    const switches = [$("#stShowPhone"), $("#stShowWa")];
    switches.forEach(s => { s.disabled = true; });
    const { error } = await db.from("profile_privacy").upsert({
      user_id: me,
      show_phone: $("#stShowPhone").checked,
      show_whatsapp: $("#stShowWa").checked,
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id" });
    switches.forEach(s => { s.disabled = false; });
    if (error) say("#stPrivacyMsg", "Could not save: " + error.message, "err");
    else say("#stPrivacyMsg", "Privacy settings saved.", "ok");
    updatePreview();
  }

  async function saveProfile(event) {
    event.preventDefault();
    const name = $("#stName").value.trim();
    const newPhone = cleanPhone($("#stPhone").value);
    const town = $("#stTown").value.trim();
    if (!name) { say("#stProfileMsg", "Please enter your name.", "err"); return; }
    if (newPhone && !phoneOk(newPhone)) { say("#stProfileMsg", "Enter a valid Kenyan number, e.g. 0712345678.", "err"); return; }

    say("#stProfileMsg", "Saving...");
    const { error } = await db.from("profiles").update({ display_name: name, phone: newPhone, town }).eq("id", me);
    if (error) { say("#stProfileMsg", "Could not save: " + error.message, "err"); return; }

    phone = newPhone;
    try {
      const saved = JSON.parse(localStorage.getItem(USER_KEY) || "null");
      if (saved) { saved.name = name; localStorage.setItem(USER_KEY, JSON.stringify(saved)); }
    } catch (_) { /* ignore */ }
    say("#stProfileMsg", "Profile saved.", "ok");
    await loadProfile();
    updatePreview();
  }

  function renderSecurity() {
    const box = $("#stPasswordBox");
    if (!providers().includes("email")) {
      const note = document.createElement("p");
      note.className = "ex-sub";
      note.textContent = "You sign in with Google, so there is no MavunoBridge password. Manage your password and security in your Google account.";
      box.replaceChildren(note);
      return;
    }
    box.innerHTML = `
      <form class="ex-form" id="stPasswordForm">
        <label>New password
          <input id="stNewPass" type="password" minlength="8" autocomplete="new-password" required>
          <small>At least 8 characters.</small>
        </label>
        <label>Repeat new password
          <input id="stNewPass2" type="password" minlength="8" autocomplete="new-password" required>
        </label>
        <div class="ex-actions"><button class="primary-btn" type="submit">Change password</button></div>
        <p class="ex-msg" id="stPassMsg" role="status" aria-live="polite"></p>
      </form>`;
    $("#stPasswordForm").addEventListener("submit", async event => {
      event.preventDefault();
      const a = $("#stNewPass").value;
      const b = $("#stNewPass2").value;
      if (a.length < 8) { say("#stPassMsg", "Use at least 8 characters.", "err"); return; }
      if (a !== b) { say("#stPassMsg", "The two passwords don't match.", "err"); return; }
      say("#stPassMsg", "Saving...");
      const { error } = await db.auth.updateUser({ password: a });
      if (error) { say("#stPassMsg", error.message, "err"); return; }
      $("#stPasswordForm").reset();
      say("#stPassMsg", "Password changed.", "ok");
    });
  }

  function bindStatic() {
    const current = window.MBTheme ? window.MBTheme.get() : "light";
    document.querySelectorAll('input[name="theme"]').forEach(radio => {
      radio.checked = radio.value === current;
      radio.addEventListener("change", () => { if (radio.checked && window.MBTheme) window.MBTheme.set(radio.value); });
    });

    let lang = "mix";
    try { lang = JSON.parse(localStorage.getItem(LANG_KEY) || '"mix"'); } catch (_) { /* default */ }
    $("#stLang").value = ["mix", "en", "sw"].includes(lang) ? lang : "mix";
    $("#stLang").addEventListener("change", event => {
      try { localStorage.setItem(LANG_KEY, JSON.stringify(event.target.value)); } catch (_) { /* ignore */ }
    });

    $("#stSignOut").addEventListener("click", async () => {
      try { localStorage.removeItem(USER_KEY); } catch (_) { /* ignore */ }
      if (db) await db.auth.signOut().catch(() => {});
      window.location.href = "index.html";
    });

    $("#stShowPhone").addEventListener("change", savePrivacy);
    $("#stShowWa").addEventListener("change", savePrivacy);
    $("#stPhone").addEventListener("input", updatePreview);
    $("#stProfileForm").addEventListener("submit", saveProfile);
  }

  async function init() {
    bindStatic();
    if (!db) {
      $("#stSignedOut").hidden = false;
      return;
    }
    const { data } = await db.auth.getSession();
    if (!data || !data.session) {
      $("#stSignedOut").hidden = false;
      return;
    }
    authUser = data.session.user;
    me = authUser.id;
    $("#stSignedIn").hidden = false;
    await Promise.all([loadProfile(), loadPrivacy()]);
    renderSecurity();
  }

  init();
})();
