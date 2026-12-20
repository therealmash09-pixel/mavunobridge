/* MavunoBridge: choose how much you want BEFORE it goes into the cart.
   Tapping "Add to cart" opens this small sheet (amount, running total, confirm),
   instead of silently adding 1 more every time the button is tapped.
   Needs app.js (window.MBApp.listings / addToCart / cartQty). If this file is
   missing, "Add to cart" still works the old way. */
(function () {
  "use strict";

  var MIN = 1, MAX = 9999;

  var TEXT = {
    en: {
      add: "Add to cart", update: "Update cart", cancel: "Cancel", qty: "Quantity",
      total: "Total", seller: "Seller has", dec: "Decrease quantity", inc: "Increase quantity",
      more: "Add more",
      already: function (n, u) { return "You already have " + n + " " + u + " in your cart. Choose the new total."; }
    },
    sw: {
      add: "Weka kikapuni", update: "Sasisha kikapu", cancel: "Ghairi", qty: "Kiasi",
      total: "Jumla", seller: "Muuzaji ana", dec: "Punguza kiasi", inc: "Ongeza kiasi",
      more: "Ongeza zaidi",
      already: function (n, u) { return "Tayari una " + n + " " + u + " kikapuni. Chagua jumla mpya."; }
    }
  };
  function tx() { return document.documentElement.lang === "sw" ? TEXT.sw : TEXT.en; }

  function money(v) { return "KSh " + Number(v || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 }); }
  function clamp(v) {
    var n = Math.round(Number(v));
    if (!isFinite(n)) return MIN;
    return Math.min(MAX, Math.max(MIN, n));
  }

  var STYLE =
    ".mbq-backdrop{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;padding:16px;background:rgba(10,20,13,.62);overscroll-behavior:contain}" +
    ".mbq-backdrop[hidden]{display:none}" +
    ".mbq-card{position:relative;width:min(400px,100%);max-height:calc(100dvh - 32px);overflow:auto;box-sizing:border-box;padding:22px 22px 20px;border:1px solid var(--line-strong,#cfd9c4);border-radius:20px;background:var(--surface,#fff);color:var(--ink,#1c2a1f);box-shadow:0 20px 55px rgba(0,0,0,.35);animation:mbq-in 160ms ease-out}" +
    "@keyframes mbq-in{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}" +
    ".mbq-title{margin:0 34px 2px 0;font-size:1.2rem;line-height:1.25}" +
    ".mbq-sub{margin:0 0 4px;font-size:.88rem;color:var(--muted,#5f6f60)}" +
    ".mbq-note{margin:10px 0 0;padding:9px 12px;border-radius:10px;background:var(--green-50,#eef5e8);font-size:.85rem;color:var(--ink-soft,#33473a)}" +
    ".mbq-label{display:block;margin:16px 0 8px;font-size:.82rem;font-weight:700;letter-spacing:.02em;color:var(--ink-soft,#33473a)}" +
    ".mbq-row{display:flex;align-items:center;gap:8px}" +
    ".mbq-step{flex:0 0 auto;display:inline-grid;place-items:center;width:46px;height:46px;padding:0;border:1px solid var(--line-strong,#cfd9c4);border-radius:12px;background:var(--surface,#fff);color:var(--ink,#1c2a1f);font:inherit;font-size:1.3rem;font-weight:800;line-height:1;cursor:pointer;touch-action:manipulation;transition:transform 90ms ease,border-color 120ms ease}" +
    ".mbq-step:hover:not(:disabled){border-color:var(--green-600,#4b8b4d)}" +
    ".mbq-step:active:not(:disabled){transform:scale(.94)}" +
    ".mbq-step:disabled{opacity:.4;cursor:default}" +
    ".mbq-input{flex:1 1 auto;min-width:0;width:100%;box-sizing:border-box;height:46px;padding:0 10px;border:1px solid var(--line-strong,#cfd9c4);border-radius:12px;background:var(--surface,#fff);color:var(--ink,#1c2a1f);font:inherit;font-size:1.15rem;font-weight:700;text-align:center;-moz-appearance:textfield}" +
    ".mbq-input::-webkit-outer-spin-button,.mbq-input::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}" +
    ".mbq-unit{flex:0 0 auto;min-width:2.2em;font-size:.92rem;color:var(--muted,#5f6f60)}" +
    ".mbq-chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}" +
    ".mbq-chip{padding:8px 14px;min-height:40px;border:1px solid var(--line-strong,#cfd9c4);border-radius:999px;background:transparent;color:var(--ink-soft,#33473a);font:inherit;font-size:.86rem;font-weight:700;cursor:pointer;touch-action:manipulation}" +
    ".mbq-chip:hover{border-color:var(--green-600,#4b8b4d);background:var(--green-50,#eef5e8)}" +
    ".mbq-total{display:flex;justify-content:space-between;align-items:baseline;gap:12px;margin-top:16px;padding-top:14px;border-top:1px solid var(--line,#e1e8d8)}" +
    ".mbq-total span{font-size:.9rem;color:var(--muted,#5f6f60)}" +
    ".mbq-total strong{font-size:1.25rem}" +
    ".mbq-actions{display:flex;gap:10px;margin-top:16px}" +
    ".mbq-actions button{flex:1 1 0;min-height:46px;padding:0 14px;border-radius:12px;font:inherit;font-weight:700;cursor:pointer;touch-action:manipulation}" +
    ".mbq-cancel{border:1px solid var(--line-strong,#cfd9c4);background:transparent;color:var(--ink,#1c2a1f)}" +
    ".mbq-ok{border:1px solid #2f6b3a;background:#2f6b3a;color:#fff}" +
    ".mbq-ok:hover{background:#3a7d46}" +
    "html[data-theme=dark] .mbq-ok{border-color:#3f7a4a;background:#3f7a4a}" +
    ".mbq-step:focus-visible,.mbq-input:focus-visible,.mbq-chip:focus-visible,.mbq-actions button:focus-visible{outline:3px solid #8fc07e;outline-offset:2px}" +
    "@media (max-width:600px){.mbq-backdrop{align-items:flex-end;padding:0}.mbq-card{width:100%;max-height:92dvh;border-radius:22px 22px 0 0;padding-bottom:calc(20px + env(safe-area-inset-bottom,0px));animation-name:mbq-up}@keyframes mbq-up{from{transform:translateY(28px);opacity:0}to{transform:none;opacity:1}}}" +
    "@media (prefers-reduced-motion:reduce){.mbq-card{animation:none}.mbq-step{transition:none}}";

  var els = null;          // built once, reused
  var current = null;      // { id, item, qty }
  var lastFocus = null;

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function build() {
    if (els) return els;
    var st = document.createElement("style");
    st.id = "mbq-style";
    st.textContent = STYLE;
    document.head.appendChild(st);

    var backdrop = el("div", "mbq-backdrop");
    backdrop.hidden = true;

    var card = el("div", "mbq-card");
    card.setAttribute("role", "dialog");
    card.setAttribute("aria-modal", "true");
    card.setAttribute("aria-labelledby", "mbqTitle");

    var title = el("h3", "mbq-title"); title.id = "mbqTitle";
    var sub = el("p", "mbq-sub");
    var seller = el("p", "mbq-sub");
    var note = el("p", "mbq-note"); note.hidden = true;

    var label = el("label", "mbq-label"); label.setAttribute("for", "mbqInput");
    var row = el("div", "mbq-row");
    var minus = el("button", "mbq-step", "\u2212"); minus.type = "button";
    var input = el("input", "mbq-input"); input.id = "mbqInput";
    input.type = "number"; input.inputMode = "numeric"; input.min = String(MIN); input.max = String(MAX); input.step = "1";
    var plus = el("button", "mbq-step", "+"); plus.type = "button";
    var unit = el("span", "mbq-unit");
    row.append(minus, input, plus, unit);

    var chips = el("div", "mbq-chips");
    [5, 10, 50].forEach(function (n) {
      var c = el("button", "mbq-chip", "+" + n); c.type = "button"; c.dataset.add = String(n);
      chips.appendChild(c);
    });

    var total = el("div", "mbq-total");
    var totalLabel = el("span"); var totalValue = el("strong");
    total.append(totalLabel, totalValue);

    var actions = el("div", "mbq-actions");
    var cancel = el("button", "mbq-cancel"); cancel.type = "button";
    var ok = el("button", "mbq-ok"); ok.type = "button";
    actions.append(cancel, ok);

    card.append(title, sub, seller, note, label, row, chips, total, actions);
    backdrop.appendChild(card);
    document.body.appendChild(backdrop);

    els = { backdrop: backdrop, card: card, title: title, sub: sub, seller: seller, note: note,
            label: label, minus: minus, plus: plus, input: input, unit: unit, chips: chips,
            totalLabel: totalLabel, totalValue: totalValue, cancel: cancel, ok: ok };

    function setQty(v) { current.qty = clamp(v); refresh(); }

    minus.addEventListener("click", function () { setQty(current.qty - 1); });
    plus.addEventListener("click", function () { setQty(current.qty + 1); });
    chips.addEventListener("click", function (e) {
      var b = e.target.closest("[data-add]"); if (!b) return;
      setQty(current.qty + Number(b.dataset.add));
    });
    input.addEventListener("input", function () {
      // let people clear the box while typing; fix it on blur / confirm
      if (input.value === "") return;
      current.qty = clamp(input.value);
      updateTotal();
    });
    input.addEventListener("blur", function () { setQty(input.value); });
    input.addEventListener("keydown", function (e) {
      if (e.key === "Enter") { e.preventDefault(); confirm(); }
    });
    cancel.addEventListener("click", close);
    ok.addEventListener("click", confirm);
    backdrop.addEventListener("click", function (e) { if (e.target === backdrop) close(); });
    backdrop.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.filter.call(card.querySelectorAll("button,input"), function (n) { return !n.disabled; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    return els;
  }

  function updateTotal() {
    if (!current) return;
    els.totalValue.textContent = money(Number(current.item.price) * current.qty);
  }

  function refresh() {
    els.input.value = String(current.qty);
    els.minus.disabled = current.qty <= MIN;
    els.plus.disabled = current.qty >= MAX;
    updateTotal();
  }

  function app() { return window.MBApp; }

  function open(id) {
    var A = app();
    if (!A || typeof A.addToCart !== "function") return false;
    var item = (A.listings() || []).filter(function (l) { return l.id === id; })[0];
    if (!item) { A.addToCart(id); return true; }   // let the app show its own "not found" message

    build();
    var T = tx();
    var inCart = typeof A.cartQty === "function" ? A.cartQty(id) : 0;
    var unit = item.unit || "unit";

    current = { id: id, item: item, qty: clamp(inCart || 1), inCart: inCart };

    els.title.textContent = item.name || "";
    els.sub.textContent = money(item.price) + " / " + unit + (item.seller ? " \u00b7 " + item.seller : "");
    els.seller.textContent = item.qty ? T.seller + ": " + item.qty : "";
    els.seller.hidden = !item.qty;
    els.note.hidden = !inCart;
    els.note.textContent = inCart ? T.already(inCart, unit) : "";
    els.label.textContent = T.qty;
    els.unit.textContent = unit;
    els.minus.setAttribute("aria-label", T.dec);
    els.plus.setAttribute("aria-label", T.inc);
    els.chips.setAttribute("aria-label", T.more);
    els.totalLabel.textContent = T.total;
    els.cancel.textContent = T.cancel;
    els.ok.textContent = inCart ? T.update : T.add;

    refresh();
    lastFocus = document.activeElement;
    els.backdrop.hidden = false;
    els.input.focus();
    els.input.select();
    return true;
  }

  function close() {
    if (!els || els.backdrop.hidden) return;
    els.backdrop.hidden = true;
    current = null;
    if (lastFocus && typeof lastFocus.focus === "function" && document.contains(lastFocus)) lastFocus.focus();
    lastFocus = null;
  }

  function confirm() {
    if (!current) return;
    var qty = clamp(els.input.value === "" ? current.qty : els.input.value);
    var id = current.id;
    close();
    app().addToCart(id, qty);
  }

  window.MBCartPicker = { open: open, close: close };
})();
