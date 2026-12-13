"use strict";
/* Account page: edit your photo, @username and bio. */
(() => {
  const $ = id => document.getElementById(id);
  const db = window.mavunoDb;
  const form = $("prForm"); if (!form || !db) return;
  const say = (t, c) => { const m = $("prMsg"); m.textContent = t || ""; m.className = "msg " + (c || ""); };
  let uid = null, cur = {}, pendingAvatar = null;

  function paintAvatar(p) { const box = $("prAvatar"); box.replaceChildren(window.MBProfile ? window.MBProfile.avatar(p, "big") : document.createTextNode("")); }

  function squareJpeg(file) {
    return new Promise((resolve, reject) => {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { reject(new Error("Please choose a JPG, PNG or WebP photo.")); return; }
      if (file.size > 8 * 1024 * 1024) { reject(new Error("That photo is too large. Please choose one under 8 MB.")); return; }
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        const s = Math.min(img.width, img.height), c = document.createElement("canvas"); c.width = c.height = 320;
        c.getContext("2d").drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 320, 320);
        URL.revokeObjectURL(url);
        c.toBlob(b => b ? resolve(b) : reject(new Error("Could not read that photo.")), "image/jpeg", 0.85);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read that photo.")); };
      img.src = url;
    });
  }

  async function start() {
    const s = await db.auth.getSession(); const user = s && s.data && s.data.session && s.data.session.user;
    if (!user) return; uid = user.id;
    const r = await db.rpc("get_my_profile");
    cur = (r && r.data) || {};
    $("prUser").value = cur.username || ""; $("prBio").value = cur.bio || "";
    paintAvatar(cur);
    if (r && r.error) say("Profiles are not switched on yet. Please try again later.", "err");
    if (location.hash === "#profile") $("profile").scrollIntoView();
  }

  $("prPick").addEventListener("click", () => $("prFile").click());
  $("prFile").addEventListener("change", async () => {
    const f = $("prFile").files[0]; if (!f) return;
    say("Preparing photo...");
    try {
      const blob = await squareJpeg(f); pendingAvatar = blob;
      const box = $("prAvatar"); box.replaceChildren(); const i = document.createElement("img"); i.src = URL.createObjectURL(blob); i.alt = "";
      const a = window.MBProfile.avatar({ display_name: cur.display_name }, "big"); a.textContent = ""; a.appendChild(i); box.appendChild(a);
      say("Photo ready. Press Save profile.", "ok");
    } catch (e) { say(e.message, "err"); }
  });
  $("prRemove").addEventListener("click", () => { pendingAvatar = "remove"; paintAvatar({ display_name: cur.display_name }); say("Photo will be removed when you save.", ""); });

  form.addEventListener("submit", async e => {
    e.preventDefault(); if (!uid) { say("Please sign in again.", "err"); return; }
    const username = $("prUser").value.trim().replace(/^@/, "").toLowerCase();
    if (username && !/^[a-z0-9_][a-z0-9_.]{1,18}[a-z0-9_]$/.test(username)) { say("Username must be 3 to 20 letters, numbers, _ or . and cannot start or end with a dot.", "err"); return; }
    $("prSave").disabled = true; say("Saving...");
    try {
      let avatarUrl = null;
      if (pendingAvatar === "remove") avatarUrl = "";
      else if (pendingAvatar) {
        const path = uid + "/avatar-" + Date.now() + ".jpg";
        const up = await db.storage.from("avatars").upload(path, pendingAvatar, { contentType: "image/jpeg", cacheControl: "31536000" });
        if (up.error) throw new Error("Photo upload failed: " + up.error.message);
        avatarUrl = db.storage.from("avatars").getPublicUrl(path).data.publicUrl;
      }
      const res = await db.rpc("set_my_profile", { p_username: username && username !== cur.username ? username : null, p_bio: $("prBio").value, p_avatar_url: avatarUrl });
      if (res.error) throw new Error(res.error.message);
      if (!res.data || !res.data.ok) {
        const m = { username_unavailable: "That username is taken or not allowed. Please try another one.", bad_avatar: "That photo could not be used.", bio_too_long: "Your bio is too long (150 characters at most).", not_signed_in: "Please sign in again." };
        throw new Error(m[res.data && res.data.error] || "Could not save.");
      }
      pendingAvatar = null;
      if (window.MBProfile) await window.MBProfile.reload();
      const r2 = await db.rpc("get_my_profile"); cur = (r2 && r2.data) || cur; paintAvatar(cur);
      say("Profile saved.", "ok");
    } catch (err) { say(err.message || "Could not save.", "err"); }
    $("prSave").disabled = false;
  });

  start();
})();
