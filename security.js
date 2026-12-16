"use strict";
/* Account page > Security: password and two-factor sign-in. */
(() => {
  const db = () => window.mavunoDb;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const host = document.getElementById("acctSecurity"); if (!host) return;
  const msgBox = () => { const m = el("div", "msg"); m.setAttribute("role", "status"); m.setAttribute("aria-live", "polite"); return m; };
  const say = (m, t, bad) => { m.textContent = t || ""; m.style.color = bad ? "#b3261e" : ""; };

  function passwordPart() {
    const f = el("form"); f.append(el("h3", "", "Change password"));
    const mk = (id, label) => { const l = el("label", "", label); const i = el("input"); i.type = "password"; i.id = id; i.style.cssText = "width:100%;box-sizing:border-box;min-height:46px"; i.autocomplete = "new-password"; i.minLength = 8; i.required = true; l.append(i); return [l, i]; };
    const [l1, a] = mk("secNew", "New password (8+ characters)"), [l2, b] = mk("secNew2", "Repeat new password");
    const btn = el("button", "primary-btn", "Update password"); btn.type = "submit"; const m = msgBox();
    f.append(l1, l2, btn, m);
    f.addEventListener("submit", async e => {
      e.preventDefault();
      if (a.value.length < 8) return say(m, "Use at least 8 characters.", true);
      if (a.value !== b.value) return say(m, "The two passwords do not match.", true);
      btn.disabled = true; say(m, "Saving...");
      const r = await db().auth.updateUser({ password: a.value });
      btn.disabled = false;
      if (r.error) return say(m, "Could not change password: " + r.error.message, true);
      f.reset(); say(m, "Password updated.");
    });
    return f;
  }

  async function mfaPart() {
    const box = el("div"); box.append(el("h3", "", "Two-factor sign-in"));
    let f = null;
    try { f = await window.MBMfa.factor(db()); } catch (e) { box.append(el("p", "muted", "Two-factor sign-in is not available right now.")); return box; }
    const m = msgBox();
    if (f) {
      box.append(el("p", "", "Two-factor sign-in is ON. You will be asked for a code from your authenticator app each time you sign in with your password."));
      const off = el("button", "primary-btn", "Turn off two-factor"); off.type = "button"; off.style.cssText = "background:transparent;color:inherit;border:1px solid currentColor";
      off.addEventListener("click", async () => {
        if (!window.confirm("Turn off two-factor sign-in? Your account will be protected by your password only.")) return;
        const ok = await window.MBMfa.ask(db(), "Enter a code to turn it off");
        if (!ok) return;
        const r = await db().auth.mfa.unenroll({ factorId: f.id });
        if (r.error) return say(m, "Could not turn it off: " + r.error.message, true);
        say(m, "Two-factor sign-in is now off."); refresh();
      });
      box.append(off, m); return box;
    }
    box.append(el("p", "", "Add a second step: a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy). It is free."));
    const on = el("button", "primary-btn", "Turn on two-factor"); on.type = "button";
    const area = el("div");
    on.addEventListener("click", async () => {
      on.disabled = true; say(m, "Preparing...");
      try {
        const all = await db().auth.mfa.listFactors();
        for (const x of ((all.data && all.data.all) || [])) if (x.status === "unverified") await db().auth.mfa.unenroll({ factorId: x.id });
        const r = await db().auth.mfa.enroll({ factorType: "totp", friendlyName: "MavunoBridge " + Date.now() });
        if (r.error) throw r.error;
        say(m, ""); area.textContent = "";
        const qr = el("img"); qr.alt = "QR code to scan with your authenticator app"; qr.width = 180; qr.height = 180; qr.style.cssText = "background:#fff;padding:8px;border-radius:12px;display:block;margin:10px 0";
        const src = String(r.data.totp.qr_code || ""); if (/^data:image\/svg\+xml/.test(src)) qr.src = src;
        const sec = el("p", "muted", "Cannot scan? Type this key into the app: " + r.data.totp.secret); sec.style.overflowWrap = "anywhere";
        const l = el("label", "", "Then type the 6-digit code the app shows"); const inp = el("input"); inp.inputMode = "numeric"; inp.maxLength = 6; inp.autocomplete = "one-time-code"; l.append(inp);
        const v = el("button", "primary-btn", "Verify and turn on"); v.type = "button";
        v.addEventListener("click", async () => {
          const code = inp.value.replace(/\D/g, ""); if (code.length !== 6) return say(m, "Please type the 6-digit code.", true);
          v.disabled = true;
          try { await window.MBMfa.check(db(), r.data.id, code); say(m, "Two-factor sign-in is ON."); refresh(); }
          catch (e) { say(m, "That code was not right. Try the next code.", true); v.disabled = false; }
        });
        area.append(el("p", "", "1. Scan this QR code with your authenticator app."), qr, sec, l, v);
      } catch (e) { say(m, "Could not start: " + (e.message || "unknown error"), true); on.disabled = false; }
    });
    box.append(on, area, m); return box;
  }

  async function refresh() {
    host.textContent = "";
    host.append(passwordPart(), el("hr"), await mfaPart());
    host.append(el("p", "muted", "Two-factor adds a code step when you sign in with your password. Keep your phone safe, and write down the key shown during setup in a safe place in case you lose the phone."));
  }
  const t = setInterval(() => { if (window.mavunoDb && window.MBMfa) { clearInterval(t); refresh(); } }, 300); setTimeout(() => clearInterval(t), 10000);
})();
