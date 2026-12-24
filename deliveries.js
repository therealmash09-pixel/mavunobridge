"use strict";
/* MavunoBridge DELIVERIES: send goods, drive for us, and watch a vehicle move live.
   - Anyone signed in can post a delivery request and track it.
   - Approved drivers (approved by MavunoBridge) take jobs and share their location while the page is open.
   - The database (RLS) decides who may see or change anything; this page is only the interface.
   - No money moves through the app. People agree the price and pay each other directly. */
(() => {
  const $ = s => document.querySelector(s);
  const V = window.MBVehicles;
  const LANG_KEY = "mavunobridge_language_v2";
  const sw = () => { try { return (localStorage.getItem(LANG_KEY) || "").replace(/"/g, "") !== "en"; } catch (e) { return false; } };

  const S = {
    en: {
      tabSend: "Send goods", tabDrive: "Drive with us", tabDemo: "See a sample",
      needSignIn: "Please sign in to use deliveries.", signIn: "Sign in",
      notReady: "Deliveries are not switched on yet. (Admin: run transport-migration.sql in Supabase.)",
      sendTitle: "Send goods", sendIntro: "Post what you need moved. An approved driver will accept it and you can watch the vehicle live on the map.",
      goods: "What are you sending?", goodsPh: "e.g. 20 bags of potatoes", weight: "Weight (kg, optional)",
      pickupCounty: "Pickup county", pickupPlace: "Pickup place", dropCounty: "Drop-off county", dropPlace: "Drop-off place",
      yourPhone: "Your phone (the driver will call you)", price: "Price you will agree with the driver (KSh, optional)",
      noPay: "MavunoBridge does not handle payments. Agree the price with the driver and pay them directly.",
      post: "Post delivery request", posting: "Posting...", posted: "Posted. Drivers can now see it.",
      myReq: "My delivery requests", none: "Nothing here yet.", track: "Track live", cancel: "Cancel request",
      st_open: "Waiting for a driver", st_accepted: "Driver accepted", st_picked_up: "Goods picked up", st_on_the_way: "On the way", st_delivered: "Delivered", st_cancelled: "Cancelled",
      from: "From", to: "To", driver: "Driver", call: "Call", plate: "Plate",
      driveTitle: "Drive with MavunoBridge", driveIntro: "Earn by moving farm produce. Sign up once, MavunoBridge checks your details, then you can accept jobs.",
      fullName: "Your full name", phone: "Phone number", vehicle: "Your vehicle", plateLabel: "Number plate", capacity: "How much can it carry? (kg)",
      counties: "Counties you work in", photo: "Photo of your vehicle (shown to customers)", register: "Send my details", saving: "Saving...",
      pendingT: "Waiting for approval", pendingB: "MavunoBridge is checking your details. We will approve you soon. You can edit nothing now; check back here.",
      suspendedT: "Account paused", suspendedB: "Your driver account is paused. Contact mavunobridge@gmail.com.",
      online: "I am available for jobs", offline: "Not available", board: "Open jobs", noJobs: "No open jobs right now. This list refreshes by itself.",
      accept: "Accept this job", accepting: "Accepting...", myJobs: "My jobs", noMyJobs: "You have no active jobs.",
      picked: "I picked up the goods", onway: "I am on the way", delivered: "Delivered", drop: "Drop this job",
      confirmDeliver: "Confirm the goods were delivered?", confirmDrop: "Give this job back to the board?", confirmCancel: "Cancel this request?",
      shareStart: "Start sharing my location", shareStop: "Stop sharing", shareOn: "Sharing your location", lastSent: "last sent",
      secs: "s ago", mins: "min ago", justNow: "just now",
      ruleTitle: "Before you drive (important)",
      rules: [
        "Keep this page open the whole trip. If you close it or switch to another app, the customer stops seeing you.",
        "Keep the screen on. We ask your phone to stay awake. Plug in a charger or power bank on long trips.",
        "Turn Location (GPS) on and choose High accuracy. Tap Allow when the phone asks.",
        "Tap the steps (picked up, on the way, delivered) so the customer is updated.",
        "Tip: in your browser menu choose Add to Home screen so this page opens like an app."
      ],
      bgWarn: "The page was in the background, so your location may have paused. Keep this page open.",
      geoDenied: "Location is blocked. Allow location for this site in your phone settings.",
      geoUnsupported: "This phone or browser cannot share location.",
      trackTitle: "Live tracking", live: "Live", delayed: "Delayed", lost: "Signal lost", waitingLoc: "Waiting for the driver to share the location...",
      lastSeen: "Last seen", speed: "km/h", close: "Close map",
      demoBanner: "SAMPLE ONLY. These vehicles are an illustration, not real drivers or real deliveries.",
      demoTitle: "See how live tracking looks", demoIntro: "A sample with made-up movement so you can see how each vehicle shows on the map.",
      photoBad: "Please choose a picture (JPG, PNG or WEBP).", err: "Something went wrong: ",
      statusOf: "Status", kg: "kg", cap: "Carries", pickAtLeast: "Pick at least one county.",
      stepsLabel: "Delivery progress", custPhone: "Customer phone"
    },
    sw: {
      tabSend: "Tuma mizigo", tabDrive: "Endesha nasi", tabDemo: "Ona mfano",
      needSignIn: "Tafadhali ingia ili kutumia usafirishaji.", signIn: "Ingia",
      notReady: "Usafirishaji bado haujawashwa. (Msimamizi: endesha transport-migration.sql kwenye Supabase.)",
      sendTitle: "Tuma mizigo", sendIntro: "Weka mzigo unaotaka kusafirishwa. Dereva aliyekubaliwa atakubali na utaona gari moja kwa moja kwenye ramani.",
      goods: "Unatuma nini?", goodsPh: "mf. magunia 20 ya viazi", weight: "Uzito (kg, si lazima)",
      pickupCounty: "Kaunti ya kuchukua", pickupPlace: "Mahali pa kuchukua", dropCounty: "Kaunti ya kupeleka", dropPlace: "Mahali pa kupeleka",
      yourPhone: "Simu yako (dereva atakupigia)", price: "Bei mtakayokubaliana na dereva (KSh, si lazima)",
      noPay: "MavunoBridge haishughulikii malipo. Kubaliana bei na dereva na umlipe moja kwa moja.",
      post: "Tuma ombi la usafirishaji", posting: "Inatuma...", posted: "Imetumwa. Madereva sasa wanaweza kuliona.",
      myReq: "Maombi yangu ya usafirishaji", none: "Hakuna bado.", track: "Fuatilia moja kwa moja", cancel: "Ghairi ombi",
      st_open: "Inasubiri dereva", st_accepted: "Dereva amekubali", st_picked_up: "Mzigo umechukuliwa", st_on_the_way: "Njiani", st_delivered: "Imefikishwa", st_cancelled: "Imeghairiwa",
      from: "Kutoka", to: "Hadi", driver: "Dereva", call: "Piga simu", plate: "Namba ya gari",
      driveTitle: "Endesha na MavunoBridge", driveIntro: "Pata pesa kwa kusafirisha mazao. Jisajili mara moja, MavunoBridge inakagua, kisha unaweza kukubali kazi.",
      fullName: "Jina lako kamili", phone: "Namba ya simu", vehicle: "Gari lako", plateLabel: "Namba ya gari", capacity: "Inabeba kiasi gani? (kg)",
      counties: "Kaunti unazofanyia kazi", photo: "Picha ya gari lako (wateja wataiona)", register: "Tuma maelezo yangu", saving: "Inahifadhi...",
      pendingT: "Inasubiri idhini", pendingB: "MavunoBridge inakagua maelezo yako. Tutakukubali hivi karibuni. Rudi hapa baadaye.",
      suspendedT: "Akaunti imesimamishwa", suspendedB: "Akaunti yako ya dereva imesimamishwa. Wasiliana na mavunobridge@gmail.com.",
      online: "Nipo tayari kwa kazi", offline: "Sipo tayari", board: "Kazi zilizo wazi", noJobs: "Hakuna kazi wazi sasa. Orodha hii hujisasisha yenyewe.",
      accept: "Kubali kazi hii", accepting: "Inakubali...", myJobs: "Kazi zangu", noMyJobs: "Huna kazi zinazoendelea.",
      picked: "Nimechukua mzigo", onway: "Niko njiani", delivered: "Nimefikisha", drop: "Achia kazi hii",
      confirmDeliver: "Thibitisha mzigo umefikishwa?", confirmDrop: "Rudisha kazi hii kwenye orodha?", confirmCancel: "Ghairi ombi hili?",
      shareStart: "Anza kushiriki eneo langu", shareStop: "Acha kushiriki", shareOn: "Unashiriki eneo lako", lastSent: "imetumwa",
      secs: "s iliyopita", mins: "dak iliyopita", justNow: "sasa hivi",
      ruleTitle: "Kabla ya kuendesha (muhimu)",
      rules: [
        "Weka ukurasa huu wazi safari nzima. Ukiufunga au kufungua programu nyingine, mteja hataona ulipo.",
        "Weka skrini iwake. Tunaomba simu isilale. Tumia chaja au power bank kwa safari ndefu.",
        "Washa Location (GPS) na uchague High accuracy. Bonyeza Allow simu inapouliza.",
        "Bonyeza hatua (nimechukua, niko njiani, nimefikisha) ili mteja ajulishwe.",
        "Kidokezo: kwenye menyu ya kivinjari chagua Add to Home screen ili ukurasa ufunguke kama programu."
      ],
      bgWarn: "Ukurasa ulikuwa nyuma, eneo lako huenda lilisimama. Weka ukurasa huu wazi.",
      geoDenied: "Eneo limezuiwa. Ruhusu eneo kwa tovuti hii kwenye mipangilio ya simu.",
      geoUnsupported: "Simu au kivinjari hiki hakiwezi kushiriki eneo.",
      trackTitle: "Ufuatiliaji wa moja kwa moja", live: "Moja kwa moja", delayed: "Imechelewa", lost: "Mtandao umekatika", waitingLoc: "Inasubiri dereva ashiriki eneo...",
      lastSeen: "Alionekana", speed: "km/h", close: "Funga ramani",
      demoBanner: "MFANO TU. Magari haya ni picha ya kuonyesha, si madereva wala usafirishaji halisi.",
      demoTitle: "Ona jinsi ufuatiliaji unavyoonekana", demoIntro: "Mfano wenye mwendo wa kubuni ili uone jinsi kila gari linavyoonekana kwenye ramani.",
      photoBad: "Tafadhali chagua picha (JPG, PNG au WEBP).", err: "Kuna hitilafu: ",
      statusOf: "Hali", kg: "kg", cap: "Inabeba", pickAtLeast: "Chagua angalau kaunti moja.",
      stepsLabel: "Maendeleo ya usafirishaji", custPhone: "Simu ya mteja"
    }
  };
  const t = k => (sw() ? S.sw : S.en)[k] ?? S.en[k] ?? k;
  const vname = id => { const v = V.TYPES.find(x => x.id === id); return v ? (sw() ? v.sw : v.en) : id; };

  const FALLBACK_COUNTIES = ["Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River", "Tharaka-Nithi", "Trans-Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"];

  let db = null, me = null, counties = FALLBACK_COUNTIES.slice(), driver = null, tab = "send";
  let timers = [], tracking = null, sharing = null;
  const root = $("#dvRoot");

  /* ---------- tiny helpers ---------- */
  function el(tag, cls, text) { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; }
  function btn(label, cls, fn) { const b = el("button", cls || "button", label); b.type = "button"; b.dataset.noGuard = "1"; if (fn) b.addEventListener("click", fn); return b; }
  function field(label, input, hint) {
    const l = el("label", "dv-field"); l.append(el("span", "dv-label", label), input);
    if (hint) l.append(el("small", "dv-hint", hint)); return l;
  }
  function input(type, id, extra) { const i = el("input"); i.type = type; i.id = id; i.name = id; Object.assign(i, extra || {}); return i; }
  function select(id, options, value) {
    const s = el("select"); s.id = id; s.name = id;
    options.forEach(o => { const op = el("option", "", o.label ?? o); op.value = o.value ?? o; s.append(op); });
    if (value) s.value = value; return s;
  }
  function toast(msg, bad) {
    const n = $("#dvStatus"); if (!n) return; n.textContent = msg || ""; n.className = "dv-status" + (bad ? " bad" : "");
    if (msg && !bad) setTimeout(() => { if (n.textContent === msg) n.textContent = ""; }, 5000);
  }
  function friendly(err) {
    const m = (err && (err.message || err.details)) || String(err);
    if (/does not exist|PGRST20[45]|42P01/i.test(m + (err.code || ""))) return t("notReady");
    return t("err") + m;
  }
  const clearTimers = () => { timers.forEach(clearInterval); timers = []; };
  const every = (fn, ms) => { timers.push(setInterval(fn, ms)); };
  function ago(iso) {
    const s = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 1000));
    if (s < 5) return t("justNow");
    if (s < 90) return s + " " + t("secs");
    return Math.round(s / 60) + " " + t("mins");
  }
  const money = v => "KSh " + Number(v).toLocaleString("en-KE");
  const ACTIVE = ["accepted", "picked_up", "on_the_way"];

  /* ---------- shell ---------- */
  function shell() {
    root.replaceChildren();
    const tabs = el("div", "dv-tabs"); tabs.setAttribute("role", "tablist");
    [["send", t("tabSend")], ["drive", t("tabDrive")], ["demo", t("tabDemo")]].forEach(([id, label]) => {
      const b = btn(label, "dv-tab" + (tab === id ? " on" : ""), () => go(id));
      b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(tab === id)); tabs.append(b);
    });
    root.append(tabs, (() => { const n = el("p", "dv-status"); n.id = "dvStatus"; n.setAttribute("role", "status"); return n; })(), Object.assign(el("div"), { id: "dvBody" }));
  }
  function go(id) {
    tab = id; clearTimers(); stopTracking();
    try { history.replaceState(null, "", location.pathname + (id === "send" ? "" : "?tab=" + id)); } catch (e) { /* ignore */ }
    shell(); render();
  }
  async function render() {
    const body = $("#dvBody");
    if (tab === "demo") return renderDemo(body);
    if (!me) {
      const box = el("div", "dv-card dv-center"); box.append(el("p", "", t("needSignIn")));
      const a = el("a", "button primary", t("signIn")); a.href = "login.html"; box.append(a); body.append(box); return;
    }
    if (tab === "send") return renderSend(body);
    return renderDrive(body);
  }

  /* ---------- SEND GOODS ---------- */
  async function renderSend(body) {
    const form = el("form", "dv-card dv-form"); form.noValidate = false;
    form.append(el("h2", "", t("sendTitle")), el("p", "dv-muted", t("sendIntro")));
    const goods = input("text", "dvGoods", { required: true, maxLength: 200, placeholder: t("goodsPh") });
    const weight = input("number", "dvWeight", { min: 1, max: 60000, inputMode: "numeric" });
    const pc = select("dvPc", counties), dc = select("dvDc", counties);
    const pp = input("text", "dvPp", { required: true, maxLength: 120 }), dp = input("text", "dvDp", { required: true, maxLength: 120 });
    const ph = input("tel", "dvPhone", { required: true, maxLength: 20, minLength: 7, inputMode: "tel", autocomplete: "tel" });
    const pr = input("number", "dvPrice", { min: 0, max: 10000000, inputMode: "numeric" });
    pc.value = counties.includes("Nairobi") ? "Nairobi" : counties[0];
    const row = (...n) => { const r = el("div", "dv-row"); r.append(...n); return r; };
    form.append(field(t("goods"), goods), row(field(t("weight"), weight), field(t("yourPhone"), ph)),
      row(field(t("pickupCounty"), pc), field(t("pickupPlace"), pp)),
      row(field(t("dropCounty"), dc), field(t("dropPlace"), dp)),
      field(t("price"), pr), el("p", "dv-note", t("noPay")));
    const go1 = el("button", "button primary dv-big", t("post")); go1.type = "submit"; form.append(go1);
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (!form.reportValidity()) return;
      go1.disabled = true; go1.textContent = t("posting");
      const { error } = await db.from("deliveries").insert({
        requester_id: me.id, goods: goods.value.trim(), weight_kg: weight.value ? Math.round(Number(weight.value)) : null,
        pickup_county: pc.value, pickup_place: pp.value.trim(), dropoff_county: dc.value, dropoff_place: dp.value.trim(),
        contact_phone: ph.value.trim(), agreed_price: pr.value === "" ? null : Number(pr.value)
      });
      go1.disabled = false; go1.textContent = t("post");
      if (error) return toast(friendly(error), true);
      toast(t("posted")); goods.value = pp.value = dp.value = weight.value = pr.value = ""; loadMine();
    });
    const list = Object.assign(el("div", "dv-list"), { id: "dvMine" });
    body.append(form, el("h2", "dv-h", t("myReq")), list);
    await loadMine();
    every(loadMine, 15000);
    const tr = new URLSearchParams(location.search).get("track");
    if (tr && !body.dataset.opened) { body.dataset.opened = "1"; openTrack(tr); }
  }

  async function loadMine() {
    const list = $("#dvMine"); if (!list) return;
    const { data, error } = await db.from("deliveries").select("*").eq("requester_id", me.id).order("created_at", { ascending: false }).limit(50);
    if (error) { list.replaceChildren(el("p", "dv-status bad", friendly(error))); return; }
    const ids = [...new Set((data || []).map(d => d.transporter_id).filter(Boolean))];
    let drivers = {};
    if (ids.length) {
      const r = await db.from("transporters").select("user_id,full_name,phone,vehicle_type,plate,photo_url").in("user_id", ids);
      (r.data || []).forEach(x => { drivers[x.user_id] = x; });
    }
    list.replaceChildren();
    if (!data || !data.length) { list.append(el("p", "dv-muted", t("none"))); return; }
    data.forEach(d => list.append(deliveryCard(d, drivers[d.transporter_id], "requester")));
  }

  function steps(status) {
    const order = ["accepted", "picked_up", "on_the_way", "delivered"];
    const wrap = el("ol", "dv-steps"); wrap.setAttribute("aria-label", t("stepsLabel"));
    const at = order.indexOf(status);
    order.forEach((s, i) => { const li = el("li", i <= at ? "done" : "", t("st_" + s)); if (i === at) li.setAttribute("aria-current", "step"); wrap.append(li); });
    return wrap;
  }

  function driverBlock(dr) {
    const box = el("div", "dv-driver");
    const img = el("img", "dv-vimg"); img.alt = vname(dr.vehicle_type); img.src = dr.photo_url || V.dataUri(dr.vehicle_type); img.loading = "lazy";
    img.addEventListener("error", () => { img.src = V.dataUri(dr.vehicle_type); }, { once: true });
    const info = el("div", "dv-dinfo");
    info.append(el("strong", "", dr.full_name), el("span", "", vname(dr.vehicle_type) + " · " + t("plate") + " " + dr.plate));
    if (dr.phone) { const a = el("a", "button small", t("call") + " " + dr.phone); a.href = "tel:" + dr.phone.replace(/[^\d+]/g, ""); info.append(a); }
    box.append(img, info); return box;
  }

  function deliveryCard(d, dr, who) {
    const card = el("article", "dv-card dv-job");
    const head = el("div", "dv-jobhead");
    head.append(el("strong", "", d.goods), el("span", "dv-chip st-" + d.status, t("st_" + d.status)));
    card.append(head);
    const route = el("p", "dv-route"); route.append(el("b", "", t("from") + ": "), document.createTextNode(d.pickup_place + ", " + d.pickup_county),
      document.createElement("br"), el("b", "", t("to") + ": "), document.createTextNode(d.dropoff_place + ", " + d.dropoff_county));
    card.append(route);
    const meta = [d.weight_kg ? d.weight_kg + " " + t("kg") : "", d.agreed_price != null ? money(d.agreed_price) : ""].filter(Boolean).join(" · ");
    if (meta) card.append(el("p", "dv-muted", meta));
    if (ACTIVE.includes(d.status) || d.status === "delivered") card.append(steps(d.status));
    const acts = el("div", "dv-actions");
    if (who === "requester") {
      if (dr) card.append(driverBlock(dr));
      if (ACTIVE.includes(d.status)) acts.append(btn("📍 " + t("track"), "button primary", () => openTrack(d.id)));
      if (["open", "accepted"].includes(d.status)) acts.append(btn(t("cancel"), "button small ghost", async () => {
        if (!confirm(t("confirmCancel"))) return;
        const { error } = await db.from("deliveries").update({ status: "cancelled" }).eq("id", d.id);
        if (error) toast(friendly(error), true); else loadMine();
      }));
    } else {
      const p = el("p", "dv-muted"); p.append(document.createTextNode(t("custPhone") + ": "));
      const a = el("a", "", d.contact_phone); a.href = "tel:" + d.contact_phone.replace(/[^\d+]/g, ""); p.append(a); card.append(p);
      const next = { accepted: ["picked_up", t("picked")], picked_up: ["on_the_way", t("onway")], on_the_way: ["delivered", t("delivered") + " ✓"] }[d.status];
      if (next) acts.append(btn(next[1], "button primary dv-big", async () => {
        if (next[0] === "delivered" && !confirm(t("confirmDeliver"))) return;
        const { error } = await db.from("deliveries").update({ status: next[0] }).eq("id", d.id);
        if (error) return toast(friendly(error), true);
        if (next[0] === "picked_up" && !sharing) startSharing();
        loadJobs();
      }));
      if (d.status === "picked_up") acts.append(btn(t("delivered") + " ✓", "button small", async () => {
        if (!confirm(t("confirmDeliver"))) return;
        const { error } = await db.from("deliveries").update({ status: "delivered" }).eq("id", d.id);
        if (error) toast(friendly(error), true); else loadJobs();
      }));
      if (d.status === "accepted") acts.append(btn(t("drop"), "button small ghost", async () => {
        if (!confirm(t("confirmDrop"))) return;
        const { error } = await db.from("deliveries").update({ status: "open", transporter_id: null }).eq("id", d.id);
        if (error) toast(friendly(error), true); else loadJobs();
      }));
    }
    if (acts.childNodes.length) card.append(acts);
    return card;
  }

  /* ---------- DRIVE WITH US ---------- */
  async function renderDrive(body) {
    const r = await db.from("transporters").select("*").eq("user_id", me.id).maybeSingle();
    if (r.error) { body.append(el("p", "dv-status bad", friendly(r.error))); return; }
    driver = r.data;
    if (!driver) return renderSignup(body);
    if (driver.status === "pending") { const c = el("div", "dv-card dv-center"); c.append(el("h2", "", t("pendingT")), el("p", "", t("pendingB")), driverBlock(driver)); body.append(c); return; }
    if (driver.status === "suspended") { const c = el("div", "dv-card dv-center"); c.append(el("h2", "", t("suspendedT")), el("p", "", t("suspendedB"))); body.append(c); return; }
    renderDriverHome(body);
  }

  function renderSignup(body) {
    const form = el("form", "dv-card dv-form");
    form.append(el("h2", "", t("driveTitle")), el("p", "dv-muted", t("driveIntro")));
    const name = input("text", "dvName", { required: true, minLength: 2, maxLength: 80, autocomplete: "name" });
    const phone = input("tel", "dvDPhone", { required: true, minLength: 7, maxLength: 20, inputMode: "tel", autocomplete: "tel" });
    const plate = input("text", "dvPlate", { required: true, minLength: 3, maxLength: 12, placeholder: "KDA 123A" });
    const cap = input("number", "dvCap", { required: true, min: 1, max: 60000, inputMode: "numeric" });
    // vehicle picker with pictures
    const fs = el("fieldset", "dv-vpick"); fs.append(Object.assign(el("legend"), { textContent: t("vehicle") }));
    V.TYPES.forEach((v, i) => {
      const lab = el("label", "dv-vopt"); const r = input("radio", "dvVeh" + i, { name: "dvVeh", value: v.id, required: true }); r.name = "dvVeh";
      const pic = el("span", "dv-vpic"); pic.innerHTML = V.svg(v.id);      // our own trusted SVG, no user text
      lab.append(r, pic, el("span", "dv-vname", sw() ? v.sw : v.en), el("small", "", v.hint)); fs.append(lab);
    });
    // counties
    const cs = el("fieldset", "dv-cpick"); cs.append(Object.assign(el("legend"), { textContent: t("counties") }));
    const cgrid = el("div", "dv-cgrid");
    counties.forEach(c => { const l = el("label", "dv-copt"); const cb = input("checkbox", "dvC_" + c, { value: c }); cb.name = "dvC"; l.append(cb, el("span", "", c)); cgrid.append(l); });
    cs.append(cgrid);
    const photo = input("file", "dvPhoto", { accept: "image/jpeg,image/png,image/webp" });
    const prev = el("img", "dv-vimg dv-prev"); prev.hidden = true; prev.alt = "";
    photo.addEventListener("change", () => { const f = photo.files[0]; if (f) { prev.src = URL.createObjectURL(f); prev.hidden = false; } });
    form.append(field(t("fullName"), name), field(t("phone"), phone), fs, field(t("plateLabel"), plate), field(t("capacity"), cap), cs, field(t("photo"), photo), prev);
    const go1 = el("button", "button primary dv-big", t("register")); go1.type = "submit"; form.append(go1);
    form.addEventListener("submit", async e => {
      e.preventDefault(); if (!form.reportValidity()) return;
      const chosen = [...form.querySelectorAll("input[name=dvC]:checked")].map(x => x.value);
      if (!chosen.length) return toast(t("pickAtLeast"), true);
      go1.disabled = true; go1.textContent = t("saving");
      try {
        let url = null;
        const f = photo.files[0];
        if (f) {
          if (!/^image\/(jpeg|png|webp)$/.test(f.type)) throw new Error(t("photoBad"));
          const blob = await shrink(f, 1100);
          const path = me.id + "/vehicle-" + Date.now() + ".jpg";
          const up = await db.storage.from("vehicle-photos").upload(path, blob, { contentType: "image/jpeg", upsert: true });
          if (up.error) throw up.error;
          url = db.storage.from("vehicle-photos").getPublicUrl(path).data.publicUrl;
        }
        const { error } = await db.from("transporters").insert({
          user_id: me.id, full_name: name.value.trim(), phone: phone.value.trim(), vehicle_type: form.querySelector("input[name=dvVeh]:checked").value,
          plate: plate.value.trim(), capacity_kg: Math.round(Number(cap.value)), counties: chosen, photo_url: url
        });
        if (error) throw error;
        go("drive");
      } catch (err) { toast(friendly(err), true); go1.disabled = false; go1.textContent = t("register"); }
    });
    body.append(form);
  }

  // shrink a photo before upload so phones on slow data are not stuck
  function shrink(file, max) {
    return new Promise((resolve, reject) => {
      const img = new Image(), u = URL.createObjectURL(file);
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const c = document.createElement("canvas"); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
        c.toBlob(b => { URL.revokeObjectURL(u); b ? resolve(b) : reject(new Error(t("photoBad"))); }, "image/jpeg", 0.82);
      };
      img.onerror = () => reject(new Error(t("photoBad"))); img.src = u;
    });
  }

  function renderDriverHome(body) {
    const top = el("div", "dv-card");
    top.append(driverBlock(driver));
    const sw1 = el("label", "dv-switch"); const cb = input("checkbox", "dvOnline", { checked: !!driver.online }); cb.dataset.noGuard = "1";
    const lab = el("span", "", driver.online ? t("online") : t("offline"));
    cb.addEventListener("change", async () => {
      const { error } = await db.from("transporters").update({ online: cb.checked }).eq("user_id", me.id);
      if (error) { cb.checked = !cb.checked; toast(friendly(error), true); } else { driver.online = cb.checked; lab.textContent = cb.checked ? t("online") : t("offline"); }
    });
    sw1.append(cb, lab); top.append(sw1); body.append(top);
    body.append(rulesCard(), sharePanel());
    body.append(el("h2", "dv-h", t("myJobs")), Object.assign(el("div", "dv-list"), { id: "dvJobs" }),
      el("h2", "dv-h", t("board")), Object.assign(el("div", "dv-list"), { id: "dvBoard" }));
    loadJobs(); loadBoard();
    every(loadBoard, 20000); every(loadJobs, 20000);
  }

  function rulesCard() {
    const c = el("div", "dv-card dv-rules"); c.append(el("h3", "", "⚠ " + t("ruleTitle")));
    const ul = el("ul"); (sw() ? S.sw : S.en).rules.forEach(r => ul.append(el("li", "", r))); c.append(ul); return c;
  }

  async function loadBoard() {
    const list = $("#dvBoard"); if (!list) return;
    const { data, error } = await db.from("deliveries_board").select("*").order("created_at", { ascending: false }).limit(50);
    if (error) { list.replaceChildren(el("p", "dv-status bad", friendly(error))); return; }
    list.replaceChildren();
    if (!data.length) { list.append(el("p", "dv-muted", t("noJobs"))); return; }
    data.forEach(d => {
      const card = el("article", "dv-card dv-job");
      card.append(el("strong", "", d.goods));
      const route = el("p", "dv-route"); route.append(el("b", "", t("from") + ": "), document.createTextNode(d.pickup_place + ", " + d.pickup_county), document.createElement("br"), el("b", "", t("to") + ": "), document.createTextNode(d.dropoff_place + ", " + d.dropoff_county));
      card.append(route);
      const meta = [d.weight_kg ? d.weight_kg + " " + t("kg") : "", d.agreed_price != null ? money(d.agreed_price) : ""].filter(Boolean).join(" · ");
      if (meta) card.append(el("p", "dv-muted", meta));
      const b = btn(t("accept"), "button primary dv-big", async () => {
        b.disabled = true; b.textContent = t("accepting");
        const { error: e2 } = await db.rpc("accept_delivery", { p_id: d.id });
        if (e2) { toast(friendly(e2), true); b.disabled = false; b.textContent = t("accept"); loadBoard(); return; }
        toast(t("st_accepted")); loadJobs(); loadBoard();
      });
      card.append(Object.assign(el("div", "dv-actions"), {}), b); list.append(card);
    });
  }

  let jobsCache = [];
  async function loadJobs() {
    const list = $("#dvJobs"); if (!list) return;
    const { data, error } = await db.from("deliveries").select("*").eq("transporter_id", me.id).in("status", ACTIVE).order("created_at", { ascending: false });
    if (error) { list.replaceChildren(el("p", "dv-status bad", friendly(error))); return; }
    jobsCache = data || [];
    list.replaceChildren();
    if (!jobsCache.length) { list.append(el("p", "dv-muted", t("noMyJobs"))); if (sharing) stopSharing(); }
    jobsCache.forEach(d => list.append(deliveryCard(d, null, "driver")));
    updateSharePanel();
  }

  /* ---------- driver location sharing ---------- */
  function sharePanel() {
    const c = el("div", "dv-card dv-share"); c.id = "dvShare";
    c.append(Object.assign(el("p", "dv-sharestate"), { id: "dvShareState" }), Object.assign(el("p", "dv-sharewarn"), { id: "dvShareWarn", hidden: true }));
    c.append(Object.assign(btn("", "button primary dv-big"), { id: "dvShareBtn" }));
    c.querySelector("#dvShareBtn").addEventListener("click", () => (sharing ? stopSharing() : startSharing()));
    return c;
  }
  function updateSharePanel() {
    const b = $("#dvShareBtn"), s = $("#dvShareState"); if (!b) return;
    b.textContent = sharing ? "■ " + t("shareStop") : "📍 " + t("shareStart");
    b.disabled = !sharing && !jobsCache.length;
    if (s) s.textContent = sharing ? "● " + t("shareOn") + (sharing.lastSent ? " — " + t("lastSent") + " " + ago(new Date(sharing.lastSent).toISOString()) : "") : "";
    $("#dvShare")?.classList.toggle("on", !!sharing);
  }
  function warn(msg) { const w = $("#dvShareWarn"); if (!w) return; w.textContent = msg || ""; w.hidden = !msg; }

  async function startSharing() {
    if (sharing) return;
    if (!navigator.geolocation) return warn(t("geoUnsupported"));
    warn("");
    const st = sharing = { last: null, lastSent: 0, watch: null, lock: null, timer: null };
    st.watch = navigator.geolocation.watchPosition(
      pos => { st.last = pos; send(); },
      err => { if (err.code === 1) { warn(t("geoDenied")); stopSharing(); } },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 25000 });
    st.timer = setInterval(() => { send(); updateSharePanel(); }, 5000);
    await getLock();
    document.addEventListener("visibilitychange", onVis);
    updateSharePanel();
  }
  async function getLock() {
    try { if (sharing && "wakeLock" in navigator) sharing.lock = await navigator.wakeLock.request("screen"); } catch (e) { /* not allowed: the instructions already say keep the screen on */ }
  }
  function onVis() {
    if (!sharing) return;
    if (document.visibilityState === "visible") { getLock(); send(true); if (sharing.hiddenAt) { warn(t("bgWarn")); sharing.hiddenAt = 0; } }
    else sharing.hiddenAt = Date.now();
  }
  async function send(force) {
    const st = sharing; if (!st || !st.last || !jobsCache.length) return;
    if (!force && Date.now() - st.lastSent < 4000) return;
    st.lastSent = Date.now();
    const c = st.last.coords, now = new Date().toISOString();
    const rows = jobsCache.filter(j => ACTIVE.includes(j.status)).map(j => ({
      delivery_id: j.id, lat: c.latitude, lng: c.longitude,
      heading: Number.isFinite(c.heading) ? c.heading : null, speed_kmh: Number.isFinite(c.speed) ? Math.round(c.speed * 3.6 * 10) / 10 : null, updated_at: now
    }));
    if (!rows.length) return;
    const { error } = await db.from("delivery_locations").upsert(rows, { onConflict: "delivery_id" });
    if (error) warn(friendly(error)); else if (!document.hidden) warn("");
    updateSharePanel();
  }
  async function stopSharing() {
    const st = sharing; if (!st) return;
    sharing = null;
    if (st.watch != null) navigator.geolocation.clearWatch(st.watch);
    clearInterval(st.timer); try { st.lock && st.lock.release(); } catch (e) { /* ignore */ }
    document.removeEventListener("visibilitychange", onVis);
    updateSharePanel();
  }

  /* ---------- MAP (Leaflet + OpenStreetMap, both free) ---------- */
  function pinHtml(type, photo, label, state) {
    const src = (photo || V.dataUri(type)).replace(/"/g, "");
    return `<div class="dv-pin ${state || ""}"><span class="dv-ring"></span><img src="${src}" alt="" onerror="this.onerror=null;this.src='${V.dataUri(type)}'"><b></b></div>`;
  }
  function makeMap(container) {
    if (!window.L) { container.append(el("p", "dv-status bad", "Map could not load. Check your internet.")); return null; }
    const map = L.map(container, { zoomControl: true, attributionControl: true }).setView([-0.9, 37.0], 7);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, attribution: "© OpenStreetMap contributors" }).addTo(map);
    return map;
  }
  function makeMarker(map, type, photo, label, lat, lng) {
    const icon = L.divIcon({ className: "dv-pinwrap", html: pinHtml(type, photo), iconSize: [76, 76], iconAnchor: [38, 38] });
    const m = L.marker([lat, lng], { icon, title: label, keyboard: false }).addTo(map);
    const tip = L.tooltip({ permanent: true, direction: "bottom", offset: [0, 34], className: "dv-tip" }).setContent(label);
    m.bindTooltip(tip); m.moveSmooth = (la, ln) => {
      const a = m.getLatLng(), t0 = performance.now(), dur = 900;
      const step = now => { const k = Math.min(1, (now - t0) / dur); m.setLatLng([a.lat + (la - a.lat) * k, a.lng + (ln - a.lng) * k]); if (k < 1 && m._map) requestAnimationFrame(step); };
      requestAnimationFrame(step);
    };
    return m;
  }

  /* ---------- live tracking view (customer) ---------- */
  async function openTrack(id) {
    stopTracking();
    const { data: d, error } = await db.from("deliveries").select("*").eq("id", id).maybeSingle();
    if (error || !d) return toast(error ? friendly(error) : t("none"), true);
    let dr = null;
    if (d.transporter_id) { const r = await db.from("transporters").select("user_id,full_name,phone,vehicle_type,plate,photo_url").eq("user_id", d.transporter_id).maybeSingle(); dr = r.data; }
    const ov = el("div", "dv-overlay"); ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true"); ov.setAttribute("aria-label", t("trackTitle"));
    const panel = el("div", "dv-trackpanel");
    const head = el("div", "dv-trackhead"); head.append(el("h2", "", t("trackTitle")), btn("✕ " + t("close"), "button small", closeTrack));
    const stat = Object.assign(el("p", "dv-livestat"), { id: "dvLive" });
    const mapBox = el("div", "dv-map"); mapBox.id = "dvMap";
    panel.append(head, stat, mapBox, steps(d.status));
    if (dr) panel.append(driverBlock(dr));
    panel.append(el("p", "dv-route", d.pickup_place + " → " + d.dropoff_place));
    ov.append(panel); document.body.append(ov); document.body.classList.add("modal-open");
    ov.addEventListener("keydown", e => { if (e.key === "Escape") closeTrack(); });
    panel.querySelector("button").focus();
    const map = makeMap(mapBox); if (!map) return;
    const tr = tracking = { id, map, marker: null, at: null, ov, chan: null, dr };
    const label = dr ? vname(dr.vehicle_type) + " · " + dr.plate : "";
    const apply = loc => {
      if (!loc) return;
      tr.at = loc.updated_at;
      if (!tr.marker) { tr.marker = makeMarker(map, dr ? dr.vehicle_type : "pickup", dr && dr.photo_url, label, loc.lat, loc.lng); map.setView([loc.lat, loc.lng], 13); }
      else { tr.marker.moveSmooth(loc.lat, loc.lng); if (!map.getBounds().contains([loc.lat, loc.lng])) map.panTo([loc.lat, loc.lng]); }
      tr.speed = loc.speed_kmh; paint();
    };
    const paint = () => {
      const s = $("#dvLive"); if (!s) return;
      if (!tr.at) { s.className = "dv-livestat wait"; s.textContent = t("waitingLoc"); return; }
      const age = (Date.now() - Date.parse(tr.at)) / 1000;
      const k = age < 30 ? ["live", t("live")] : age < 120 ? ["delayed", t("delayed")] : ["lost", t("lost")];
      s.className = "dv-livestat " + k[0];
      s.textContent = "● " + k[1] + " — " + t("lastSeen") + " " + ago(tr.at) + (tr.speed ? " · " + Math.round(tr.speed) + " " + t("speed") : "");
      const pin = tr.marker && tr.marker.getElement(); if (pin) { const p = pin.querySelector(".dv-pin"); if (p) p.className = "dv-pin " + k[0]; }
    };
    const fetchLoc = async () => {
      const r = await db.from("delivery_locations").select("lat,lng,speed_kmh,updated_at").eq("delivery_id", id).maybeSingle();
      if (r.data) apply(r.data);
      const st = await db.from("deliveries").select("status").eq("id", id).maybeSingle();
      if (st.data && !ACTIVE.includes(st.data.status)) { closeTrack(); loadMine(); }
    };
    paint(); await fetchLoc();
    tr.timer = setInterval(fetchLoc, 8000); tr.clock = setInterval(paint, 1000);
    try {
      tr.chan = db.channel("dv-loc-" + id).on("postgres_changes", { event: "*", schema: "public", table: "delivery_locations", filter: "delivery_id=eq." + id },
        p => { if (p.new && p.new.lat != null) apply(p.new); }).subscribe();
    } catch (e) { /* polling keeps working */ }
  }
  function closeTrack() { stopTracking(); }
  function stopTracking() {
    const tr = tracking; if (!tr) return; tracking = null;
    clearInterval(tr.timer); clearInterval(tr.clock);
    try { tr.chan && db.removeChannel(tr.chan); } catch (e) { /* ignore */ }
    try { tr.map && tr.map.remove(); } catch (e) { /* ignore */ }
    tr.ov && tr.ov.remove(); document.body.classList.remove("modal-open");
  }

  /* ---------- SAMPLE (clearly labelled, not real) ---------- */
  function renderDemo(body) {
    const c = el("div", "dv-card"); c.append(el("h2", "", t("demoTitle")), el("p", "dv-muted", t("demoIntro")));
    const ban = el("p", "dv-demoban", t("demoBanner")); ban.setAttribute("role", "note");
    const mapBox = el("div", "dv-map"); mapBox.id = "dvMapDemo"; c.append(ban, mapBox); body.append(c);
    const map = makeMap(mapBox); if (!map) return;
    const routes = [
      { type: "lorry", label: (sw() ? "Mfano: " : "Sample: ") + vname("lorry"), pts: [[-0.7167, 36.4333], [-0.9, 36.55], [-1.05, 36.65], [-1.17, 36.76], [-1.2833, 36.8219]] },
      { type: "pickup", label: (sw() ? "Mfano: " : "Sample: ") + vname("pickup"), pts: [[-1.108, 36.642], [-1.15, 36.7], [-1.2, 36.75], [-1.2833, 36.8219]] },
      { type: "motorbike", label: (sw() ? "Mfano: " : "Sample: ") + vname("motorbike"), pts: [[-1.0333, 37.0693], [-1.1, 36.98], [-1.2, 36.9], [-1.2833, 36.8219]] }
    ];
    const bounds = [];
    const actors = routes.map((r, i) => {
      L.polyline(r.pts, { color: "#2f6b3a", weight: 3, opacity: .45, dashArray: "6 8" }).addTo(map); r.pts.forEach(p => bounds.push(p));
      const m = makeMarker(map, r.type, null, r.label, r.pts[0][0], r.pts[0][1]);
      return { r, m, prog: i * 0.15 };
    });
    map.fitBounds(bounds, { padding: [40, 40] });
    const at = (pts, p) => { const seg = (pts.length - 1) * p, i = Math.min(pts.length - 2, Math.floor(seg)), k = seg - i; return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]; };
    every(() => actors.forEach(a => { a.prog = (a.prog + 0.02) % 1; const p = at(a.r.pts, a.prog); a.m.moveSmooth(p[0], p[1]); }), 1000);
    const legend = el("div", "dv-legend"); V.TYPES.forEach(v => { const s = el("span", "dv-lg"); const i = el("img"); i.alt = ""; i.src = V.dataUri(v.id); s.append(i, el("small", "", sw() ? v.sw : v.en)); legend.append(s); });
    c.append(legend);
  }

  /* ---------- start ---------- */
  async function boot() {
    const q = new URLSearchParams(location.search);
    tab = ["send", "drive", "demo"].includes(q.get("tab")) ? q.get("tab") : (q.get("demo") ? "demo" : "send");
    shell();
    if (window.supabase && window.MAVUNO_SUPABASE_URL) {
      db = window.mavunoDb || window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
      try { const { data } = await db.auth.getSession(); me = data.session ? data.session.user : null; } catch (e) { me = null; }
      db.auth.onAuthStateChange((ev, s) => { const n = s ? s.user : null; if ((n && n.id) !== (me && me.id)) { me = n; setTimeout(() => go(tab), 0); } });
      try { const c = await db.from("counties").select("name").order("name"); if (c.data && c.data.length) counties = c.data.map(x => x.name).filter(Boolean); } catch (e) { /* use fallback list */ }
    }
    await render();
  }
  window.addEventListener("beforeunload", () => { sharing && sharing.watch != null && navigator.geolocation.clearWatch(sharing.watch); });
  boot();
})();
