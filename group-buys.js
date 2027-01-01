"use strict";
/* Group buys (Mavuno Pool): private and public groups, invitations by @username, link or QR code, group chat. All data goes through database functions that check membership. */
(() => {
  const db = () => window.mavunoDb;
  const $ = id => document.getElementById(id);
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const say = (id, t, bad) => { const m = $(id); if (m) { m.textContent = t || ""; m.style.color = bad ? "#b3261e" : ""; } };
  const fail = e => (e && e.message ? e.message : "Something went wrong. Please try again.");
  let me = null, current = null, lastId = 0, timer = null;

  const st = document.createElement("style");
  st.textContent = ".gb-row{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:12px 0;border-bottom:1px solid rgba(120,150,125,.3)}.gb-row:last-child{border:0}.gb-row b{display:block}.gb-row small{opacity:.75}.gb-row button{min-height:44px;padding:0 14px}" +
    ".gb-members{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}.gb-chip{padding:4px 10px;border-radius:999px;border:1px solid rgba(120,150,125,.45);font-size:.82rem}.gb-chip.inv{opacity:.6}" +
    ".gb-chat{height:320px;overflow-y:auto;border:1px solid rgba(120,150,125,.35);border-radius:14px;padding:10px;margin:12px 0;background:rgba(120,150,125,.06)}.gb-msg{max-width:85%;margin:0 0 8px;padding:8px 12px;border-radius:14px;background:rgba(120,150,125,.18);overflow-wrap:anywhere}.gb-msg.me{margin-left:auto;background:#2f6b3c;color:#fff}.gb-msg small{display:block;font-size:.72rem;opacity:.8;margin-bottom:2px}" +
    ".ex-form label.gb-check,.gb-check{display:flex;flex-direction:row;align-items:center;gap:10px;min-height:44px}.gb-check input[type=checkbox]{width:22px;height:22px;min-height:0;margin:0;flex:none}.gb-share .ex-actions{flex-wrap:wrap}.gb-qr{width:min(260px,100%);margin:12px auto;background:#fff;border-radius:12px;overflow:hidden}.gb-qr svg{display:block;width:100%;height:auto}.gb-link{font-size:.82rem;overflow-wrap:anywhere;text-align:center;user-select:all}.gb-chip button{border:0;background:none;color:inherit;font:inherit;cursor:pointer;min-width:32px;min-height:32px}" +
    ".gb-send{display:flex;gap:8px}.gb-send input{flex:1;min-width:0;min-height:48px;padding:0 12px;border-radius:12px;border:1px solid rgba(120,150,125,.5);background:transparent;color:inherit;font:inherit}.gb-send button{min-height:48px}";
  document.head.appendChild(st);

  async function loadList() {
    const r = await db().rpc("my_pools");
    const list = $("gbList"), inv = $("gbInviteList"); list.textContent = ""; inv.textContent = "";
    if (r.error) { list.append(el("p", "ex-sub", "Could not load your groups.")); return; }
    const rows = r.data || [], invited = rows.filter(x => x.my_state === "invited"), joined = rows.filter(x => x.my_state === "joined");
    $("gbInvites").hidden = !invited.length;
    invited.forEach(x => {
      const row = el("div", "gb-row"), t = el("div"); t.append(el("b", "", x.product), el("small", "", "Invited by " + x.owner_name + (x.area ? " · " + x.area : "")));
      const acts = el("div"); const yes = el("button", "primary-btn", "Join"), no = el("button", "outline-btn", "Decline"); yes.type = no.type = "button"; no.style.marginLeft = "6px";
      yes.addEventListener("click", async () => { const q = await db().rpc("respond_pool_invite", { p_pool: x.pool_id, p_accept: true }); if (q.error) return window.alert(fail(q.error)); await loadList(); open(x.pool_id); });
      no.addEventListener("click", async () => { await db().rpc("respond_pool_invite", { p_pool: x.pool_id, p_accept: false }); loadList(); });
      acts.append(yes, no); row.append(t, acts); inv.append(row);
    });
    if (!joined.length) list.append(el("p", "ex-sub", "You are not in any group yet. Start one above."));
    joined.forEach(x => {
      const row = el("div", "gb-row"), t = el("div");
      t.append(el("b", "", x.product), el("small", "", [x.quantity, x.area, x.joined_count + " member" + (x.joined_count == 1 ? "" : "s"), x.status === "closed" ? "Closed" : ""].filter(Boolean).join(" · ")));
      const b = el("button", "outline-btn", "Open"); b.type = "button"; b.addEventListener("click", () => open(x.pool_id));
      row.append(t, b); list.append(row);
    });
    return rows;
  }

  const results = { joined: "You joined the group.", full: "This group is full (20 people).", closed: "This group is closed.", removed: "The owner removed you from this group.", not_found: "This invite link no longer works." };
  const about = x => [x.quantity, x.area, x.target_date ? "Target " + x.target_date : "", "By " + x.owner_name, x.joined_count + " member" + (x.joined_count == 1 ? "" : "s")].filter(Boolean).join(" · ");

  async function loadOpen() {
    const r = await db().rpc("public_pools");
    $("gbOpen").hidden = !!r.error; if (r.error) return;
    const list = $("gbOpenList"); list.textContent = "";
    if (!(r.data || []).length) list.append(el("p", "ex-sub", "No public group buys to join right now."));
    (r.data || []).forEach(x => {
      const row = el("div", "gb-row"), t = el("div"); t.append(el("b", "", x.product), el("small", "", about(x)));
      const b = el("button", "primary-btn", "Join"); b.type = "button";
      b.addEventListener("click", async () => {
        b.disabled = true;
        const q = await db().rpc("join_public_pool", { p_pool: x.pool_id });
        if (q.error) { b.disabled = false; return say("gbOpenMsg", fail(q.error), true); }
        const ok = q.data === "joined" || q.data === "already";
        say("gbOpenMsg", results[q.data] || "", !ok);
        await loadList(); await loadOpen(); if (ok) open(x.pool_id);
      });
      row.append(t, b); list.append(row);
    });
  }

  async function showJoin(code) {
    const r = await db().rpc("pool_preview", { p_code: code });
    const body = $("gbJoinBody"); body.textContent = ""; $("gbJoin").hidden = false;
    if (r.error) return say("gbJoinMsg", fail(r.error), true);
    if (!r.data) { forget(); return say("gbJoinMsg", results.not_found, true); }
    const x = r.data, b = el("button", "primary-btn", "Join group"); b.type = "button";
    body.append(el("b", "", x.product), el("p", "ex-sub", about(x)), b);
    b.addEventListener("click", async () => {
      b.disabled = true;
      const q = await db().rpc("join_pool_by_code", { p_code: code });
      if (q.error) { b.disabled = false; return say("gbJoinMsg", fail(q.error), true); }
      forget();
      if (q.data.result === "joined" || q.data.result === "already") {
        $("gbJoin").hidden = true; await loadList(); await loadOpen(); open(q.data.pool_id);
      } else say("gbJoinMsg", results[q.data.result] || "Could not join.", true);
    });
    $("gbJoin").scrollIntoView({ behavior: "smooth" });
  }

  // Remembers an invite while someone signs in or creates an account.
  const KEY = "mb_pending_join";
  const remember = code => { try { localStorage.setItem(KEY, JSON.stringify({ code, at: Date.now() })); } catch (e) {} };
  const forget = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
  const pending = () => { try { const p = JSON.parse(localStorage.getItem(KEY)); return p && Date.now() - p.at < 864e5 ? p.code : null; } catch (e) { return null; } };

  async function loadShare() {
    const poolId = current.pool_id;
    const r = await db().rpc("pool_share_get", { p_pool: poolId });
    if (!current || current.pool_id !== poolId) return;
    if (r.error || !r.data) { $("gbShare").hidden = true; return; }
    const link = new URL("group-buys.html?join=" + r.data.code, location.href).href;
    const text = "Join my group buy on MavunoBridge: " + current.product;
    $("gbShare").hidden = false; $("gbShareOn").checked = !!r.data.public;
    $("gbLink").textContent = link; $("gbLink").dataset.text = text;
    $("gbWhats").href = "https://wa.me/?text=" + encodeURIComponent(text + " " + link);
    const q = window.qrcode(0, "M"); q.addData(link); q.make();
    $("gbQr").innerHTML = q.createSvgTag({ cellSize: 4, margin: 16, scalable: true });
  }

  function paintMsgs(rows, reset) {
    const box = $("gbChat"); if (reset) box.textContent = "";
    const stick = box.scrollTop + box.clientHeight >= box.scrollHeight - 40;
    rows.forEach(m => {
      lastId = Math.max(lastId, Number(m.id));
      const d = el("div", "gb-msg" + (m.sender_id === me ? " me" : ""));
      d.append(el("small", "", m.sender_id === me ? "You" : m.sender_name), el("span", "", m.body)); box.append(d);
    });
    if (reset || stick) box.scrollTop = box.scrollHeight;
  }
  async function poll(reset) {
    if (!current) return;
    const r = await db().rpc("pool_messages_list", { p_pool: current.pool_id, p_after: reset ? 0 : lastId });
    if (!r.error && r.data) paintMsgs(r.data, reset);
  }

  async function open(poolId) {
    const all = await db().rpc("my_pools");
    const p = (all.data || []).find(x => x.pool_id === poolId && x.my_state === "joined");
    if (!p) return;
    current = p; lastId = 0; clearInterval(timer);
    $("gbRoom").hidden = false; $("gbTitle").textContent = p.product;
    $("gbMeta").textContent = [p.quantity, p.area, p.target_date ? "Target " + p.target_date : "", p.status === "closed" ? "This group is closed" : ""].filter(Boolean).join(" · ");
    const mem = await db().rpc("pool_members_list", { p_pool: poolId }); const box = $("gbMembers"); box.textContent = "";
    const owner = p.my_role === "owner", closed = p.status === "closed";
    (mem.data || []).forEach(m => {
      const chip = el("span", "gb-chip" + (m.state === "invited" ? " inv" : ""), m.display_name + (m.username ? " @" + m.username : "") + (m.role === "owner" ? " (owner)" : "") + (m.state === "invited" ? " (invited)" : ""));
      if (owner && !closed && m.role !== "owner") {
        const x = el("button", "", "✕"); x.type = "button"; x.setAttribute("aria-label", "Remove " + m.display_name);
        x.addEventListener("click", async () => {
          if (!window.confirm("Remove " + m.display_name + " from this group?")) return;
          const q = await db().rpc("remove_pool_member", { p_pool: poolId, p_user: m.user_id });
          if (q.error) return window.alert(fail(q.error));
          await loadList(); open(poolId);
        });
        chip.append(x);
      }
      box.append(chip);
    });
    $("gbQrBox").hidden = true; say("gbShareMsg", "");
    if (owner && !closed) loadShare(); else $("gbShare").hidden = true;
    $("gbInviteForm").hidden = !(owner && !closed); $("gbSend").hidden = closed;
    $("gbLeave").textContent = owner ? "Close this group" : "Leave this group";
    await poll(true); timer = setInterval(() => { if (!document.hidden) poll(false); }, 6000);
    $("gbRoom").scrollIntoView({ behavior: "smooth" });
    history.replaceState(null, "", "?pool=" + encodeURIComponent(poolId));
  }

  async function init() {
    if (!db()) return;
    const s = await db().auth.getSession(); const u = s && s.data && s.data.session && s.data.session.user;
    const code = new URLSearchParams(location.search).get("join");
    if (code) remember(code);
    if (!u) { $("gbOut").hidden = false; return; }
    me = u.id; $("gbIn").hidden = false;
    await loadList();
    loadOpen();
    const want = new URLSearchParams(location.search).get("pool"), invite = code || pending();
    if (invite) showJoin(invite); else if (want) open(want);

    $("gbShowQr").addEventListener("click", () => { $("gbQrBox").hidden = !$("gbQrBox").hidden; });
    $("gbShareOn").addEventListener("change", async () => {
      if (!current) return;
      const on = $("gbShareOn").checked;
      const r = await db().rpc("pool_share_public", { p_pool: current.pool_id, p_public: on });
      if (r.error) { $("gbShareOn").checked = !on; return say("gbShareMsg", fail(r.error), true); }
      say("gbShareMsg", on ? "This group is now public." : "This group is now private.");
    });
    $("gbShareLink").addEventListener("click", async () => {
      const url = $("gbLink").textContent;
      try {
        if (navigator.share) await navigator.share({ title: "MavunoBridge group buy", text: $("gbLink").dataset.text, url });
        else { await navigator.clipboard.writeText(url); say("gbShareMsg", "Link copied."); }
      } catch (e) { if (e.name !== "AbortError") say("gbShareMsg", "Press and hold the link to copy it."); }
    });
    $("gbReset").addEventListener("click", async () => {
      if (!current || !window.confirm("Make a new link? The old link and QR code will stop working.")) return;
      const r = await db().rpc("pool_share_reset", { p_pool: current.pool_id });
      if (r.error) return say("gbShareMsg", fail(r.error), true);
      await loadShare(); say("gbShareMsg", "New link ready.");
    });

    $("gbNew").addEventListener("submit", async e => {
      e.preventDefault(); say("gbNewMsg", "Creating...");
      const r = await db().rpc("create_pool", { p_product: $("gbProduct").value, p_quantity: $("gbQty").value, p_area: $("gbArea").value, p_target: $("gbDate").value || null });
      if (r.error) return say("gbNewMsg", fail(r.error), true);
      let msg = "Group created.", bad = false;
      if ($("gbPublic").checked) {
        const q = await db().rpc("pool_share_public", { p_pool: r.data, p_public: true });
        if (q.error) { msg = "Group created, but it could not be made public."; bad = true; }
      }
      $("gbNew").reset(); say("gbNewMsg", msg, bad); await loadList(); open(r.data);
    });
    $("gbInviteForm").addEventListener("submit", async e => {
      e.preventDefault(); if (!current) return;
      const name = $("gbInviteName").value.trim(); if (!name) return;
      const r = await db().rpc("invite_to_pool", { p_pool: current.pool_id, p_username: name });
      if (r.error) return say("gbInviteMsg", fail(r.error), true);
      const msg = { invited: "Invitation sent.", not_found: "No one has that username.", self: "That is your own username.", full: "This group is full (20 people).", already: "They are already invited or in the group." }[r.data] || "Done.";
      say("gbInviteMsg", msg, r.data !== "invited"); if (r.data === "invited") { $("gbInviteName").value = ""; open(current.pool_id); }
    });
    $("gbSend").addEventListener("submit", async e => {
      e.preventDefault(); if (!current) return;
      const text = $("gbText").value.trim(); if (!text) return;
      if (window.MBGuard && window.MBGuard.outgoing(text)) return say("gbSendMsg", "Please do not share passwords, PINs, OTP codes or card numbers.", true);
      const r = await db().rpc("send_pool_message", { p_pool: current.pool_id, p_body: text });
      if (r.error) return say("gbSendMsg", fail(r.error), true);
      $("gbText").value = ""; say("gbSendMsg", ""); poll(false);
    });
    $("gbLeave").addEventListener("click", async () => {
      if (!current) return;
      if (!window.confirm(current.my_role === "owner" ? "Close this group for everyone?" : "Leave this group?")) return;
      const r = await db().rpc("leave_pool", { p_pool: current.pool_id }); if (r.error) return window.alert(fail(r.error));
      clearInterval(timer); current = null; $("gbRoom").hidden = true; history.replaceState(null, "", "group-buys.html"); loadList(); loadOpen();
    });
  }
  const t = setInterval(() => { if (window.mavunoDb) { clearInterval(t); init(); } }, 250); setTimeout(() => clearInterval(t), 10000);
})();
