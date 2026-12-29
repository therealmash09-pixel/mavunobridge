"use strict";
/* Header light strip styles. The choice is saved on this device only (nothing is sent anywhere).
   Choose it in Settings > Header light. */
(() => {
  const KEY = "mavunobridge_strip_v1";
  const STYLES = [
    ["aurora", "Savanna Glow", "Mng'ao wa Savana", "Rangi zinatiririka taratibu kama machweo ya savana."],
    ["off", "Off", "Zima", "Mstari tulivu bila mwendo."]
  ];
  const ids = STYLES.map(s => s[0]);
  const get = () => { try { const v = localStorage.getItem(KEY); return ids.includes(v) ? v : "aurora"; } catch (e) { return "aurora"; } };
  const sw = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") !== "en"; } catch (e) { return false; } };
  function apply(v) { document.documentElement.setAttribute("data-strip", v); }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } apply(v); mark(); }
  function mark() { const cur = get(); document.querySelectorAll("#stripPick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === cur))); }

  function panel() {
    const si = document.getElementById("stSignedIn"); if (!si || document.getElementById("stripPick")) return;
    const s = document.createElement("section"); s.className = "ex-card";
    s.innerHTML = "<h2>" + (sw() ? "Mng'ao wa juu" : "Top Glow") + '</h2><p class="ex-sub">' +
      (sw() ? "Chagua jinsi mstari wa rangi juu ya ukurasa unavyoonekana. Inahifadhiwa kwenye kifaa hiki tu." : "Pick how the coloured strip under the top bar moves. Saved on this device only.") +
      '</p><div id="stripPick" style="display:flex;flex-wrap:wrap;gap:10px"></div>';
    const box = s.querySelector("#stripPick");
    STYLES.forEach(([id, en, swl, desc]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "button small"; b.dataset.v = id;
      b.title = sw() ? desc : (id === "off" ? "A calm strip with no movement." : "Colours flow slowly, like a savanna sunset.");
      b.textContent = sw() ? swl : en; b.addEventListener("click", () => set(id)); box.appendChild(b);
    });
    si.parentNode.insertBefore(s, si); mark();
  }
  apply(get());
  const go = () => { if (/settings\.html$/.test(location.pathname)) panel(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
