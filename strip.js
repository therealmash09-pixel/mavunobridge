"use strict";
/* Header light strip styles. The choice is saved on this device only (nothing is sent anywhere).
   Choose it in Settings > Header light. */
(() => {
  const KEY = "mavunobridge_strip_v1";
  const STYLES = [
    ["comet", "Comet", "Comet", "Taa mbili hukimbia pamoja na mstari."],
    ["chase", "Chase", "Mbio", "Vitone vidogo vinakimbizana kama taa za sherehe."],
    ["aurora", "Aurora", "Aurora", "Rangi zinatiririka taratibu kama mwanga wa angani."],
    ["pulse", "Pulse wave", "Wimbi", "Wimbi la mwanga linatoka katikati hadi pembeni."],
    ["twinkle", "Twinkle", "Nyota", "Taa ndogo zinameta mahali tofauti."],
    ["auto", "Auto shuffle", "Kubadilisha", "Inabadilika yenyewe kila sekunde chache."],
    ["off", "Off", "Zima", "Mstari tulivu bila mwendo."]
  ];
  const ids = STYLES.map(s => s[0]);
  const get = () => { try { const v = localStorage.getItem(KEY); return ids.includes(v) ? v : "comet"; } catch (e) { return "comet"; } };
  const sw = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") === "sw"; } catch (e) { return false; } };
  let timer = 0;
  function apply(v) {
    clearInterval(timer);
    const root = document.documentElement;
    if (v === "auto") {
      const run = ["comet", "chase", "aurora", "pulse", "twinkle"]; let i = Math.floor(Math.random() * run.length);
      root.setAttribute("data-strip", run[i]);
      timer = setInterval(() => { i = (i + 1) % run.length; root.setAttribute("data-strip", run[i]); }, 6000);
    } else root.setAttribute("data-strip", v);
  }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } apply(v); mark(); }
  function mark() { const cur = get(); document.querySelectorAll("#stripPick button").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === cur))); }

  function panel() {
    const si = document.getElementById("stSignedIn"); if (!si || document.getElementById("stripPick")) return;
    const s = document.createElement("section"); s.className = "ex-card";
    s.innerHTML = "<h2>" + (sw() ? "Mwanga wa kichwa" : "Header light") + '</h2><p class="ex-sub">' +
      (sw() ? "Chagua jinsi mstari wa rangi juu ya ukurasa unavyoonekana. Inahifadhiwa kwenye kifaa hiki tu." : "Pick how the coloured strip under the top bar moves. Saved on this device only.") +
      '</p><div id="stripPick" style="display:flex;flex-wrap:wrap;gap:10px"></div>';
    const box = s.querySelector("#stripPick");
    STYLES.forEach(([id, en, swl, desc]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "button small"; b.dataset.v = id;
      b.title = sw() ? desc : ({ comet: "Two lights run along the strip.", chase: "Small dashes chase each other like party lights.", aurora: "Colours flow slowly like a sky glow.", pulse: "A wave of light spreads from the middle.", twinkle: "Little lights twinkle at different spots.", auto: "Changes by itself every few seconds.", off: "A calm strip with no motion." })[id];
      b.textContent = sw() ? swl : en; b.addEventListener("click", () => set(id)); box.appendChild(b);
    });
    si.parentNode.insertBefore(s, si); mark();
  }
  apply(get());
  const go = () => { if (/settings\.html$/.test(location.pathname)) panel(); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
