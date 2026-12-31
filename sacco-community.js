/* sacco-community.js — the Community tab: posts and chat inside a SACCO, with each person's rank.
   The database (sacco-community.sql) enforces who may do what; this file only shows it. */
(() => {
  "use strict";

  const RANK = { chair: "Chairperson", treasurer: "Treasurer", secretary: "Secretary", member: "Member" };
  const drafts = {};
  let channel = null;
  let channelGroup = null;
  let current = null;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  }
  function button(label, cls, onClick) {
    const b = el("button", "sc-btn " + cls, label);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }
  const when = v => new Date(v).toLocaleString("en-KE", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

  function render(body, ctx) {
    const box = el("div", "sc-community");
    body.append(box);
    current = { box, ctx };
    listen(ctx);
    load();
  }

  function listen(ctx) {
    if (channelGroup === ctx.gid) return;
    if (channel) ctx.db.removeChannel(channel);
    channelGroup = ctx.gid;
    let timer = null;
    const changed = () => {
      clearTimeout(timer);
      timer = setTimeout(() => { if (current && current.box.isConnected && current.ctx.gid === channelGroup) load(); }, 400);
    };
    channel = ctx.db.channel("sacco-community-" + ctx.gid);
    ["sacco_posts", "sacco_comments"].forEach(table =>
      channel.on("postgres_changes", { event: "*", schema: "public", table, filter: "group_id=eq." + ctx.gid }, changed));
    channel.subscribe();
  }

  async function load() {
    const { box, ctx } = current;
    if (!box.childElementCount) box.append(el("p", "sc-muted", "Loading community..."));
    const q = table => ctx.db.from(table).select("*").eq("group_id", ctx.gid);
    const results = await Promise.all([
      q("sacco_community_perms"),
      q("sacco_posts").order("created_at", { ascending: false }).limit(50),
      q("sacco_comments").order("created_at", { ascending: false }).limit(500)
    ]);
    if (current.box !== box) return;
    const failed = results.find(r => r.error);
    if (failed) {
      console.error(failed.error);
      box.replaceChildren(el("div", "sc-empty", "The community could not load. Check your internet, or make sure sacco-community.sql has been run."));
      return;
    }
    const [perms, posts, comments] = results.map(r => r.data || []);
    draw(box, ctx, new Map(perms.map(p => [p.user_id, p])), posts, comments.reverse());
  }

  function draw(box, ctx, perms, posts, comments) {
    const members = new Map(ctx.members.filter(m => m.status === "active").map(m => [m.user_id, m]));
    const mine = perms.get(ctx.userId) || {};
    const chair = ctx.role === "chair";
    const admin = chair || !!mine.is_admin;
    const canPost = admin || !!mine.can_post;
    const canChat = admin || !!mine.can_chat;
    const permsOpen = !!box.querySelector("details[open]");

    function who(userId, time) {
      const member = members.get(userId);
      const row = el("div", "sc-who");
      const name = member ? member.name : ctx.nameOf(userId);
      row.append(el("span", "sc-face", (name || "M").trim().charAt(0).toUpperCase()), el("strong", "", name));
      row.append(el("span", "sc-rank " + (member ? member.role : "gone"), member ? RANK[member.role] : "Left the group"));
      if (member && member.role !== "chair" && (perms.get(userId) || {}).is_admin) row.append(el("span", "sc-rank admin", "Admin"));
      row.append(el("small", "sc-muted", when(time)));
      return row;
    }

    function deleteButton(table, item, what) {
      return button("Delete", "small danger", async event => {
        if (!confirm("Delete this " + what + "?")) return;
        const b = event.currentTarget;
        const outcome = await ctx.run(b, async () => {
          const { error } = await ctx.db.from(table).delete().eq("id", item.id);
          if (error) throw error;
        });
        if (outcome.ok) load();
      });
    }

    function composer(key, placeholder, label, max, table, extra) {
      const form = el("form", "sc-compose");
      const text = el("textarea");
      text.required = true;
      text.maxLength = max;
      text.rows = key === "post" ? 3 : 1;
      text.placeholder = placeholder;
      text.setAttribute("aria-label", placeholder);
      text.dataset.key = ctx.gid + key;
      text.value = drafts[ctx.gid + key] || "";
      text.addEventListener("input", () => { drafts[text.dataset.key] = text.value; });
      const send = button(label, "primary");
      send.type = "submit";
      form.append(text, send);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const value = text.value.trim();
        if (!value) return;
        const outcome = await ctx.run(send, async () => {
          const { error } = await ctx.db.from(table).insert({ group_id: ctx.gid, author_id: ctx.userId, body: value, ...extra });
          if (error) throw error;
        });
        if (outcome.ok) { delete drafts[text.dataset.key]; text.value = ""; load(); }
      });
      return form;
    }

    function permissionPanel() {
      const panel = el("details", "sc-panel sc-perms");
      panel.open = permsOpen;
      panel.append(el("summary", "", "Who can post and chat"));
      members.forEach(m => {
        if (m.role === "chair") return;
        const p = perms.get(m.user_id) || {};
        const row = el("div", "sc-perm");
        const name = el("div");
        name.append(el("strong", "", m.name), el("span", "sc-rank " + m.role, RANK[m.role]));
        const locked = !chair && p.is_admin;
        const checks = {};
        const boxes = el("div", "sc-checks");
        [["can_post", "Can post"], ["can_chat", "Can chat"], ["is_admin", "Admin"]].forEach(([key, label]) => {
          const wrap = el("label");
          const c = el("input");
          c.type = "checkbox";
          c.checked = !!p[key];
          c.disabled = locked || (key === "is_admin" && !chair);
          checks[key] = c;
          c.addEventListener("change", async () => {
            const outcome = await ctx.run(c, async () => {
              const { error } = await ctx.db.rpc("sacco_set_perm", {
                gid: ctx.gid, target: m.user_id,
                p_post: checks.can_post.checked, p_chat: checks.can_chat.checked, p_admin: checks.is_admin.checked
              });
              if (error) throw error;
            }, "Permissions saved.");
            if (outcome.ok) load(); else c.checked = !c.checked;
          });
          wrap.append(c, document.createTextNode(label));
          boxes.append(wrap);
        });
        row.append(name, boxes);
        panel.append(row);
      });
      if (members.size < 2) panel.append(el("p", "sc-muted", "No other members yet."));
      else panel.append(el("p", "sc-small sc-muted", "Admins can post, chat, delete messages and give members permission to post or chat. Only the chairperson chooses admins."));
      return panel;
    }

    // Keep the cursor in place when a live update redraws the list.
    const active = box.contains(document.activeElement) ? document.activeElement : null;
    const focusKey = active && active.dataset.key;
    const caret = focusKey ? active.selectionStart : 0;

    const parts = [];
    if (admin) parts.push(permissionPanel());
    if (canPost) parts.push(composer("post", "Share something with the group...", "Post", 1500, "sacco_posts"));
    else parts.push(el("p", "sc-muted sc-small", "Only people the chairperson allows can post here."));

    if (!posts.length) parts.push(el("div", "sc-empty", "No posts yet."));
    posts.forEach(post => {
      const card = el("article", "sc-post");
      card.append(who(post.author_id, post.created_at), el("p", "sc-text", post.body));
      if (admin || post.author_id === ctx.userId) card.append(deleteButton("sacco_posts", post, "post"));
      const thread = el("div", "sc-thread");
      comments.filter(c => c.post_id === post.id).forEach(c => {
        const item = el("div", "sc-comment");
        item.append(who(c.author_id, c.created_at), el("p", "sc-text", c.body));
        if (admin || c.author_id === ctx.userId) item.append(deleteButton("sacco_comments", c, "message"));
        thread.append(item);
      });
      if (canChat) thread.append(composer(post.id, "Write a message...", "Send", 600, "sacco_comments", { post_id: post.id }));
      else thread.append(el("p", "sc-muted sc-small", "You can read. Ask the chairperson for permission to chat."));
      card.append(thread);
      parts.push(card);
    });
    box.replaceChildren(...parts);

    if (focusKey) {
      const again = box.querySelector('[data-key="' + focusKey + '"]');
      if (again) { again.focus(); again.setSelectionRange(caret, caret); }
    }
  }

  window.SaccoCommunity = { render };
})();
