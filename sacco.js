"use strict";

/* ==========================================================
   MAVUNOBRIDGE — SACCO HUB
   Real savings groups: roles, savings ledger, loans, repayments,
   notices. Money moves outside the app (cash / M-Pesa); officials
   record it here so everyone sees the same books.
   ========================================================== */

(() => {
  const db = window.mavunoDb;
  const app = document.getElementById("scApp");
  const statusEl = document.getElementById("scStatus");

  const COUNTIES = ["Baringo","Bomet","Bungoma","Busia","Elgeyo-Marakwet","Embu","Garissa","Homa Bay","Isiolo","Kajiado","Kakamega","Kericho","Kiambu","Kilifi","Kirinyaga","Kisii","Kisumu","Kitui","Kwale","Laikipia","Lamu","Machakos","Makueni","Mandera","Marsabit","Meru","Migori","Mombasa","Murang'a","Nairobi","Nakuru","Nandi","Narok","Nyamira","Nyandarua","Nyeri","Samburu","Siaya","Taita-Taveta","Tana River","Tharaka-Nithi","Trans Nzoia","Turkana","Uasin Gishu","Vihiga","Wajir","West Pokot"];
  const ROLE_LABEL = { chair: "Chairperson", treasurer: "Treasurer", secretary: "Secretary", member: "Member" };
  const TYPE_LABEL = { sacco: "SACCO (savings & loans)", farmer_group: "Farmer group" };
  const GROUP_COLUMNS = "id,name,description,group_type,county,visibility,monthly_contribution,loan_interest_pct,max_loan_multiple,created_by,created_at";

  const state = {
    userId: null,
    memberships: [],
    groups: [],
    gid: null,
    tab: "overview",
    d: null
  };

  /* ---------- small helpers ---------- */

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function btn(label, className, onClick) {
    const b = el("button", "sc-btn " + (className || ""), label);
    b.type = "button";
    if (onClick) b.addEventListener("click", onClick);
    return b;
  }

  function money(n) {
    const v = Number(n || 0);
    return "KSh " + v.toLocaleString("en-KE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  }

  function dateText(value) {
    if (!value) return "";
    const d = new Date(value.length === 10 ? value + "T00:00:00" : value);
    return d.toLocaleDateString("en-KE", { day: "numeric", month: "short", year: "numeric" });
  }

  function say(message, isError) {
    statusEl.textContent = message || "";
    statusEl.className = "sc-status" + (isError ? " error" : "");
    if (message && !isError) setTimeout(() => { if (statusEl.textContent === message) statusEl.textContent = ""; }, 4500);
  }

  function friendly(error) {
    const text = String((error && error.message) || error || "Something went wrong.");
    if (/permission denied/i.test(text)) return "You don't have permission to do that.";
    if (/row-level security/i.test(text)) return "You don't have permission to do that.";
    if (/Failed to fetch|NetworkError/i.test(text)) return "Connection problem. Check your internet and try again.";
    return text;
  }

  async function run(button, task, successMessage) {
    if (button) button.disabled = true;
    say("");
    try {
      const result = await task();
      if (successMessage) say(successMessage);
      return { ok: true, result };
    } catch (error) {
      console.error("SACCO error:", error);
      say(friendly(error), true);
      return { ok: false };
    } finally {
      if (button) button.disabled = false;
    }
  }

  async function rpc(name, args) {
    const { data, error } = await db.rpc(name, args || {});
    if (error) throw error;
    return data;
  }

  async function selectRows(query) {
    const { data, error } = await query;
    if (error) throw error;
    return data || [];
  }

  function field(labelText, input, hint, wide) {
    const label = el("label", wide ? "wide" : "");
    label.append(document.createTextNode(labelText), input);
    if (hint) label.append(el("small", "", hint));
    return label;
  }

  function input(type, name, extra) {
    const node = document.createElement("input");
    node.type = type;
    node.name = name;
    Object.assign(node, extra || {});
    return node;
  }

  function select(name, options, selected) {
    const node = document.createElement("select");
    node.name = name;
    options.forEach(([value, label]) => {
      const option = new Option(label, value);
      if (value === selected) option.selected = true;
      node.add(option);
    });
    return node;
  }

  const countyOptions = (blankLabel) => [["", blankLabel], ...COUNTIES.map(c => [c, c])];

  const myRole = () => (state.d && state.d.role) || null;
  const isChair = () => myRole() === "chair";
  const canMoney = () => ["chair", "treasurer"].includes(myRole());
  const isOfficial = () => ["chair", "treasurer", "secretary"].includes(myRole());
  const nameOf = id => (state.d && state.d.names[id]) || "Member";

  /* ---------- start ---------- */

  async function start() {
    if (!db) { app.replaceChildren(el("p", "sc-muted", "Could not load. Please refresh the page.")); return; }
    const { data } = await db.auth.getSession();
    state.userId = data && data.session ? data.session.user.id : null;

    window.addEventListener("popstate", route);
    await route();
  }

  function urlGroup() {
    return new URLSearchParams(location.search).get("group");
  }

  async function route() {
    const gid = urlGroup();
    if (gid) await openGroup(gid, state.tab);
    else await showHub();
  }

  function go(gid) {
    const url = gid ? "sacco.html?group=" + encodeURIComponent(gid) : "sacco.html";
    history.pushState({}, "", url);
    window.scrollTo({ top: 0 });
    route();
  }

  /* ==========================================================
     HUB
     ========================================================== */

  async function showHub() {
    state.gid = null;
    state.d = null;
    app.replaceChildren(el("p", "sc-muted", "Loading groups..."));
    try {
      state.groups = await selectRows(
        db.from("sacco_groups").select(GROUP_COLUMNS).order("created_at", { ascending: false }).limit(200));
      state.memberships = state.userId
        ? await selectRows(db.from("sacco_members").select("group_id,role,status").eq("user_id", state.userId))
        : [];
    } catch (error) {
      console.error(error);
      app.replaceChildren(el("p", "sc-status error", friendly(error)));
      return;
    }
    renderHub();
  }

  function renderHub(filters) {
    const f = filters || { text: "", county: "", type: "" };
    const mine = new Map(state.memberships.map(m => [m.group_id, m]));
    const root = el("div");

    const actions = el("div", "sc-row");
    const createPanel = el("div");
    const joinPanel = el("div");
    actions.append(
      btn("+ Start a group", "primary", () => {
        if (!state.userId) return needSignIn();
        joinPanel.replaceChildren();
        createPanel.replaceChildren(createForm());
        createPanel.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }),
      btn("I have an invite code", "", () => {
        if (!state.userId) return needSignIn();
        createPanel.replaceChildren();
        joinPanel.replaceChildren(joinForm());
      })
    );
    root.append(actions, createPanel, joinPanel);

    root.append(el("h2", "sc-section-title", "My groups"));
    if (!state.userId) {
      const box = el("div", "sc-empty");
      box.append(el("p", "", "Sign in to see your groups, start one or join one."));
      const link = el("a", "sc-btn primary", "Sign in");
      link.href = "login.html";
      box.append(link);
      root.append(box);
    } else {
      const myGroups = state.groups.filter(g => mine.has(g.id));
      if (!myGroups.length) {
        root.append(el("div", "sc-empty", "You're not in a group yet. Start one, or find one below."));
      } else {
        const grid = el("div", "sc-grid");
        myGroups.forEach(g => grid.append(groupCard(g, mine.get(g.id))));
        root.append(grid);
      }
    }

    root.append(el("h2", "sc-section-title", "Find a group to join"));
    const bar = el("div", "sc-inline");
    const text = input("search", "q", { placeholder: "Search by name...", value: f.text });
    const county = select("county", countyOptions("All counties"), f.county);
    const type = select("type", [["", "All types"], ["sacco", "SACCOs"], ["farmer_group", "Farmer groups"]], f.type);
    const list = el("div", "sc-grid");
    const redraw = () => {
      const value = text.value.trim().toLowerCase();
      list.replaceChildren();
      const found = state.groups.filter(g =>
        g.visibility === "public" && !mine.has(g.id) &&
        (!value || (g.name + " " + (g.description || "")).toLowerCase().includes(value)) &&
        (!county.value || g.county === county.value) &&
        (!type.value || g.group_type === type.value));
      if (!found.length) list.append(el("div", "sc-empty", "No public groups match. Start your own!"));
      found.forEach(g => list.append(groupCard(g, null)));
    };
    [text, county, type].forEach(node => node.addEventListener("input", redraw));
    bar.append(text, county, type);
    root.append(bar, list);
    redraw();

    app.replaceChildren(root);
  }

  function needSignIn() {
    say("Please sign in first.", true);
    setTimeout(() => { location.href = "login.html"; }, 1200);
  }

  function groupCard(g, membership) {
    const card = el("article", "sc-card");
    const top = el("div", "sc-row sc-between");
    top.append(el("span", "sc-pill", TYPE_LABEL[g.group_type] || "Group"));
    if (membership) {
      top.append(el("span", "sc-pill " + (membership.status === "pending" ? "warn" : "blue"),
        membership.status === "pending" ? "Request sent" : ROLE_LABEL[membership.role]));
    } else if (g.visibility === "private") {
      top.append(el("span", "sc-pill grey", "Private"));
    }
    card.append(top, el("h3", "", g.name));
    if (g.description) card.append(el("p", "", g.description.length > 140 ? g.description.slice(0, 137) + "..." : g.description));

    const facts = [];
    if (g.county) facts.push(g.county);
    if (Number(g.monthly_contribution) > 0) facts.push("Saves " + money(g.monthly_contribution) + " / month");
    facts.push("Loan interest " + Number(g.loan_interest_pct) + "%");
    card.append(el("p", "sc-small", facts.join(" · ")));

    const row = el("div", "sc-row");
    if (membership && membership.status === "active") {
      row.append(btn("Open group", "primary", () => go(g.id)));
    } else if (membership) {
      const cancel = btn("Cancel request", "small", async event => {
        await run(event.currentTarget, () => rpc("sacco_leave", { gid: g.id }), "Request cancelled.");
        showHub();
      });
      row.append(cancel);
    } else {
      row.append(btn("Request to join", "primary", async event => {
        if (!state.userId) return needSignIn();
        const outcome = await run(event.currentTarget, () => rpc("sacco_request_join", { gid: g.id }),
          "Request sent. The chair or secretary will review it.");
        if (outcome.ok) showHub();
      }));
    }
    card.append(row);
    return card;
  }

  function createForm() {
    const panel = el("div", "sc-panel");
    panel.append(el("h3", "", "Start a group"));
    const form = el("form", "sc-form");
    const name = input("text", "name", { required: true, maxLength: 80, placeholder: "e.g. Njoro Farmers SACCO" });
    const type = select("type", [["sacco", TYPE_LABEL.sacco], ["farmer_group", TYPE_LABEL.farmer_group]], "sacco");
    const county = select("county", countyOptions("Choose a county"));
    const visibility = select("visibility", [["public", "Public: anyone can ask to join"], ["private", "Private: invite code only"]], "public");
    const desc = document.createElement("textarea");
    desc.name = "description"; desc.maxLength = 600; desc.placeholder = "What is the group for? Who can join?";
    const monthly = input("number", "monthly", { min: "0", step: "50", value: "500" });
    const interest = input("number", "interest", { min: "0", max: "100", step: "0.5", value: "10" });
    const multiple = input("number", "multiple", { min: "0", max: "20", step: "0.5", value: "3" });
    form.append(
      field("Group name *", name, null, true),
      field("Type", type), field("County", county),
      field("Who can find it", visibility, null, true),
      field("About the group", desc, null, true),
      field("Monthly saving per member (KSh)", monthly, "A target members aim for."),
      field("Loan interest (%)", interest, "Flat interest added once to each loan."),
      field("Loan limit (× savings)", multiple, "Members can borrow up to this many times their savings. 0 = no limit.")
    );
    const actions = el("div", "actions");
    const submit = btn("Create group", "primary");
    submit.type = "submit";
    actions.append(submit, btn("Cancel", "", () => panel.remove()));
    form.append(actions);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const outcome = await run(submit, () => rpc("sacco_create_group", {
        p_name: name.value, p_description: desc.value, p_type: type.value, p_county: county.value,
        p_visibility: visibility.value, p_monthly: Number(monthly.value || 0),
        p_interest: Number(interest.value || 0), p_multiple: Number(multiple.value || 0)
      }));
      if (outcome.ok) { say("Group created. You are the chair."); go(outcome.result); }
    });
    panel.append(form);
    return panel;
  }

  function joinForm() {
    const panel = el("div", "sc-panel");
    panel.append(el("h3", "", "Join with an invite code"));
    const form = el("form", "sc-inline");
    const code = input("text", "code", { required: true, maxLength: 20, placeholder: "e.g. 7F3A92BC" });
    const submit = btn("Join group", "primary");
    submit.type = "submit";
    form.append(code, submit);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      const outcome = await run(submit, () => rpc("sacco_join_with_code", { p_code: code.value }));
      if (outcome.ok) { say("You joined the group."); go(outcome.result); }
    });
    panel.append(form);
    return panel;
  }

  /* ==========================================================
     GROUP
     ========================================================== */

  async function loadGroup(gid) {
    const group = (await selectRows(db.from("sacco_groups").select(GROUP_COLUMNS).eq("id", gid)))[0];
    if (!group) return null;

    const mine = state.userId
      ? (await selectRows(db.from("sacco_members").select("role,status").eq("group_id", gid).eq("user_id", state.userId)))[0]
      : null;
    const d = { group, role: mine && mine.status === "active" ? mine.role : null, pending: !!(mine && mine.status === "pending"), names: {} };
    if (!d.role) return d;

    const [summary, members, balances, names, contributions, loans, repayments, notices, code] = await Promise.all([
      rpc("sacco_summary", { gid }),
      rpc("sacco_member_list", { gid }),
      rpc("sacco_balances", { gid }),
      rpc("sacco_names", { gid }),
      selectRows(db.from("sacco_contributions").select("*").eq("group_id", gid).order("created_at", { ascending: false }).limit(300)),
      selectRows(db.from("sacco_loans").select("*").eq("group_id", gid).order("created_at", { ascending: false }).limit(200)),
      selectRows(db.from("sacco_repayments").select("*").eq("group_id", gid).order("created_at", { ascending: true }).limit(1000)),
      selectRows(db.from("sacco_notices").select("*").eq("group_id", gid).order("created_at", { ascending: false }).limit(50)),
      rpc("sacco_invite_code", { gid })
    ]);
    d.summary = Array.isArray(summary) ? summary[0] : summary;
    d.members = members || [];
    d.balances = balances || [];
    (names || []).forEach(n => { d.names[n.user_id] = n.name; });
    d.contributions = contributions;
    d.loans = loans;
    d.repayments = repayments;
    d.notices = notices;
    d.code = code;
    return d;
  }

  async function openGroup(gid, tab) {
    state.gid = gid;
    if (tab) state.tab = tab;
    app.replaceChildren(el("p", "sc-muted", "Loading group..."));
    try {
      state.d = await loadGroup(gid);
    } catch (error) {
      console.error(error);
      app.replaceChildren(el("p", "sc-status error", friendly(error)), backLink());
      return;
    }
    renderGroup();
  }

  const backLink = () => {
    const a = el("a", "sc-back", "← All groups");
    a.href = "sacco.html";
    a.addEventListener("click", event => { event.preventDefault(); go(null); });
    return a;
  };

  async function refresh() {
    try { state.d = await loadGroup(state.gid); } catch (error) { say(friendly(error), true); return; }
    renderGroup();
  }

  function renderGroup() {
    const d = state.d;
    if (!d) { app.replaceChildren(backLink(), el("div", "sc-empty", "This group was not found, or it is private.")); return; }

    const root = el("div");
    root.append(backLink());

    const g = d.group;
    const head = el("div", "sc-head");
    const title = el("div");
    title.append(el("h2", "", g.name));
    const meta = [TYPE_LABEL[g.group_type]];
    if (g.county) meta.push(g.county);
    meta.push(g.visibility === "private" ? "Private" : "Public");
    title.append(el("p", "sc-muted sc-small", meta.join(" · ")));
    head.append(title);
    if (d.role) head.append(el("span", "sc-pill blue", "You: " + ROLE_LABEL[d.role]));
    root.append(head);

    if (!d.role) {
      const box = el("div", "sc-panel");
      box.append(el("p", "", g.description || "A MavunoBridge group."));
      if (d.pending) {
        box.append(el("p", "sc-muted", "Your request to join is waiting for the chair or secretary."));
      } else if (g.visibility === "public" && state.userId) {
        box.append(btn("Request to join", "primary", async event => {
          const outcome = await run(event.currentTarget, () => rpc("sacco_request_join", { gid: g.id }), "Request sent.");
          if (outcome.ok) refresh();
        }));
      } else if (!state.userId) {
        const a = el("a", "sc-btn primary", "Sign in to join"); a.href = "login.html"; box.append(a);
      } else {
        box.append(el("p", "sc-muted", "This group is private. Ask a member for the invite code."));
      }
      root.append(box);
      app.replaceChildren(root);
      return;
    }

    const s = d.summary || {};
    const stats = el("div", "sc-stats");
    [
      ["Members", String(s.members || 0)],
      ["Group savings", money(s.total_savings)],
      ["Cash available", money(s.cash_available)],
      ["Loans out", money(s.loans_out)],
      ["My savings", money(s.my_balance)]
    ].forEach(([label, value]) => {
      const box = el("div", "sc-stat");
      box.append(el("small", "", label), el("strong", "", value));
      stats.append(box);
    });
    root.append(stats);

    const tabs = [["overview", "Notices"], ["community", "Community"], ["members", "Members"], ["savings", "Savings"], ["loans", "Loans"]];
    if (isChair()) tabs.push(["settings", "Settings"]); else tabs.push(["settings", "About"]);
    const tabBar = el("div", "sc-tabs");
    tabBar.setAttribute("role", "tablist");
    tabs.forEach(([key, label]) => {
      const t = el("button", "sc-tab", label);
      t.type = "button";
      t.setAttribute("role", "tab");
      t.setAttribute("aria-selected", String(state.tab === key));
      t.addEventListener("click", () => { state.tab = key; renderGroup(); });
      tabBar.append(t);
    });
    root.append(tabBar);

    const body = el("div");
    ({ overview: tabNotices, community: tabCommunity, members: tabMembers, savings: tabSavings, loans: tabLoans, settings: tabSettings }[state.tab] || tabNotices)(body);
    root.append(body);
    app.replaceChildren(root);
  }

  /* ---------- community (sacco-community.js) ---------- */

  function tabCommunity(body) {
    window.SaccoCommunity.render(body, {
      db, run, nameOf, gid: state.gid, userId: state.userId, role: myRole(), members: state.d.members
    });
  }

  /* ---------- notices ---------- */

  function tabNotices(body) {
    const d = state.d;
    if (isOfficial()) {
      const panel = el("div", "sc-panel");
      panel.append(el("h3", "", "Post a notice"));
      const form = el("form", "sc-form");
      const title = input("text", "title", { required: true, maxLength: 120, placeholder: "e.g. Meeting this Saturday" });
      const text = document.createElement("textarea");
      text.name = "body"; text.required = true; text.maxLength = 1500; text.placeholder = "Details for members...";
      form.append(field("Title", title, null, true), field("Message", text, null, true));
      const actions = el("div", "actions");
      const submit = btn("Post to members", "primary"); submit.type = "submit";
      actions.append(submit); form.append(actions);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const outcome = await run(submit, async () => {
          const { error } = await db.from("sacco_notices").insert({
            group_id: d.group.id, author_id: state.userId, title: title.value.trim(), body: text.value.trim()
          });
          if (error) throw error;
        }, "Notice posted. Members were notified.");
        if (outcome.ok) refresh();
      });
      panel.append(form);
      body.append(panel);
    }

    body.append(el("h3", "sc-section-title", "Notices"));
    if (!d.notices.length) { body.append(el("div", "sc-empty", "No notices yet.")); return; }
    const list = el("div", "sc-list");
    d.notices.forEach(n => {
      const box = el("div", "sc-notice");
      box.append(el("h4", "", n.title), el("p", "", n.body));
      const foot = el("div", "sc-row sc-between");
      foot.append(el("span", "sc-small sc-muted", nameOf(n.author_id) + " · " + dateText(n.created_at)));
      if (n.author_id === state.userId || isChair()) {
        foot.append(btn("Delete", "small danger", async event => {
          if (!confirm("Delete this notice?")) return;
          const outcome = await run(event.currentTarget, async () => {
            const { error } = await db.from("sacco_notices").delete().eq("id", n.id);
            if (error) throw error;
          });
          if (outcome.ok) refresh();
        }));
      }
      box.append(foot);
      list.append(box);
    });
    body.append(list);
  }

  /* ---------- members ---------- */

  function tabMembers(body) {
    const d = state.d;
    const pending = d.members.filter(m => m.status === "pending");
    const active = d.members.filter(m => m.status === "active");

    if (pending.length && ["chair", "secretary"].includes(myRole())) {
      body.append(el("h3", "sc-section-title", "Waiting to join (" + pending.length + ")"));
      const list = el("div", "sc-list");
      pending.forEach(m => {
        const row = el("div", "sc-item");
        const info = el("div");
        info.append(el("strong", "", m.name), el("span", "sc-small", "Asked " + dateText(m.joined_at)));
        const actions = el("div", "sc-row");
        actions.append(btn("Approve", "small primary", async event => {
          const outcome = await run(event.currentTarget, () => rpc("sacco_set_member", { gid: d.group.id, target: m.user_id, p_action: "approve" }), m.name + " is now a member.");
          if (outcome.ok) refresh();
        }));
        if (isChair()) {
          actions.append(btn("Decline", "small danger", async event => {
            const outcome = await run(event.currentTarget, () => rpc("sacco_set_member", { gid: d.group.id, target: m.user_id, p_action: "remove" }), "Request declined.");
            if (outcome.ok) refresh();
          }));
        }
        row.append(info, actions);
        list.append(row);
      });
      body.append(list);
    }

    body.append(el("h3", "sc-section-title", "Members (" + active.length + ")"));
    const list = el("div", "sc-list");
    active.forEach(m => {
      const row = el("div", "sc-item");
      const info = el("div");
      info.append(el("strong", "", m.name + (m.user_id === state.userId ? " (you)" : "")), el("span", "sc-small", "Joined " + dateText(m.joined_at)));
      const actions = el("div", "sc-row");
      if (isChair() && m.user_id !== state.userId) {
        const roles = select("role", Object.entries(ROLE_LABEL), m.role);
        roles.setAttribute("aria-label", "Role for " + m.name);
        roles.style.minHeight = "38px";
        roles.addEventListener("change", async () => {
          if (roles.value === "chair" && !confirm("Hand the chair role to " + m.name + "? You will become a regular member.")) { roles.value = m.role; return; }
          const outcome = await run(roles, () => rpc("sacco_set_member", { gid: d.group.id, target: m.user_id, p_action: "role", p_role: roles.value }), "Role updated.");
          if (outcome.ok) refresh(); else roles.value = m.role;
        });
        actions.append(roles, btn("Remove", "small danger", async event => {
          if (!confirm("Remove " + m.name + " from the group?")) return;
          const outcome = await run(event.currentTarget, () => rpc("sacco_set_member", { gid: d.group.id, target: m.user_id, p_action: "remove" }), "Member removed.");
          if (outcome.ok) refresh();
        }));
      } else {
        actions.append(el("span", "sc-pill " + (m.role === "member" ? "grey" : "blue"), ROLE_LABEL[m.role]));
      }
      row.append(info, actions);
      list.append(row);
    });
    body.append(list);
  }

  /* ---------- savings ---------- */

  function tabSavings(body) {
    const d = state.d;
    const activeMembers = d.members.filter(m => m.status === "active");

    if (canMoney()) {
      const panel = el("div", "sc-panel");
      panel.append(el("h3", "", "Record savings or a withdrawal"));
      const form = el("form", "sc-form");
      const who = select("who", activeMembers.map(m => [m.user_id, m.name]));
      const kind = select("kind", [["savings", "Savings deposit"], ["shares", "Share contribution"], ["withdrawal", "Withdrawal (paid out to member)"]]);
      const amount = input("number", "amount", { required: true, min: "1", step: "any", placeholder: "e.g. 500" });
      const paid = input("date", "paid_on", { value: new Date().toISOString().slice(0, 10) });
      const note = input("text", "note", { maxLength: 200, placeholder: "e.g. January saving" });
      form.append(field("Member", who), field("Type", kind), field("Amount (KSh)", amount), field("Date", paid), field("Note (optional)", note, null, true));
      const actions = el("div", "actions");
      const submit = btn("Record entry", "primary"); submit.type = "submit";
      actions.append(submit, el("small", "sc-muted", "Record only what was really paid or handed over. Mistakes can be voided by the chair."));
      form.append(actions);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const outcome = await run(submit, () => rpc("sacco_record_contribution", {
          gid: d.group.id, target: who.value, p_kind: kind.value, p_amount: Number(amount.value),
          p_paid_on: paid.value || null, p_note: note.value
        }), "Entry recorded. The member was notified.");
        if (outcome.ok) refresh();
      });
      panel.append(form);
      body.append(panel);
    }

    body.append(el("h3", "sc-section-title", isOfficial() ? "Member balances" : "My balance"));
    if (!d.balances.length) body.append(el("div", "sc-empty", "No balances yet."));
    const bal = el("div", "sc-list");
    d.balances.forEach(b => {
      const row = el("div", "sc-item");
      const info = el("div");
      info.append(el("strong", "", b.name), el("span", "sc-small", Number(b.owes) > 0 ? "Owes " + money(b.owes) + " on a loan" : "No loan"));
      row.append(info, el("span", "sc-amount", money(b.savings)));
      bal.append(row);
    });
    body.append(bal);

    body.append(el("h3", "sc-section-title", isOfficial() ? "Ledger (all entries)" : "My entries"));
    if (!d.contributions.length) { body.append(el("div", "sc-empty", "Nothing recorded yet.")); return; }
    const ledger = el("div", "sc-list");
    d.contributions.forEach(c => {
      const row = el("div", "sc-item" + (c.voided ? " void" : ""));
      const info = el("div");
      const kindLabel = { savings: "Savings", shares: "Shares", withdrawal: "Withdrawal" }[c.kind];
      info.append(el("strong", "", nameOf(c.user_id) + " · " + kindLabel));
      info.append(el("span", "sc-small", dateText(c.paid_on) + (c.note ? " · " + c.note : "") + " · recorded by " + nameOf(c.recorded_by) + (c.voided ? " · VOID: " + (c.void_reason || "") : "")));
      const right = el("div", "sc-row");
      right.append(el("span", "sc-amount" + (c.kind === "withdrawal" ? " out" : ""), (c.kind === "withdrawal" ? "−" : "+") + money(c.amount)));
      if (isChair() && !c.voided) {
        right.append(btn("Void", "small danger", async event => {
          const reason = prompt("Why is this entry wrong? (short reason)");
          if (!reason) return;
          const outcome = await run(event.currentTarget, () => rpc("sacco_void_entry", { p_kind: "contribution", entry: c.id, p_reason: reason }), "Entry voided.");
          if (outcome.ok) refresh();
        }));
      }
      row.append(info, right);
      ledger.append(row);
    });
    body.append(ledger);
  }
   
  /* ---------- loans ---------- */

  function paidOn(loanId) {
    return state.d.repayments.filter(r => r.loan_id === loanId && !r.voided).reduce((sum, r) => sum + Number(r.amount), 0);
  }

  function tabLoans(body) {
    const d = state.d;
    const g = d.group;
    const mineOpen = d.loans.find(l => l.borrower_id === state.userId && ["requested", "approved"].includes(l.status));

    if (!mineOpen) {
      const panel = el("div", "sc-panel");
      panel.append(el("h3", "", "Ask for a loan"));
      const savings = Number((d.summary && d.summary.my_balance) || 0);
      const limit = Number(g.max_loan_multiple) > 0 ? savings * Number(g.max_loan_multiple) : null;
      panel.append(el("p", "sc-muted sc-small",
        (limit === null ? "No loan limit. " : "You can borrow up to " + money(limit) + " (" + Number(g.max_loan_multiple) + "× your savings of " + money(savings) + "). ") +
        "Interest is " + Number(g.loan_interest_pct) + "% flat. The chair or treasurer must approve."));
      const form = el("form", "sc-form");
      const amount = input("number", "amount", { required: true, min: "1", step: "any", placeholder: "e.g. 5000" });
      const term = select("term", [1, 2, 3, 6, 9, 12, 18, 24].map(n => [String(n), n + (n === 1 ? " month" : " months")]), "3");
      const purpose = input("text", "purpose", { required: true, minLength: 3, maxLength: 200, placeholder: "e.g. Buy seed and fertilizer" });
      const preview = el("small", "", "");
      amount.addEventListener("input", () => {
        const a = Number(amount.value);
        preview.textContent = a > 0 ? "You would repay " + money(a * (1 + Number(g.loan_interest_pct) / 100)) + " in total." : "";
      });
      form.append(field("Amount (KSh)", amount, null), field("Repay within", term), field("What is it for?", purpose, null, true));
      const actions = el("div", "actions");
      const submit = btn("Send loan request", "primary"); submit.type = "submit";
      actions.append(submit, preview); form.append(actions);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const outcome = await run(submit, () => rpc("sacco_request_loan", {
          gid: g.id, p_amount: Number(amount.value), p_purpose: purpose.value, p_term: Number(term.value)
        }), "Loan request sent. The chair and treasurer were notified.");
        if (outcome.ok) refresh();
      });
      panel.append(form);
      body.append(panel);
    }

    body.append(el("h3", "sc-section-title", isOfficial() ? "All loans" : "My loans"));
    if (!d.loans.length) { body.append(el("div", "sc-empty", "No loans yet.")); return; }
    const list = el("div", "sc-list");
    d.loans.forEach(l => list.append(loanCard(l)));
    body.append(list);
  }

  function loanCard(l) {
    const d = state.d;
    const card = el("div", "sc-loan");
    const top = el("div", "sc-row sc-between");
    const label = { requested: ["Waiting for approval", "warn"], approved: ["Running", "blue"], repaid: ["Fully repaid", ""], rejected: ["Not approved", "bad"], cancelled: ["Cancelled", "grey"] }[l.status];
    top.append(el("strong", "", nameOf(l.borrower_id) + " · " + money(l.amount)), el("span", "sc-pill " + label[1], label[0]));
    card.append(top, el("p", "sc-muted", "For: " + l.purpose));

    const kv = el("div", "sc-kv");
    const add = (k, v) => { const s = el("span"); s.append(document.createTextNode(k + " "), el("b", "", v)); kv.append(s); };
    add("Requested", dateText(l.created_at));
    add("Term", l.term_months + (l.term_months === 1 ? " month" : " months"));
    add("Interest", Number(l.interest_pct) + "%");
    if (l.total_due) add("Total to repay", money(l.total_due));
    if (l.due_date && l.status === "approved") add("Due", dateText(l.due_date));
    card.append(kv);
    if (l.decision_note) card.append(el("p", "sc-small sc-muted", "Note: " + l.decision_note));

    if (["approved", "repaid"].includes(l.status)) {
      const paid = paidOn(l.id);
      const due = Number(l.total_due || 0);
      const left = Math.max(0, due - paid);
      const bar = el("div", "sc-bar");
      const fill = el("span"); fill.style.width = Math.min(100, due ? (paid / due) * 100 : 0) + "%";
      bar.append(fill);
      card.append(bar, el("p", "sc-small", "Paid " + money(paid) + " of " + money(due) + (left > 0 ? " · " + money(left) + " left" : "")));

      const reps = d.repayments.filter(r => r.loan_id === l.id);
      if (reps.length) {
        const history = el("div", "sc-list");
        reps.forEach(r => {
          const row = el("div", "sc-item" + (r.voided ? " void" : ""));
          const info = el("div");
          info.append(el("strong", "", "Repayment " + money(r.amount)),
            el("span", "sc-small", dateText(r.paid_on) + (r.note ? " · " + r.note : "") + (r.voided ? " · VOID: " + (r.void_reason || "") : "")));
          const right = el("div", "sc-row");
          if (isChair() && !r.voided) {
            right.append(btn("Void", "small danger", async event => {
              const reason = prompt("Why is this repayment wrong? (short reason)");
              if (!reason) return;
              const outcome = await run(event.currentTarget, () => rpc("sacco_void_entry", { p_kind: "repayment", entry: r.id, p_reason: reason }), "Repayment voided.");
              if (outcome.ok) refresh();
            }));
          }
          row.append(info, right);
          history.append(row);
        });
        card.append(history);
      }

      if (l.status === "approved" && canMoney() && l.borrower_id !== state.userId) {
        const form = el("form", "sc-inline");
        const amount = input("number", "amount", { required: true, min: "1", max: String(left), step: "any", placeholder: "Amount received" });
        const date = input("date", "paid_on", { value: new Date().toISOString().slice(0, 10) });
        const note = input("text", "note", { maxLength: 200, placeholder: "Note (optional)" });
        const submit = btn("Record repayment", "primary small"); submit.type = "submit";
        form.append(amount, date, note, submit);
        form.addEventListener("submit", async event => {
          event.preventDefault();
          const outcome = await run(submit, () => rpc("sacco_record_repayment", {
            lid: l.id, p_amount: Number(amount.value), p_paid_on: date.value || null, p_note: note.value
          }), "Repayment recorded.");
          if (outcome.ok) refresh();
        });
        card.append(form);
      }
    }

    if (l.status === "requested") {
      const actions = el("div", "sc-row");
      if (l.borrower_id === state.userId) {
        actions.append(btn("Cancel request", "small", async event => {
          const outcome = await run(event.currentTarget, () => rpc("sacco_cancel_loan", { lid: l.id }), "Request cancelled.");
          if (outcome.ok) refresh();
        }));
      } else if (canMoney()) {
        const note = input("text", "note", { maxLength: 200, placeholder: "Note to borrower (optional)" });
        note.style.maxWidth = "280px";
        const decide = (approve) => async event => {
          const outcome = await run(event.currentTarget, () => rpc("sacco_decide_loan", { lid: l.id, p_approve: approve, p_note: note.value }),
            approve ? "Loan approved. Hand over the money, then record repayments here." : "Loan declined.");
          if (outcome.ok) refresh();
        };
        actions.append(note, btn("Approve", "small primary", decide(true)), btn("Decline", "small danger", decide(false)));
      }
      card.append(actions);
    }
    return card;
  }

  /* ---------- settings / about ---------- */

  function tabSettings(body) {
    const d = state.d;
    const g = d.group;

    const codePanel = el("div", "sc-panel");
    codePanel.append(el("h3", "", "Invite code"));
    codePanel.append(el("p", "sc-muted sc-small", "Share this code with people you want in the group. They join straight away, so only give it to people you trust."));
    const row = el("div", "sc-row");
    row.append(el("span", "sc-code", d.code || ""), btn("Copy", "small", async () => {
      try { await navigator.clipboard.writeText(d.code); say("Code copied."); } catch (error) { say("Copy this code: " + d.code); }
    }));
    codePanel.append(row);
    body.append(codePanel);

    const rules = el("div", "sc-panel");
    rules.append(el("h3", "", "Group rules"));
    const kv = el("div", "sc-kv");
    [["Monthly saving", Number(g.monthly_contribution) > 0 ? money(g.monthly_contribution) : "Not set"],
     ["Loan interest", Number(g.loan_interest_pct) + "% flat"],
     ["Loan limit", Number(g.max_loan_multiple) > 0 ? Number(g.max_loan_multiple) + "× savings" : "No limit"]]
      .forEach(([k, v]) => { const s = el("span"); s.append(document.createTextNode(k + " "), el("b", "", v)); kv.append(s); });
    rules.append(kv);
    if (g.description) rules.append(el("p", "sc-muted", g.description));
    body.append(rules);

    if (isChair()) {
      const panel = el("div", "sc-panel");
      panel.append(el("h3", "", "Edit group (chair)"));
      const form = el("form", "sc-form");
      const name = input("text", "name", { required: true, maxLength: 80, value: g.name });
      const type = select("type", [["sacco", TYPE_LABEL.sacco], ["farmer_group", TYPE_LABEL.farmer_group]], g.group_type);
      const county = select("county", countyOptions("Choose a county"), g.county || "");
      const visibility = select("visibility", [["public", "Public"], ["private", "Private"]], g.visibility);
      const desc = document.createElement("textarea"); desc.name = "description"; desc.maxLength = 600; desc.value = g.description || "";
      const monthly = input("number", "monthly", { min: "0", step: "50", value: String(g.monthly_contribution) });
      const interest = input("number", "interest", { min: "0", max: "100", step: "0.5", value: String(g.loan_interest_pct) });
      const multiple = input("number", "multiple", { min: "0", max: "20", step: "0.5", value: String(g.max_loan_multiple) });
      form.append(field("Group name", name, null, true), field("Type", type), field("County", county), field("Who can find it", visibility, null, true),
        field("About", desc, null, true), field("Monthly saving (KSh)", monthly), field("Loan interest (%)", interest, "Applies to new loans only."),
        field("Loan limit (× savings)", multiple));
      const actions = el("div", "actions");
      const submit = btn("Save changes", "primary"); submit.type = "submit";
      actions.append(submit); form.append(actions);
      form.addEventListener("submit", async event => {
        event.preventDefault();
        const outcome = await run(submit, async () => {
          const { data, error } = await db.from("sacco_groups").update({
            name: name.value.trim(), description: desc.value.trim() || null, group_type: type.value, county: county.value || null,
            visibility: visibility.value, monthly_contribution: Number(monthly.value || 0),
            loan_interest_pct: Number(interest.value || 0), max_loan_multiple: Number(multiple.value || 0)
          }).eq("id", g.id).select("id");
          if (error) throw error;
          if (!data || !data.length) throw new Error("Could not save. Only the chair can edit the group.");
        }, "Group updated.");
        if (outcome.ok) refresh();
      });
      panel.append(form);
      body.append(panel);
    } else {
      body.append(btn("Leave this group", "danger", async event => {
        if (!confirm("Leave " + g.name + "? Ask the treasurer about your savings first.")) return;
        const outcome = await run(event.currentTarget, () => rpc("sacco_leave", { gid: g.id }), "You left the group.");
        if (outcome.ok) go(null);
      }));
    }
  }

  start();
})();
