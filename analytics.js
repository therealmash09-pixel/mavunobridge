/* MavunoBridge: Google Analytics 4, ONLY after the visitor says yes.
   Until a Tag Manager or Analytics ID is set below, this file does nothing at all
   (no banner, no Google). */
(function () {
  "use strict";

  // Use ONE of these. Tag Manager (GTM-...) is what you set up; leave GA_ID empty in that case.
  var GTM_ID = "GTM-PMZ4PQJ7";
  var GA_ID = "";                         // or a direct GA4 ID like G-AB12CD34EF

  var KEY = "mavunobridge_analytics_choice_v1";
  var useGTM = /^GTM-[A-Z0-9]{4,}$/.test(GTM_ID);
  var useGA = !useGTM && /^G-[A-Z0-9]{6,}$/.test(GA_ID);
  var configured = useGTM || useGA;
  var ID = useGTM ? GTM_ID : GA_ID;

  function get() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function set(v) { try { localStorage.setItem(KEY, v); } catch (e) { /* ignore */ } }
  function drop() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }

  var loaded = false;
  function loadGA() {
    if (loaded || !configured) return;
    loaded = true;
    if (GA_ID) window["ga-disable-" + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag("consent", "default", {
      analytics_storage: "granted", ad_storage: "denied", ad_user_data: "denied", ad_personalization: "denied"
    });
    var s = document.createElement("script");
    s.async = true;
    if (useGTM) {
      window.dataLayer.push({ "gtm.start": new Date().getTime(), event: "gtm.js" });
      s.src = "https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(ID);
    } else {
      window.gtag("js", new Date());
      window.gtag("config", ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
      s.src = "https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(ID);
    }
    document.head.appendChild(s);

    // Category taps only. We never send what people type or any personal details.
    document.addEventListener("click", function (e) {
      var card = e.target.closest && e.target.closest(".category-card");
      if (card && card.dataset.category) {
        window.dataLayer.push({ event: "select_category", category: String(card.dataset.category).slice(0, 40) });
      }
    });
  }

  function removeCookies() {
    if (GA_ID) window["ga-disable-" + GA_ID] = true;
    var host = location.hostname;
    document.cookie.split(";").forEach(function (c) {
      var n = c.split("=")[0].trim();
      if (/^_ga(_|$)/.test(n) || /^_gid$|^_gat/.test(n)) {
        document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/";
        document.cookie = n + "=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=" + host;
      }
    });
  }

  var PREFS = "mavunobridge_cookie_prefs_v1";
  function savePrefs(analytics) {
    try { localStorage.setItem(PREFS, JSON.stringify({ essential: true, analytics: !!analytics, marketing: false, savedAt: new Date().toISOString() })); } catch (e) { /* ignore */ }
  }

  function banner(openCustom) {
    var old = document.getElementById("mbConsent");
    if (old) old.remove();
    if (!document.getElementById("mbConsentCss")) {
      var css = document.createElement("style");
      css.id = "mbConsentCss";
      css.textContent = "#mbConsent{position:fixed;left:0;right:0;bottom:0;z-index:99990;max-width:640px;margin:0 auto;background:#fff;color:#1b2b1f;border:1px solid #cfdccf;border-radius:18px 18px 0 0;padding:14px 16px calc(14px + env(safe-area-inset-bottom));box-shadow:0 14px 44px rgba(0,0,0,.26);font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-height:60vh;overflow:auto}#mbConsent h2{margin:0 0 6px;font-size:16px}#mbConsent p{margin:0 0 10px}#mbConsent a{color:#244b30;font-weight:700}#mbConsent .r{display:flex;gap:10px;flex-wrap:wrap}#mbConsent .r button{flex:1 1 40%;min-height:44px}#mbConsent .r button.lnk{flex:1 1 100%;min-height:36px;border:0;background:none;color:inherit;text-decoration:underline;font-weight:600;padding:4px}#mbConsent button{padding:10px 16px;border-radius:999px;border:1px solid #244b30;background:#fff;color:#244b30;font:inherit;font-weight:700;cursor:pointer}#mbConsent button.y{background:#244b30;color:#fff}#mbConsent .row{display:flex;gap:12px;align-items:flex-start;justify-content:space-between;padding:10px 0;border-top:1px solid #e3eadf}#mbConsent .row b{display:block}#mbConsent .row span{font-size:13px;color:#4a5a4e}#mbConsent .sw{flex:none;width:22px;height:22px;margin-top:2px;accent-color:#244b30}";
      document.head.appendChild(css);
    }
    var d = document.createElement("div");
    d.id = "mbConsent"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Cookie choices");
    var prefs = {}; try { prefs = JSON.parse(localStorage.getItem(PREFS) || "{}") || {}; } catch (e) { /* ignore */ }

    function choose(yes) {
      set(yes ? "yes" : "no"); savePrefs(yes); d.remove();
      if (yes) loadGA(); else removeCookies();
    }

    if (!openCustom) {
      d.innerHTML = '<h2>Your cookie choices</h2><p>We use essential storage so the site works (sign-in, cart, language). May we also use Google Analytics to count visits? It is off unless you say yes, and it never sees your messages or personal details. No advertising cookies. <a href="cookies.html">Cookie policy</a></p><div class="r"><button type="button" class="n">Reject optional</button><button type="button" class="y">Accept all</button><button type="button" class="lnk">Customize</button></div>';
      d.querySelector(".y").onclick = function () { choose(true); };
      d.querySelector(".n").onclick = function () { choose(false); };
      d.querySelector(".lnk").onclick = function () { banner(true); };
    } else {
      d.innerHTML = '<h2>Customize cookies</h2>' +
        '<div class="row"><div><b>Essential</b><span>Needed for sign-in, your cart, language and security. Always on.</span></div><input class="sw" type="checkbox" checked disabled aria-label="Essential cookies, always on"></div>' +
        '<div class="row"><div><b>Analytics</b><span>Google Analytics (through Google Tag Manager) counts pages and category taps. No names, messages or personal details.</span></div><input class="sw an" type="checkbox" aria-label="Analytics cookies"></div>' +
        '<div class="row"><div><b>Marketing</b><span>Not used. We show no ads and use no advertising trackers.</span></div><input class="sw" type="checkbox" disabled aria-label="Marketing cookies, not used"></div>' +
        '<div class="r" style="margin-top:8px"><button type="button" class="n">Reject optional</button><button type="button" class="y">Save preferences</button></div>';
      var cb = d.querySelector(".an"); cb.checked = (get() === "yes") || prefs.analytics === true;
      d.querySelector(".y").onclick = function () { choose(cb.checked); };
      d.querySelector(".n").onclick = function () { choose(false); };
    }
    document.body.appendChild(d);
  }

  window.MBConsent = {
    reset: function () { drop(); removeCookies(); banner(); },
    open: function () { banner(true); }
  };

  function init() {
    var c = get();
    var btn = document.getElementById("mbCookieSettings");
    if (btn) btn.addEventListener("click", function () { window.MBConsent.open(); });
    if (!configured) return;
    if (c === "yes") loadGA();
    else if (c !== "no") banner();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
