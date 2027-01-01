"use strict";
/* Shows the marketplace listing form as its own page. */
(() => {
  let tries = 0;
  const timer = setInterval(async () => {
    const db = window.mavunoDb, modal = document.getElementById("listingModal"), button = document.getElementById("sellButton");
    if (++tries > 60) clearInterval(timer);
    if (!db || !modal || !button || document.readyState !== "complete") return;
    clearInterval(timer);
    const { data } = await db.auth.getSession();
    const id = data && data.session && data.session.user.id;
    if (!id) return location.replace("login.html");
    const res = await db.from("profiles").select("role").eq("id", id).maybeSingle();
    if (res.data && res.data.role === "buyer") return location.replace("buyer-requests.html");
    button.click();
    // Publishing or closing the form takes the seller to their listings.
    new MutationObserver(() => {
      if (modal.classList.contains("hidden")) setTimeout(() => location.assign("my-listings.html"), 1500);
    }).observe(modal, { attributes: true, attributeFilter: ["class"] });
  }, 250);
})();
