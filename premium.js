/* MavunoBridge premium layer: ambient background, a few soft particles, gentle section entrance.
   Small on purpose. If anything here fails, the site works exactly as before. */
(function () {
  "use strict";
  // ---- First visit: play the cinematic tour once (never for search bots, never inside the tour itself) ----
  try {
    var path = location.pathname.replace(/\/+$/, "");
    var last = path.split("/").pop();
    var isHome = last === "index.html" || last === "" || last === "mavunobridge";
    var isBot = /bot|crawl|spider|slurp|lighthouse|preview/i.test(navigator.userAgent || "");
    if (isHome && window.top === window && !isBot && !/[?&]notour=1/.test(location.search) && !/[?&]intro=1/.test(location.search)) {
      var seen = false;
      try { seen = localStorage.getItem("mavunobridge_tour_done_v1") === "1"; } catch (eT) { seen = true; }
      if (!seen) location.replace("tour.html");
    }
  } catch (eG) { /* ignore */ }

  try {
    var root = document.documentElement;
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var conn = navigator.connection || {};
    var weak = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) ||
               (navigator.deviceMemory && navigator.deviceMemory <= 2) ||
               conn.saveData === true || /(^|-)2g$/.test(conn.effectiveType || "");
    var small = Math.min(window.innerWidth, window.innerHeight) < 700;
    var lowData = false;
    try { lowData = localStorage.getItem("mavunobridge_lowdata_v1") === "1"; } catch (e0) {}
    if (weak || reduced || lowData) root.classList.add("pm-lite");
    if (lowData) root.classList.add("pm-lowdata");

    // 1. Background layers (no pointer events, behind content)
    var bg = document.createElement("div");
    bg.className = "pm-ambient";
    bg.setAttribute("aria-hidden", "true");
    bg.innerHTML = '<div class="pm-orb o1"></div><div class="pm-orb o2"></div><div class="pm-orb o3"></div>';
    document.body.insertBefore(bg, document.body.firstChild);

    // 2. A few slow particles (desktop, not weak, not reduced motion)
    if (!weak && !reduced && !small) {
      var cv = document.createElement("canvas");
      cv.id = "pmParticles";
      bg.appendChild(cv);
      var ctx = cv.getContext("2d");
      var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), parts = [], raf = 0, last = 0;
      var N = 26;
      var resize = function () {
        w = window.innerWidth; h = window.innerHeight;
        cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      };
      var rnd = function (a, b) { return a + Math.random() * (b - a); };
      resize();
      for (var i = 0; i < N; i++) parts.push({ x: rnd(0, w), y: rnd(0, h), r: rnd(1, 2.6), vx: rnd(-0.08, 0.08), vy: rnd(-0.18, -0.04), a: rnd(0.10, 0.28), g: Math.random() < 0.7, p: rnd(0, 6.28) });
      var draw = function (t) {
        raf = requestAnimationFrame(draw);
        if (t - last < 33) return;            // about 30 frames a second is plenty
        last = t;
        ctx.clearRect(0, 0, w, h);
        for (var j = 0; j < parts.length; j++) {
          var q = parts[j];
          q.x += q.vx + Math.sin(t / 4000 + q.p) * 0.07; q.y += q.vy;
          if (q.y < -6) { q.y = h + 6; q.x = rnd(0, w); }
          if (q.x < -6) q.x = w + 6; if (q.x > w + 6) q.x = -6;
          ctx.beginPath();
          ctx.fillStyle = q.g ? "rgba(86,133,83," + q.a + ")" : "rgba(139,140,77," + q.a + ")";
          ctx.arc(q.x, q.y, q.r, 0, 6.2832); ctx.fill();
        }
      };
      var start = function () { if (!raf) raf = requestAnimationFrame(draw); };
      var stop = function () { if (raf) { cancelAnimationFrame(raf); raf = 0; } };
      document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
      window.addEventListener("resize", resize, { passive: true });
      start();
    }


    // 4. Gooey cursor blobs (fine pointer only, desktop, not lite). Blobs merge like liquid.
    if (!root.classList.contains("pm-lite") && !small && window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches) {
      var NS = "http://www.w3.org/2000/svg";
      var svg = document.createElementNS(NS, "svg");
      svg.setAttribute("width", "0"); svg.setAttribute("height", "0"); svg.setAttribute("aria-hidden", "true");
      svg.style.position = "absolute";
      svg.innerHTML = '<defs><filter id="pmGooFilter"><feGaussianBlur in="SourceGraphic" stdDeviation="8" result="b"/><feColorMatrix in="b" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9"/></filter></defs>';
      document.body.appendChild(svg);
      var gc = document.createElement("canvas");
      gc.id = "pmGoo"; gc.setAttribute("aria-hidden", "true");
      document.body.appendChild(gc);
      var idleT, gx = gc.getContext("2d"), W = 0, H = 0, blobs = [], graf = 0, lx = -999, ly = -999, mx = 0, my = 0, hx = 0, hy = 0, active = false;
      var gres = function () { W = gc.width = Math.ceil(innerWidth / 2); H = gc.height = Math.ceil(innerHeight / 2); };
      gres(); addEventListener("resize", gres);
      var spawn = function (x, y, r, life) {
        if (blobs.length > 70) blobs.shift();
        blobs.push({ x: x / 2, y: y / 2, r: r / 2, t: 0, life: life, dx: (Math.random() - 0.5) * 0.3, dy: (Math.random() - 0.5) * 0.3 });
      };
      var lastT = 0;
      var gloop = function (now) {
        var dt = lastT ? Math.min(60, now - lastT) : 16; lastT = now;
        gx.clearRect(0, 0, W, H);
        gx.fillStyle = "rgb(86,133,83)";
        if (active) { hx += (mx - hx) * 0.18; hy += (my - hy) * 0.18; gx.beginPath(); gx.arc(hx / 2, hy / 2, 11, 0, 6.2832); gx.fill(); }
        for (var i = blobs.length - 1; i >= 0; i--) {
          var b = blobs[i]; b.t += dt;
          var p = b.t / b.life;
          if (p >= 1) { blobs.splice(i, 1); continue; }
          var k = p < 0.25 ? p / 0.25 : 1 - (p - 0.25) / 0.75;
          b.x += b.dx; b.y += b.dy;
          gx.beginPath(); gx.arc(b.x, b.y, Math.max(0.5, b.r * k), 0, 6.2832); gx.fill();
        }
        if (blobs.length || active) graf = requestAnimationFrame(gloop); else { graf = 0; lastT = 0; }
      };
      var gstart = function () { if (!graf && !document.hidden) graf = requestAnimationFrame(gloop); };
      addEventListener("mousemove", function (e) {
        mx = e.clientX; my = e.clientY;
        clearTimeout(idleT); idleT = setTimeout(function () { active = false; }, 350);
        if (!active) { hx = mx; hy = my; active = true; }
        var d = Math.hypot(mx - lx, my - ly);
        if (d > 10) { spawn(mx, my, 12 + Math.random() * 10, 1400 + Math.random() * 800); lx = mx; ly = my; }
        gstart();
      }, { passive: true });
      document.addEventListener("mouseleave", function () { active = false; });
      addEventListener("mousedown", function (e) {
        for (var i = 0; i < 10; i++) { var a = Math.random() * 6.28, r = 8 + Math.random() * 26; spawn(e.clientX + Math.cos(a) * r, e.clientY + Math.sin(a) * r, 8 + Math.random() * 10, 1000 + Math.random() * 600); }
        gstart();
      });
      document.addEventListener("visibilitychange", function () { if (document.hidden && graf) { cancelAnimationFrame(graf); graf = 0; } });
    }

    // 3. Gentle section entrance. Content is never hidden for long: a timer reveals everything.
    if (!reduced && "IntersectionObserver" in window) {
      var items = [].slice.call(document.querySelectorAll("main > section:not(.hero), .sa-main > section"));
      var vh = window.innerHeight;
      var below = items.filter(function (el) { return el.getBoundingClientRect().top > vh * 0.9; });
      below.forEach(function (el) { el.classList.add("pm-reveal"); });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("pm-in"); io.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.04 });
      below.forEach(function (el) { io.observe(el); });
      setTimeout(function () { below.forEach(function (el) { el.classList.add("pm-in"); }); }, 4000);
    }
  } catch (e) { /* the site works without this file */ }

  // ---- Consistent footer links on every page (added once, only if missing) ----
  try {
    var ft = document.querySelector("footer");
    if (ft && !ft.querySelector(".pm-footer-links") && !ft.querySelector('a[href="help.html"]')) {
      var row = document.createElement("p");
      row.className = "pm-footer-links";
      var links = [["help.html", "Help Centre"], ["agreements.html", "Buyer and Seller Agreements"], ["refunds.html", "Refunds and disputes"], ["ai-disclaimer.html", "AI disclaimer"], ["rules.html", "Listing rules"], ["cookies.html", "Cookie policy"]];
      links.forEach(function (l, i) {
        var a = document.createElement("a"); a.href = l[0]; a.textContent = l[1]; row.appendChild(a);
      });
      var c = document.createElement("a"); c.href = "#"; c.textContent = "Cookie settings"; c.setAttribute("data-mb-cookies", "");
      c.addEventListener("click", function (e) { e.preventDefault(); if (window.MBConsent) window.MBConsent.open(); else location.href = "cookies.html"; });
      row.appendChild(c);
      var ld = document.createElement("a"); ld.href = "#";
      var on = root.classList.contains("pm-lowdata");
      ld.textContent = on ? "Save data: ON (tap to turn off)" : "Save data: off";
      ld.addEventListener("click", function (e) {
        e.preventDefault();
        try { localStorage.setItem("mavunobridge_lowdata_v1", on ? "0" : "1"); } catch (e1) {}
        location.reload();
      });
      row.appendChild(ld);
      ft.appendChild(row);
    }
  } catch (e) { /* ignore */ }

  // ---- Offline / back-online indicator ----
  try {
    var pill = document.createElement("div");
    pill.className = "pm-offline"; pill.setAttribute("role", "status"); pill.setAttribute("aria-live", "polite");
    document.body.appendChild(pill);
    var hideT;
    var say = function (text, ok) { clearTimeout(hideT); pill.textContent = text; pill.classList.toggle("ok", !!ok); pill.classList.add("show"); if (ok) hideT = setTimeout(function () { pill.classList.remove("show"); }, 2500); };
    window.addEventListener("offline", function () { say("You are offline. Showing saved information."); });
    window.addEventListener("online", function () { say("Back online.", true); });
    if (navigator.onLine === false) say("You are offline. Showing saved information.");
  } catch (e) { /* ignore */ }
})();
