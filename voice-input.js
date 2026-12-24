/* MavunoBridge: speak instead of type.
   Adds a "Speak" button under the product name, town and description fields of the listing form,
   and under message / request text boxes. English or Kiswahili. Uses the phone's own speech
   recognition, so nothing is sent to MavunoBridge and no extra service is needed.
   If the browser cannot do speech recognition, nothing is added and the form works as before. */
(function () {
  "use strict";

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return;

  var LANG_KEY = "mavunobridge_voice_lang_v1";
  var ICON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>';

  var TEXT = {
    en: { speak: "Speak", stop: "Tap when finished", listening: "Listening... speak now",
          heard: "Done. You can speak again to add more.", nothing: "I did not hear anything. Tap Speak and try again.",
          denied: "Please allow the microphone in your browser settings, then try again.",
          offline: "Speaking needs internet. Please check your connection.",
          fail: "Could not use the microphone. You can type instead.", langName: "English", switchTo: "Switch to Kiswahili" },
    sw: { speak: "Ongea", stop: "Gusa ukimaliza", listening: "Nasikiliza... sema sasa",
          heard: "Imekamilika. Unaweza kuongea tena kuongeza.", nothing: "Sijasikia chochote. Gusa Ongea ujaribu tena.",
          denied: "Tafadhali ruhusu maikrofoni kwenye mipangilio ya kivinjari, kisha ujaribu tena.",
          offline: "Kuongea kunahitaji intaneti. Angalia muunganisho wako.",
          fail: "Imeshindwa kutumia maikrofoni. Unaweza kuandika.", langName: "Kiswahili", switchTo: "Badilisha kuwa English" }
  };

  function siteLang() {
    try { var r = (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, ""); return r === "en" ? "en" : "sw"; } catch (e) { return "en"; }
  }
  function lang() {
    try { var v = localStorage.getItem(LANG_KEY); if (v === "sw" || v === "en") return v; } catch (e) { /* ignore */ }
    return siteLang();
  }
  function setLang(v) { try { localStorage.setItem(LANG_KEY, v); } catch (e) { /* ignore */ } }
  var BCP = { en: "en-KE", sw: "sw-KE" };

  var active = null;   // { rec, btn, field, msg, stoppedByUser }

  function stopActive() {
    if (!active) return;
    active.stoppedByUser = true;
    try { active.rec.stop(); } catch (e) { /* already stopped */ }
  }

  function appendText(field, text) {
    text = String(text || "").trim();
    if (!text) return;
    var cur = field.value || "";
    var joined = cur && !/\s$/.test(cur) ? cur + " " + text : cur + text;
    var max = Number(field.getAttribute("maxlength")) || 0;
    if (max > 0 && joined.length > max) joined = joined.slice(0, max);
    field.value = joined;
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.dispatchEvent(new Event("change", { bubbles: true }));
  }

  function attach(field) {
    if (field.dataset.mbVoice) return;
    field.dataset.mbVoice = "1";

    var row = document.createElement("div"); row.className = "mbv-row";
    var btn = document.createElement("button"); btn.type = "button"; btn.className = "mbv-btn";
    var lbtn = document.createElement("button"); lbtn.type = "button"; lbtn.className = "mbv-lang";
    var msg = document.createElement("p"); msg.className = "mbv-msg"; msg.setAttribute("aria-live", "polite");
    btn.setAttribute("data-no-guard", ""); lbtn.setAttribute("data-no-guard", "");   // start/stop must never be swallowed by the double-click guard
    row.append(btn, lbtn, msg);
    // keep it inside the same <label> block when there is one, so it stays next to its field
    field.insertAdjacentElement("afterend", row);

    function paint() {
      var t = TEXT[lang()], live = active && active.btn === btn;
      btn.classList.toggle("live", !!live);
      btn.innerHTML = ICON + "<span>" + (live ? t.stop : t.speak) + "</span>";
      btn.setAttribute("aria-pressed", live ? "true" : "false");
      lbtn.textContent = lang() === "sw" ? "SW" : "EN";
      lbtn.setAttribute("aria-label", t.switchTo);
      lbtn.title = t.switchTo;
    }
    function say(text, isErr) { msg.textContent = text || ""; msg.classList.toggle("err", !!isErr); }
    paint();

    lbtn.addEventListener("click", function (e) {
      e.preventDefault();
      setLang(lang() === "sw" ? "en" : "sw");
      paint();
      say(TEXT[lang()].langName);
    });

    btn.addEventListener("click", function (e) {
      e.preventDefault();
      if (active && active.btn === btn) { stopActive(); return; }
      stopActive();

      var t = TEXT[lang()];
      var rec;
      try { rec = new SR(); } catch (err) { say(t.fail, true); return; }
      rec.lang = BCP[lang()];
      rec.interimResults = true;
      rec.continuous = false;
      rec.maxAlternatives = 1;

      var me = { rec: rec, btn: btn, field: field, stoppedByUser: false };
      var gotText = false, errored = false;
      active = me;
      say(t.listening);
      paint();

      rec.onresult = function (ev) {
        var interim = "";
        for (var i = ev.resultIndex; i < ev.results.length; i++) {
          var r = ev.results[i];
          if (r.isFinal) { appendText(field, r[0].transcript); gotText = true; }
          else interim += r[0].transcript;
        }
        if (interim) say(interim);
      };
      rec.onerror = function (ev) {
        errored = true;
        var code = ev && ev.error;
        if (code === "not-allowed" || code === "service-not-allowed") say(t.denied, true);
        else if (code === "no-speech") say(t.nothing, true);
        else if (code === "network") say(t.offline, true);
        else if (code === "aborted") errored = false;
        else say(t.fail, true);
      };
      rec.onend = function () {
        if (active === me) active = null;
        if (!errored) say(gotText ? t.heard : t.nothing, !gotText);
        paint();
        try { field.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
      };
      try { rec.start(); } catch (err) { active = null; say(t.fail, true); paint(); }
    });
  }

  // Which boxes get a Speak button: text/description fields of the listing form (not numbers, dates or files),
  // plus plain text areas elsewhere (messages, requests). Never passwords, email, phone, search or code boxes.
  function candidates(scope) {
    var out = [];
    [].forEach.call(scope.querySelectorAll("#productName, #productTown, #listingForm textarea"), function (f) { out.push(f); });
    [].forEach.call(scope.querySelectorAll("textarea"), function (f) { if (out.indexOf(f) === -1) out.push(f); });
    return out.filter(function (f) {
      return !f.disabled && !f.readOnly && !f.dataset.mbVoice && !/^ma[A-Z]/.test(f.id || "") &&
        !/search|password|otp|code|email|phone|tel/i.test((f.id || "") + " " + (f.name || "") + " " + (f.getAttribute("autocomplete") || ""));
    });
  }
  function scan() { candidates(document).forEach(attach); }

  var timer = null;
  function later() { clearTimeout(timer); timer = setTimeout(scan, 250); }

  function init() {
    scan();
    new MutationObserver(later).observe(document.body, { childList: true, subtree: true });
    document.addEventListener("visibilitychange", function () { if (document.hidden) stopActive(); });
    window.addEventListener("pagehide", stopActive);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init); else init();
})();
