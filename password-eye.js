/* Adds a Show / Hide button to every password box, including ones drawn later (Settings). */
(function () {
  "use strict";
  var EYE = '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>';
  var OFF = EYE + '<path d="M4 4l16 16"/>';

  function words() {
    var l = "";
    try { l = (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, ""); } catch (e) { /* storage blocked */ }
    return l === "sw" || l === "sheng" ? ["Onyesha nenosiri", "Ficha nenosiri"] : ["Show password", "Hide password"];
  }

  var style = document.createElement("style");
  style.textContent =
    ".pw-wrap{position:relative;display:block;width:100%}" +
    ".pw-wrap>input{width:100%;box-sizing:border-box;padding-right:52px!important}" +
    ".pw-wrap>input::-ms-reveal{display:none}" +
    ".pw-eye{position:absolute;right:4px;bottom:0;top:0;margin:auto 0;width:44px;height:44px;display:grid;place-items:center;padding:0;border:0;border-radius:10px;background:transparent;color:#2f6b3d;cursor:pointer}" +
    ".pw-eye svg{width:22px;height:22px}" +
    ".pw-eye:focus-visible{outline:3px solid #8fc07e;outline-offset:-3px}" +
    "html[data-theme=dark] .pw-eye{color:#9fd08d}";
  document.head.appendChild(style);

  function add(input) {
    if (input.dataset.pwEye) return;
    input.dataset.pwEye = "1";
    var wrap = document.createElement("span"); wrap.className = "pw-wrap";
    // keep the space above the box that reset-password.html puts on the input itself
    wrap.style.marginTop = input.style.marginTop; input.style.marginTop = "0";
    input.parentNode.insertBefore(wrap, input); wrap.appendChild(input);
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "pw-eye"; btn.setAttribute("data-no-guard", "");
    function paint() {
      var shown = input.type === "text";
      btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (shown ? OFF : EYE) + "</svg>";
      btn.setAttribute("aria-label", words()[shown ? 1 : 0]);
      btn.title = words()[shown ? 1 : 0];
    }
    btn.addEventListener("click", function () { input.type = input.type === "password" ? "text" : "password"; paint(); });
    // hide it again before sending, so the browser still treats it as a password
    if (input.form) input.form.addEventListener("submit", function () { input.type = "password"; paint(); });
    if (input.form) input.form.addEventListener("reset", function () { input.type = "password"; paint(); });
    paint();
    wrap.appendChild(btn);
  }
  function scan() { [].forEach.call(document.querySelectorAll('input[type="password"]'), add); }
  scan();
  new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
})();
