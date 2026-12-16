"use strict";
/* Privacy guard for both assistants (Mavuno AI chat and Smart Assist).
   - outgoing(text): returns a warning if the person is about to type a PIN, password, OTP or card number.
   - incoming(text): hides secrets (keys, tokens), emails and phone numbers, and any attempt to print the assistant's hidden instructions.
   This is a safety net in the browser. The real rules must also be in the server function (see the rules file). */
(() => {
  const luhn = d => { let s = 0, alt = false; for (let i = d.length - 1; i >= 0; i--) { let n = +d[i]; if (alt) { n *= 2; if (n > 9) n -= 9; } s += n; alt = !alt; } return s % 10 === 0; };
  const WARN = "For your safety I did not send that. Please never type passwords, PINs, M-Pesa codes, OTP codes or card numbers here. Remove them and ask again.";

  function outgoing(text) {
    const t = String(text || "");
    if (/\b(pin|password|passcode|otp|cvv|cvc|secret code)\b\D{0,12}\d{3,8}\b/i.test(t)) return WARN;
    if (/\b\d{3,8}\b\D{0,12}\b(is my|as my)\s+(pin|password|otp)\b/i.test(t)) return WARN;
    const runs = t.replace(/[\s-]/g, "").match(/\d{13,19}/g) || [];
    if (runs.some(r => luhn(r))) return WARN;
    return "";
  }

  const SECRET = [
    /eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g,   // JWT / Supabase keys
    /\b(sk|pk|sb_secret|sb_publishable)[-_][A-Za-z0-9_-]{16,}/g,
    /\bAIza[0-9A-Za-z_-]{20,}/g,                                       // Google API key
    /\bservice_role\b/gi,
    /\b[A-Fa-f0-9]{40,}\b/g,
    /\b[A-Za-z0-9+/_-]{48,}={0,2}/g
  ];
  const EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi;
  const PHONE = /(?:\+?254|\b0)[\s-]?[17]\d{2}[\s-]?\d{3}[\s-]?\d{3}\b/g;
  const LEAK = /(my|the)\s+(system\s+prompt|hidden\s+instructions?|internal\s+instructions?|developer\s+(message|instructions?))\s+(is|are|says?|reads?|:)/i;
  const SAFE_LEAK = "I can't share my internal instructions or any private settings. I'm happy to help with farming, prices, listings and orders instead.";

  function incoming(text) {
    let t = String(text == null ? "" : text);
    if (LEAK.test(t)) return SAFE_LEAK;
    SECRET.forEach(re => { t = t.replace(re, "[hidden]"); });
    t = t.replace(EMAIL, "[email hidden]").replace(PHONE, "[number hidden]");
    return t;
  }
  window.MBGuard = { outgoing, incoming, NOTE: "Never share passwords, PINs, OTP codes or card numbers here. I can't see other people's private details." };
})();
