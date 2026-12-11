/* MavunoBridge: "Report" pop-up. Saves the report in the database (submit_report). */
(function () {
  "use strict";
  var REASONS = [
    ["scam", "Looks like a scam"],
    ["fake_photo", "The photo is fake or not the real product"],
    ["wrong_category", "Wrong category / not what it says"],
    ["fake_price", "Price looks fake"],
    ["abuse", "Rude or abusive seller"],
    ["other", "Something else"]
  ];
  var DISPUTE = ["dispute", "Problem with my order (not delivered, wrong goods, payment issue)"];

  var css = [
    ".mbr-back{position:fixed;inset:0;background:rgba(0,0,0,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px}",
    ".mbr-box{background:#fff;color:#1b2b1f;max-width:420px;width:100%;border-radius:16px;padding:20px;box-shadow:0 20px 60px rgba(0,0,0,.35);font-family:inherit}",
    ".mbr-box h3{margin:0 0 4px;font-size:1.15rem}",
    ".mbr-box p{margin:0 0 12px;font-size:.9rem;color:#4a5a4e}",
    ".mbr-box label{display:flex;gap:8px;align-items:flex-start;padding:7px 0;font-size:.95rem;cursor:pointer}",
    ".mbr-box textarea{width:100%;box-sizing:border-box;min-height:70px;margin-top:8px;padding:10px;border:1px solid #c9d3cb;border-radius:10px;font:inherit}",
    ".mbr-row{display:flex;gap:10px;margin-top:14px;justify-content:flex-end}",
    ".mbr-row button{padding:10px 16px;border-radius:999px;border:1px solid #c9d3cb;background:#fff;font:inherit;cursor:pointer}",
    ".mbr-row button.mbr-go{background:#1f7a3d;color:#fff;border-color:#1f7a3d;font-weight:600}",
    ".mbr-row button:disabled{opacity:.6;cursor:default}",
    ".mbr-msg{min-height:1.2em;font-size:.88rem;margin-top:8px;color:#b3261e}",
    ".mbr-msg.ok{color:#1f7a3d}"
  ].join("");

  function injectCss() {
    if (document.getElementById("mbr-css")) return;
    var st = document.createElement("style");
    st.id = "mbr-css";
    st.textContent = css;
    document.head.appendChild(st);
  }

  function open(opts) {
    injectCss();
    var db = window.mavunoDb;
    if (!db) { alert("Reporting is not ready. Please refresh and try again."); return; }

    db.auth.getSession().then(function (res) {
      var session = res && res.data && res.data.session;
      if (!session) {
        alert("Please sign in first, then you can report a listing.");
        window.location.href = "login.html";
        return;
      }
      draw(db, opts || {});
    });
  }

  function draw(db, opts) {
    var back = document.createElement("div");
    back.className = "mbr-back";
    var box = document.createElement("div");
    box.className = "mbr-box";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");

    var h = document.createElement("h3");
    h.textContent = opts.order ? "Report a problem with this order" : "Report a problem";
    var p = document.createElement("p");
    p.textContent = (opts.order ? "Order: " : "Listing: ") + String(opts.name || "this listing").slice(0, 80) + ". Our team will check it.";
    box.append(h, p);

    (opts.order ? [DISPUTE].concat(REASONS) : REASONS).forEach(function (r, i) {
      var l = document.createElement("label");
      var inp = document.createElement("input");
      inp.type = "radio"; inp.name = "mbr-reason"; inp.value = r[0];
      if (i === 0) inp.checked = true;
      l.append(inp, document.createTextNode(" " + r[1]));
      box.appendChild(l);
    });

    var ta = document.createElement("textarea");
    ta.placeholder = "Tell us more (optional)";
    ta.maxLength = 1000;
    box.appendChild(ta);

    var msg = document.createElement("div");
    msg.className = "mbr-msg";
    box.appendChild(msg);

    var row = document.createElement("div");
    row.className = "mbr-row";
    var cancel = document.createElement("button");
    cancel.type = "button"; cancel.textContent = "Cancel";
    var go = document.createElement("button");
    go.type = "button"; go.className = "mbr-go"; go.textContent = "Send report";
    row.append(cancel, go);
    box.appendChild(row);

    back.appendChild(box);
    document.body.appendChild(back);

    function close() { back.remove(); document.removeEventListener("keydown", onKey); }
    function onKey(e) { if (e.key === "Escape") close(); }
    document.addEventListener("keydown", onKey);
    cancel.addEventListener("click", close);
    back.addEventListener("click", function (e) { if (e.target === back) close(); });

    go.addEventListener("click", function () {
      var picked = box.querySelector("input[name=mbr-reason]:checked");
      go.disabled = true;
      msg.className = "mbr-msg";
      msg.textContent = "Sending...";
      db.rpc("submit_report", {
        p_listing: opts.listingId || null,
        p_user: opts.userId || null,
        p_reason: picked ? picked.value : "other",
        p_details: ((opts.order ? "[Order " + opts.order + " - " + String(opts.name || "").slice(0, 60) + "] " : "") + (ta.value || "")).trim() || null
      }).then(function (res) {
        if (res.error) {
          msg.textContent = res.error.message || "Could not send. Please try again.";
          go.disabled = false;
          return;
        }
        msg.className = "mbr-msg ok";
        msg.textContent = "Thank you. We received your report and will look into it.";
        cancel.textContent = "Close";
        go.style.display = "none";
      }).catch(function () {
        msg.textContent = "Network problem. Please try again.";
        go.disabled = false;
      });
    });
  }

  window.MBReport = { open: open };
})();
