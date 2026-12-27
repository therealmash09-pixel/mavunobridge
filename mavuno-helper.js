/* Mavuno helper: answers account, order and "open this page" questions from real data. */
(function () {
  "use strict";
  const db = window.mavunoDb;
  if (!db || db.__mavunoHelper) return;
  db.__mavunoHelper = true;

  const ROLES = { buyer: "Buyer", farmer: "Farmer", both: "Buyer + Farmer", service_provider: "Service provider" };
  const STATUS = { pending: "waiting for the seller ⏳", accepted: "accepted ✅", declined: "declined ❌", cancelled: "cancelled", completed: "completed 🎉" };
  const PAGES = [
    [/\borders?\b|oda/, "Open Orders", "orders.html"],
    [/\bmessages?\b|\bchats?\b|ujumbe/, "Open Messages", "messages.html"],
    [/\bbuyer requests?\b/, "Open Buyer Requests", "buyer-requests.html"],
    [/\bsettings\b/, "Open Settings", "settings.html"],
    [/\b(account|profile)\b/, "Open my account", "account.html"],
    [/\bsacco\b/, "Open SACCO Hub", "sacco.html"],
    [/\byour farm\b|\bsmart ?assist\b|shamba langu/, "Open Your Farm", "smart-assist.html"],
    [/\bgroup buys?\b/, "Open Group Buys", "group-buys.html"],
    [/\bhelp\b/, "Open Help", "help.html"],
    [/\bmarket(place)?\b|soko/, "Open Marketplace", "index.html#marketplace"]
  ];
  const OPEN = /\b(open|go to|take me|show|see|view|visit|fungua|nipeleke)\b/;
  const link = (label, url) => ({ label, url });
  const answer = (reply, ...links) => ({ data: { reply, ui: { links } }, error: null });

  async function whoAmI() {
    const { data } = await db.auth.getSession();
    if (!data.session) return null;
    const id = data.session.user.id;
    const res = await db.from("profiles").select("role,display_name").eq("id", id).maybeSingle();
    if (res.error) throw res.error;
    return { id, role: res.data?.role || "buyer", name: res.data?.display_name || "" };
  }

  async function orderReport(me, text) {
    const res = await db.from("orders").select("buyer_id,seller_id,product_name,quantity,status,seller_note,created_at")
      .or(`buyer_id.eq.${me.id},seller_id.eq.${me.id}`).order("created_at", { ascending: false }).limit(30);
    if (res.error) throw res.error;
    let rows = res.data || [];
    // "the dragon fruit seller": narrow down to products named in the question.
    const named = rows.filter(r => String(r.product_name).toLowerCase().split(/\s+/)
      .some(word => word.length > 2 && text.includes(word.replace(/s$/, ""))));
    if (named.length) rows = named;
    const open = link("Open Orders", "orders.html");
    if (!rows.length) return answer("I don't see any order requests on your account yet. A chat message isn't an order request.", open, link("Open Messages", "messages.html"));
    const lines = rows.slice(0, 5).map(r =>
      `- **${r.product_name}** × ${r.quantity} (${r.buyer_id === me.id ? "you requested" : "requested from you"}): ${STATUS[r.status] || r.status}` +
      (r.seller_note ? `. Seller's note: ${r.seller_note}` : ""));
    return answer("Here is what I found:\n" + lines.join("\n"), open);
  }

  async function handle(text) {
    const listings = /\bmy (own )?(listings?|products?)\b|bidhaa zangu/.test(text) && (OPEN.test(text) || text.split(" ").length <= 4);
    const account = /\b(what|which)\b.*\b(account|role)\b|\bam i (a )?(buyer|seller|farmer)\b/.test(text);
    const orders = !/buyer request/.test(text) &&
      /\bmy (orders?|requests?)\b|(accept|declin|repl|respond|status|amekubali).*(order|requ|seller)|(order|requ|seller|muuzaji).*(accept|declin|repl|respond|status|amekubali)/.test(text);
    const page = OPEN.test(text) && PAGES.find(([pattern]) => pattern.test(text));
    if (!listings && !account && !orders && !page) return null;

    if (page && !orders && !account && !listings) {
      // Check the account before offering a page it cannot use.
      const who = await whoAmI();
      const sorry = who && window.MBRole?.blocked(page[2], who.role);
      if (sorry) return answer(sorry, link("Open Marketplace", "index.html#marketplace"));
      return answer("Here you go.", link(page[1], page[2]));
    }
    const me = await whoAmI();
    if (!me) return answer("Please sign in first, so I can see your account.", link("Sign in", "login.html"));
    if (account) return answer(`You have a **${ROLES[me.role] || me.role}** account.`, link("Open my account", "account.html"));
    if (listings) {
      if (me.role === "buyer") {
        return answer("You have a **Buyer** account, so you don't have a My Listings page. I can show your orders or take you to the marketplace.",
          link("Open Orders", "orders.html"), link("Open Marketplace", "index.html#marketplace"));
      }
      const res = await db.from("listings").select("status").eq("user_id", me.id);
      if (res.error) throw res.error;
      const live = res.data.filter(r => r.status === "active").length;
      return answer(`You have ${res.data.length} listing(s), ${live} of them live.`, link("Open My Listings", "my-listings.html"));
    }
    return orderReport(me, text);
  }

  const proto = Object.getPrototypeOf(db);
  const getter = Object.getOwnPropertyDescriptor(proto, "functions")?.get;
  const original = getter ? null : db.functions;
  const real = () => (getter ? getter.call(db) : original);

  async function invoke(name, options) {
    const messages = options?.body?.messages;
    if (name !== "mavuno-assistant" || !messages?.length) return real().invoke(name, options);
    const last = messages[messages.length - 1];
    try {
      if (!options.body.image) {
        const local = await handle(String(last.text).toLowerCase().replace(/\s+/g, " ").trim());
        if (local) return local;
      }
      // Other questions go to the AI, with a note about who is asking.
      const me = await whoAmI();
      if (me) {
        const note = `[Site note: this user has a ${ROLES[me.role] || me.role} account.${me.role === "buyer" ? " Buyers cannot create listings and cannot use My Listings, SACCO Hub or Your Farm. If asked to open one, say sorry, it is not available for a Buyer account." : ""}]\n`;
        options = { ...options, body: { ...options.body, messages: [...messages.slice(0, -1), { ...last, text: note + last.text }] } };
      }
    } catch (error) {
      console.warn("Mavuno helper:", error);
    }
    return real().invoke(name, options);
  }

  Object.defineProperty(db, "functions", { configurable: true, get: () => ({ invoke }) });
})();
