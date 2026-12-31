/* friends.js — usernames, friend requests, blocking, sharing (link and QR) and chat.
   The database (friends.sql) enforces the rules; this file only shows them. */
(() => {
  "use strict";
  const db = window.mavunoDb;
  const app = document.getElementById("frApp");
  const status = document.getElementById("frStatus");
  const english = () => (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, "") === "en";
  const T = (en, sw) => (english() ? en : sw);
  const state = { uid: null, me: null, people: [], tab: "friends", chat: null, found: null };

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function btn(label, cls, onClick) {
    const b = el("button", "fr-btn " + (cls || ""), label);
    b.type = "button";
    if (onClick) b.addEventListener("click", () => onClick(b));
    return b;
  }
  function say(text, isError) {
    status.textContent = text || "";
    status.className = "fr-status" + (isError ? " error" : "");
  }
  async function call(name, args) {
    const { data, error } = await db.rpc(name, args || {});
    if (error) throw error;
    return data;
  }
  async function act(button, task, done) {
    if (button) button.disabled = true;
    say("");
    try { await task(); if (done) say(done); return true; }
    catch (error) { console.error(error); say(error.message || T("Something went wrong.", "Hitilafu imetokea."), true); return false; }
    finally { if (button) button.disabled = false; }
  }
  const pageUrl = query => location.origin + location.pathname + query;

  async function share(url, button) {
    try {
      if (navigator.share) { await navigator.share({ title: "MavunoBridge", url }); return; }
      await navigator.clipboard.writeText(url);
      say(T("Link copied.", "Kiungo kimenakiliwa."));
    } catch (e) {
      if (e.name !== "AbortError") say(T("Copy this link: ", "Nakili kiungo hiki: ") + url);
    }
  }

  async function reload() {
    state.people = (await call("social_list")) || [];
  }

  function person(p, actions, unread) {
    const card = el("div", "fr-card");
    const who = el("div", "fr-who");
    const text = el("div");
    const name = el("strong", "", p.display_name);
    if (unread) name.append(el("span", "fr-badge", String(unread)));
    text.append(name, el("small", "", "@" + p.username));
    who.append(el("span", "fr-face", p.display_name.charAt(0).toUpperCase()), text);
    const row = el("div", "fr-actions");
    row.append(...actions);
    card.append(who, row);
    return card;
  }

  const blockButton = p => btn(T("Block", "Zuia"), "danger", async b => {
    if (!confirm(T("Block ", "Zuia ") + "@" + p.username + "?")) return;
    if (await act(b, () => call("social_block", { other: p.user_id }), T("Blocked.", "Amezuiwa."))) { state.found = null; state.chat = null; await show(); }
  });

  function addButton(p, code) {
    const known = state.people.find(x => x.user_id === p.user_id);
    if (known && known.kind === "friend") return el("span", "", T("Friends", "Marafiki"));
    if (known && known.kind === "sent") return el("span", "", T("Request sent", "Ombi limetumwa"));
    if (!known && !p.allow_requests) return el("span", "", T("Not accepting requests", "Hapokei maombi"));
    return btn(known ? T("Accept", "Kubali") : T("Add friend", "Ongeza rafiki"), "primary", async b => {
      if (await act(b, () => call("social_request", { target: p.user_id, p_code: code || null }), T("Done.", "Sawa."))) await show();
    });
  }

  function found(p, code) {
    const actions = [addButton(p, code), blockButton(p)];
    // Only public profiles can be passed on by other people.
    if (!code) actions.push(btn(T("Share", "Shiriki"), "", b => share(pageUrl("?u=" + p.username), b)));
    return person(p, actions);
  }

  /* ---------- tabs ---------- */

  function friendsTab(body) {
    const list = state.people.filter(p => p.kind === "friend");
    if (!list.length) body.append(el("p", "", T("No friends yet. Use Find people.", "Bado huna marafiki. Tumia Tafuta watu.")));
    list.forEach(p => body.append(person(p, [
      btn(T("Chat", "Ongea"), "primary", () => openChat(p)),
      btn(T("Remove", "Ondoa"), "", async b => {
        if (!confirm(T("Remove this friend?", "Ondoa rafiki huyu?"))) return;
        if (await act(b, () => call("social_remove", { other: p.user_id }))) await show();
      }),
      blockButton(p)
    ], Number(p.unread))));
  }

  function requestsTab(body) {
    const incoming = state.people.filter(p => p.kind === "incoming");
    const sent = state.people.filter(p => p.kind === "sent");
    if (!incoming.length && !sent.length) body.append(el("p", "", T("No requests.", "Hakuna maombi.")));
    incoming.forEach(p => body.append(person(p, [true, false].map(yes =>
      btn(yes ? T("Accept", "Kubali") : T("Decline", "Kataa"), yes ? "primary" : "", async b => {
        if (await act(b, () => call("social_respond", { other: p.user_id, p_accept: yes }))) await show();
      })).concat(blockButton(p)))));
    sent.forEach(p => body.append(person(p, [btn(T("Cancel request", "Ghairi ombi"), "", async b => {
      if (await act(b, () => call("social_remove", { other: p.user_id }))) await show();
    })])));
  }

  function findTab(body) {
    const form = el("form", "fr-form");
    const input = el("input");
    input.type = "search";
    input.placeholder = T("Search by username", "Tafuta kwa jina la mtumiaji");
    input.setAttribute("aria-label", input.placeholder);
    input.maxLength = 21;
    const results = el("div", "fr-list");
    let timer, latest = 0;
    input.addEventListener("input", () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        const q = input.value.trim().replace(/^@/, "");
        const turn = ++latest;
        if (q.length < 2) { results.replaceChildren(); return; }
        await act(null, async () => {
          const rows = (await call("social_search", { q })) || [];
          if (turn !== latest) return;
          results.replaceChildren(...(rows.length ? rows.map(p => found(p)) : [el("p", "", T("No public account found.", "Hakuna akaunti ya wazi iliyopatikana."))]));
        });
      }, 350);
    });
    form.addEventListener("submit", e => e.preventDefault());
    form.append(input);
    body.append(form, results);
  }

  function profileTab(body) {
    const me = state.me;
    const form = el("form", "fr-form");
    const field = (label, value, max) => {
      const wrap = el("label", "", label);
      const i = el("input");
      i.type = "text"; i.required = true; i.value = value; i.maxLength = max;
      wrap.append(i); form.append(wrap);
      return i;
    };
    const check = (label, on) => {
      const wrap = el("label", "fr-check");
      const i = el("input");
      i.type = "checkbox"; i.checked = on;
      wrap.append(i, el("span", "", label)); form.append(wrap);
      return i;
    };
    let guess = "";
    try { guess = JSON.parse(localStorage.getItem("mavunobridge_demo_user_v1")).name || ""; } catch (e) {}
    const username = field(T("Username", "Jina la mtumiaji"), me ? me.username : "", 20);
    username.autocapitalize = "none";
    const name = field(T("Name people see", "Jina ambalo watu wataona"), me ? me.display_name : guess.slice(0, 40), 40);
    const priv = check(T("Private account: hidden from search. People can add me only with my link or QR code.",
      "Akaunti ya siri: haionekani kwenye utafutaji. Watu wananiongeza kwa kiungo au msimbo wa QR pekee."), !!(me && me.is_private));
    const allow = check(T("Let people send me friend requests", "Ruhusu watu wanitumie maombi ya urafiki"), me ? me.allow_requests : true);
    const save = btn(T("Save", "Hifadhi"), "primary");
    save.type = "submit";
    form.append(save);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const ok = await act(save, () => call("social_save", { p_username: username.value, p_name: name.value, p_private: priv.checked, p_allow: allow.checked }), T("Saved.", "Imehifadhiwa."));
      if (!ok) return;
      const first = !state.me;
      state.me = await call("social_me");
      if (first) { state.tab = "friends"; await openShared(); }
      await show(true);
    });
    body.append(form);
    if (!me) return;

    const link = pageUrl("?add=" + me.share_code);
    const qr = el("div", "fr-qr");
    const code = window.qrcode(0, "M");
    code.addData(link); code.make();
    qr.innerHTML = code.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
    const box = el("div", "fr-form");
    box.append(el("h2", "", T("Share my profile", "Shiriki wasifu wangu")), qr, el("div", "fr-link", link),
      btn(T("Share link", "Shiriki kiungo"), "primary", b => share(link, b)),
      btn(T("Make a new link (the old one stops working)", "Tengeneza kiungo kipya (cha zamani kitaacha kufanya kazi)"), "", async b => {
        if (await act(b, () => call("social_reset_code"))) { state.me = await call("social_me"); await show(); }
      }));
    body.append(box);

    const blocked = state.people.filter(p => p.kind === "blocked");
    if (blocked.length) {
      body.append(el("h2", "", T("Blocked", "Waliozuiwa")));
      blocked.forEach(p => body.append(person(p, [btn(T("Unblock", "Fungulia"), "", async b => {
        if (await act(b, () => call("social_unblock", { other: p.user_id }))) await show();
      })])));
    }
  }

  /* ---------- chat ---------- */

  async function loadMessages() {
    const chat = state.chat;
    if (!chat) return;
    const me = state.uid, them = chat.p.user_id;
    const { data, error } = await db.from("dm_messages").select("*")
      .or(`and(sender.eq.${me},recipient.eq.${them}),and(sender.eq.${them},recipient.eq.${me})`)
      .order("created_at", { ascending: false }).limit(100);
    if (error) { say(error.message, true); return; }
    if (state.chat !== chat) return;
    const rows = data.reverse();
    const last = rows.length ? rows[rows.length - 1].id : "";
    if (last === chat.last) return;
    chat.last = last;
    chat.box.replaceChildren(...rows.map(m => {
      const bubble = el("div", "fr-msg" + (m.sender === me ? " mine" : ""), m.body);
      bubble.append(el("small", "", new Date(m.created_at).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })));
      return bubble;
    }));
    if (!rows.length) chat.box.append(el("p", "", T("Say hello.", "Msalimie.")));
    chat.box.scrollTop = chat.box.scrollHeight;
    if (rows.some(m => m.recipient === me && !m.read_at)) await call("social_mark_read", { other: them });
  }

  function openChat(p) {
    say("");
    const box = el("div", "fr-msgs");
    state.chat = { p, box, last: null };
    const form = el("form", "fr-compose");
    const text = el("textarea");
    text.rows = 1; text.maxLength = 1000; text.required = true;
    text.placeholder = T("Write a message...", "Andika ujumbe...");
    const send = btn(T("Send", "Tuma"), "primary");
    send.type = "submit";
    form.append(text, send);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const body = text.value.trim();
      if (!body) return;
      const ok = await act(send, async () => {
        const { error } = await db.from("dm_messages").insert({ sender: state.uid, recipient: p.user_id, body });
        if (error) throw new Error(/row-level/i.test(error.message) ? T("You can no longer message this person.", "Huwezi tena kumtumia mtu huyu ujumbe.") : error.message);
      });
      if (ok) { text.value = ""; await loadMessages(); }
    });
    text.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
    const back = btn(T("Back", "Rudi"), "", async () => { state.chat = null; await show(); });
    app.replaceChildren(person(p, [back, blockButton(p)]), box, form);
    loadMessages();
  }

  /* ---------- screen ---------- */

  async function show(keepStatus) {
    if (!keepStatus && state.chat) say("");
    await act(null, reload);
    document.getElementById("frTitle").textContent = T("Friends", "Marafiki");
    if (state.chat) return;
    const body = el("div", "fr-list");
    if (!state.me) {
      body.append(el("p", "", T("Choose a username to start.", "Chagua jina la mtumiaji ili uanze.")));
      profileTab(body);
      app.replaceChildren(body);
      return;
    }
    if (state.found) body.append(found(state.found.p, state.found.code));
    const tabs = el("div", "fr-tabs");
    const count = kind => state.people.filter(p => p.kind === kind).length;
    const unread = state.people.reduce((n, p) => n + Number(p.unread), 0);
    [["friends", T("Friends", "Marafiki"), unread], ["requests", T("Requests", "Maombi"), count("incoming")],
     ["find", T("Find people", "Tafuta watu")], ["me", T("My profile", "Wasifu wangu")]].forEach(([key, label, badge]) => {
      const b = btn(label, "", () => { state.tab = key; say(""); show(); });
      b.setAttribute("aria-pressed", String(state.tab === key));
      if (badge) b.append(el("span", "fr-badge", String(badge)));
      tabs.append(b);
    });
    ({ friends: friendsTab, requests: requestsTab, find: findTab, me: profileTab })[state.tab](body);
    app.replaceChildren(tabs, body);
  }

  async function openShared() {
    const params = new URLSearchParams(location.search);
    let code = params.get("add"), name = params.get("u");
    try {
      if (!code && !name) ({ code, name } = JSON.parse(sessionStorage.getItem("mb_friend_link") || "{}"));
      sessionStorage.removeItem("mb_friend_link");
    } catch (e) {}
    if ((!code && !name) || !state.me) {
      if (code || name) sessionStorage.setItem("mb_friend_link", JSON.stringify({ code, name }));
      return;
    }
    const rows = await call("social_lookup", { p_code: code || null, p_username: name || null });
    history.replaceState({}, "", "friends.html");
    if (rows && rows[0] && rows[0].user_id !== state.uid) state.found = { p: rows[0], code };
    else if (!rows || !rows[0]) say(T("That profile link does not work.", "Kiungo hicho cha wasifu hakifanyi kazi."), true);
  }

  async function start() {
    if (!db) { app.textContent = T("Could not load. Refresh the page.", "Imeshindikana kupakia. Onyesha upya ukurasa."); return; }
    const { data } = await db.auth.getSession();
    state.uid = data && data.session ? data.session.user.id : null;
    if (!state.uid) {
      const a = el("a", "fr-btn primary", T("Sign in", "Ingia"));
      a.href = "login.html";
      app.replaceChildren(el("p", "", T("Sign in to add friends and chat. If you opened a friend's link, open it again after signing in.",
        "Ingia ili uongeze marafiki na kuongea. Kama ulifungua kiungo cha rafiki, kifungue tena baada ya kuingia.")), a);
      return;
    }
    try {
      state.me = await call("social_me");
      await reload();
      await openShared();
    } catch (error) {
      console.error(error);
      app.textContent = T("Friends could not load. Check your internet, or make sure friends.sql has been run.",
        "Marafiki hawakupakia. Angalia intaneti, au hakikisha friends.sql imeendeshwa.");
      return;
    }
    await show();

    // Messages arrive live; the timer is a backup if the live connection drops.
    let timer;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(async () => {
        if (state.chat) await loadMessages();
        else if (state.tab === "friends" || state.tab === "requests") await show(true);
      }, 300);
    };
    db.channel("dm-" + state.uid)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "dm_messages", filter: "recipient=eq." + state.uid }, changed)
      .subscribe();
    setInterval(() => { if (!document.hidden && state.me) changed(); }, 15000);
  }

  start();
})();
