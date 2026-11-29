"use strict";

/* Swaps the category tile pictures for the self-hosted ones in /images (much faster than outside links).
   It watches the category grid, so it keeps working every time the tiles are redrawn. */
(() => {
  const FILES = {
    "Fruits": "fruits", "Vegetables": "vegetables", "Nuts": "nuts", "Starchy Foods": "starchy-foods",
    "Grains": "grains", "Cereals": "cereals", "Legumes": "legumes", "Spices": "spices",
    "Herbal Products": "herbal-products", "Livestock": "livestock", "Livestock Produce": "livestock-produce",
    "Agricultural Inputs": "agricultural-inputs", "Farm Tools & Equipment": "farm-tools-equipment",
    "Farmer Services": "farmer-services"
  };

  function apply(grid) {
    grid.querySelectorAll(".category-card").forEach(card => {
      const file = FILES[card.dataset.category];
      const image = card.querySelector(".cat-image");
      if (!file || !image || image.dataset.mbLocal) return;
      image.dataset.mbLocal = "1";
      image.removeAttribute("data-category-image");   // stops the old outside picture from loading
      image.style.backgroundImage = 'url("images/category-' + file + '.jpg")';
    });
  }

  function start() {
    const grid = document.getElementById("categoryGrid");
    if (!grid) return;
    apply(grid);
    new MutationObserver(() => apply(grid)).observe(grid, { childList: true });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
