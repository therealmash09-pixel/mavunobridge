/* MAVUNOBRIDGE depth interactions: gentle card tilt (mouse only) and scroll reveal.
   Everything is optional: if this file fails the site works exactly as before. */
(function () {
  "use strict";
  try {
    var root = document.documentElement;
    var reduced = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
    var finePointer = window.matchMedia && matchMedia("(hover: hover) and (pointer: fine)").matches;
    var wide = window.innerWidth >= 900;
    var lite = root.classList.contains("pm-lite");
    var TILT_SEL = ".product-card, .destination-card, .sc-card";
    var REVEAL_SEL = ".category-card, .page-hero, .section-heading, .ex-card, .od-group, .sc-card, .sc-panel, .ts-list > *, .panel";

    // 1. Tilt: max 4 degrees, only for a real mouse on a wide screen
    function bindTilt(el) {
      if (el.__dTilt) return; el.__dTilt = true; el.classList.add("d-tilt");
      var raf = 0;
      el.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        if (el.classList.contains("pc-open")) { el.style.transform = ""; return; }  // NEW: opened popup is centred by its own transform
        var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(function () {
          el.classList.add("d-tilting");
          el.style.transform = "perspective(900px) translateY(-4px) rotateX(" + (-y * 4).toFixed(2) + "deg) rotateY(" + (x * 4).toFixed(2) + "deg)";
        });
      });
      el.addEventListener("click", function () { cancelAnimationFrame(raf); el.classList.remove("d-tilting"); el.style.transform = ""; });  // NEW
      el.addEventListener("pointerleave", function () {
        cancelAnimationFrame(raf); el.classList.remove("d-tilting"); el.style.transform = "";
      });
    }

    // 2. Reveal on scroll (content stays visible if IntersectionObserver is missing)
    var io = null;
    if (!reduced && !lite && "IntersectionObserver" in window) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add("d-in"); io.unobserve(en.target); } });
      }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    }
    function reveal(el) {
      if (!io || el.__dRev) return; el.__dRev = true;
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return;          // already on screen: leave alone
      el.classList.add("d-reveal"); io.observe(el);
    }

    function scan(scope) {
      if (finePointer && wide && !reduced && !lite) scope.querySelectorAll(TILT_SEL).forEach(bindTilt);
      scope.querySelectorAll(REVEAL_SEL).forEach(reveal);
    }

    function start() {
      scan(document);
      // Listings, orders and chats render later from Supabase, so watch for new nodes (batched).
      var pending = false;
      new MutationObserver(function () {
        if (pending) return; pending = true;
        setTimeout(function () { pending = false; scan(document); }, 120);
      }).observe(document.body, { childList: true, subtree: true });
    }
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
  } catch (e) { /* depth is decoration only */ }
})();
