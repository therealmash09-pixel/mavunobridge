"use strict";
/* "Your dashboard" on the Account page. Shows only real numbers the signed-in user is allowed to read (database rules apply). */
(() => {
  const db = () => window.mavunoDb;
  const role = () => { try { return localStorage.getItem("mavunobridge_role_v1") || ""; } catch (e) { return ""; } };
  const ls = (k) => { try { const a = JSON.parse(localStorage.getItem(k)); return Array.isArray(a) ? a : []; } catch (e) { return []; } };
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const money = n => "KSh " + Number(n || 0).toLocaleString("en-KE");

  const st = document.createElement("style");
  st.textContent = ".dash-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:0 0 12px}.dash-stat{display:block;padding:14px;border:1px solid rgba(120,150,125,.35);border-radius:14px;text-decoration:none;color:inherit}.dash-stat b{display:block;font-size:1.6rem;line-height:1.1}.dash-stat span{font-size:.82rem;opacity:.75}.dash-stat:hover{border-color:#39a66a}.dash-list{list-style:none;margin:6px 0 0;padding:0}.dash-list li{display:flex;justify-content:space-between;gap:10px;padding:8px 0;border-bottom:1px solid rgba(120,150,125,.25);font-size:.9rem}.dash-sub{margin:14px 0 4px;font-size:.95rem}.dash-note{font-size:.8rem;opacity:.7;margin:8px 0 0}";
  document.head.appendChild(st);

  function stat(n, label, href) { const a = el(href ? "a" : "div", "dash-stat"); if (href) a.href = href; a.append(el("b", "", String(n)), el("span", "", label)); return a; }
  const count = async (q) => { const r = await q; return r.error ? null : (r.count || 0); };

  async function build(box, uid) {
    const r = role(), buyer = r === "buyer" || r === "both" || !r, seller = r === "farmer" || r === "both" || r === "service_provider";
    const grid = el("div", "dash-grid"); box.append(grid);
    const c = db();
    const head = { count: "exact", head: true };
    const jobs = [];
    if (buyer) {
      jobs.push(count(c.from("orders").select("id", head).eq("buyer_id", uid)).then(n => n != null && grid.append(stat(n, "Orders you placed", "orders.html"))));
      jobs.push(count(c.from("orders").select("id", head).eq("buyer_id", uid).eq("status", "pending")).then(n => n != null && grid.append(stat(n, "Waiting for seller reply", "orders.html"))));
      grid.append(stat(ls("mavunobridge_saved_v1").length, "Saved listings (this device)", "index.html#marketplace"));
    }
    if (seller) {
      jobs.push(count(c.from("listings").select("id", head).eq("user_id", uid).eq("status", "active")).then(n => n != null && grid.append(stat(n, "Live listings", "my-listings.html"))));
      jobs.push(count(c.from("orders").select("id", head).eq("seller_id", uid)).then(n => n != null && grid.append(stat(n, "Orders received", "orders.html"))));
      jobs.push(count(c.from("orders").select("id", head).eq("seller_id", uid).eq("status", "pending")).then(n => n != null && grid.append(stat(n, "Orders awaiting your reply", "orders.html"))));
    }
    await Promise.all(jobs);
    // most recent orders (either side), real rows only
    const o = await c.from("orders").select("product_name,quantity,unit_price,price_unit,status,created_at").order("created_at", { ascending: false }).limit(5);
    if (!o.error && o.data && o.data.length) {
      box.append(el("h3", "dash-sub", "Recent orders"));
      const ul = el("ul", "dash-list");
      o.data.forEach(x => { const li = el("li"); li.append(el("span", "", (x.product_name || "Order") + " · " + x.quantity), el("span", "", String(x.status))); ul.append(li); });
      box.append(ul);
    }
    // recently viewed (this device only)
    const ids = ls("mavunobridge_recent_v1").filter(x => typeof x === "string").slice(0, 5);
    if (ids.length) {
      const l = await c.from("listings").select("id,product_name,price,price_unit").in("id", ids);
      if (!l.error && l.data && l.data.length) {
        box.append(el("h3", "dash-sub", "Recently viewed"));
        const ul = el("ul", "dash-list");
        ids.map(id => l.data.find(x => x.id === id)).filter(Boolean).forEach(x => { const li = el("li"); const a = el("a", "", x.product_name); a.href = "index.html?listing=" + encodeURIComponent(x.id); li.append(a, el("span", "", money(x.price) + "/" + (x.price_unit || "kg"))); ul.append(li); });
        box.append(ul);
      }
    }
    if (!grid.children.length) box.append(el("p", "muted", "Nothing to show yet."));
    box.append(el("p", "dash-note", "Numbers come from your own account records. Saved and recently viewed items are kept on this device only."));
  }

  async function start() {
    const si = document.getElementById("acctSignedIn"), h = document.getElementById("profile");
    if (!si || !h || document.getElementById("acctDash") || !db()) return;
    const s = await db().auth.getSession(); const u = s && s.data && s.data.session && s.data.session.user; if (!u) return;
    const hd = el("h2", "", "Your dashboard"), box = el("div", "box"); box.id = "acctDash";
    h.parentNode.insertBefore(hd, h); h.parentNode.insertBefore(box, h);
    try { await build(box, u.id); } catch (e) { box.append(el("p", "muted", "Could not load your dashboard right now.")); }
  }
  const t = setInterval(() => { if (window.mavunoDb) { clearInterval(t); start(); } }, 300); setTimeout(() => clearInterval(t), 10000);
})();
