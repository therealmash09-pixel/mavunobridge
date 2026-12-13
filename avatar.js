"use strict";
/* Shows your profile photo (or first letter) and @username in the header, and finishes a username chosen at sign-up.
   Also gives other scripts window.MBProfile. Only the public card (name, @username, photo, bio) is ever read for other people. */
(() => {
  const KEY = "mavunobridge_profile_v1";
  const $$ = s => [].slice.call(document.querySelectorAll(s));
  let mine = null;
  try { mine = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mine = null; }

  function css() {
    if (document.getElementById("mbAvCss")) return;
    const s = document.createElement("style"); s.id = "mbAvCss";
    s.textContent = ".mb-av{display:inline-grid;place-items:center;width:30px;height:30px;border-radius:50%;background:#3f7a4a;color:#fff;font-weight:800;font-size:.8rem;overflow:hidden;vertical-align:middle;margin-right:8px;flex:0 0 auto;text-decoration:none}" +
      ".mb-av img{width:100%;height:100%;object-fit:cover;display:block}.mb-av.big{width:96px;height:96px;font-size:2rem;margin:0}" +
      ".mb-handle{font-weight:600;opacity:.75;margin-left:4px;font-size:.85em}";
    document.head.appendChild(s);
  }
  function avatar(p, size) {
    css();
    const a = document.createElement("span"); a.className = "mb-av" + (size === "big" ? " big" : "");
    const name = (p && (p.display_name || p.username)) || "?";
    if (p && p.avatar_url && /^https:\/\//.test(p.avatar_url)) {
      const i = document.createElement("img"); i.src = p.avatar_url; i.alt = ""; i.loading = "lazy";
      i.addEventListener("error", () => { i.remove(); a.textContent = name.trim().charAt(0).toUpperCase(); }, { once: true });
      a.appendChild(i);
    } else a.textContent = name.trim().charAt(0).toUpperCase();
    return a;
  }

  function paint() {
    if (!mine || !mine.id) return;
    $$("#userChip").forEach(chip => {
      const g = chip.querySelector("#userGreeting"); if (!g) return;
      chip.querySelectorAll(".mb-av, .mb-handle").forEach(n => n.remove());
      const a = avatar(mine); a.style.cursor = "pointer"; a.setAttribute("role", "link"); a.setAttribute("aria-label", "Your profile");
      a.addEventListener("click", () => { location.href = "account.html#profile"; });
      chip.prepend(a);
      if (mine.username) { const h = document.createElement("span"); h.className = "mb-handle"; h.textContent = "@" + mine.username; g.after(h); }
    });
  }

  async function load() {
    const db = window.mavunoDb;
    if (!db || !db.auth) { if ((load.n = (load.n || 0) + 1) < 25) setTimeout(load, 400); return; }
    try {
      const { data } = await db.auth.getSession(); const user = data && data.session && data.session.user;
      if (!user) { try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ } mine = null; return; }
      // a username chosen on the sign-up form is saved the first time the person is signed in
      const wanted = user.user_metadata && user.user_metadata.username;
      let res = await db.rpc("get_my_profile");
      let p = res && res.data && res.data.id ? res.data : null;
      if (p && !p.username && wanted) {
        const r = await db.rpc("set_my_profile", { p_username: String(wanted), p_bio: null, p_avatar_url: null });
        if (r && r.data && r.data.ok) { res = await db.rpc("get_my_profile"); p = res.data; }
      }
      if (p && p.id) { mine = p; try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* ignore */ } paint(); document.dispatchEvent(new CustomEvent("mb-profile", { detail: p })); }
    } catch (e) { /* keep what we have */ }
  }

  async function publicProfiles(ids) {
    const db = window.mavunoDb; const out = {};
    ids = [...new Set((ids || []).filter(Boolean))].slice(0, 100);
    if (!db || !ids.length) return out;
    try { const { data } = await db.rpc("get_public_profiles", { p_ids: ids }); (data || []).forEach(p => { out[p.id] = p; }); } catch (e) { /* ignore */ }
    return out;
  }

  window.MBProfile = { avatar, publicProfiles, me: () => mine, reload: load };
  paint(); setTimeout(paint, 700); setTimeout(paint, 2000);
  window.addEventListener("storage", () => { try { mine = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* ignore */ } paint(); });
  load();
})();
