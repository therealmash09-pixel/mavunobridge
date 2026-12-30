"use strict";
/* Compact anchored dropdowns.
   A phone draws its own <select> list over the whole screen and CSS cannot resize it, so each select here gets a
   small button and list of its own. The real <select> stays in the page and still holds the value, so search,
   filtering and forms work exactly as before. Uses the Popover API (top layer, outside tap and Escape close it,
   one open at a time). Browsers without it keep their normal picker. */
(() => {
  if (!HTMLElement.prototype.hasOwnProperty("popover")) return;
  const SELECTS = ".filters select, #smartPlanForm select, #saCropGroup, #saLibraryCounty";
  const valueProp = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  let count = 0;

  const anchorOf = pop => document.querySelector('[popovertarget="' + pop.id + '"]');

  // below the button; above it when there is more room there; never off screen
  function place(pop) {
    const btn = anchorOf(pop); if (!btn) return;
    const r = btn.getBoundingClientRect();
    const vv = window.visualViewport;
    const vw = document.documentElement.clientWidth, vh = vv ? vv.offsetTop + vv.height : window.innerHeight; // shrinks when the keyboard opens
    const gap = 6, edge = 8;
    pop.style.maxHeight = ""; pop.style.minWidth = "";
    pop.style.minWidth = "min(" + Math.max(Math.round(r.width), pop.querySelector(".mbdd-search") ? 200 : 0) + "px, var(--mbdd-max-w))";
    const cap = parseFloat(getComputedStyle(pop).maxHeight) || 300;
    const want = Math.min(pop.scrollHeight + 2, cap);
    const below = vh - r.bottom - gap - edge, above = r.top - gap - edge;
    const up = below < want && above > below;
    const height = Math.max(96, Math.min(want, up ? above : below));
    pop.style.maxHeight = height + "px";
    pop.style.left = Math.max(edge, Math.min(r.left, vw - pop.offsetWidth - edge)) + "px";
    pop.style.top = (up ? r.top - gap - height : r.bottom + gap) + "px";
    pop.classList.toggle("up", up);
  }

  function wire(pop) {
    pop.addEventListener("toggle", event => {
      const btn = anchorOf(pop), open = event.newState === "open";
      if (btn) btn.setAttribute("aria-expanded", String(open));
      pop.classList.toggle("on", false);
      if (!open) return;
      place(pop); pop.classList.add("on");
      const current = pop.querySelector('[aria-selected="true"]') || pop.querySelector("[role=option]");
      const search = pop.querySelector(".mbdd-search");
      if (current) pop.scrollTop = current.offsetTop - pop.clientHeight / 2 + current.offsetHeight / 2;
      // with a mouse or keyboard you can type at once; on a phone the keyboard waits until the box is tapped
      if (search && window.matchMedia("(pointer: fine)").matches) search.focus({ preventScroll: true });
      else if (current) current.focus({ preventScroll: true });
    });
  }

  let frame = 0;
  function follow(event) {
    const pop = document.querySelector(".mbdd-pop:popover-open");
    if (!pop || (event && event.target === pop)) return;
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const btn = anchorOf(pop), r = btn && btn.getBoundingClientRect();
      if (!r || r.bottom < 0 || r.top > window.innerHeight || r.right < 0 || r.left > window.innerWidth) pop.hidePopover();
      else place(pop);
    });
  }
  window.addEventListener("scroll", follow, { capture: true, passive: true });
  window.addEventListener("resize", follow);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", follow);

  const clean = text => String(text).toLowerCase().normalize("NFD").replace(/[^a-z0-9 ]+/g, "");

  function enhance(select) {
    if (select.dataset.mbdd) return;
    select.dataset.mbdd = "1";
    const id = "mbdd" + (++count);
    const filterBar = Boolean(select.closest(".filters"));
    const label = select.closest("label") || (select.id && document.querySelector('label[for="' + select.id + '"]'));
    const title = () => {
      const span = label && label.querySelector(":scope > span");
      return ((span ? span.textContent : "") || select.getAttribute("aria-label") || (label && label.firstChild && label.firstChild.textContent) || "Choose").trim();
    };

    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "mbdd-btn" + (filterBar ? "" : " mbdd-field");
    btn.setAttribute("data-no-guard", "");   // opening and closing quickly is normal here
    btn.setAttribute("popovertarget", id); btn.setAttribute("aria-haspopup", "listbox"); btn.setAttribute("aria-expanded", "false");
    const text = document.createElement("span"); btn.append(text);

    const pop = document.createElement("div");
    pop.id = id; pop.className = "mbdd-pop"; pop.popover = "auto";
    const list = document.createElement("div"); list.setAttribute("role", "listbox");

    select.classList.add("mbdd-native"); select.tabIndex = -1; select.setAttribute("aria-hidden", "true");
    select.before(btn);
    (select.closest("label") || select).after(pop);

    function paint() {
      const option = select.options[select.selectedIndex];
      const value = option ? option.textContent.trim() : "";
      const isSort = select.id === "sortFilter";
      const changed = filterBar && !isSort && select.selectedIndex > 0;
      const next = !filterBar ? value : isSort ? value : changed ? value : title();
      if (text.textContent !== next) text.textContent = next;
      btn.classList.toggle("active", changed);
      btn.disabled = select.disabled;
      btn.setAttribute("aria-label", title() + ": " + value);
    }

    function fill() {
      list.setAttribute("aria-label", title());
      list.replaceChildren(...[...select.options].map((option, index) => {
        const item = document.createElement("button");
        item.type = "button"; item.className = "mbdd-opt"; item.setAttribute("data-no-guard", ""); item.setAttribute("role", "option");
        item.setAttribute("aria-selected", String(index === select.selectedIndex));
        item.disabled = option.disabled; item.textContent = option.textContent.trim(); item.dataset.i = index;
        return item;
      }));
      pop.replaceChildren(list);
      if (select.options.length > 5) addSearch();
    }

    // long lists get a "type to find" box that stays at the top
    function addSearch() {
      const sw = /^sw/.test(document.documentElement.lang);
      const input = document.createElement("input");
      input.type = "search"; input.className = "mbdd-search"; input.autocomplete = "off"; input.enterKeyHint = "done";
      input.placeholder = sw ? "Andika kutafuta..." : "Type to search...";
      input.setAttribute("aria-label", input.placeholder);
      const none = document.createElement("div"); none.className = "mbdd-none"; none.hidden = true;
      none.textContent = sw ? "Hakuna kinacholingana" : "No match";
      input.addEventListener("input", event => {
        event.stopPropagation(); // typing here must not count as a change to the filters
        const words = clean(input.value).split(" ").filter(Boolean);
        let shown = 0;
        list.querySelectorAll(".mbdd-opt").forEach(item => {
          item.hidden = !words.every(word => clean(item.textContent).includes(word));
          if (!item.hidden) shown++;
        });
        none.hidden = shown > 0; pop.scrollTop = 0; place(pop);
      });
      input.addEventListener("change", event => event.stopPropagation());
      // on a phone, move the button up so the list stays above the keyboard
      input.addEventListener("focus", () => {
        if (window.matchMedia("(pointer: coarse)").matches) window.scrollBy({ top: btn.getBoundingClientRect().top - 90, behavior: "instant" });
      });
      pop.prepend(input); pop.append(none);
    }

    pop.addEventListener("beforetoggle", event => { if (event.newState === "open") fill(); });
    pop.addEventListener("click", event => {
      const item = event.target.closest(".mbdd-opt"); if (!item) return;
      const index = Number(item.dataset.i), changed = index !== select.selectedIndex;
      pop.hidePopover(); btn.focus({ preventScroll: true });
      if (!changed) return;
      select.selectedIndex = index; paint();
      select.dispatchEvent(new Event("input", { bubbles: true }));
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    let typed = "", timer = 0;
    pop.addEventListener("keydown", event => {
      const items = [...pop.querySelectorAll(".mbdd-opt:not(:disabled):not([hidden])")];
      const search = pop.querySelector(".mbdd-search");
      if (search && event.target === search) {
        if (event.key === "ArrowDown" && items[0]) { event.preventDefault(); items[0].focus(); }
        else if (event.key === "Enter") { event.preventDefault(); if (items[0]) items[0].click(); }
        return;
      }
      const at = items.indexOf(document.activeElement);
      let to = null;
      if (event.key === "ArrowDown") to = items[Math.min(items.length - 1, at + 1)];
      else if (event.key === "ArrowUp") to = items[Math.max(0, at - 1)];
      else if (event.key === "Home") to = items[0];
      else if (event.key === "End") to = items[items.length - 1];
      else if (event.key === "Tab") { pop.hidePopover(); btn.focus(); return; }
      else if (event.key.length === 1 && event.key !== " ") {
        if (search) { search.focus(); return; }
        typed += event.key.toLowerCase(); clearTimeout(timer); timer = setTimeout(() => { typed = ""; }, 600);
        to = items.find(i => i.textContent.toLowerCase().startsWith(typed));
      }
      if (to) { event.preventDefault(); to.focus(); }
    });
    wire(pop);

    // keep the button text right however the value changes: code, form reset, new options, translation
    Object.defineProperty(select, "value", { configurable: true, get() { return valueProp.get.call(this); }, set(v) { valueProp.set.call(this, v); paint(); } });
    select.addEventListener("change", paint);
    select.addEventListener("invalid", () => btn.focus());
    if (select.form) select.form.addEventListener("reset", () => setTimeout(paint, 0));
    new MutationObserver(paint).observe(select, { childList: true, subtree: true, characterData: true, attributes: true });
    document.addEventListener("mb-filters-changed", paint);
    document.addEventListener("mb-listings-rendered", paint);
    paint();
  }

  function start() {
    document.querySelectorAll(SELECTS).forEach(enhance);
    document.querySelectorAll(".mbdd-pop.mbdd-form").forEach(wire);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
