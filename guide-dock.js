/* MavunoBridge: moves the floating guide buttons into the marketplace section. */
(() => {
  "use strict";

  const HIDE_CLASS = "mb-dock-hidden";

  // Finds floating "Guide" buttons (fixed to the screen) and hides them.
  function hideFloatingGuideButtons() {
    const candidates = document.querySelectorAll(
      'button, a, [role="button"]'
    );

    candidates.forEach((el) => {
      if (el.closest(".topbar, main, footer, .modal, .mb-guide-panel")) return;

      const label = (
        (el.textContent || "") + " " + (el.getAttribute("aria-label") || "")
      ).trim();

      if (!/guide/i.test(label)) return;

      // Walk up to the element that is actually fixed to the screen.
      let target = null;
      let node = el;

      while (node && node !== document.body) {
        if (window.getComputedStyle(node).position === "fixed") {
          target = node;
          break;
        }
        node = node.parentElement;
      }

      if (!target) return;

      // Only hide small launcher buttons, never the big guide panels.
      if ((target.textContent || "").trim().length > 40) return;

      target.classList.add(HIDE_CLASS);
    });
  }

  function openBuyerGuide() {
    const launcher = document.querySelector(".mb-guide-launcher");
    const headerButton = document.getElementById("openGuideButton");

    if (launcher) {
      launcher.click();
    } else if (headerButton) {
      headerButton.click();
    }
  }

  function openWebsiteGuide() {
    if (
      window.MavunoBridgeTour &&
      typeof window.MavunoBridgeTour.open === "function"
    ) {
      window.MavunoBridgeTour.open();
    }
  }

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-open-guide]");

    if (!button) return;

    if (button.dataset.openGuide === "buyer") {
      openBuyerGuide();
    } else if (button.dataset.openGuide === "website") {
      openWebsiteGuide();
    }
  });

  function start() {
    hideFloatingGuideButtons();

    // The guide scripts add their buttons a moment after the page loads.
    [400, 1200, 3000].forEach((ms) => {
      window.setTimeout(hideFloatingGuideButtons, ms);
    });

    new MutationObserver(hideFloatingGuideButtons).observe(document.body, {
      childList: true
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
