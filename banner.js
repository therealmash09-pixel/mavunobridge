"use strict";
/* Gives inner pages the same banner card as the home page.
   Pages that already have a .page-hero only get a photo. Others have their heading block moved into a banner
   (the very same elements are moved, so nothing they do changes). */
(() => {
  const page = (location.pathname.split("/").pop() || "index.html").replace(".html", "");
  const IMG = {
    orders: "hero.jpg", "buyer-requests": "category-grains.jpg", sacco: "category-farmer-services.jpg", "my-listings": "category-fruits.jpg",
    account: "category-vegetables.jpg", settings: "category-herbal-products.jpg", messages: "category-legumes.jpg",
    "top-sellers": "category-cereals.jpg", "group-buys": "category-vegetables.jpg", help: "category-spices.jpg"
  };
  // elements (inside <main>) that make up each page's heading block
  const HEAD = {
    account: ["h1", "p.muted", "#acctWho"],
    settings: [".eyebrow", "h1", ".ex-lead"],
    "top-sellers": [".eyebrow", "h1", ".ex-lead", ".ex-sub"],
    "group-buys": [".eyebrow", "h1", ".ex-lead"],
    messages: [".section-heading"],
    help: ["h1", "p.updated"]
  };
  const img = IMG[page]; if (!img) return;
  const url = 'url("images/' + img + '")';
  function run() {
    const hero = document.querySelector(".page-hero");
    if (hero) { hero.style.setProperty("--mb-ban-img", url); return; }
    const sel = HEAD[page], main = document.querySelector("main"); if (!sel || !main) return;
    const nodes = sel.map(s => main.querySelector(":scope > " + s) || main.querySelector(s)).filter(Boolean);
    if (!nodes.length || document.querySelector(".mb-banner")) return;
    const b = document.createElement("section"); b.className = "mb-banner"; b.style.setProperty("--mb-ban-img", url);
    nodes.forEach(n => b.appendChild(n));
    main.parentNode.insertBefore(b, main);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", run); else run();
})();
