"use strict";
/* Marketplace "Create listing" buttons open the right page for the account type. */
document.addEventListener("click", e => {
  if (!e.isTrusted || !e.target.closest("#sellButton, #heroSellButton, #emptySellButton")) return; // Mavuno's own clicks still open the popup
  e.preventDefault(); e.stopImmediatePropagation();
  let role = "";
  try { role = localStorage.getItem("mavunobridge_role_v1") || ""; } catch (err) {}
  location.href = role === "buyer" ? "buyer-requests.html" : "post-listing.html";
}, true);
