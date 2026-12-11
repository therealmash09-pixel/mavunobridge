/* MavunoBridge cinematic tour. It shows the REAL pages inside panels that move through space.
   Nothing on those pages can be clicked (a shield covers each panel), so no order, message or account action can happen.
   It never signs anyone in or out and never writes to the database. */
(function () {
  "use strict";
  var KEY = "mavunobridge_tour_done_v1";
  var HOLD = 5200;          // how long each page stays on screen
  var MOVE = 1250;          // how long each transition takes
  var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var narrow = Math.min(innerWidth, innerHeight) < 700 || innerWidth < 700;
  var EASE = "cubic-bezier(.65,0,.35,1)";
  var move = narrow ? MOVE * 0.8 : MOVE;

  function done() { try { localStorage.setItem(KEY, "1"); } catch (e) {} }
  done(); // mark as seen right away so it never loops, even if someone leaves part-way

  // Only pages that really exist. Selector = where to look on the page.
  var SCENES = [
    { url: "index.html", sel: null, k: "MARKETPLACE", t: "Explore agricultural products from farmers across Kenya." },
    { url: "index.html#categories", sel: "#categories", k: "CATEGORIES", t: "Find produce, farm inputs, equipment and agricultural services." },
    { url: "index.html#marketplace", sel: "#marketplace", k: "PRODUCT LISTINGS", t: "Discover fresh produce, compare prices and explore seller details." },
    { custom: "mavuno", k: "MEET MAVUNO", t: "Say hello. Ask one farming question, by voice or by typing." },
    { url: "smart-assist.html", sel: null, k: "SMART ASSIST", t: "Get intelligent farming guidance and helpful answers." },
    { url: "buyer-requests.html", sel: null, k: "BUYER REQUESTS", t: "Post what you need and connect with suitable sellers." },
    { url: "messages.html", sel: null, k: "MESSAGES", t: "Communicate directly with buyers and sellers." },
    { url: "sacco.html", sel: null, k: "SACCO", t: "Explore agricultural savings and financial opportunities." },
    { url: "settings.html", sel: null, k: "ACCOUNT AND SETTINGS", t: "Manage your profile, privacy and account preferences." },
    { url: "index.html", sel: null, k: "", t: "Welcome to MavunoBridge.", last: true }
  ];

  // Each transition: how the old panel leaves and the new one arrives. Different on every scene.
  var s = narrow ? 0.55 : 1;
  function T(x, y, z, ry, rx) { return "translate3d(" + x + "%," + y + "%," + z + "px) rotateY(" + ry + "deg) rotateX(" + rx + "deg)"; }
  var HOME = T(0, 0, 0, 0, 0);
  var MOVES = [
    { out: T(-115, 0, -150, 16 * s, 0), inn: T(115, 0, -150, -16 * s, 0) },       // right to left
    { out: T(0, -118, -100, 0, -12 * s), inn: T(0, 118, -100, 0, 12 * s) },       // bottom to top
    { out: T(-70, -55, -260, 14 * s, 6), inn: T(70, 55, -260, -14 * s, -6) },     // diagonal up-left
    { out: T(0, 0, -520, 0, 0), inn: T(0, 0, 360, 0, 0), fade: true },            // depth: recede, next comes forward
    { out: T(115, 0, -150, -16 * s, 0), inn: T(-115, 0, -150, 16 * s, 0) },       // left to right
    { out: T(0, 118, -100, 0, 12 * s), inn: T(0, -118, -100, 0, -12 * s) },       // top to bottom
    { out: T(70, -55, -260, -14 * s, 6), inn: T(-70, 55, -260, 14 * s, -6) },     // diagonal up-right
    { out: T(0, 0, 360, 0, 0), inn: T(0, 0, -520, 0, 0), fade: true }             // depth: push through
  ];

  var stage = document.getElementById("trStage");
  var cap = document.getElementById("trCap"), kick = document.getElementById("trKicker"), line = document.getElementById("trLine");
  var prog = document.getElementById("trProg");
  var segs = [];
  SCENES.slice(0, -1).forEach(function () { var d = document.createElement("div"); d.className = "tr-seg"; d.appendChild(document.createElement("i")); prog.appendChild(d); segs.push(d.firstChild); });

  var current = null, index = -1, timers = [], dead = false;
  function later(fn, ms) { var t = setTimeout(fn, ms); timers.push(t); return t; }

  function leave(url) { dead = true; timers.forEach(clearTimeout); try { location.replace(url); } catch (e) { location.href = url; } }
  document.getElementById("trSkip").addEventListener("click", function () { leave("index.html"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") leave("index.html"); });

  // Hide anything that should not appear inside a showcase panel (cookie box, install bar, chat bubble, toasts)
  var HIDE = "#toast,.toast,#mbConsent,.mb-install,.ma-fab,.ma-panel,.mb-toast,.pm-offline,.mb-bell-wrap,[class*='tour-nudge'],[class*='guide-dock'],[id*='tourNudge']{display:none!important}" +
             "html{scrollbar-width:none}body{pointer-events:none!important;user-select:none!important}.pm-reveal{opacity:1!important;transform:none!important}";

  function makePane(sc) {
    if (sc.custom) return makeMavunoPane(sc);
    var pane = document.createElement("div"); pane.className = "tr-pane";
    var f = document.createElement("iframe");
    f.title = sc.k || "MavunoBridge"; f.tabIndex = -1; f.setAttribute("aria-hidden", "true");
    f.loading = "eager";
    var sh = document.createElement("div"); sh.className = "tr-shield";
    pane.appendChild(f); pane.appendChild(sh);
    pane.style.opacity = "0"; pane.style.pointerEvents = "none";
    stage.appendChild(pane);
    pane._ready = new Promise(function (res) {
      var fin = false, ok = function () { if (fin) return; fin = true; res(); };
      f.addEventListener("load", function () {
        try {
          var d = f.contentDocument, st = d.createElement("style"); st.textContent = HIDE; d.head.appendChild(st);
          setTimeout(function () {
            try {
              if (sc.sel) { var el = d.querySelector(sc.sel); if (el) f.contentWindow.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + f.contentWindow.scrollY - 10)); }
              d.querySelectorAll("#mbConsent,.mb-install").forEach(function (n) { n.remove(); });
            } catch (e2) {}
            ok();
          }, 700);
        } catch (e) { ok(); }
      });
      setTimeout(ok, 6000); // never wait forever on a slow connection
    });
    f.src = sc.url + (sc.url.indexOf("#") > -1 ? "" : "") ;
    pane._frame = f; pane._sc = sc;
    return pane;
  }


  /* ---- "Meet Mavuno": one question by voice or typing, one answer, then the tour carries on ---- */
  var ENDPOINT = String(window.MAVUNO_AI_ENDPOINT || "https://resnpxiewhovnwewjopt.supabase.co/functions/v1/smart-assist");
  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  function makeMavunoPane(sc) {
    var pane = document.createElement("div"); pane.className = "tr-pane tr-mv";
    pane.innerHTML =
      '<div class="mv"><div class="mv-orb" id="mvOrb" aria-hidden="true"></div>' +
      '<h2>Hi, I’m Mavuno</h2>' +
      '<p class="mv-sub">I’m your farming assistant on MavunoBridge. Ask me one question' + (SR ? ' — tap the mic and speak, or type it.' : ' — type it below.') + '</p>' +
      '<div class="mv-chips" id="mvChips"><button type="button">How do I store maize?</button><button type="button">When should I plant beans?</button><button type="button">How do I get a fair price?</button></div>' +
      '<form class="mv-form" id="mvForm" autocomplete="off">' +
      (SR ? '<button type="button" class="mv-mic" id="mvMic" aria-label="Speak your question">🎤</button>' : '') +
      '<input id="mvIn" type="text" maxlength="200" placeholder="Type your question" aria-label="Your question">' +
      '<button class="mv-send" type="submit">Ask</button></form>' +
      '<div class="mv-lang" id="mvLang"><button type="button" class="on" data-l="en">English</button><button type="button" data-l="sw">Kiswahili</button></div>' +
      '<div class="mv-answer" id="mvAns" aria-live="polite"></div>' +
      '<p class="mv-note">' + (SR ? 'Voice uses your browser’s speech service (in Chrome, your audio is sent to Google to turn it into text). Nothing is saved by MavunoBridge. ' : '') + 'Your question goes to Smart Assist, which is AI and can make mistakes.</p>' +
      '<button type="button" class="mv-skip" id="mvSkip">Skip this part</button></div>';
    pane.style.opacity = "0"; pane.style.pointerEvents = "none"; stage.appendChild(pane);
    pane._ready = Promise.resolve();
    pane._sc = sc; pane._custom = true;
    return pane;
  }

  function runMavuno(pane, next) {
    var $ = function (id) { return pane.querySelector("#" + id); };
    var inp = $("mvIn"), ans = $("mvAns"), orb = $("mvOrb"), mic = $("mvMic"), form = $("mvForm");
    var lang = "en", asked = false, finished = false, voiceUsed = false, rec = null, idle = 0;
    function go() { if (finished) return; finished = true; clearTimeout(idle); try { speechSynthesis.cancel(); } catch (e) {} try { rec && rec.abort(); } catch (e2) {} next(); }
    function arm(ms) { clearTimeout(idle); idle = setTimeout(go, ms); timers.push(idle); }
    arm(24000);                                   // nobody touched it: carry on
    $("mvSkip").addEventListener("click", go);
    inp.addEventListener("input", function () { arm(60000); });
    $("mvChips").addEventListener("click", function (e) { if (e.target.tagName === "BUTTON") { inp.value = e.target.textContent; ask(); } });
    $("mvLang").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; lang = b.getAttribute("data-l");
      [].forEach.call(pane.querySelectorAll("#mvLang button"), function (x) { x.classList.toggle("on", x === b); });
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); ask(); });
    if (mic) mic.addEventListener("click", function () {
      if (asked) return;
      if (rec) { try { rec.stop(); } catch (e) {} return; }
      try {
        rec = new SR(); rec.lang = lang === "sw" ? "sw-KE" : "en-KE"; rec.interimResults = true; rec.maxAlternatives = 1;
        var got = "";
        rec.onstart = function () { orb.classList.add("listen"); mic.classList.add("on"); arm(60000); };
        rec.onresult = function (ev) { got = ""; for (var i = 0; i < ev.results.length; i++) got += ev.results[i][0].transcript; inp.value = got; };
        rec.onerror = function (ev) {
          orb.classList.remove("listen"); mic.classList.remove("on"); rec = null;
          ans.textContent = (ev.error === "not-allowed" || ev.error === "service-not-allowed") ? "The microphone is blocked. You can type your question instead." : "I couldn’t hear that. Try again or type it.";
        };
        rec.onend = function () { orb.classList.remove("listen"); mic.classList.remove("on"); rec = null; if (got.trim() && !asked) { voiceUsed = true; ask(); } };
        rec.start();
      } catch (e) { rec = null; ans.textContent = "Voice isn’t available here. You can type your question."; }
    });

    function speak(text, done) {
      if (!voiceUsed || !("speechSynthesis" in window)) return done(false);
      try {
        var u = new SpeechSynthesisUtterance(text); u.lang = lang === "sw" ? "sw-KE" : "en-KE"; u.rate = 0.98;
        u.onend = function () { done(true); }; u.onerror = function () { done(false); };
        speechSynthesis.speak(u);
      } catch (e) { done(false); }
    }
    function ask() {
      var q = inp.value.trim(); if (!q || asked) return;
      asked = true; inp.disabled = true; $("mvChips").style.display = "none"; $("mvLang").style.display = "none";
      arm(45000); orb.classList.add("think"); ans.textContent = "Thinking…";
      var prompt = "You are Mavuno, the friendly assistant on MavunoBridge, a Kenyan agricultural marketplace. Answer in " + (lang === "sw" ? "Kiswahili" : "simple English") +
        ", in at most three short sentences, because your answer may be read aloud. Give practical, cautious general farming guidance. Do not recommend a pesticide product or dose. Do not ask for personal details.\n\nQuestion: " + q;
      var ctl = ("AbortController" in window) ? new AbortController() : null; var to = setTimeout(function () { try { ctl && ctl.abort(); } catch (e) {} }, 20000);
      fetch(ENDPOINT, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ question: prompt }), signal: ctl ? ctl.signal : undefined })
        .then(function (r) { if (!r.ok) throw new Error("bad"); return r.json(); })
        .then(function (d) {
          clearTimeout(to); orb.classList.remove("think");
          var a = d && typeof d.answer === "string" ? d.answer.trim() : "";
          if (!a) throw new Error("empty");
          a = a.replace(/[*_#`]/g, "").slice(0, 600);
          ans.textContent = a; orb.classList.add("talk");
          var words = a.split(/\s+/).length;
          var wait = Math.max(7000, words * 420);
          arm(wait + 8000);
          speak(a, function (spoke) { orb.classList.remove("talk"); arm(spoke ? 2200 : Math.max(2500, wait - 2000)); });
        })
        .catch(function () {
          clearTimeout(to); orb.classList.remove("think");
          ans.textContent = "I couldn’t reach Smart Assist right now. You can try it later on the Smart Assist page. Let’s carry on.";
          arm(4500);
        });
    }
  }

  function slowScroll(pane, ms) {   // a gentle camera drift down the page, so it feels alive
    if (reduced) return;
    var w; try { w = pane._frame.contentWindow; } catch (e) { return; }
    var start = performance.now(), y0 = 0;
    try { y0 = w.scrollY; } catch (e3) {}
    var maxDrift = narrow ? 120 : 200;
    (function step(now) {
      if (dead || !pane.isConnected) return;
      var p = Math.min(1, (now - start) / ms);
      try { w.scrollTo(0, y0 + maxDrift * (p * (2 - p))); } catch (e4) { return; }
      if (p < 1) requestAnimationFrame(step);
    })(start);
  }

  function setCaption(sc, instant) {
    function apply() { kick.textContent = sc.k; line.textContent = sc.t; cap.classList.remove("out"); }
    if (instant) { apply(); return; }
    cap.classList.add("out"); setTimeout(apply, 450);
  }

  function fillBar(i, ms) {
    segs.forEach(function (b, n) { b.style.transition = "none"; b.style.width = n < i ? "100%" : "0"; });
    if (segs[i]) {
      void segs[i].offsetWidth;
      segs[i].style.transition = "width " + (ms || (HOLD + move)) + "ms linear"; segs[i].style.width = "100%";
    }
    var pct = Math.round((i / segs.length) * 100); prog.setAttribute("aria-valuenow", String(pct));
  }

  function show(i) {
    var sc = SCENES[i], mv = MOVES[(i - 1 + MOVES.length) % MOVES.length];
    var pane = (i + 1 < SCENES.length && preloaded && preloaded._sc === sc) ? preloaded : makePane(sc);
    preloaded = null;
    var old = current; current = pane; index = i;
    pane._ready.then(function () {
      if (dead) return;
      if (i === SCENES.length - 1) { setCaption(sc); }
      else setCaption(sc, i === 0);
      var dur = move;
      if (!old) {      // first scene: rise gently out of depth
        pane.style.opacity = "1";
        if (!reduced) pane.animate([{ transform: T(0, 6, -380, 0, 8), opacity: 0 }, { transform: HOME, opacity: 1 }], { duration: 1400, easing: EASE });
        else pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
      } else if (reduced) {
        pane.style.opacity = "1"; pane.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500 });
        old.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: "forwards" });
      } else {
        pane.style.opacity = "1";
        pane.style.zIndex = "2"; old.style.zIndex = "1";
        pane.animate([{ transform: mv.inn, opacity: mv.fade ? 0 : 0.2 }, { transform: HOME, opacity: 1 }], { duration: dur, easing: EASE });
        old.animate([{ transform: HOME, opacity: 1 }, { transform: mv.out, opacity: mv.fade ? 0 : 0.2 }], { duration: dur, easing: EASE, fill: "forwards" });
      }
      if (old) setTimeout(function () { old.remove(); }, (reduced ? 600 : dur) + 80);
      if (i === SCENES.length - 1) { later(finish, 1700); return; }
      fillBar(i, sc.custom ? 24000 : 0);
      if (!sc.custom) slowScroll(pane, HOLD + dur);
      // load the next page quietly while this one is on screen
      later(function () { preloaded = makePane(SCENES[i + 1]); }, Math.min(1500, HOLD / 2));
      if (sc.custom) { later(function () { pane.style.pointerEvents = "auto"; runMavuno(pane, function () { show(i + 1); }); }, dur); }
      else later(function () { show(i + 1); }, HOLD + (old ? dur : 0));
    });
  }
  var preloaded = null;

  function finish() {   // the last panel opens up into the real marketplace
    var p = current; if (!p) return leave("index.html");
    cap.classList.add("out");
    var w = innerWidth, h = innerHeight;
    var r = p.getBoundingClientRect();
    var a = p.animate([
      { left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", marginLeft: 0, marginTop: 0, borderRadius: "18px" },
      { left: "0px", top: "0px", width: w + "px", height: h + "px", marginLeft: 0, marginTop: 0, borderRadius: "0px" }
    ], { duration: reduced ? 300 : 900, easing: EASE, fill: "forwards" });
    a.onfinish = function () { leave("index.html"); };
    later(function () { leave("index.html"); }, 1500);
  }

  show(0);
})();
