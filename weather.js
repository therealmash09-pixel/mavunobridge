"use strict";
/* Your Farm: live weather forecast.
   Data: MavunoBridge weather service (our own Supabase function, which gets the forecast from Open-Meteo).
   Your browser talks only to MavunoBridge. Only the county name is sent. Tips are general guidance, not advice for your exact field. */
(() => {
  const KEY = "mavunobridge_weather_county_v1", CACHE = "mavunobridge_weather_cache_v1";
  const C = [
    ["Baringo",0.4919,35.7430],["Bomet",-0.7813,35.3416],["Bungoma",0.5635,34.5606],["Busia",0.4608,34.1115],
    ["Elgeyo-Marakwet",0.6703,35.5081],["Embu",-0.5389,37.4596],["Garissa",-0.4532,39.6461],["Homa Bay",-0.5273,34.4571],
    ["Isiolo",0.3546,37.5822],["Kajiado",-1.8524,36.7820],["Kakamega",0.2827,34.7519],["Kericho",-0.3689,35.2863],
    ["Kiambu",-1.1714,36.8356],["Kilifi",-3.6305,39.8499],["Kirinyaga",-0.5000,37.2833],["Kisii",-0.6817,34.7667],
    ["Kisumu",-0.0917,34.7680],["Kitui",-1.3667,38.0106],["Kwale",-4.1816,39.4606],["Laikipia",0.2667,36.5333],
    ["Lamu",-2.2717,40.9020],["Machakos",-1.5177,37.2634],["Makueni",-1.8039,37.6203],["Mandera",3.9366,41.8670],
    ["Marsabit",2.3284,37.9899],["Meru",0.0480,37.6559],["Migori",-1.0634,34.4731],["Mombasa",-4.0435,39.6682],
    ["Murang'a",-0.7210,37.1526],["Nairobi",-1.2921,36.8219],["Nakuru",-0.3031,36.0800],["Nandi",0.2046,35.1050],
    ["Narok",-1.0783,35.8600],["Nyamira",-0.5633,34.9358],["Nyandarua",-0.2667,36.3833],["Nyeri",-0.4201,36.9476],
    ["Samburu",1.0963,36.6983],["Siaya",0.0607,34.2880],["Taita-Taveta",-3.3960,38.5560],["Tana River",-1.5167,40.0333],
    ["Tharaka-Nithi",-0.2967,37.9000],["Trans Nzoia",1.0191,35.0020],["Turkana",3.1191,35.5973],["Uasin Gishu",0.5143,35.2698],
    ["Vihiga",0.0833,34.7167],["Wajir",1.7471,40.0573],["West Pokot",1.2389,35.1119]
  ];
  const sw = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") !== "en"; } catch (e) { return false; } };
  const T = (en, s) => sw() ? s : en;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const lsGet = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignore */ } };

  const ICON = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    part: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z"/><path d="M5.5 6.5 4.5 5.2M9 3.8 8.7 2.3"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7 9.5 4.3 4.3 0 0 0 7 18z"/>',
    rain: '<path d="M7 15h10a3.8 3.8 0 0 0 .5-7.57A5.3 5.3 0 0 0 7 6.5 4.2 4.2 0 0 0 7 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>',
    storm: '<path d="M7 14h10a3.8 3.8 0 0 0 .5-7.57A5.3 5.3 0 0 0 7 5.5 4.2 4.2 0 0 0 7 14z"/><path d="M12.5 14l-2.5 4h3l-1.5 4"/>',
    fog: '<path d="M4 9h16M3 13h18M6 17h12"/>'
  };
  const svg = (k, s) => '<svg viewBox="0 0 24 24" width="' + (s || 28) + '" height="' + (s || 28) + '" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>";
  function wx(code) {
    if (code === 0) return ["sun", T("Clear sky", "Anga safi")];
    if (code <= 2) return ["part", T("Partly cloudy", "Mawingu kiasi")];
    if (code === 3) return ["cloud", T("Cloudy", "Mawingu")];
    if (code === 45 || code === 48) return ["fog", T("Fog", "Ukungu")];
    if (code >= 51 && code <= 57) return ["rain", T("Light drizzle", "Manyunyu")];
    if (code >= 61 && code <= 67) return ["rain", T("Rain", "Mvua")];
    if (code >= 80 && code <= 82) return ["rain", T("Rain showers", "Mvua za vipindi")];
    if (code >= 95) return ["storm", T("Thunderstorm", "Radi na mvua")];
    return ["cloud", T("Cloudy", "Mawingu")];
  }
  const day = (iso, i) => {
    if (i === 0) return T("Today", "Leo");
    const d = new Date(iso + "T12:00:00");
    return d.toLocaleDateString(sw() ? "sw-KE" : "en-KE", { weekday: "short", day: "numeric" });
  };

  function tips(d) {
    const out = [], rain = d.daily.precipitation_sum, prob = d.daily.precipitation_probability_max, wind = d.daily.wind_speed_10m_max, tmax = d.daily.temperature_2m_max;
    const n3 = a => a.slice(0, 3).filter(v => v != null);
    const rain3 = n3(rain).reduce((a, b) => a + b, 0), p3 = Math.max.apply(null, n3(prob).concat([0])), w3 = Math.max.apply(null, n3(wind).concat([0])), t3 = Math.max.apply(null, n3(tmax).concat([0]));
    if (p3 >= 60 || rain3 >= 15) {
      out.push(T("Rain is likely in the next 3 days. Consider delaying spraying and fertiliser top-dressing so it is not washed away.", "Mvua inatarajiwa siku 3 zijazo. Fikiria kuahirisha kunyunyizia dawa na kuweka mbolea ili isisombwe."));
      out.push(T("Check drainage and keep harvested produce covered and dry.", "Angalia mifereji na uweke mazao yaliyovunwa yamefunikwa na makavu."));
    } else if (p3 < 25 && rain3 < 2) {
      out.push(T("Little rain expected in the next 3 days. Plan irrigation or mulching if your crop is young, and harvest and dry produce while it is dry.", "Mvua kidogo inatarajiwa siku 3 zijazo. Panga umwagiliaji au matandazo kama mmea ni mchanga, na uvune na kukausha mazao wakati kuna ukavu."));
    }
    if (t3 >= 32) out.push(T("It will be hot. Water early morning or evening, and keep fresh produce in shade.", "Kutakuwa na joto. Mwagilia asubuhi mapema au jioni, na uweke mazao mabichi kivulini."));
    if (w3 >= 30) out.push(T("Strong wind expected. Spraying will drift; wait for a calmer day.", "Upepo mkali unatarajiwa. Dawa itapeperushwa; subiri siku tulivu."));
    else if (p3 < 40 && w3 < 15) out.push(T("Winds are light, which suits spraying (early morning is best).", "Upepo ni mdogo, unafaa kunyunyizia (asubuhi mapema ni bora)."));
    if (!out.length) out.push(T("No strong weather signals in the next 3 days. Follow your usual farm routine.", "Hakuna dalili kali za hali ya hewa siku 3 zijazo. Endelea na ratiba yako ya kawaida."));
    return out;
  }

  function css() {
    const s = document.createElement("style");
    s.textContent =
      ".fw{--fw-bg:#fff;--fw-ink:#1d2b22;--fw-mut:#5d6d62;--fw-line:#dfe8dc;--fw-soft:#f1f6ef;--fw-acc:#3f7a4a}" +
      "html[data-theme=dark] .fw{--fw-bg:#18251D;--fw-ink:#e6eee3;--fw-mut:#9db3a2;--fw-line:#2c4636;--fw-soft:#20372A;--fw-acc:#39A66A}" +
      ".fw-card{background:var(--fw-bg);color:var(--fw-ink);border:1px solid var(--fw-line);border-radius:18px;padding:18px;margin-top:14px}" +
      ".fw-bar{display:flex;flex-wrap:wrap;gap:10px;align-items:end}" +
      ".fw-bar label{display:grid;gap:4px;font-size:.8rem;font-weight:700;color:var(--fw-mut)}" +
      ".fw select,.fw button{min-height:44px;border-radius:12px;border:1px solid var(--fw-line);background:var(--fw-soft);color:var(--fw-ink);font:inherit;padding:0 12px}" +
      ".fw button{cursor:pointer;font-weight:700}.fw button:hover{border-color:var(--fw-acc)}" +
      ".fw-now{display:flex;flex-wrap:wrap;gap:18px;align-items:center}" +
      ".fw-temp{font-size:3rem;font-weight:800;line-height:1}.fw-ico{color:var(--fw-acc)}" +
      ".fw-facts{display:flex;flex-wrap:wrap;gap:8px 18px;color:var(--fw-mut);font-size:.9rem}" +
      ".fw-days{display:grid;grid-template-columns:repeat(7,minmax(86px,1fr));gap:10px;overflow-x:auto;padding-bottom:4px;margin-top:6px}" +
      ".fw-day{background:var(--fw-soft);border:1px solid var(--fw-line);border-radius:14px;padding:10px;text-align:center;font-size:.85rem;display:grid;gap:4px;justify-items:center}" +
      ".fw-day b{font-size:.85rem}.fw-day small{color:var(--fw-mut)}" +
      ".fw-tips{margin:8px 0 0;padding-left:18px;display:grid;gap:6px}" +
      ".fw-hours{display:flex;gap:8px;overflow-x:auto;padding:4px 0 8px;margin-top:6px}.fw-hr{flex:0 0 64px;background:var(--fw-soft);border:1px solid var(--fw-line);border-radius:12px;padding:8px 4px;text-align:center;font-size:.8rem;display:grid;gap:3px;justify-items:center}.fw-hr small{color:var(--fw-mut)}" +
      ".fw h3{margin:16px 0 0;font-size:.95rem}.fw input{min-height:44px;border-radius:12px;border:1px solid var(--fw-line);background:var(--fw-soft);color:var(--fw-ink);font:inherit;padding:0 12px;min-width:180px}" +
      ".fw-res{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}" +
      ".fw-note{margin:10px 0 0;font-size:.78rem;color:var(--fw-mut);line-height:1.5}" +
      ".fw-msg{padding:14px;border-radius:12px;background:var(--fw-soft);border:1px dashed var(--fw-line)}" +
      "@media(max-width:640px){.fw-temp{font-size:2.4rem}.fw-days{grid-template-columns:repeat(7,92px)}}";
    document.head.appendChild(s);
  }

  function build(host) {
    host.innerHTML =
      '<div class="sa-section-head"><div><span class="sa-eyebrow">' + T("LIVE WEATHER", "HALI YA HEWA SASA") + "</span>" +
      '<h2 id="fwTitle">' + T("Weather for your farm", "Hali ya hewa ya shamba lako") + "</h2>" +
      "<p>" + T("Pick your county, or search a town or village in Kenya.", "Chagua kaunti yako, au tafuta mji au kijiji nchini Kenya.") + "</p></div></div>" +
      '<div class="fw"><div class="fw-card"><div class="fw-bar">' +
      '<label>' + T("County", "Kaunti") + '<select id="fwCounty">' + C.map((c, i) => '<option value="' + i + '">' + esc(c[0]) + "</option>").join("") + "</select></label>" +
      '<label>' + T("Search a place", "Tafuta mahali") + '<input id="fwQ" type="search" maxlength="60" placeholder="' + T("e.g. Naivasha", "mf. Naivasha") + '" autocomplete="off"></label>' +
      '<button type="button" id="fwGo">' + T("Search", "Tafuta") + "</button>" +
      '<button type="button" id="fwRefresh">' + T("Refresh", "Onyesha upya") + "</button></div>" +
      '<div class="fw-res" id="fwRes" aria-live="polite"></div>' +
      '<div id="fwBody" aria-live="polite" style="margin-top:14px"></div></div>' +
      '<div class="fw-card" id="fwTipsCard" hidden><strong>' + T("What this means for farm work", "Maana yake kwa kazi ya shamba") + '</strong><ul class="fw-tips" id="fwTips"></ul>' +
      '<p class="fw-note">' + T("General guidance only, based on a computer forecast for the place shown. It is not a station reading, and weather can differ on your farm. Check with your local extension officer for crop-specific advice.", "Mwongozo wa jumla tu, kulingana na utabiri wa kompyuta kwa mahali palipoonyeshwa. Si kipimo cha kituo, na hali inaweza kutofautiana shambani kwako. Wasiliana na afisa wa ugani kwa ushauri wa mazao.") + "</p></div>" +
      '<p class="fw-note">' + T("Forecast supplied by MavunoBridge, updated about every hour. Only the place name or location is sent.", "Utabiri unatolewa na MavunoBridge, husasishwa kila saa. Jina la mahali au eneo pekee ndilo linalotumwa.") + "</p></div>";
  }

  const hh = t => t.slice(11, 13);
  function show(d, when, stale, label) {
    const cur = d.current, w = wx(cur.weather_code), body = $("fwBody");
    const days = d.daily.time.map((t, i) => {
      const x = wx(d.daily.weather_code[i]);
      return '<div class="fw-day"><b>' + esc(day(t, i)) + '</b><span class="fw-ico">' + svg(x[0], 26) + "</span><span>" + Math.round(d.daily.temperature_2m_max[i]) + "° / " + Math.round(d.daily.temperature_2m_min[i]) + "°</span><small>" + esc(x[1]) + "</small><small>" + T("Rain", "Mvua") + " " + (d.daily.precipitation_probability_max[i] == null ? "–" : d.daily.precipitation_probability_max[i] + "%") + " · " + (d.daily.precipitation_sum[i] || 0) + " mm</small></div>";
    }).join("");
    let hours = "";
    if (d.hourly && d.hourly.time) {
      const from = String(cur.time || "").slice(0, 13) + ":00";
      let i0 = d.hourly.time.findIndex(t => t >= from); if (i0 < 0) i0 = 0;
      for (let i = i0; i < Math.min(i0 + 24, d.hourly.time.length); i++) {
        const x = wx(d.hourly.weather_code[i]), p = d.hourly.precipitation_probability[i];
        hours += '<div class="fw-hr"><b>' + hh(d.hourly.time[i]) + ':00</b><span class="fw-ico">' + svg(x[0], 22) + "</span><span>" + Math.round(d.hourly.temperature_2m[i]) + "°</span><small>" + (p == null ? "–" : p + "%") + "</small></div>";
      }
    }
    const pToday = d.daily.precipitation_probability_max[0];
    body.innerHTML =
      (stale ? '<p class="fw-msg" style="margin:0 0 12px">' + T("You are offline or the weather service is busy. Showing the last forecast saved on this device (", "Hauko mtandaoni au huduma ina shughuli. Inaonyesha utabiri wa mwisho uliohifadhiwa kwenye kifaa hiki (") + esc(new Date(when).toLocaleString(sw() ? "sw-KE" : "en-KE")) + ").</p>" : "") +
      '<strong>' + esc(label) + "</strong>" +
      '<div class="fw-now" style="margin-top:8px"><span class="fw-ico">' + svg(w[0], 56) + '</span><div><div class="fw-temp">' + Math.round(cur.temperature_2m) + "°C</div><div>" + esc(w[1]) + "</div></div>" +
      '<div class="fw-facts"><span>' + T("Feels like", "Inahisi kama") + " " + Math.round(cur.apparent_temperature) + "°C</span><span>" + T("Humidity", "Unyevu") + " " + Math.round(cur.relative_humidity_2m) + "%</span><span>" + T("Wind", "Upepo") + " " + Math.round(cur.wind_speed_10m) + " km/h</span><span>" + T("Rain chance today", "Uwezekano wa mvua leo") + " " + (pToday == null ? "–" : pToday + "%") + "</span><span>" + T("Rain now", "Mvua sasa") + " " + (cur.precipitation || 0) + " mm</span></div></div>" +
      (hours ? "<h3>" + T("Next 24 hours", "Saa 24 zijazo") + '</h3><div class="fw-hours">' + hours + "</div>" : "") +
      "<h3>" + T("7-day forecast", "Utabiri wa siku 7") + '</h3><div class="fw-days">' + days + "</div>";
    $("fwTips").innerHTML = tips(d).map(t => "<li>" + esc(t) + "</li>").join("");
    $("fwTipsCard").hidden = false;
  }

  // loc = {name} for a county, or {name, lat, lon} for a searched place
  let loc = null, busy = false;
  const saveLoc = () => lsSet(KEY, JSON.stringify(loc));
  async function load() {
    const body = $("fwBody");
    if (busy || !loc) return; busy = true;
    body.innerHTML = '<p class="fw-msg">' + T("Loading the forecast…", "Inapakia utabiri…") + "</p>";
    const base = String(window.MAVUNO_SUPABASE_URL || "https://resnpxiewhovnwewjopt.supabase.co").replace(/\/$/, "");
    const url = base + "/functions/v1/farm-weather?" + (loc.lat != null ? "lat=" + loc.lat + "&lon=" + loc.lon : "county=" + encodeURIComponent(loc.name));
    const ck = loc.lat != null ? loc.lat + "," + loc.lon : loc.name;
    const ctl = new AbortController(), to = setTimeout(() => ctl.abort(), 10000);
    try {
      const key = String(window.MAVUNO_SUPABASE_ANON_KEY || "");
      const r = await fetch(url, { signal: ctl.signal, headers: key ? { apikey: key, Authorization: "Bearer " + key } : {} });
      if (!r.ok) throw new Error("http " + r.status);
      const d = await r.json();
      if (!d || !d.current || !d.daily) throw new Error("bad data");
      lsSet(CACHE, JSON.stringify({ k: ck, n: loc.name, t: Date.now(), d: d }));
      show(d, Date.now(), false, loc.name);
    } catch (e) {
      let saved = null; try { saved = JSON.parse(lsGet(CACHE)); } catch (x) { /* ignore */ }
      if (saved && saved.k === ck && saved.d) show(saved.d, saved.t, true, saved.n);
      else { body.innerHTML = '<p class="fw-msg">' + T("Could not load the forecast right now. Check your internet and press Refresh.", "Imeshindwa kupakia utabiri sasa. Angalia mtandao kisha bonyeza Onyesha upya.") + "</p>"; $("fwTipsCard").hidden = true; }
    } finally { clearTimeout(to); busy = false; }
  }

  function setPlace(p) { // show a searched place in the dropdown and load it
    const sel = $("fwCounty");
    let o = sel.querySelector("option[data-place]");
    if (!o) { o = document.createElement("option"); o.dataset.place = "1"; o.value = "-1"; sel.prepend(o); }
    o.textContent = p.name; sel.value = "-1";
    loc = { name: p.name, lat: p.lat, lon: p.lon }; saveLoc(); load();
  }

  async function search() {
    const q = $("fwQ").value.trim(), box = $("fwRes");
    if (q.length < 2) { box.innerHTML = '<span class="fw-note">' + T("Type at least 2 letters.", "Andika herufi 2 au zaidi.") + "</span>"; return; }
    box.innerHTML = '<span class="fw-note">' + T("Searching…", "Inatafuta…") + "</span>";
    const base = String(window.MAVUNO_SUPABASE_URL || "https://resnpxiewhovnwewjopt.supabase.co").replace(/\/$/, "");
    const key = String(window.MAVUNO_SUPABASE_ANON_KEY || "");
    try {
      const r = await fetch(base + "/functions/v1/farm-weather?find=" + encodeURIComponent(q), { headers: key ? { apikey: key, Authorization: "Bearer " + key } : {} });
      const d = await r.json();
      if (!r.ok || !d.results) throw new Error("search");
      if (!d.results.length) { box.innerHTML = '<span class="fw-note">' + T("No place found in Kenya. Try another spelling or pick your county.", "Hakuna mahali palipopatikana Kenya. Jaribu tahajia nyingine au chagua kaunti.") + "</span>"; return; }
      box.innerHTML = "";
      d.results.forEach(p => {
        const b = document.createElement("button"); b.type = "button";
        b.textContent = p.name + (p.area ? ", " + p.area : "");
        b.addEventListener("click", () => { box.innerHTML = ""; setPlace({ name: p.name + (p.area ? ", " + p.area : ""), lat: p.lat, lon: p.lon }); });
        box.appendChild(b);
      });
    } catch (e) { box.innerHTML = '<span class="fw-note">' + T("Search is not available right now. You can still pick a county.", "Utafutaji haupatikani sasa. Bado unaweza kuchagua kaunti.") + "</span>"; }
  }

  function init() {
    const host = $("farmWeather"); if (!host) return;
    css(); build(host);
    const sel = $("fwCounty"); let saved = null;
    try { saved = JSON.parse(lsGet(KEY)); } catch (e) { /* ignore */ }
    const nairobi = C.findIndex(c => c[0] === "Nairobi");
    if (saved && saved.lat != null && isFinite(saved.lat) && isFinite(saved.lon) && saved.name) {
      const o = document.createElement("option"); o.dataset.place = "1"; o.value = "-1"; o.textContent = String(saved.name).slice(0, 80); sel.prepend(o); sel.value = "-1";
      loc = { name: o.textContent, lat: +saved.lat, lon: +saved.lon };
    } else {
      const i = saved && saved.name ? C.findIndex(c => c[0] === saved.name) : -1;
      sel.value = String(i >= 0 ? i : nairobi); loc = { name: C[+sel.value][0] };
    }
    sel.addEventListener("change", () => { if (sel.value === "-1") return; loc = { name: C[+sel.value][0] }; saveLoc(); load(); });
    $("fwRefresh").addEventListener("click", load);
    $("fwGo").addEventListener("click", search);
    $("fwQ").addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); search(); } });
    load();
  }
  window.MBWeatherCounties = C.length;
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
