/* Mavuno chat storage: several chats per account, kept on this device only.
   Locked chats (title and messages) are encrypted with a key made from the person's PIN.
   The PIN and the key are never saved, so a forgotten PIN means those chats cannot be read again. */
(() => {
  "use strict";
  const PREFIX = "mavunobridge_assistant_chats_v2:", OLD = "mavunobridge_assistant_history_v1", PREFS = "mavunobridge_assistant_settings_v1";
  const MAX_CHATS = 40, MAX_MESSAGES = 60;
  const DEFAULTS = { saveHistory: true, enterSends: true, largeText: false, suggestions: true, autoLock: true };

  const get = (k, f) => { try { const s = localStorage.getItem(k); return s ? JSON.parse(s) : f; } catch { return f; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };

  let owner = "guest", key = null, opened = {}, queue = Promise.resolve();
  const read = () => get(PREFIX + owner, { chats: [], pin: null, tries: 0, until: 0 });
  const write = d => put(PREFIX + owner, d);
  // one change at a time, so a slow encryption never overwrites a newer save
  const serial = fn => (queue = queue.then(fn, fn));

  const b64 = a => btoa(Array.from(new Uint8Array(a), c => String.fromCharCode(c)).join(""));
  const raw = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function makeKey(pin, salt) {
    const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pin), "PBKDF2", false, ["deriveKey"]);
    return crypto.subtle.deriveKey({ name: "PBKDF2", salt: raw(salt), iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
  }
  async function seal(k, value) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, k, new TextEncoder().encode(JSON.stringify(value)));
    return { iv: b64(iv), data: b64(data) };
  }
  async function unseal(k, box) {
    const data = await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(box.iv) }, k, raw(box.data));
    return JSON.parse(new TextDecoder().decode(data));
  }

  const clean = list => list.filter(m => !m.kind && !m.retry).slice(-MAX_MESSAGES)
    .map(m => ({ role: m.role, text: m.text, ui: m.ui && { ...m.ui, order: undefined } }));
  const titleFrom = list => {
    const first = list.find(m => m.role === "user" && m.text);
    return first ? first.text.replace(/\s+/g, " ").slice(0, 42) : "New chat";
  };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  function lockNow() { key = null; opened = {}; }

  function setOwner(id) {
    const next = id || "guest";
    if (next !== owner) lockNow();
    owner = next;
    // bring the old single conversation across once
    const old = get(OLD, null);
    if (old && old.length) {
      const d = read();
      d.chats.unshift({ id: newId(), title: titleFrom(old), updated: Date.now(), messages: clean(old) });
      write(d);
    }
    try { localStorage.removeItem(OLD); } catch { /* ignore */ }
  }

  function list(query) {
    const q = String(query || "").trim().toLowerCase();
    return read().chats.map(c => {
      const o = c.locked ? opened[c.id] : c;
      return { id: c.id, locked: !!c.locked, pinned: !!c.pinned, updated: c.updated, readable: !!o,
        title: o ? o.title : "Locked chat",
        text: o ? (o.title + " " + o.messages.map(m => m.text).join(" ")).toLowerCase() : "" };
    }).filter(c => !q || c.text.includes(q))
      .sort((a, b) => (b.pinned - a.pinned) || (b.updated - a.updated));
  }

  function messagesOf(id) {
    const c = read().chats.find(x => x.id === id);
    if (!c) return null;
    const o = c.locked ? opened[c.id] : c;
    return o ? o.messages.map(m => ({ ...m })) : null;
  }

  // Saves one chat. A locked chat is only written while it is unlocked.
  function saveChat(id, messages) {
    const kept = clean(messages), who = owner, k = key, held = opened[id];
    return serial(async () => {
      if (who !== owner || !kept.length) return;
      let c = read().chats.find(x => x.id === id);
      if (!c && !prefs().saveHistory) return;
      if (c && c.locked) {
        if (!k || !held) return;
        const next = { title: (opened[id] || held).title, messages: kept };
        const box = await seal(k, next);
        const d = read(), target = d.chats.find(x => x.id === id);
        if (!target) return;
        target.box = box; target.updated = Date.now(); write(d);
        if (key === k) opened[id] = next;   // not if it was locked again while saving
        return;
      }
      if (!prefs().saveHistory) return;
      const d = read();
      c = d.chats.find(x => x.id === id);
      if (!c) { c = { id, title: "", updated: 0 }; d.chats.unshift(c); }
      if (!c.named) c.title = titleFrom(kept);
      c.messages = kept; c.updated = Date.now();
      // over the limit: drop the oldest chats that are neither pinned nor locked
      while (d.chats.length > MAX_CHATS) {
        const spare = d.chats.filter(x => !x.pinned && !x.locked && x.id !== id).sort((a, b) => a.updated - b.updated)[0];
        if (!spare) break;
        d.chats.splice(d.chats.indexOf(spare), 1);
      }
      write(d);
    });
  }

  function change(id, fn) {
    return serial(async () => {
      const d = read(), c = d.chats.find(x => x.id === id);
      if (!c) return;
      await fn(c, d); write(d);
    });
  }
  const rename = (id, title) => change(id, async c => {
    const t = String(title).trim().slice(0, 60); if (!t) return;
    if (c.locked) { if (!key || !opened[id]) return; opened[id].title = t; c.box = await seal(key, opened[id]); }
    else { c.title = t; c.named = true; }
  });
  const pin = id => change(id, c => { c.pinned = !c.pinned; });
  const remove = id => change(id, (c, d) => { d.chats.splice(d.chats.indexOf(c), 1); delete opened[id]; });

  const hasPin = () => !!read().pin;
  const unlocked = () => !!key;

  async function createPin(value) {
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const k = await makeKey(value, salt);
    const check = await seal(k, "mavuno");
    const d = read(); d.pin = { salt, check }; d.tries = 0; d.until = 0; write(d);
    key = k;
  }

  async function unlock(value) {
    const d = read();
    if (!d.pin) return { ok: false, why: "No PIN has been set yet." };
    if (d.until > Date.now()) return { ok: false, why: "Too many wrong tries. Wait " + Math.ceil((d.until - Date.now()) / 1000) + " seconds." };
    try {
      const k = await makeKey(value, d.pin.salt);
      await unseal(k, d.pin.check);
      key = k; opened = {};
      for (const c of d.chats.filter(x => x.locked)) {
        try { opened[c.id] = await unseal(k, c.box); } catch { /* damaged: stays locked */ }
      }
      d.tries = 0; write(d);
      return { ok: true };
    } catch {
      d.tries = (d.tries || 0) + 1;
      if (d.tries >= 5) { d.until = Date.now() + 30000; d.tries = 0; }
      write(d);
      return { ok: false, why: "That PIN is not correct." };
    }
  }

  const lock = id => change(id, async c => {
    if (!key || c.locked) return;
    const o = { title: c.title, messages: c.messages || [] };
    c.box = await seal(key, o); c.locked = true; opened[id] = o;
    delete c.title; delete c.messages; delete c.named;
  });
  const removeLock = id => change(id, c => {
    if (!c.locked || !opened[id]) return;
    c.title = opened[id].title; c.messages = opened[id].messages; c.named = true; c.locked = false;
    delete c.box; delete opened[id];
  });

  async function changePin(value) {
    if (!key) return false;
    const copies = { ...opened };
    await createPin(value);
    await serial(async () => {
      const d = read();
      for (const c of d.chats) if (c.locked && copies[c.id]) c.box = await seal(key, copies[c.id]);
      write(d);
    });
    opened = copies;
    return true;
  }

  // forgotten PIN: the locked chats cannot be recovered, so they are deleted with it
  const forgetPin = () => serial(async () => { const d = read(); d.chats = d.chats.filter(c => !c.locked); d.pin = null; d.tries = 0; d.until = 0; write(d); lockNow(); });
  const clearAll = () => serial(async () => { write({ chats: [], pin: null, tries: 0, until: 0 }); lockNow(); });

  function prefs() { return { ...DEFAULTS, ...get(PREFS, {}) }; }
  function setPref(name, value) { put(PREFS, { ...prefs(), [name]: value }); }

  window.MBChats = { setOwner, newId, list, messagesOf, saveChat, rename, pin, remove, hasPin, unlocked, createPin, unlock, lockNow, lock, removeLock, changePin, forgetPin, clearAll, prefs, setPref,
    isLocked: id => !!read().chats.find(c => c.id === id && c.locked), exists: id => read().chats.some(c => c.id === id) };
})();
