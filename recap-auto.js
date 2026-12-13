"use strict";
/* Opens the recap by itself, once per period (like Discord):
   last week (Mon-Wed), last month (first 7 days), last year (during January).
   Only when there is real data. Shown once; remembered on this device. */
(() => {
  const db = window.mavunoDb;
  if (!db || document.getElementById("mbRecapAuto")) return;
  const now = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Nairobi" }));
  const y = now.getFullYear(), m = now.getMonth(), d = now.getDate(), dow = (now.getDay() + 6) % 7; // Mon=0
  const pad = n => String(n).padStart(2, "0");
  const mon = new Date(now); mon.setDate(d - dow - 7);
  const cand = [];
  if (m === 0) cand.push({ p: "year", id: String(y - 1) });
  if (d <= 7) { const pm = new Date(y, m - 1, 1); cand.push({ p: "month", id: pm.getFullYear() + "-" + pad(pm.getMonth() + 1) }); }
  if (dow <= 2) cand.push({ p: "week", id: mon.getFullYear() + "-" + pad(mon.getMonth() + 1) + "-" + pad(mon.getDate()) });
  const key = c => "mavunobridge_recap_seen_" + c.p + "_" + c.id;
  const seen = c => { try { return !!localStorage.getItem(key(c)); } catch (e) { return true; } };
  const todo = cand.filter(c => !seen(c));
  if (!todo.length) return;

  function open(c) {
    try { localStorage.setItem(key(c), "1"); } catch (e) { /* ignore */ }
    const box = document.createElement("div");
    box.id = "mbRecapAuto"; box.setAttribute("role", "dialog"); box.setAttribute("aria-label", "Your recap");
    box.style.cssText = "position:fixed;inset:0;z-index:99995;background:rgba(6,14,9,.88);display:flex;align-items:center;justify-content:center;padding:12px";
    const frame = document.createElement("iframe");
    frame.src = "recap.html?embed=1&p=" + c.p; frame.title = "Your recap";
    frame.style.cssText = "width:min(480px,100%);height:min(780px,100%);border:0;border-radius:22px;background:#0e1510";
    const x = document.createElement("button");
    x.type = "button"; x.textContent = "Skip"; x.setAttribute("aria-label", "Close recap");
    x.style.cssText = "position:absolute;top:14px;right:14px;min-height:40px;padding:6px 16px;border-radius:999px;border:1px solid rgba(255,255,255,.4);background:rgba(0,0,0,.4);color:#fff;font-weight:700;cursor:pointer";
    const close = () => { box.remove(); document.removeEventListener("keydown", esc); };
    const esc = e => { if (e.key === "Escape") close(); };
    x.addEventListener("click", close); document.addEventListener("keydown", esc);
    box.append(frame, x); document.body.append(box); x.focus();
  }

  async function start() {
    if (document.getElementById("mbConsent")) return; // let the cookie choice come first
    for (const c of todo) {
      const { data, error } = await db.rpc("get_period_recap", { p_period: c.p });
      if (error || !data) continue;
      if ((Number(data.orders_completed) || 0) + (Number(data.new_listings) || 0) > 0) { open(c); return; }
    }
  }
  setTimeout(start, 3000);
})();
