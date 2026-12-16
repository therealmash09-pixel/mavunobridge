"use strict";
/* Two-factor sign-in (authenticator app codes) using Supabase's built-in TOTP.
   MBMfa.ask(client) shows a 6-digit code box and resolves true when the code is correct. */
(() => {
  async function factor(client) {
    const r = await client.auth.mfa.listFactors();
    if (r.error) throw r.error;
    return (r.data && r.data.totp && r.data.totp[0]) || null; // only verified factors are listed here
  }
  async function needsCode(client) {
    const r = await client.auth.mfa.getAuthenticatorAssuranceLevel();
    return !!(r.data && r.data.nextLevel === "aal2" && r.data.currentLevel !== "aal2");
  }
  async function check(client, factorId, code) {
    const c = await client.auth.mfa.challenge({ factorId });
    if (c.error) throw c.error;
    const v = await client.auth.mfa.verify({ factorId, challengeId: c.data.id, code });
    if (v.error) throw v.error;
    return true;
  }

  function ask(client, title) {
    return new Promise(async resolve => {
      let f;
      try { f = await factor(client); } catch (e) { resolve(false); return; }
      if (!f) { resolve(true); return; }
      const back = document.createElement("div");
      back.style.cssText = "position:fixed;inset:0;z-index:100001;background:rgba(5,12,8,.7);display:flex;align-items:center;justify-content:center;padding:16px";
      const box = document.createElement("form");
      box.style.cssText = "background:#fff;color:#1b2b1f;max-width:380px;width:100%;border-radius:16px;padding:20px;font-family:inherit";
      const h = document.createElement("h3"); h.textContent = title || "Enter your sign-in code"; h.style.margin = "0 0 6px";
      const p = document.createElement("p"); p.textContent = "Open your authenticator app and type the 6-digit code for MavunoBridge."; p.style.cssText = "margin:0 0 12px;font-size:.9rem";
      const inp = document.createElement("input"); inp.type = "text"; inp.inputMode = "numeric"; inp.autocomplete = "one-time-code"; inp.maxLength = 6; inp.placeholder = "123456"; inp.setAttribute("aria-label", "6-digit code");
      inp.style.cssText = "width:100%;box-sizing:border-box;min-height:52px;font-size:1.4rem;letter-spacing:.3em;text-align:center;border:1px solid #c9d3cb;border-radius:12px;background:#fff;color:#1b2b1f";
      const msg = document.createElement("p"); msg.setAttribute("role", "status"); msg.style.cssText = "min-height:1.2em;margin:8px 0 0;font-size:.85rem;color:#b3261e";
      const row = document.createElement("div"); row.style.cssText = "display:flex;gap:10px;justify-content:flex-end;margin-top:12px";
      const cancel = document.createElement("button"); cancel.type = "button"; cancel.textContent = "Cancel";
      const go = document.createElement("button"); go.type = "submit"; go.textContent = "Verify";
      [cancel, go].forEach(b => { b.style.cssText = "min-height:46px;padding:0 18px;border-radius:12px;border:1px solid #c9d3cb;background:#fff;color:#1b2b1f;font:inherit;font-weight:700;cursor:pointer"; });
      go.style.background = "#1f7a3d"; go.style.color = "#fff"; go.style.borderColor = "#1f7a3d";
      row.append(cancel, go); box.append(h, p, inp, msg, row); back.append(box); document.body.append(back); inp.focus();
      const done = ok => { back.remove(); resolve(ok); };
      cancel.addEventListener("click", () => done(false));
      box.addEventListener("submit", async e => {
        e.preventDefault();
        const code = inp.value.replace(/\D/g, "");
        if (code.length !== 6) { msg.textContent = "Please type the 6-digit code."; return; }
        go.disabled = true; msg.textContent = "Checking...";
        try { await check(client, f.id, code); done(true); }
        catch (err) { msg.textContent = "That code was not right. Wait for the next code and try again."; go.disabled = false; inp.select(); }
      });
    });
  }
  window.MBMfa = { ask, factor, needsCode, check };
})();
