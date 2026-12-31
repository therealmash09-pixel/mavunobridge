/* splash.js — animated MavunoBridge intro: logo, then the name bouncing in letter by letter.
   Shows once each time the app or tab is opened. Tap to skip. */
(function () {
  "use strict";

  try {
    if (sessionStorage.getItem("mavunobridge_intro_seen")) return;
    sessionStorage.setItem("mavunobridge_intro_seen", "1");
  } catch (e) {}

  let lang = "mix";
  try { lang = String(localStorage.getItem("mavunobridge_language_v2") || "mix").replace(/"/g, ""); } catch (e) {}
  const words = lang === "en" ? ["Buy", "Sell", "Grow Together"] : ["Nunua", "Uza", "Tukue Pamoja"];

  const style = document.createElement("style");
  style.textContent = `
    #mbIntro{position:fixed;inset:0;z-index:2147483647;display:flex;flex-direction:column;align-items:center;justify-content:center;
      gap:18px;background:#f4f8f2;cursor:pointer;transition:opacity .4s ease,transform .4s ease;
      font-family:Manrope,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
    #mbIntro.mb-out{opacity:0;transform:scale(1.06);pointer-events:none}
    .mb-logo{width:min(46vw,190px);aspect-ratio:1;border-radius:32%;background:#fff;display:flex;align-items:center;justify-content:center;
      box-shadow:0 14px 40px rgba(23,75,40,.14);animation:mbLogo .7s cubic-bezier(.34,1.56,.64,1) both}
    .mb-logo img{width:82%;height:82%;object-fit:contain}
    .mb-name{display:flex;font-size:clamp(30px,10vw,52px);font-weight:800;letter-spacing:-.02em;color:#0b3d14;line-height:1.15}
    .mb-name span{display:inline-block;animation:mbDrop .65s cubic-bezier(.34,1.7,.64,1) both}
    .mb-name span.mb-light{color:#4c9a12}
    .mb-words{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;padding:0 16px}
    .mb-words span{background:#0b3d14;color:#fff;border-radius:999px;padding:7px 14px;font-size:14px;font-weight:700;
      animation:mbPop .5s cubic-bezier(.34,1.8,.64,1) both}
    @keyframes mbLogo{from{opacity:0;transform:scale(.6)}to{opacity:1;transform:scale(1)}}
    @keyframes mbDrop{0%{opacity:0;transform:translateY(-48px) scale(.7,1.3)}60%{opacity:1;transform:translateY(5px) scale(1.12,.88)}100%{opacity:1;transform:none}}
    @keyframes mbPop{from{opacity:0;transform:scale(0) rotate(-12deg)}to{opacity:1;transform:none}}
    @media (prefers-reduced-motion:reduce){#mbIntro,#mbIntro *{animation:none!important;transition:none!important}}
  `;

  const intro = document.createElement("div");
  intro.id = "mbIntro";
  intro.setAttribute("aria-hidden", "true");

  const letters = Array.from("MavunoBridge").map((c, i) =>
    `<span class="${i >= 6 ? "mb-light" : ""}" style="animation-delay:${0.35 + i * 0.07}s">${c}</span>`).join("");
  const chips = words.map((w, i) => `<span style="animation-delay:${1.45 + i * 0.22}s">${w}</span>`).join("");

  intro.innerHTML = `<div class="mb-logo"><img src="images/icon-512.png" alt=""></div>
    <div class="mb-name notranslate">${letters}</div><div class="mb-words notranslate">${chips}</div>`;

  document.head.appendChild(style);
  document.body.appendChild(intro);

  let closed = false;
  function close() {
    if (closed) return;
    closed = true;
    intro.classList.add("mb-out");
    setTimeout(() => { intro.remove(); style.remove(); }, 450);
  }
  intro.addEventListener("click", close);
  setTimeout(close, 2900);
})();
