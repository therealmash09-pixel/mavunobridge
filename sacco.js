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
  const ROLE_LABEL = { chair: "Chair", treasurer: "Treasurer", secretary: "Secretary", member: "Member" };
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
    if (g.county) facts.push("📍 " + g.county);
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
