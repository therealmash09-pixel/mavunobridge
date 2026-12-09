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

  function banner() {
    if (document.getElementById("mbConsent")) return;
    var css = document.createElement("style");
    css.textContent = "#mbConsent{position:fixed;left:12px;right:12px;bottom:12px;z-index:99990;max-width:560px;margin:0 auto;background:#fff;color:#1b2b1f;border:1px solid #cfdccf;border-radius:16px;padding:14px 16px;box-shadow:0 10px 40px rgba(0,0,0,.25);font:14px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif}#mbConsent p{margin:0 0 10px}#mbConsent a{color:#244b30;font-weight:700}#mbConsent .r{display:flex;gap:10px;justify-content:flex-end;flex-wrap:wrap}#mbConsent button{padding:10px 18px;border-radius:999px;border:1px solid #244b30;background:#fff;color:#244b30;font:inherit;font-weight:700;cursor:pointer}#mbConsent button.y{background:#244b30;color:#fff}";
    document.head.appendChild(css);
    var d = document.createElement("div");
    d.id = "mbConsent"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", "Analytics choice");
    d.innerHTML = '<p>Can we use Google Analytics to count visits so we can improve MavunoBridge? It is off unless you say yes, and it never sees your messages or personal details. <a href="cookies.html">Cookie notice</a></p><div class="r"><button type="button" class="n">No thanks</button><button type="button" class="y">Accept</button></div>';
    document.body.appendChild(d);
    d.querySelector(".y").onclick = function () { set("yes"); d.remove(); loadGA(); };
    d.querySelector(".n").onclick = function () { set("no"); d.remove(); removeCookies(); };
  }

  window.MBConsent = {
    reset: function () { drop(); removeCookies(); banner(); }
  };

  function init() {
    var c = get();
    var btn = document.getElementById("mbCookieSettings");
    if (btn) btn.addEventListener("click", function () { window.MBConsent.reset(); });
    if (!configured) return;
    if (c === "yes") loadGA();
    else if (c !== "no") banner();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
