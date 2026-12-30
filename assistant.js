(() => {
  "use strict";
  if (window.__mavunoAssistant) return;
  window.__mavunoAssistant = true;

  const FN = "mavuno-assistant";
  const Chats = window.MBChats;
  const SAVED = "mavunobridge_assistant_saved_v1";
  const PENDING_CHAT = "mavunobridge_pending_chat_v1";
  const DRAFT = "mavunobridge_assistant_draft_v1";

  const $ = (s, r = document) => r.querySelector(s);
  const esc = v => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const safeUrl = u => { const s = String(u ?? "").trim(); return /^(https?:|blob:|data:image\/)/i.test(s) || (!/^[a-z][a-z0-9+.-]*:/i.test(s) && !s.startsWith("//")) ? s : ""; };
  const money = v => "KSh " + Number(v || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
  const load = (k, f) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : f; } catch { return f; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ } };
  const ago = d => d === 0 ? "today" : d === 1 ? "yesterday" : d + " days ago";

  let db = null;
  function getDb() {
    if (db) return db;
    if (window.mavunoDb) { db = window.mavunoDb; return db; }
    if (window.supabase && window.MAVUNO_SUPABASE_URL && window.MAVUNO_SUPABASE_ANON_KEY) {
      db = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
    }
    return db;
  }

  const cards = new Map();
  const selected = new Set();
  let messages = [];
  let chatId = Chats.newId();
  let gen = 0;          // goes up when a reply is stopped or the chat changes, so late answers are ignored
  let picking = false;  // the photo chooser hides the page; that must not lock the chats
  let ready = Promise.resolve();
  let listening = null;
  let busy = false;
  let image = null;
  let el = {};

  /* ---------- styles ---------- */
  const CSS = `
  .ma-fab{position:fixed;right:18px;bottom:18px;z-index:8000;display:flex;align-items:center;gap:9px;padding:12px 18px 12px 14px;border:0;border-radius:999px;background:linear-gradient(135deg,#6b7f2f,#3f4d1f);color:#fff;font-family:inherit;font-weight:700;font-size:.92rem;line-height:1;cursor:pointer;box-shadow:0 8px 26px rgba(63,77,31,.45)}
  .ma-fab svg{width:24px;height:24px}
  .ma-fab:hover{transform:translateY(-1px)}
  .ma-panel{position:fixed;right:18px;bottom:84px;z-index:8000;display:none;flex-direction:column;width:380px;max-width:calc(100vw - 24px);height:min(620px,70vh);height:min(620px,70dvh);background:#fff;border:1px solid #dfe5cf;border-radius:14px;overflow:hidden;box-shadow:0 12px 40px rgba(30,40,15,.26);font-family:inherit;color:#26331a}
  .ma-panel.open{display:flex;animation:ma-in .18s ease}
  @keyframes ma-in{from{opacity:0;transform:translateY(10px)}}
  .ma-head{display:flex;align-items:center;gap:10px;padding:14px 14px 12px 16px;background:linear-gradient(135deg,#556b2f,#3b4a1f);color:#fff}
  .ma-head .ma-logo{width:34px;height:34px;border-radius:11px;background:rgba(255,255,255,.16);display:grid;place-items:center}
  .ma-head .ma-logo svg{width:20px;height:20px}
  .ma-head h2{margin:0;font-size:1rem;color:#fff}
  .ma-head small{display:block;opacity:.8;font-size:.72rem}
  .ma-head .ma-grow{flex:1}
  .ma-ibtn{width:34px;height:34px;border:0;border-radius:10px;background:rgba(255,255,255,.14);color:#fff;font-size:17px;cursor:pointer}
  .ma-ibtn:hover{background:rgba(255,255,255,.26)}
  .ma-msgs{flex:1;overflow-y:auto;padding:14px;background:#f7f9f1;display:flex;flex-direction:column;gap:12px}
  .ma-msg{display:flex;flex-direction:column;gap:8px;max-width:100%}
  .ma-user{align-items:flex-end}
  .ma-bubble{position:relative;max-width:88%;padding:10px 13px;border-radius:16px;font-size:.88rem;line-height:1.5;word-wrap:break-word}
  .ma-bot .ma-bubble{background:#fff;border:1px solid #e1e8d2;border-bottom-left-radius:5px}
  .ma-user .ma-bubble{background:#556b2f;color:#fff;border-bottom-right-radius:5px}
  .ma-bubble p{margin:0 0 6px}.ma-bubble p:last-child{margin:0}.ma-bubble ul{margin:4px 0 6px 18px;padding:0}
  .ma-copy{position:absolute;right:6px;bottom:-9px;border:1px solid #dfe5cf;background:#fff;border-radius:8px;font-size:.68rem;padding:2px 7px;cursor:pointer;color:#556b2f;opacity:0;transition:.15s}
  .ma-bubble:hover .ma-copy,.ma-copy:focus{opacity:1}
  .ma-typing{display:flex;gap:4px;padding:12px 14px;background:#fff;border:1px solid #e1e8d2;border-radius:16px;border-bottom-left-radius:5px;width:max-content}
  .ma-typing i{width:7px;height:7px;border-radius:50%;background:#7d9340;animation:ma-b 1.1s infinite}
  .ma-typing i:nth-child(2){animation-delay:.18s}.ma-typing i:nth-child(3){animation-delay:.36s}
  @keyframes ma-b{0%,60%,100%{transform:translateY(0);opacity:.4}30%{transform:translateY(-5px);opacity:1}}
  .ma-chips{display:flex;flex-wrap:wrap;gap:7px;padding:0 14px 10px;background:#f7f9f1}
  .ma-chip{border:1px solid #cfdab4;background:#fff;color:#3f4d1f;border-radius:999px;padding:7px 12px;font-size:.78rem;cursor:pointer}
  .ma-chip:hover{background:#eef2e3}
  .ma-cmpbar{display:none;align-items:center;justify-content:space-between;gap:8px;padding:8px 14px;background:#eef2e3;border-top:1px solid #dfe5cf;font-size:.8rem}
  .ma-cmpbar.show{display:flex}
  .ma-form{display:flex;align-items:flex-end;gap:8px;padding:10px 12px;border-top:1px solid #e1e8d2;background:#fff}
  .ma-form textarea{flex:1;resize:none;max-height:110px;min-height:40px;padding:10px 12px;border:1px solid #d5dfc0;border-radius:12px;font:inherit;font-size:.88rem;outline:0}
  .ma-form textarea:focus{border-color:#6b7f2f}
  .ma-send,.ma-attach{width:40px;height:40px;border:0;border-radius:12px;cursor:pointer;font-size:17px}
  .ma-send{background:#556b2f;color:#fff}.ma-send:disabled{opacity:.5;cursor:default}
  .ma-attach{background:#eef2e3;color:#3f4d1f}
  .ma-preview{display:none;align-items:center;gap:8px;padding:6px 14px;background:#fff;border-top:1px solid #e1e8d2;font-size:.78rem}
  .ma-preview.show{display:flex}.ma-preview img{width:38px;height:38px;object-fit:cover;border-radius:8px}
  .ma-foot{padding:0 14px 8px;font-size:.66rem;color:#7a8764;background:#fff}
  .ma-card{background:#fff;border:1px solid #dfe5cf;border-radius:14px;overflow:hidden;width:100%}
  .ma-img{position:relative;height:130px;background:linear-gradient(135deg,#edf4e0,#d4e0b8);display:grid;place-items:center;font-size:2rem}
  .ma-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
  .ma-cb{padding:11px 12px}
  .ma-cb h4{margin:0 0 2px;font-size:.95rem;color:#2c3a14}
  .ma-price{font-weight:800;color:#3f4d1f}.ma-price span{font-weight:500;color:#6b7757;font-size:.8rem}
  .ma-meta{display:flex;flex-wrap:wrap;gap:5px;margin:7px 0}
  .ma-meta span{background:#f1f5e6;color:#4a5a26;border-radius:999px;padding:3px 9px;font-size:.7rem}
  .ma-why{margin:6px 0 9px;padding:8px 10px;border-radius:10px;background:#f7f9f1;font-size:.74rem;color:#55633a;list-style:none}
  .ma-why li:before{content:"✓ ";color:#6b7f2f;font-weight:700}
  .ma-btns{display:flex;flex-wrap:wrap;gap:6px}
  .ma-btn{min-height:40px;touch-action:manipulation;border:1px solid #cfdab4;background:#fff;color:#3f4d1f;border-radius:10px;padding:8px 11px;font-size:.76rem;font-weight:700;cursor:pointer;text-decoration:none;display:inline-block}
  .ma-btn.pri{background:#556b2f;border-color:#556b2f;color:#fff}
  .ma-btn.on{background:#eef2e3;border-color:#6b7f2f}
  .ma-btn:disabled{opacity:.55;cursor:default}
  .ma-box{width:100%;background:#fff;border:1px solid #dfe5cf;border-radius:14px;padding:12px}
  .ma-box h4{margin:0 0 6px;font-size:.9rem;color:#2c3a14}
  .ma-box label{display:block;font-size:.76rem;font-weight:700;margin:8px 0 3px}
  .ma-box input{width:100%;box-sizing:border-box;padding:8px 10px;border:1px solid #d5dfc0;border-radius:9px;font:inherit;font-size:.85rem}
  .ma-note{font-size:.72rem;color:#6b7757;margin:8px 0}
  .ma-ok{color:#2f6b2f;font-weight:700;font-size:.8rem;margin-top:8px}.ma-err{color:#a11d1d;font-weight:700;font-size:.8rem;margin-top:8px}
  .ma-table{width:100%;border-collapse:collapse;font-size:.74rem;background:#fff;border:1px solid #dfe5cf;border-radius:12px;display:block;overflow-x:auto}
  .ma-table th,.ma-table td{padding:7px 9px;border-bottom:1px solid #eef2e3;text-align:left;vertical-align:top}
  .ma-table th{background:#f1f5e6;color:#3f4d1f}.ma-table .best{color:#2f6b2f;font-weight:800}
  .ma-modal{position:fixed;inset:0;z-index:8100;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(20,28,10,.6)}
  .ma-modal.open{display:flex}
  .ma-dlg{width:min(520px,100%);max-height:92vh;overflow:auto;background:#fff;border-radius:18px}
  .ma-dlg .ma-img{height:220px}.ma-dlg .ma-cb{padding:16px}
  .ma-head{gap:6px;padding-left:10px;padding-right:10px}
  .ma-head .ma-grow{min-width:0;padding-left:4px}
  .ma-head small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ma-ibtn{display:grid;place-items:center;flex:0 0 auto;width:36px;height:36px;padding:0}
  .ma-panel svg.ma-i{width:18px;height:18px;flex:0 0 auto}
  .ma-bot .ma-bubble{max-width:100%}
  .ma-tools{display:flex;gap:2px;margin-top:-4px}
  .ma-tool{display:grid;place-items:center;width:32px;height:30px;border:0;border-radius:8px;background:transparent;color:#6b7757;cursor:pointer}
  .ma-tool:hover,.ma-tool.on{background:#e8eed9;color:#3f4d1f}
  .ma-tool .ma-i{width:15px!important;height:15px!important}
  .ma-msg:not(.ma-last) [data-act="again"]{display:none}
  .ma-form{gap:6px}
  .ma-form textarea{min-width:0;border-radius:20px}
  .ma-send,.ma-attach{display:grid;place-items:center;flex:0 0 auto;border-radius:50%;padding:0}
  .ma-mic.on{background:#a11d1d;color:#fff}
  .ma-large .ma-bubble{font-size:1.05rem}.ma-large textarea{font-size:1rem}
  .ma-hero{margin:auto 0;text-align:center;padding:18px 6px}
  .ma-hero .ma-mark{width:54px;height:54px;margin:0 auto 10px;border-radius:18px;display:grid;place-items:center;background:linear-gradient(135deg,#6b7f2f,#3f4d1f);color:#fff}
  .ma-hero .ma-mark svg{width:30px;height:30px}
  .ma-hero h3{margin:0 0 6px;font-size:1.15rem;color:inherit}
  .ma-hero p{margin:0 auto;max-width:300px;font-size:.84rem;line-height:1.5;opacity:.75}
  .ma-layer{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;background:#f7f9f1;color:#26331a}
  .ma-layer[hidden]{display:none}
  .ma-top{display:flex;align-items:center;gap:8px;padding:calc(12px + env(safe-area-inset-top,0px)) 12px 10px;border-bottom:1px solid #dfe5cf}
  .ma-top h3{flex:1;margin:0;font-size:1rem;color:inherit}
  .ma-scroll{flex:1;overflow-y:auto;padding:10px 12px calc(16px + env(safe-area-inset-bottom,0px))}
  .ma-field{width:100%;box-sizing:border-box;min-height:42px;padding:9px 12px;border:1px solid #d5dfc0;border-radius:12px;font:inherit;font-size:1rem;background:#fff;color:inherit}
  .ma-row{display:flex;align-items:center;gap:2px;margin-bottom:6px;border:1px solid #e1e8d2;border-radius:14px;background:#fff}
  .ma-row.cur{border-color:#6b7f2f}
  .ma-open{display:flex;align-items:center;gap:8px;flex:1;min-width:0;min-height:52px;padding:8px 10px;border:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
  .ma-open b{display:block;font-size:.85rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .ma-open small{display:block;font-size:.7rem;opacity:.65}
  .ma-open span{min-width:0}
  .ma-menu{display:flex;flex-wrap:wrap;gap:6px;margin:-2px 0 10px}
  .ma-set{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;border-bottom:1px solid #e1e8d2;font-size:.86rem;cursor:pointer}
  .ma-set input{width:22px;height:22px;accent-color:#556b2f;flex:0 0 auto}
  .ma-layer h4{margin:18px 0 6px;font-size:.76rem;text-transform:uppercase;letter-spacing:.05em;opacity:.65}
  .ma-wide{display:block;width:100%;margin-bottom:7px;text-align:left}
  .ma-danger{color:#a11d1d}
  .ma-ask{margin:auto;width:min(320px,calc(100% - 32px));text-align:center}
  .ma-ask .ma-field{margin:10px 0 4px;text-align:center}
  .ma-ask .ma-btn{margin-top:8px;min-width:110px}
  .ma-say{position:absolute;left:50%;bottom:90px;z-index:9;transform:translateX(-50%);max-width:86%;padding:8px 14px;border-radius:999px;background:#26331a;color:#fff;font-size:.78rem;text-align:center;opacity:0;pointer-events:none;transition:opacity .2s}
  .ma-say.show{opacity:1}
  html[data-theme="dark"] .ma-layer{background:#0e1510;color:#e6eee3}
  html[data-theme="dark"] .ma-top,html[data-theme="dark"] .ma-set{border-color:#2b4733}
  html[data-theme="dark"] .ma-row,html[data-theme="dark"] .ma-field{background:#1a261e;border-color:#2b4733;color:#e6eee3}
  html[data-theme="dark"] body .ma-layer input.ma-field{background:#1a261e!important;color:#e6eee3}
  html[data-theme="dark"] .ma-row.cur{border-color:#6fb27c}
  html[data-theme="dark"] .ma-tool{color:#9bb09a}
  html[data-theme="dark"] .ma-tool:hover,html[data-theme="dark"] .ma-tool.on{background:#1f2f24;color:#bfe0b5}
  html[data-theme="dark"] .ma-danger{color:#ff9a90}
  html body .ma-user .ma-bubble{background:#556b2f!important;border-color:#556b2f;color:#fff}
  html[data-theme="dark"] body .ma-user .ma-bubble{background:#3f7a4a!important;border-color:#3f7a4a}
  .ma-head{padding-top:8px;padding-bottom:8px}
  .ma-msgs{min-height:0;overscroll-behavior:contain;padding:10px;gap:10px}
  .ma-hero{padding:4px 6px}
  .ma-hero .ma-mark{width:36px;height:36px;margin-bottom:6px;border-radius:12px}
  .ma-hero .ma-mark svg{width:20px;height:20px}
  .ma-hero h3{font-size:.98rem;margin-bottom:3px}
  .ma-hero p{font-size:.8rem;line-height:1.4}
  .ma-chips{flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;flex:0 0 auto;padding:0 10px 8px}
  .ma-chips::-webkit-scrollbar{display:none}
  .ma-chip{flex:0 0 auto;min-height:34px}
  .ma-form{padding:8px 10px}
  .ma-foot{font-size:.62rem;line-height:1.35;padding:0 12px 6px}
  .ma-img{height:96px}
  .ma-dlg{max-height:80vh;max-height:80dvh}
  @media(min-width:641px) and (max-width:1100px){.ma-panel{width:340px}}
  @media(max-width:640px){
    .ma-panel{left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom,0px));width:auto;max-width:none;height:62vh;height:62dvh;border-radius:14px}
    .ma-fab span{display:none}.ma-fab{padding:13px}
    .ma-foot{font-size:.6rem;line-height:1.3}
  }
  @media(max-height:520px){.ma-panel{height:calc(100vh - 16px);height:calc(100dvh - 16px);bottom:8px}.ma-foot{display:none}.ma-hero .ma-mark,.ma-hero p{display:none}}
  @media(prefers-reduced-motion:reduce){.ma-panel.open{animation:none}.ma-typing i{animation:none}}
`;

  const LEAF = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15"/><path d="M5 19c3-5 6-8 10-10"/></svg>';

  const ICON = (() => { const s = d => `<svg class="ma-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; return {
    menu: s('<path d="M4 7h16M4 12h16M4 17h10"/>'), plus: s('<path d="M12 5v14M5 12h14"/>'), close: s('<path d="M6 6l12 12M18 6L6 18"/>'),
    gear: s('<path d="M4 8h10M18 8h2M4 16h2M10 16h10"/><circle cx="16" cy="8" r="2"/><circle cx="8" cy="16" r="2"/>'),
    send: s('<path d="M12 19V5M6 11l6-6 6 6"/>'), stop: s('<rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/>'),
    mic: s('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
    copy: s('<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a1 1 0 0 1 1-1h9"/>'), speak: s('<path d="M4 9h4l5-4v14l-5-4H4zM17 9a4 4 0 0 1 0 6"/>'),
    again: s('<path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4h-4"/>'), edit: s('<path d="M4 20l1-4L16 5l3 3L8 19z"/>'),
    lock: s('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'), pin: s('<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>'),
    chat: s('<path d="M5 5h14v11H10l-5 4z"/>'), more: s('<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>') }; })();

  /* ---------- tiny markdown ---------- */
  function md(t) {
    t = String(t).replace(/\$\$([\s\S]+?)\$\$/g, "$1").replace(/\$([^$\n]*[=+\-×÷^\\][^$\n]*)\$/g, "$1")
      .replace(/\\times/g, "×").replace(/\\div/g, "÷").replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, "$1/$2");
    let h = esc(t).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    let out = "", inList = false;
    for (const l of h.split("\n")) {
      const m = l.match(/^\s*[-*•]\s+(.*)/);
      if (m) { if (!inList) { out += "<ul>"; inList = true; } out += "<li>" + m[1] + "</li>"; }
      else { if (inList) { out += "</ul>"; inList = false; } if (l.trim()) out += "<p>" + l + "</p>"; }
    }
    return out + (inList ? "</ul>" : "");
  }

  /* ---------- builders ---------- */
  function register(list) { (list || []).forEach(c => cards.set(c.id, c)); }

  function cardHtml(c, opts = {}) {
    const saved = load(SAVED, []).includes(c.id);
    const loc = [c.town, c.county].filter(Boolean).join(", ");
    const meta = [
      c.quantity && c.quantity, loc && loc, c.condition && c.condition,
      c.sale_type && c.sale_type, c.harvest ? "Harvested " + c.harvest : (c.postedDays != null ? "Posted " + ago(c.postedDays) : ""),
      c.seller && c.seller
    ].filter(Boolean).map(x => `<span>${esc(x)}</span>`).join("");
    const why = (c.why && c.why.length) ? `<ul class="ma-why">${c.why.map(w => `<li>${esc(w)}</li>`).join("")}</ul>` : "";
    return `<article class="ma-card" data-id="${esc(c.id)}">
      <div class="ma-img"><svg viewBox="0 0 24 24" width="34" height="34" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-3px"><path d="M5 19c0-8 5-14 15-14 0 9-5 14-13 14z"/><path d="M5 19c3-5 6-8 10-10"/></svg>${c.image ? `<img src="${esc(safeUrl(c.image))}" alt="${esc(c.name)}" loading="lazy" onerror="this.remove()">` : ""}</div>
      <div class="ma-cb">
        <h4>${esc(c.name)}</h4>
        <div class="ma-price">${money(c.price)} <span>/ ${esc(c.unit || "unit")}</span></div>
        <div class="ma-meta">${meta}</div>
        ${opts.full && c.description ? `<p class="ma-note" style="font-size:.82rem;color:#3d4a28">${esc(c.description)}</p>` : ""}
        ${why}
        <div class="ma-btns">
          ${opts.full ? "" : `<button class="ma-btn pri" data-act="view" data-id="${esc(c.id)}">View listing</button>`}
          ${c.isOwn ? "" : `<button class="ma-btn ${opts.full ? "pri" : ""}" data-act="order" data-id="${esc(c.id)}">Request order</button>
          <button class="ma-btn" data-act="chat" data-id="${esc(c.id)}">Contact seller</button>`}
          <button class="ma-btn ${saved ? "on" : ""}" data-act="save" data-id="${esc(c.id)}">${saved ? "★ Saved" : "☆ Save"}</button>
          ${opts.full ? "" : `<button class="ma-btn ${selected.has(c.id) ? "on" : ""}" data-act="cmp" data-id="${esc(c.id)}">${selected.has(c.id) ? "✓ Comparing" : "Compare"}</button>`}
        </div>
      </div></article>`;
  }

  function orderHtml(card, qty, note) {
    return `<div class="ma-box ma-order" data-id="${esc(card.id)}">
      <h4>Order request</h4>
      <div><strong>${esc(card.name)}</strong> · ${money(card.price)} / ${esc(card.unit || "unit")} · ${esc(card.seller)}</div>
      <label>Quantity (${esc(card.unit || "units")})</label>
      <input type="number" min="1" max="9999" step="1" value="${Number(qty) || 1}" data-qty>
      <label>Note to seller (optional)</label>
      <input type="text" maxlength="300" value="${esc(note || "")}" data-note>
      <div class="ma-note">Estimated total: <strong data-total>${money(card.price * (Number(qty) || 1))}</strong>. No payment is taken here. The seller accepts or declines, then you agree payment and delivery in Messages.</div>
      <div class="ma-btns"><button class="ma-btn pri" data-act="order-send" data-id="${esc(card.id)}">Send order request</button>
      <button class="ma-btn" data-act="order-cancel">Cancel</button></div>
      <div data-status></div></div>`;
  }

  function compareHtml(list) {
    if (!list || list.length < 2) return "";
    const sameUnit = new Set(list.map(c => String(c.unit).toLowerCase())).size === 1;
    const min = Math.min(...list.map(c => c.price));
    const row = (label, fn) => `<tr><th>${label}</th>${list.map(c => `<td>${fn(c)}</td>`).join("")}</tr>`;
    return `<table class="ma-table"><thead><tr><th></th>${list.map(c => `<th>${esc(c.name)}</th>`).join("")}</tr></thead><tbody>
      ${row("Price", c => `<span class="${sameUnit && c.price === min ? "best" : ""}">${money(c.price)} / ${esc(c.unit)}</span>`)}
      ${row("Quantity", c => esc(c.quantity || "-"))}
      ${row("Location", c => esc([c.town, c.county].filter(Boolean).join(", ") || "-"))}
      ${row("Condition", c => esc(c.condition || "-"))}
      ${row("Sale type", c => esc(c.sale_type || "-"))}
      ${row("Posted", c => esc(ago(c.postedDays)))}
      ${row("Seller", c => esc(c.seller))}
      </tbody></table>${sameUnit ? "" : '<div class="ma-note">Units differ, so prices are not directly comparable.</div>'}`;
  }

  function pricesHtml(p) {
    if (!p) return "";
    const live = (p.live || []).map(r => `<tr><td>${esc(r.unit || "-")}</td><td>${esc(r.listings)}</td><td>${money(r.min)}</td><td><strong>${money(r.median)}</strong></td><td>${money(r.max)}</td></tr>`).join("");
    const guide = (p.guide || []).map(g => `<li>${esc(g.product)}: ${money(g.low)}–${money(g.high)} / ${esc(g.price_unit)}</li>`).join("");
    return `<div class="ma-box"><h4>Price insight: ${esc(p.product)}${p.county ? " · " + esc(p.county) : ""}</h4>
      ${live ? `<table class="ma-table"><thead><tr><th>Unit</th><th>Listings</th><th>Low</th><th>Median</th><th>High</th></tr></thead><tbody>${live}</tbody></table>` : '<div class="ma-note">No active listings to compare yet.</div>'}
      ${guide ? `<div class="ma-note">Reference guide:</div><ul class="ma-why">${guide}</ul>` : ""}</div>`;
  }

  function draftHtml(d) {
    const rows = [["Product", d.product_name], ["Category", d.category], ["County", d.county], ["Town", d.town],
      ["Price", d.price != null ? money(d.price) + " / " + d.price_unit : ""], ["Quantity", d.quantity_available],
      ["Sale type", d.sale_type], ["Condition", d.condition], ["Description", d.description]]
      .map(([k, v]) => `<tr><th>${k}</th><td>${v ? esc(v) : '<em style="color:#a11d1d">missing</em>'}</td></tr>`).join("");
    return `<div class="ma-box" data-draft='${esc(JSON.stringify(d))}'><h4>Listing draft</h4>
      <table class="ma-table"><tbody>${rows}</tbody></table>
      <div class="ma-note">Nothing is published yet. Open it in the listing form, add a photo, check everything and press Publish yourself.</div>
      <div class="ma-btns"><button class="ma-btn pri" data-act="draft-open">Open in listing form</button></div></div>`;
  }

  function nodeFor(m) {
    const wrap = document.createElement("div");
    wrap.className = "ma-msg " + (m.role === "user" ? "ma-user" : "ma-bot");
    if (m.text) {
      const b = document.createElement("div");
      b.className = "ma-bubble";
      b.innerHTML = m.role === "user" ? `<p>${esc(m.text)}</p>` : md(m.text);
      wrap.appendChild(b);
    }
    const u = m.ui || {};
    let html = "";
    (u.links || []).forEach(l => { html += `<a class="ma-btn pri" href="${esc(safeUrl(l.url))}">${esc(l.label)} →</a>`; });
    if (u.prices) html += pricesHtml(u.prices);
    if (u.listings && u.listings.length) html += u.listings.map(c => cardHtml(c)).join("");
    if (u.compare) html += compareHtml(u.compare);
    if (u.order) html += orderHtml(u.order.listing, u.order.quantity, u.order.note);
    if (m.kind === "order") html += orderHtml(m.order.card, m.order.quantity, "");
    if (u.draft) html += draftHtml(u.draft);
    if (m.retry) html += '<button class="ma-btn pri" data-act="retry">Try again</button>';
    if (html) { const d = document.createElement("div"); d.style.cssText = "display:flex;flex-direction:column;gap:8px;width:100%"; d.innerHTML = html; wrap.appendChild(d); }
    if (m.text && !m.retry) {
      const bar = document.createElement("div");
      bar.className = "ma-tools";
      bar.innerHTML = m.role === "user"
        ? tool("edit", "Edit", ICON.edit)
        : tool("copy", "Copy", ICON.copy) + (window.speechSynthesis ? tool("speak", "Read aloud", ICON.speak) : "") + tool("again", "Try again", ICON.again);
      wrap.appendChild(bar);
    }
    return wrap;
  }

  function persist() { Chats.saveChat(chatId, messages).then(showTitle); }

  function addMsg(m) {
    messages.push(m);
    if (m.ui) { register(m.ui.listings); register(m.ui.compare); if (m.ui.order) register([m.ui.order.listing]); }
    el.msgs.appendChild(nodeFor(m));
    el.msgs.scrollTop = el.msgs.scrollHeight;
    el.chips.style.display = "none";
    markLast();
    persist();
  }

  function summaryFor(m) {
    const l = m.ui && m.ui.listings;
    return l && l.length ? "\n[Listings shown: " + l.map((c, i) => `${i + 1}. ${c.name} (id ${c.id}, ${c.county}, ${c.price}/${c.unit})`).join("; ") + "]" : "";
  }

  /* ---------- "request it for me" ---------- */
  // Opens the request form for a listing already shown in the chat. Nothing is sent until the person taps Send.
  const ASK_ORDER = /\b(request|req|order|buy|nunua|nunulie|agiza|niagizie|oda|omba|niombee|kununua|kuagiza)\b/i;
  const NOT_ORDER = /\b(find|search|tafuta|show|status|my (orders?|requests?)|how|price|bei|accept|declin|cancel|don'?t|not|usi\w*|sitaki)\b/i;
  const SEND_WORDS = /\b(it|this|that|for me|hii|hiyo|hizo|please|tafadhali|nataka|want|first|second|third|kwanza|pili|tatu|niagizie|nunulie|niombee)\b|^\s*(request|req|order|buy|nunua|agiza)\b/i;

  function orderIntent(text) {
    if (text.length > 120 || !ASK_ORDER.test(text) || NOT_ORDER.test(text) || !SEND_WORDS.test(text)) return null;
    const shown = [...messages].reverse().find(m => m.ui && m.ui.listings && m.ui.listings.length);
    if (!shown) return null;
    const list = shown.ui.listings.filter(c => !c.isOwn);
    if (!list.length) return null;
    const t = text.toLowerCase();
    const named = list.filter(c => String(c.name).toLowerCase().split(/\s+/).some(w => w.length > 3 && t.includes(w)));
    const nth = [/\b(first|1st|kwanza)\b/, /\b(second|2nd|pili)\b/, /\b(third|3rd|tatu)\b/].findIndex(r => r.test(t));
    const pick = nth >= 0 ? shown.ui.listings[nth] : named.length === 1 ? named[0] : list.length === 1 ? list[0] : null;
    const num = t.replace(/\b(1st|2nd|3rd)\b/g, "").match(/\b\d{1,4}\b/);
    return { card: pick && !pick.isOwn ? pick : null, quantity: num ? Math.max(1, Number(num[0])) : 1 };
  }

  /* ---------- AI call ---------- */
  async function send(text) {
    await ready;
    text = (text || "").trim();
    if ((!text && !image) || busy) return;
    const img = image;
    if (!text) text = "Please look at this photo and help me.";
    const warn = window.MBGuard ? window.MBGuard.outgoing(text) : "";
    if (warn) { addMsg({ role: "bot", text: warn }); return; }
    clearImage();
    el.input.value = ""; autosize();
    addMsg({ role: "user", text: img ? text + " (photo)" : text });
    const want = img ? null : orderIntent(text);
    if (want) {
      if (!want.card) { addMsg({ role: "bot", text: "Which one? Tap **Request order** on the listing you want, or tell me \"request the first one\"." }); return; }
      register([want.card]);
      addMsg({ role: "bot", text: "Here is your request. Check the quantity, then tap **Send order request**." });
      addMsg({ role: "bot", kind: "order", order: { card: want.card, quantity: want.quantity } });
      return;
    }
    await ask(img);
  }

  async function ask(img) {
    const mine = ++gen;
    setBusy(true);
    const typing = document.createElement("div");
    typing.className = "ma-msg ma-bot ma-wait";
    typing.innerHTML = '<div class="ma-typing"><i></i><i></i><i></i></div>';
    el.msgs.appendChild(typing); el.msgs.scrollTop = el.msgs.scrollHeight;
    const history = messages.filter(m => (m.role === "user" || m.role === "bot") && m.text && !m.retry)
      .slice(-14).map(m => ({ role: m.role === "user" ? "user" : "bot", text: m.text + (m.role === "bot" ? summaryFor(m) : "") }));
    try {
      const client = getDb();
      if (!client) throw new Error("no-db");
      const { data, error } = await client.functions.invoke(FN, { body: { messages: history, image: img } });
      if (error) throw error;
      if (data && data.error) throw new Error(data.error);
      if (mine !== gen) return;
      typing.remove();
      addMsg({ role: "bot", text: window.MBGuard ? window.MBGuard.incoming(data.reply || "…") : (data.reply || "…"), ui: data.ui || {} });
    } catch (e) {
      console.error("Mavuno assistant:", e);
      if (mine !== gen) return;
      typing.remove();
      addMsg({ role: "bot", text: "I couldn't reach the assistant just now. Check your connection and try again.", retry: true });
    } finally { if (mine === gen) setBusy(false); }
  }

  /* ---------- actions ---------- */
  // Say why the database refused, so the person can act on it (and so we can fix it).
  function orderError(e) {
    const code = String((e && e.code) || ""), msg = String((e && e.message) || "");
    if (code === "P0001" && msg) return msg; // our own database rules, written for people
    if (code === "23505") return "You already have a request for this listing. Check your Orders page.";
    if (code === "23503" || code === "22P02") return "That listing could not be found. Search again and request it from the new result.";
    if (/fetch|network/i.test(msg)) return "No connection. Check your internet and try again.";
    return "Could not send the request. " + (msg ? "Reason: " + msg.slice(0, 160) : "Please try again.") + (code ? " (code " + code + ")" : "");
  }

  async function sendOrder(box) {
    const card = cards.get(box.dataset.id);
    const status = box.querySelector("[data-status]");
    const btn = box.querySelector('[data-act="order-send"]');
    const qty = Math.max(1, Math.min(9999, Math.round(Number(box.querySelector("[data-qty]").value) || 1)));
    const note = box.querySelector("[data-note]").value.trim().slice(0, 300) || null;
    const client = getDb();
    if (!client) { status.innerHTML = '<div class="ma-err">Could not reach the database. Refresh and try again.</div>'; return; }
    btn.disabled = true;
    try {
      const { data: s } = await client.auth.getSession();
      if (!s || !s.session) { status.innerHTML = '<div class="ma-err">Please sign in first.</div><a class="ma-btn pri" href="login.html">Sign in</a>'; btn.disabled = false; return; }
      if (card.sellerId === s.session.user.id) { status.innerHTML = '<div class="ma-err">This is your own listing.</div>'; return; }
      const { error } = await client.from("orders").insert({ listing_id: card.id, quantity: qty, note });
      if (error) throw error;
      status.innerHTML = '<div class="ma-ok">Order request sent. The seller has been notified. Track it on your Orders page.</div>';
      box.querySelectorAll("input").forEach(i => (i.disabled = true));
      box.querySelector('[data-act="order-cancel"]').remove();
    } catch (e) {
      console.error("Mavuno order:", e);
      status.innerHTML = `<div class="ma-err">${esc(orderError(e))}</div>`;
      btn.disabled = false;
    }
  }

  function chatSeller(card) {
    if (!card.sellerId) return;
    try {
      localStorage.setItem(PENDING_CHAT, JSON.stringify({
        productId: card.id, sellerId: card.sellerId, productName: card.name, seller: card.seller, county: card.county,
        message: `Is the ${card.name} still available? What is your best price?`
      }));
    } catch { return; }
    location.href = "messages.html";
  }

  function toggleSave(id, btn) {
    const list = load(SAVED, []);
    const i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    save(SAVED, list);
    const on = i < 0;
    btn.classList.toggle("on", on);
    btn.textContent = on ? "★ Saved" : "☆ Save";
    if (on) toast("Saved on this device.");
  }

  function toggleCompare(id, btn) {
    if (selected.has(id)) selected.delete(id);
    else if (selected.size >= 4) { toast("You can compare up to 4 listings."); return; }
    else selected.add(id);
    btn.classList.toggle("on", selected.has(id));
    btn.textContent = selected.has(id) ? "✓ Comparing" : "Compare";
    updateCmpBar();
  }
  function updateCmpBar() {
    el.cmp.classList.toggle("show", selected.size >= 2);
    el.cmpText.textContent = selected.size + " selected";
  }

  function setField(id, v) {
    const f = $("#" + id);
    if (!f || v == null || v === "") return;
    if (f.tagName === "SELECT") {
      const o = [...f.options].find(o => o.value.toLowerCase() === String(v).toLowerCase() || o.text.toLowerCase().includes(String(v).toLowerCase()));
      if (o) f.value = o.value;
    } else f.value = v;
    f.dispatchEvent(new Event("input", { bubbles: true }));
    f.dispatchEvent(new Event("change", { bubbles: true }));
  }
  function applyDraft(d) {
    setField("productName", d.product_name); setField("productCategory", d.category); setField("productCounty", d.county);
    setField("productTown", d.town); setField("productQuantity", d.quantity_available); setField("productPrice", d.price);
    setField("productPriceUnit", d.price_unit); setField("productSaleType", d.sale_type); setField("productCondition", d.condition);
    setField("productDescription", d.description);
  }
  function openDraft(d) {
    if ($("#listingForm") && $("#sellButton")) {
      setPanel(false);
      $("#sellButton").click();
      setTimeout(() => applyDraft(d), 80);
    } else {
      try { sessionStorage.setItem(DRAFT, JSON.stringify(d)); } catch { /* ignore */ }
      location.href = "index.html";
    }
  }

  /* ---------- listing detail popup ---------- */
  function openDetail(card) {
    el.dlg.innerHTML = `<div style="display:flex;justify-content:flex-end;padding:8px 8px 0"><button class="ma-btn" data-act="modal-close">Close ✕</button></div>` +
      cardHtml({ ...card, why: [] }, { full: true }) +
      `<div class="ma-cb"><div class="ma-note">Share link: ${esc(location.origin + location.pathname.replace(/[^/]*$/, "") + "index.html?listing=" + card.id)}</div></div>`;
    el.modal.classList.add("open");
    register([card]);
  }

  /* ---------- UI helpers ---------- */
  function toast(t) { if (el.panel?.classList.contains("open")) return say(t); const n = $("#toast"); if (n) { n.textContent = t; n.classList.add("show"); setTimeout(() => n.classList.remove("show"), 2600); } }
  function setPanel(open) { el.panel.classList.toggle("open", open); el.fab.setAttribute("aria-expanded", String(open)); fitKeyboard(); if (open) setTimeout(() => el.input.focus(), 50); else { hush(); closeLayer(); if (Chats.prefs().autoLock) lockAway(); } }
  // phones: when the keyboard covers part of the screen, lift the window above it
  function fitKeyboard() {
    const vv = window.visualViewport; if (!vv || !el.panel) return;
    const covered = window.innerHeight - vv.height - vv.offsetTop;
    const lift = el.panel.classList.contains("open") && window.innerWidth <= 640 && covered > 120;
    el.panel.style.bottom = lift ? Math.round(covered) + 8 + "px" : "";
    el.panel.style.height = lift ? Math.round(vv.height) - 16 + "px" : "";
  }
  function autosize() { el.input.style.height = "auto"; el.input.style.height = Math.min(110, el.input.scrollHeight) + "px"; }
  function clearImage() { image = null; el.preview.classList.remove("show"); el.file.value = ""; }

  function resizeToBase64(file) {
    return new Promise((resolve, reject) => {
      if (!file.type.startsWith("image/")) return reject(new Error("Please choose an image."));
      const url = URL.createObjectURL(file), im = new Image();
      im.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not open image.")); };
      im.onload = () => {
        URL.revokeObjectURL(url);
        const r = Math.min(1, 1024 / Math.max(im.width, im.height)), c = document.createElement("canvas");
        c.width = Math.round(im.width * r); c.height = Math.round(im.height * r);
        c.getContext("2d").drawImage(im, 0, 0, c.width, c.height);
        const dataUrl = c.toDataURL("image/jpeg", 0.8);
        resolve({ mime: "image/jpeg", data: dataUrl.split(",")[1], preview: dataUrl });
      };
      im.src = url;
    });
  }

  /* ---------- the chat on screen ---------- */
  const tool = (act, label, icon) => `<button type="button" class="ma-tool" data-act="${act}" title="${label}" aria-label="${label}">${icon}</button>`;

  function say(t) {
    el.say.textContent = t; el.say.classList.add("show");
    clearTimeout(say.timer); say.timer = setTimeout(() => el.say.classList.remove("show"), 2400);
  }
  function welcome() {
    const w = document.createElement("div");
    w.className = "ma-hero";
    w.innerHTML = `<div class="ma-mark">${LEAF}</div><h3>Karibu! I'm Mavuno.</h3><p>Ask me in English, Kiswahili or Sheng. I search real MavunoBridge listings, help you sell, check prices and answer farming questions.</p>`;
    el.msgs.appendChild(w);
  }
  function markLast() {
    el.msgs.querySelector(".ma-hero")?.remove();
    el.msgs.querySelectorAll(".ma-last").forEach(n => n.classList.remove("ma-last"));
    const last = el.msgs.lastElementChild;
    if (last && last.classList.contains("ma-bot")) last.classList.add("ma-last");
  }
  function showTitle() {
    const c = Chats.list().find(x => x.id === chatId);
    el.title.textContent = c ? (c.locked ? "Locked: " + c.title : c.title) : "New chat";
  }
  function render() {
    el.msgs.innerHTML = "";
    if (messages.length) {
      messages.forEach(m => { if (m.ui) { register(m.ui.listings); register(m.ui.compare); } el.msgs.appendChild(nodeFor(m)); });
      markLast();
    } else welcome();
    el.chips.style.display = !messages.length && Chats.prefs().suggestions ? "flex" : "none";
    el.msgs.scrollTop = el.msgs.scrollHeight;
    showTitle();
  }
  function setBusy(on) {
    busy = on;
    el.send.innerHTML = on ? ICON.stop : ICON.send;
    el.send.setAttribute("aria-label", on ? "Stop" : "Send");
  }
  function stop() {
    if (!busy) return;
    gen++; setBusy(false);
    el.msgs.querySelector(".ma-wait")?.remove();
  }
  function show(id, list) {
    stop(); hush(); selected.clear(); updateCmpBar(); clearImage();
    chatId = id; messages = list; el.input.value = ""; autosize();
    render();
  }
  function newChat() { closeLayer(); show(Chats.newId(), []); }
  // Forget the PIN key, and take a locked chat off the screen.
  function lockAway() {
    if (!Chats.unlocked()) return;
    const wasLocked = Chats.isLocked(chatId);
    Chats.lockNow();
    closeLayer();
    if (wasLocked) { el.modal.classList.remove("open"); show(Chats.newId(), []); }
  }
  async function loadOwner() {
    const client = getDb();
    let id = null;
    try { id = (await client.auth.getSession()).data.session?.user.id || null; } catch { /* signed out */ }
    const open = who => {
      Chats.setOwner(who);
      const latest = Chats.list().find(c => c.readable);
      if (latest) show(latest.id, Chats.messagesOf(latest.id)); else show(Chats.newId(), []);
    };
    let current = id;
    open(id);
    // another account signs in or out on this phone: show only that account's chats
    client?.auth.onAuthStateChange?.((_e, session) => {
      const next = session?.user?.id || null;
      if (next !== current) { current = next; closeLayer(); open(next); }
    });
  }
  function again() {
    if (busy) return;
    let i = messages.length - 1;
    while (i >= 0 && messages[i].role !== "user") i--;
    if (i < 0) return;
    messages = messages.slice(0, i + 1);
    render(); ask(null);
  }

  /* ---------- voice ---------- */
  const voiceLang = () => { try { return (localStorage.getItem("mavunobridge_language_v2") || "").includes("en") ? "en-KE" : "sw-KE"; } catch { return "en-KE"; } };
  function hush() { window.speechSynthesis?.cancel(); el.msgs?.querySelectorAll('[data-act="speak"].on').forEach(b => b.classList.remove("on")); }
  function speak(text, button) {
    const stopOnly = button.classList.contains("on");
    hush();
    if (stopOnly) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = voiceLang();
    u.onend = u.onerror = () => button.classList.remove("on");
    button.classList.add("on");
    speechSynthesis.speak(u);
  }
  function listen() {
    if (listening) { listening.stop(); return; }
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    const rec = new SR();
    rec.lang = voiceLang();
    rec.onresult = e => { el.input.value = (el.input.value + " " + e.results[0][0].transcript).trim(); autosize(); };
    rec.onerror = e => say(e.error === "not-allowed" ? "Allow the microphone to speak" : "I did not catch that");
    rec.onend = () => { listening = null; el.mic.classList.remove("on"); };
    try { rec.start(); listening = rec; el.mic.classList.add("on"); say("Listening..."); } catch { say("Could not use the microphone"); }
  }

  /* ---------- history, settings and PIN screens ---------- */
  function closeLayer() {
    if (!el.layer || el.layer.hidden) return;
    el.layer.hidden = true; el.layer.innerHTML = "";
    if (el.layer.cancel) { const c = el.layer.cancel; el.layer.cancel = null; c(); }
  }
  function layer(html) { closeLayer(); el.layer.innerHTML = html; el.layer.hidden = false; return el.layer; }
  const top = title => `<div class="ma-top"><h3>${title}</h3><button type="button" class="ma-btn" data-x="back">Done</button></div>`;
  const button = (x, label, extra = "") => `<button type="button" class="ma-btn ma-wide ${extra}" data-x="${x}">${label}</button>`;

  // A small question screen: resolves with the typed text, "yes", or null if cancelled.
  function question({ title, text = "", input = null, ok = "OK", danger = false }) {
    return new Promise(done => {
      const field = input ? `<input class="ma-field" ${input} aria-label="${esc(title)}">` : "";
      const box = layer(`<form class="ma-ask"><h3>${esc(title)}</h3><p class="ma-note">${esc(text)}</p>${field}
        <button type="button" class="ma-btn" data-x="no">Cancel</button> <button class="ma-btn pri">${esc(ok)}</button></form>`);
      let finished = false;
      const end = v => { if (finished) return; finished = true; box.cancel = null; closeLayer(); done(v); };
      box.cancel = () => end(null);
      box.querySelector("[data-x=no]").onclick = () => end(null);
      box.querySelector("form").onsubmit = e => { e.preventDefault(); end(input ? box.querySelector("input").value : "yes"); };
      (box.querySelector("input") || box.querySelector(".pri")).focus();
    });
  }
  const PIN_INPUT = 'type="password" inputmode="numeric" pattern="[0-9]{4,8}" minlength="4" maxlength="8" required autocomplete="off"';
  async function newPin() {
    const a = await question({ title: "Choose a PIN", text: "4 to 8 numbers. Do not use your M-Pesa PIN. If you forget it, locked chats cannot be recovered.", input: PIN_INPUT, ok: "Next" });
    if (a === null) return null;
    const b = await question({ title: "Type the PIN again", input: PIN_INPUT, ok: "Save PIN" });
    if (b === null) return null;
    if (a !== b) { say("The PINs did not match"); return null; }
    return a;
  }
  // Make sure the PIN has been set and typed, before anything to do with locked chats.
  async function needPin() {
    if (!window.crypto?.subtle) { say("This browser cannot lock chats"); return false; }
    if (Chats.unlocked()) return true;
    if (!Chats.hasPin()) {
      const p = await newPin();
      if (p === null) return false;
      await Chats.createPin(p);
      return true;
    }
    const p = await question({ title: "Enter your chat PIN", input: PIN_INPUT, ok: "Unlock" });
    if (p === null) return false;
    const r = await Chats.unlock(p);
    if (!r.ok) say(r.why);
    return r.ok;
  }

  function showHistory() {
    hush();
    const box = layer(top("Your chats") + `<div class="ma-scroll">
      <input class="ma-field" type="search" placeholder="Search chats" aria-label="Search chats">
      <div style="margin:8px 0">${button("new", "Start a new chat", "pri")}</div>
      <div data-list></div>
      <div class="ma-note">Chats are saved on this device only, separately for each account.</div></div>`);
    let chosen = null;
    const draw = () => {
      const rows = Chats.list(box.querySelector("input").value);
      box.querySelector("[data-list]").innerHTML = rows.map(c => `<div class="ma-row ${c.id === chatId ? "cur" : ""}">
        <button type="button" class="ma-open" data-x="open" data-id="${c.id}">${c.locked ? ICON.lock : c.pinned ? ICON.pin : ICON.chat}<span><b>${esc(c.title)}</b><small>${ago(Math.floor((Date.now() - c.updated) / 86400000))}${c.pinned ? " · pinned" : ""}${c.locked ? " · locked" : ""}</small></span></button>
        <button type="button" class="ma-tool" data-x="more" data-id="${c.id}" aria-label="Chat options">${ICON.more}</button></div>
        ${chosen === c.id ? `<div class="ma-menu">
          <button type="button" class="ma-btn" data-x="pin">${c.pinned ? "Unpin" : "Pin"}</button>
          <button type="button" class="ma-btn" data-x="rename">Rename</button>
          <button type="button" class="ma-btn" data-x="lock">${c.locked ? "Remove lock" : "Lock"}</button>
          <button type="button" class="ma-btn ma-danger" data-x="delete">Delete</button></div>` : ""}`).join("")
        || '<div class="ma-note">No chats found.</div>';
    };
    draw();
    box.querySelector("input").oninput = draw;
    box.onclick = async e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      const x = b.dataset.x, id = b.dataset.id || chosen;
      if (x === "back") return closeLayer();
      if (x === "new") return newChat();
      if (x === "more") { chosen = chosen === id ? null : id; return draw(); }
      if (x === "pin") { await Chats.pin(id); return draw(); }
      const locked = Chats.isLocked(id);
      if (locked && !(await needPin())) return showHistory();
      if (x === "open") { closeLayer(); return show(id, Chats.messagesOf(id) || []); }
      if (x === "rename") {
        const t = await question({ title: "Rename chat", input: 'type="text" maxlength="60" required', ok: "Save" });
        if (t !== null) await Chats.rename(id, t);
      } else if (x === "lock") {
        if (locked) { await Chats.removeLock(id); say("Lock removed"); }
        else if (await needPin()) { await Chats.lock(id); say("Chat locked"); }
      } else if (x === "delete") {
        if (await question({ title: "Delete this chat?", text: "This cannot be undone.", ok: "Delete" })) {
          await Chats.remove(id);
          if (id === chatId) show(Chats.newId(), []);
        }
      }
      showTitle(); showHistory();
    };
  }

  function applyPrefs() { el.panel.classList.toggle("ma-large", Chats.prefs().largeText); }

  function showSettings() {
    hush();
    const p = Chats.prefs();
    const row = (name, label) => `<label class="ma-set"><span>${label}</span><input type="checkbox" data-pref="${name}" ${p[name] ? "checked" : ""}></label>`;
    const box = layer(top("Settings") + `<div class="ma-scroll">
      <h4>Chatting</h4>${row("enterSends", "Enter key sends the message")}${row("largeText", "Bigger text")}${row("suggestions", "Show suggested questions")}
      <h4>Privacy</h4>${row("saveHistory", "Save my chat history")}${row("autoLock", "Lock chats when I close or leave")}
      <h4>Chat lock</h4>
      ${button("lockthis", Chats.isLocked(chatId) ? "Remove lock from this chat" : "Lock this chat")}
      ${Chats.hasPin() ? button("pin", "Change PIN") + button("forgot", "I forgot my PIN", "ma-danger") : ""}
      <h4>Your data</h4>${button("export", "Download this chat")}${button("clear", "Delete all chats", "ma-danger")}
      <div class="ma-note">Locking keeps other people using your phone out of a chat. Your questions are still sent to the AI service so it can reply.</div></div>`);
    box.onchange = e => {
      const name = e.target.dataset.pref; if (!name) return;
      Chats.setPref(name, e.target.checked); applyPrefs();
      if (name === "suggestions") el.chips.style.display = !messages.length && e.target.checked ? "flex" : "none";
      if (name === "saveHistory" && e.target.checked) persist();
    };
    box.onclick = async e => {
      const b = e.target.closest("[data-x]"); if (!b) return;
      const x = b.dataset.x;
      if (x === "back") { box.onchange = null; return closeLayer(); }
      if (x === "export") {
        if (!messages.length) return say("This chat is empty");
        const text = messages.filter(m => m.text).map(m => (m.role === "user" ? "You: " : "Mavuno: ") + m.text).join("\n\n");
        const a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([text], { type: "text/plain" }));
        a.download = "mavuno-chat.txt"; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 1000);
        return;
      }
      if (x === "lockthis") {
        if (!Chats.exists(chatId)) return say("Send a message first, with chat history on");
        const locked = Chats.isLocked(chatId);
        if (await needPin()) {
          if (locked) await Chats.removeLock(chatId); else await Chats.lock(chatId);
          say(locked ? "Lock removed" : "Chat locked"); showTitle();
        }
      } else if (x === "pin") {
        Chats.lockNow();
        if (await needPin()) {
          const n = await newPin();
          if (n !== null) { await Chats.changePin(n); say("PIN changed"); }
        }
      } else if (x === "forgot") {
        if (await question({ title: "Reset the PIN?", text: "All locked chats will be deleted. This cannot be undone.", ok: "Delete and reset" })) {
          const gone = Chats.isLocked(chatId);
          await Chats.forgetPin();
          if (gone) show(Chats.newId(), []);
          say("PIN removed");
        }
      } else if (x === "clear") {
        if (await question({ title: "Delete all chats?", text: "Every chat on this account, locked ones too, and your PIN. This cannot be undone.", ok: "Delete all" })) {
          await Chats.clearAll(); show(Chats.newId(), []); say("All chats deleted");
        }
      }
      showSettings();
    };
  }

  /* ---------- build ---------- */
  function build() {
    const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

    const fab = document.createElement("button");
    fab.className = "ma-fab"; fab.type = "button"; fab.setAttribute("aria-label", "Open Mavuno assistant"); fab.setAttribute("aria-expanded", "false"); fab.setAttribute("aria-haspopup", "dialog");
    fab.innerHTML = LEAF + "<span>Ask Mavuno</span>";

    const panel = document.createElement("section");
    panel.className = "ma-panel"; panel.setAttribute("role", "dialog"); panel.setAttribute("aria-label", "Mavuno assistant");
    panel.innerHTML = `
      <header class="ma-head">
        <button type="button" class="ma-ibtn" data-act="history" title="Chat history" aria-label="Chat history">${ICON.menu}</button>
        <div class="ma-grow"><h2>Mavuno</h2><small id="maTitle">New chat</small></div>
        <button type="button" class="ma-ibtn" data-act="new" title="New chat" aria-label="New chat">${ICON.plus}</button>
        <button type="button" class="ma-ibtn" data-act="settings" title="Settings" aria-label="Assistant settings">${ICON.gear}</button>
        <button type="button" class="ma-ibtn" data-act="close" title="Close" aria-label="Close">${ICON.close}</button></header>
      <div class="ma-msgs" id="maMsgs" aria-live="polite"></div>
      <div class="ma-chips" id="maChips"></div>
      <div class="ma-cmpbar" id="maCmp"><span id="maCmpText"></span><span><button class="ma-btn pri" data-act="cmp-go">Compare</button> <button class="ma-btn" data-act="cmp-clear">Clear</button></span></div>
      <div class="ma-preview" id="maPreview"><img alt=""><span>Photo attached</span><button class="ma-btn" data-act="img-remove">Remove</button></div>
      <form class="ma-form" id="maForm">
        <button type="button" class="ma-attach" data-act="attach" title="Attach a crop photo" aria-label="Attach photo"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 8h3l1.6-2.2h6.8L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/></svg></button>
        <input type="file" accept="image/*" id="maFile" hidden>
        <textarea id="maInput" rows="1" data-mb-voice="1" placeholder="Message Mavuno..." aria-label="Message"></textarea>
        <button type="button" class="ma-attach ma-mic" id="maMic" data-act="mic" title="Speak" aria-label="Speak your message" hidden>${ICON.mic}</button>
        <button class="ma-send" id="maSend" type="submit" aria-label="Send">${ICON.send}</button>
      </form>
      <div class="ma-foot">AI can make mistakes. Check listing details with the seller and confirm farm advice with an extension officer. Never share passwords, PINs, OTP codes or card numbers here.</div>
      <div class="ma-layer" id="maLayer" hidden></div>
      <div class="ma-say" id="maSay" role="status"></div>`;

    const modal = document.createElement("div");
    modal.className = "ma-modal"; modal.innerHTML = '<div class="ma-dlg" id="maDlg"></div>';

    document.body.append(fab, panel, modal);
    el = {
      fab, panel, modal, dlg: $("#maDlg"), msgs: $("#maMsgs"), chips: $("#maChips"), input: $("#maInput"), send: $("#maSend"),
      form: $("#maForm"), file: $("#maFile"), preview: $("#maPreview"), cmp: $("#maCmp"), cmpText: $("#maCmpText"),
      layer: $("#maLayer"), say: $("#maSay"), title: $("#maTitle"), mic: $("#maMic")
    };

    ["Find Hass avocados in Kiambu", "Tafuta vitunguu Nakuru", "Is the tomato price fair in Nakuru?", "Help me create a maize listing", "My tomato leaves have brown spots"]
      .forEach(q => { const b = document.createElement("button"); b.type = "button"; b.className = "ma-chip"; b.textContent = q; b.dataset.q = q; el.chips.appendChild(b); });

    fab.addEventListener("click", () => setPanel(!el.panel.classList.contains("open")));
    el.input.addEventListener("input", autosize);
    el.input.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && Chats.prefs().enterSends) { e.preventDefault(); send(el.input.value); } });
    el.form.addEventListener("submit", e => { e.preventDefault(); if (busy) stop(); else send(el.input.value); });
    el.chips.addEventListener("click", e => { const b = e.target.closest("[data-q]"); if (b) send(b.dataset.q); });
    el.file.addEventListener("change", async () => {
      picking = false;
      const f = el.file.files[0]; if (!f) return;
      try { image = await resizeToBase64(f); el.preview.querySelector("img").src = image.preview; el.preview.classList.add("show"); }
      catch (err) { toast(err.message); clearImage(); }
    });
    // Escape closes the top thing first: listing popup, then history/settings, then the window itself
    document.addEventListener("keydown", e => {
      if (e.key !== "Escape") return;
      if (el.modal.classList.contains("open")) el.modal.classList.remove("open");
      else if (!el.layer.hidden) closeLayer();
      else if (el.panel.classList.contains("open") && el.panel.contains(document.activeElement)) { setPanel(false); el.fab.focus(); }
    });
    if (window.visualViewport) window.visualViewport.addEventListener("resize", fitKeyboard);
    el.modal.addEventListener("click", e => { if (e.target === el.modal) el.modal.classList.remove("open"); });

    // One click handler for everything inside the panel and popup.
    const onClick = e => {
      const t = e.target.closest("[data-act]"); if (!t) return;
      const act = t.dataset.act, id = t.dataset.id;
      if (act === "close") setPanel(false);
      else if (act === "attach") { picking = true; el.file.click(); }
      else if (act === "img-remove") clearImage();
      else if (act === "view") { const c = cards.get(id); if (c) openDetail(c); }
      else if (act === "modal-close") el.modal.classList.remove("open");
      else if (act === "order") {
        const c = cards.get(id); if (!c) return;
        el.modal.classList.remove("open"); setPanel(true);
        addMsg({ role: "bot", kind: "order", order: { card: c, quantity: 1 } });
      }
      else if (act === "order-send") sendOrder(t.closest(".ma-order"));
      else if (act === "order-cancel") t.closest(".ma-msg").remove();
      else if (act === "chat") { const c = cards.get(id); if (c) chatSeller(c); }
      else if (act === "save") toggleSave(id, t);
      else if (act === "cmp") toggleCompare(id, t);
      else if (act === "cmp-go") { const names = [...selected].map(i => cards.get(i)).filter(Boolean); send(`Compare these listings for me: ` + names.map(c => `${c.name} (id ${c.id})`).join("; ")); selected.clear(); updateCmpBar(); el.msgs.querySelectorAll('[data-act="cmp"]').forEach(b => { b.classList.remove("on"); b.textContent = "Compare"; }); }
      else if (act === "cmp-clear") { selected.clear(); updateCmpBar(); el.msgs.querySelectorAll('[data-act="cmp"]').forEach(b => { b.classList.remove("on"); b.textContent = "Compare"; }); }
      else if (act === "draft-open") { try { openDraft(JSON.parse(t.closest("[data-draft]").dataset.draft)); } catch { /* ignore */ } }
      else if (act === "retry") { t.closest(".ma-msg").remove(); messages = messages.filter(m => !m.retry); ask(null); }
      else if (act === "again") again();
      else if (act === "edit") { el.input.value = t.closest(".ma-msg").querySelector(".ma-bubble").innerText.replace(/ \(photo\)$/, ""); autosize(); el.input.focus(); }
      else if (act === "speak") speak(t.closest(".ma-msg").querySelector(".ma-bubble").innerText, t);
      else if (act === "mic") listen();
      else if (act === "new") newChat();
      else if (act === "history") showHistory();
      else if (act === "settings") showSettings();
      else if (act === "copy") { const txt = t.closest(".ma-msg").querySelector(".ma-bubble").innerText.trim(); navigator.clipboard?.writeText(txt).then(() => say("Copied"), () => say("Could not copy")); }
    };
    panel.addEventListener("click", onClick);
    modal.addEventListener("click", onClick);
    const onInput = e => {
      const box = e.target.closest(".ma-order"); if (!box || !e.target.matches("[data-qty]")) return;
      const c = cards.get(box.dataset.id); if (c) box.querySelector("[data-total]").textContent = money(c.price * (Number(e.target.value) || 1));
    };
    panel.addEventListener("input", onInput);
    modal.addEventListener("input", onInput);

    if (window.SpeechRecognition || window.webkitSpeechRecognition) el.mic.hidden = false;
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden" && !picking && Chats.prefs().autoLock) lockAway();
    });
    applyPrefs();
    render();
    ready = loadOwner();
  }

  /* ---------- deep links & draft hand-off ---------- */
  async function handleDeepLinks() {
    const id = new URLSearchParams(location.search).get("listing");
    if (id) {
      try {
        const { data } = await getDb().functions.invoke(FN, { body: { action: "get_listing", id } });
        const c = data && data.ui && data.ui.listings && data.ui.listings[0];
        if (c) openDetail(c); else toast("That listing is no longer available.");
      } catch { toast("Could not open that listing."); }
      history.replaceState(null, "", location.pathname + location.hash);
    }
    let pending = null;
    try { pending = JSON.parse(sessionStorage.getItem(DRAFT) || "null"); } catch { /* ignore */ }
    if (pending) {
      sessionStorage.removeItem(DRAFT);
      let tries = 0;
      const timer = setInterval(() => {
        tries++;
        const sel = $("#productCategory");
        if ($("#sellButton") && sel && sel.options.length > 1) { clearInterval(timer); $("#sellButton").click(); setTimeout(() => applyDraft(pending), 80); }
        else if (tries > 40) clearInterval(timer);
      }, 250);
    }
  }

  function start() { build(); handleDeepLinks(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
