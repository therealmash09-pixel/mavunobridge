/* MavunoBridge: keeps a half-filled "Post a listing" form safe if the page reloads,
   the phone loses signal or the browser is closed. Text fields only (never the photo).
   The draft lives only on the person's own device and is cleared once the listing is posted. */
(function () {
  "use strict";
  var KEY = "mavunobridge_listing_draft_v1";
  var form;

  function read() { try { return JSON.parse(localStorage.getItem(KEY) || "{}") || {}; } catch (e) { return {}; } }
  function write(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (e) { /* storage blocked: fine */ } }
  function clear() { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  function fields() { return form.querySelectorAll("input:not([type=file]):not([type=password]), textarea, select"); }

  function save() {
    var d = {};
    fields().forEach(function (el) {
      var k = el.id || el.name;
      if (k && el.value) d[k] = el.value;
    });
    if (Object.keys(d).length) write(d); else clear();
  }

  function restore() {
    var d = read();
    var keys = Object.keys(d);
    if (!keys.length) return;
    var filled = false;
    fields().forEach(function (el) {
      var k = el.id || el.name;
      // only fill empty fields so we never overwrite something the page filled in
      if (k && d[k] != null && !el.value) { el.value = d[k]; filled = true; }
    });
    if (filled) form.dispatchEvent(new Event("mb-draft-restored"));
  }

  function init() {
    form = document.getElementById("listingForm");
    if (!form) return;
    setTimeout(restore, 1200); // let the page set its own defaults first
    form.addEventListener("input", save);
    form.addEventListener("change", save);
    form.addEventListener("reset", clear);
    form.addEventListener("submit", function () {
      // the page resets the form after a successful post; if so, drop the draft
      setTimeout(function () {
        var name = form.querySelector("#productName");
        if (name && !name.value) clear();
      }, 4000);
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
