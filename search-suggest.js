/* MavunoBridge smart search.
   1. Smarter matching (window.MBSearch.matches): understands Swahili / Sheng / English crop names
      (nyanya = tomatoes, sukuma wiki = kale, parachichi = avocado ...), partial words and small typos.
      It only ever ADDS matches: anything the old plain "contains" search found is still found.
   2. A suggestions box under the search field, like Google: matching products (with how many listings
      each has), categories, counties and "Did you mean ...?". With an empty box it shows your recent
      searches (kept on this device only) and what is popular right now.
   "Popular" is counted from real listings on MavunoBridge. Sample listings are never counted, and nothing
   here records what other people search for. */
(function () {
  "use strict";

  /* ------------------------------------------------------------------ text helpers */
  // Works for every script (Latin with accents, Arabic, Devanagari, Chinese, Cyrillic ...). Letters, digits and the
  // small marks that belong to letters are kept; everything else becomes a space.
  var UNICODE_OK = true;
  try { new RegExp("\\p{L}", "u"); } catch (e) { UNICODE_OK = false; }
  var NOT_WORD = UNICODE_OK ? new RegExp("[^\\p{L}\\p{N}\\p{M}]+", "gu") : /[^a-z0-9\u00c0-\uffff]+/g;
  function norm(s) {
    return String(s == null ? "" : s).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/['\u2019`]/g, "").replace(NOT_WORD, " ").trim();
  }
  function lev(a, b, max) {
    if (a === b) return 0;
    var la = a.length, lb = b.length;
    if (Math.abs(la - lb) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= lb; j++) prev[j] = j;
    for (i = 1; i <= la; i++) {
      cur[0] = i; var rowMin = i;
      for (j = 1; j <= lb; j++) {
        var cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
        if (cur[j] < rowMin) rowMin = cur[j];
      }
      if (rowMin > max) return max + 1;
      var t = prev; prev = cur; cur = t;
    }
    return prev[lb];
  }
  function typoLimit(len) { return len >= 8 ? 2 : len >= 5 ? 1 : 0; }

  /* ------------------------------------------------------------------ keyword groups
     Each line is one idea. The first word is the name shown to people; every other word means the same thing. */
  var GROUPS = [
    "tomatoes|tomato|nyanya|tomatos", "maize|mahindi|corn|maize grain", "maize flour|unga|unga wa mahindi|ugali flour|posho",
    "beans|bean|maharagwe|maharage|rosecoco|kidney beans|mwitemania", "potatoes|potato|viazi|irish potato|viazi mviringo",
    "sweet potatoes|sweet potato|viazi vitamu", "cassava|muhogo|mihogo", "arrowroots|arrowroot|nduma",
    "kale|kales|sukuma wiki|sukuma", "cabbage|cabbages|kabichi|kabeji", "spinach|mchicha",
    "onions|onion|vitunguu|kitunguu|red onions", "garlic|kitunguu saumu|saumu", "carrots|carrot|karoti",
    "capsicum|pilipili hoho|green pepper|bell pepper", "chilli|chili|pilipili|hot pepper", "cucumber|cucumbers|tango|matango",
    "pumpkin|pumpkins|malenge", "okra|bamia", "eggplant|aubergine|biringanya", "african nightshade|managu|black nightshade",
    "amaranth|terere", "cowpeas|cowpea|kunde", "peas|pea|njegere|green peas", "pigeon peas|mbaazi",
    "green grams|green gram|ndengu|pojo|mung beans", "groundnuts|groundnut|karanga|peanuts|peanut",
    "sorghum|mtama", "millet|wimbi|ulezi|finger millet", "rice|mchele|mpunga|paddy", "wheat|ngano",
    "sunflower|alizeti", "sesame|simsim", "coffee|kahawa", "tea|chai|tea leaves",
    "bananas|banana|ndizi|matoke", "avocados|avocado|parachichi|avo|hass", "mangoes|mango|embe|maembe",
    "oranges|orange|machungwa|chungwa", "pineapples|pineapple|nanasi|mananasi", "watermelons|watermelon|tikiti|tikiti maji",
    "passion fruits|passion fruit|pasheni|passion", "pawpaw|papaya|papai", "lemons|lemon|ndimu|limao",
    "coconut|coconuts|nazi|madafu", "sugarcane|miwa", "macadamia|macadamia nuts|makadamia", "cashew nuts|cashew|korosho",
    "ginger|tangawizi", "turmeric|manjano", "honey|asali", "eggs|egg|mayai|yai", "milk|maziwa", "ghee|samli",
    "chicken|chickens|kuku|broilers|broiler|kienyeji", "goats|goat|mbuzi", "sheep|kondoo",
    "cattle|cow|cows|ngombe|bull|heifer", "pigs|pig|nguruwe", "rabbits|rabbit|sungura", "fish|samaki|tilapia|omena",
    "fertilizer|fertiliser|mbolea|dap", "seeds|seed|mbegu", "manure|samadi|mboji",
    "pesticide|pesticides|insecticide|fungicide|herbicide", "farm tools|tools|jembe|panga|hoe", "tractor|trekta",
    "sprayer|knapsack sprayer", "hay|nyasi|napier|napier grass|silage", "animal feed|feeds|dairy meal|chicken feed",
    "veterinary|vet|vet services", "transport|usafiri|delivery"
  ];
  var CAT_ALIAS = {
    "vegetables": ["mboga", "veggies", "veggie", "greens"], "fruits": ["matunda", "fruit"], "cereals": ["nafaka", "cereal"],
    "grains": ["nafaka", "grain"], "livestock": ["mifugo", "wanyama", "animals"], "agricultural inputs": ["pembejeo", "inputs"],
    "farm tools & equipment": ["zana", "vifaa", "equipment"], "farmer services": ["huduma", "services"], "spices": ["viungo", "spice"],
    "starchy foods": ["wanga", "starch"], "legumes": ["legume"], "nuts": ["nut"], "herbal products": ["herbal", "herbs", "dawa za miti"]
  };

  // More words (any language) can be added in search-words.js without touching this file.
  var names = [], groups = [];
  function addLine(line) {
    var parts = String(line).split("|").map(function (s) { return s.trim(); }).filter(Boolean);
    var terms = parts.map(norm).filter(Boolean);
    if (!terms.length) return;
    for (var i = 0; i < groups.length; i++) {            // first word already known: add the new words to that idea
      if (groups[i].indexOf(terms[0]) !== -1) { terms.forEach(function (t) { if (groups[i].indexOf(t) === -1) groups[i].push(t); }); return; }
    }
    var uniq = []; terms.forEach(function (t) { if (uniq.indexOf(t) === -1) uniq.push(t); });
    names.push(parts[0]); groups.push(uniq);
  }
  GROUPS.forEach(addLine);
  if (Array.isArray(window.MBSearchWords)) window.MBSearchWords.forEach(addLine);
  var termIndex = {};   // normalised term -> [group index]
  groups.forEach(function (g, gi) { g.forEach(function (t) { (termIndex[t] = termIndex[t] || []).push(gi); }); });
  var allTerms = Object.keys(termIndex);

  /* groups whose words equal the query (or start with it, when the query is still being typed) */
  function groupsFor(phrase, allowPrefix) {
    var found = [], seen = {};
    function add(list) { list.forEach(function (gi) { if (!seen[gi]) { seen[gi] = 1; found.push(gi); } }); }
    if (termIndex[phrase]) add(termIndex[phrase]);
    if (allowPrefix && phrase.length >= (/[\u2e80-\u9fff\uac00-\ud7af]/.test(phrase) ? 1 : 3)) {
      for (var i = 0; i < allTerms.length; i++) if (allTerms[i].indexOf(phrase) === 0) add(termIndex[allTerms[i]]);
    }
    return found;
  }

  /* ------------------------------------------------------------------ the matcher */
  // Chinese, Japanese, Korean and Thai are written without spaces, so there "starts a word" has to mean "appears anywhere"
  var NO_SPACES = /[\u0e00-\u0e7f\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/;
  function wordStart(textN, term) {
    if (NO_SPACES.test(term)) return textN.indexOf(term) !== -1;
    return (" " + textN).indexOf(" " + term) !== -1;
  }

  var compiledFor = null, compiled = null;
  function compile(rawQuery) {
    var q = norm(rawQuery);
    var tokens = q ? q.split(" ") : [];
    var needs = [];   // every entry must be satisfied; an entry is { terms:[..] } or { token:".." }
    var i = 0;
    while (i < tokens.length) {
      var matchedGroups = null, used = 1;
      for (var n = Math.min(3, tokens.length - i); n >= 1; n--) {
        var phrase = tokens.slice(i, i + n).join(" ");
        var isLast = i + n === tokens.length;
        var g = groupsFor(phrase, isLast);
        if (g.length) { matchedGroups = g; used = n; break; }
      }
      if (matchedGroups) {
        var terms = [];
        matchedGroups.forEach(function (gi) { groups[gi].forEach(function (t) { if (terms.indexOf(t) === -1) terms.push(t); }); });
        // also keep the typed words themselves, so a partly typed word still counts
        needs.push({ terms: terms, typed: tokens.slice(i, i + used).join(" ") });
      } else needs.push({ token: tokens[i] });
      i += used;
    }
    return { q: q, needs: needs };
  }

  function matches(text, rawQuery) {
    var q0 = String(rawQuery == null ? "" : rawQuery).trim().toLowerCase();
    if (!q0) return true;
    var raw = String(text == null ? "" : text).toLowerCase();
    if (raw.indexOf(q0) !== -1) return true;                 // the old behaviour: never lose a result
    if (compiledFor !== q0) { compiled = compile(q0); compiledFor = q0; }
    if (!compiled.needs.length) return false;
    var tn = norm(raw), words = null;
    for (var i = 0; i < compiled.needs.length; i++) {
      var need = compiled.needs[i], ok = false;
      if (need.terms) {
        ok = tn.indexOf(need.typed) !== -1;
        for (var k = 0; !ok && k < need.terms.length; k++) ok = wordStart(tn, need.terms[k]);
      } else {
        var tok = need.token;
        ok = tn.indexOf(tok) !== -1;
        if (!ok && tok.length >= 5) {
          words = words || tn.split(" ");
          var lim = typoLimit(tok.length);
          for (var w = 0; !ok && w < words.length; w++) {
            var word = words[w];
            if (word.length < 4) continue;
            ok = lev(tok, word, lim) <= lim || (word.length > tok.length && lev(tok, word.slice(0, tok.length), lim) <= lim);
          }
        }
      }
      if (!ok) return false;
    }
    return true;
  }

  window.MBSearch = { matches: matches, norm: norm };

  /* ------------------------------------------------------------------ the suggestions box */
  var input = document.getElementById("searchInput");
  if (!input) return;

  var RECENT_KEY = "mavunobridge_recent_searches_v1", MAX_RECENT = 8;
  var LANG = { en: {
      brand: "Mavuno Search", tagline: "From farm to you", foot: "Buy · Sell · Grow Together",
      recent: "Your last harvest of searches", clear: "Clear", popular: "Hot at the market", browse: "Walk through the shamba",
      listing: "listing", listings: "listings", category: "Category", county: "County", noListings: "No listings yet",
      didYouMean: "Did you mean", none: "No listings match yet.", request: "Post a buyer request",
      remove: "Remove from recent searches", count: function (n) { return n + (n === 1 ? " suggestion" : " suggestions"); }
    }, sw: {
      brand: "Tafuta Mavuno", tagline: "Kutoka shambani hadi kwako", foot: "Nunua · Uza · Kua Pamoja",
      recent: "Ulizotafuta juzi", clear: "Futa", popular: "Moto sokoni", browse: "Tembea shambani",
      listing: "tangazo", listings: "matangazo", category: "Aina", county: "Kaunti", noListings: "Hakuna matangazo bado",
      didYouMean: "Je, ulimaanisha", none: "Hakuna tangazo linalolingana bado.", request: "Weka ombi la mnunuzi",
      remove: "Ondoa kwenye utafutaji wa hivi karibuni", count: function (n) { return "Mapendekezo " + n; }
    } };
  function T() {
    // English uses English; Sheng and Kiswahili use the Kiswahili wording
    try { var l = (localStorage.getItem("mavunobridge_language_v2") || "").replace(/"/g, ""); return l === "en" ? LANG.en : LANG.sw; } catch (e) { return LANG.en; }
  }

  function readRecent() {
    try {
      var a = JSON.parse(localStorage.getItem(RECENT_KEY));
      return Array.isArray(a) ? a.filter(function (x) { return typeof x === "string" && x.trim(); }).slice(0, MAX_RECENT) : [];
    } catch (e) { return []; }
  }
  function writeRecent(list) { try { localStorage.setItem(RECENT_KEY, JSON.stringify(list.slice(0, MAX_RECENT))); } catch (e) { /* storage blocked */ } }
  function remember(term) {
    term = String(term || "").trim().replace(/\s+/g, " ").slice(0, 60);
    if (term.length < 2) return;
    var n = norm(term), list = readRecent().filter(function (x) {
      var xn = norm(x);
      return xn !== n && n.indexOf(xn) !== 0;   // drop duplicates and half-typed earlier versions ("toma" -> "tomatoes")
    });
    list.unshift(term);
    writeRecent(list);
  }
  function forget(term) { writeRecent(readRecent().filter(function (x) { return x !== term; })); }

  function allListings() {
    try { return (window.MBApp && window.MBApp.listings && window.MBApp.listings()) || []; } catch (e) { return []; }
  }
  function textOf(l) { return [l.name, l.category, l.county, l.town, l.seller, l.description, l.condition].join(" "); }
  function countMatches(list, q) {
    var c = 0;
    for (var i = 0; i < list.length; i++) if (matches(textOf(list[i]), q)) c++;
    return c;
  }
  function counties() {
    var sel = document.getElementById("locationFilter"), out = [];
    if (sel) [].forEach.call(sel.options, function (o) { if (o.value && o.value !== "All") out.push(o.value); });
    return out;
  }
  function categories() {
    var sel = document.getElementById("categoryFilter"), out = [];
    if (sel) [].forEach.call(sel.options, function (o) { if (o.value && o.value !== "All") out.push(o.value); });
    return out;
  }

  /* what the person might mean, best first */
  function suggest(raw) {
    var q = norm(raw);
    if (!q) return [];
    var list = allListings(), out = [], seen = {};
    function push(item) {
      var key = item.type + ":" + norm(item.label);
      if (seen[key]) return false;
      seen[key] = 1; out.push(item); return true;
    }

    // 1. product names that sellers have actually used
    var byName = {};
    list.forEach(function (l) {
      var nm = norm(l.name); if (!nm) return;
      (byName[nm] = byName[nm] || { label: String(l.name).trim(), n: 0, real: 0 }).n++;
    });
    Object.keys(byName).forEach(function (nm) {
      var score = 0;
      if (nm.indexOf(q) === 0) score = 100; else if (wordStart(nm, q)) score = 85; else if (nm.indexOf(q) !== -1) score = 60;
      else if (q.length >= 5) {
        var lim = typoLimit(q.length);
        nm.split(" ").forEach(function (w) { if (w.length >= 4 && (lev(q, w, lim) <= lim || lev(q, w.slice(0, q.length), lim) <= lim)) score = Math.max(score, 45); });
      }
      if (score) push({ type: "term", label: byName[nm].label, q: byName[nm].label, count: byName[nm].n, score: score + Math.min(byName[nm].n, 20) / 2 });
    });

    // 2. words people use (Swahili / Sheng / English), even when nobody has listed them yet
    var matchedGroups = groupsFor(q, true);
    matchedGroups.forEach(function (gi) {
      var g = groups[gi], display = names[gi];
      var viaAlias = g.indexOf(q) !== -1 && g[0] !== q && !(g[0].indexOf(q) === 0);
      var typedHit = g.filter(function (t) { return t.indexOf(q) === 0; })[0];
      var count = countMatches(list, display);
      var item = { type: "term", group: true, label: display.charAt(0).toUpperCase() + display.slice(1), q: display, count: count,
        note: viaAlias || (typedHit && typedHit !== g[0] && g[0].indexOf(q) !== 0) ? (typedHit || q) : "",
        score: (g[0].indexOf(q) === 0 ? 90 : 78) + Math.min(count, 20) / 2 - (count ? 0 : 25) };
      // do not list "Tomatoes" twice when a seller already used that exact name
      if (!out.some(function (o) { return o.type === "term" && norm(o.label) === norm(display); })) push(item);
    });

    // 3. categories (including Swahili names such as "mboga")
    categories().forEach(function (cat) {
      var cn = norm(cat), hit = cn.indexOf(q) === 0 || wordStart(cn, q);
      var al = CAT_ALIAS[cn] || [];
      var aliasHit = al.filter(function (a) { return norm(a).indexOf(q) === 0; })[0];
      if (hit || aliasHit) push({ type: "category", label: cat, q: cat, note: aliasHit && !hit ? aliasHit : "", score: 70 });
    });

    // 4. counties
    counties().forEach(function (c) {
      var cn = norm(c);
      if (cn.indexOf(q) === 0 || wordStart(cn, q)) push({ type: "county", label: c, q: c, score: 65 });
    });

    // a word group ("Tomatoes") that already contains a single listing ("Nyanya za kienyeji") and has at least as many listings goes first:
    // picking it finds that listing too, plus the others
    out.forEach(function (g) {
      if (!g.group || !g.count) return;
      out.forEach(function (o) {
        if (o !== g && o.type === "term" && !o.group && o.count <= g.count && matches(o.label, g.q) && o.score + 0.5 > g.score) g.score = o.score + 0.5;
      });
    });
    out.sort(function (a, b) { return b.score - a.score; });

    // keep at most two "nobody has listed this yet" words so the list stays useful
    var empties = 0;
    out = out.filter(function (o) { if (o.type === "term" && o.count === 0) return ++empties <= 2; return true; });
    out = out.slice(0, 8);

    // 5. nothing at all: offer the closest word
    if (!out.length && q.length >= 4) {
      var vocab = {};
      list.forEach(function (l) { norm(l.name).split(" ").forEach(function (w) { if (w.length >= 4) vocab[w] = l.name; }); });
      allTerms.forEach(function (t) { if (t.length >= 4 && t.indexOf(" ") === -1) vocab[t] = vocab[t] || names[termIndex[t][0]]; });
      var best = null, bestD = 99, lim2 = Math.max(1, typoLimit(q.length));
      Object.keys(vocab).forEach(function (w) {
        var d = Math.min(lev(q, w, lim2), lev(q, w.slice(0, q.length), lim2));
        if (d <= lim2 && d < bestD) { bestD = d; best = vocab[w]; }
      });
      if (best) out.push({ type: "fix", label: best, q: best, count: countMatches(list, best), score: 1 });
    }
    return out;
  }

  /* what to show before anybody types */
  function startItems() {
    var items = [], t = T();
    readRecent().slice(0, 6).forEach(function (r) { items.push({ type: "recent", label: r, q: r }); });
    var list = allListings().filter(function (l) { return !l.demo; });
    var groupsSeen = {}, tally = {};
    list.forEach(function (l) {
      var nm = norm(l.name); if (!nm) return;
      var key = nm, label = String(l.name).trim();
      var g = groupsFor(nm, false);
      if (!g.length) nm.split(" ").some(function (w) { var gg = groupsFor(w, false); if (gg.length) { g = gg; return true; } return false; });
      if (g.length) { key = "g" + g[0]; label = names[g[0]]; label = label.charAt(0).toUpperCase() + label.slice(1); }
      var e = tally[key] = tally[key] || { label: label, q: label, n: 0, last: 0 };
      e.n++; e.last = Math.max(e.last, Number(l.createdAt) || 0);
    });
    var popular = Object.keys(tally).map(function (k) { return tally[k]; })
      .sort(function (a, b) { return b.n - a.n || b.last - a.last; }).slice(0, 6);
    popular.forEach(function (p) { items.push({ type: "popular", label: p.label, q: p.q, count: p.n }); });
    if (!popular.length) {
      var cats = categories();
      cats.forEach(function (c) {
        var n = list.filter(function (l) { return norm(l.category) === norm(c); }).length;
        if (n) items.push({ type: "category", label: c, q: c, count: n, browse: true });
      });
      items = items.slice(0, 12);
    }
    return items;
  }

  /* ------------------------------------------------------------------ drawing */
  var STYLE =
    ".mbs-box{position:absolute;z-index:40;box-sizing:border-box;max-height:min(70vh,460px);overflow:auto;padding:6px;border:1px solid var(--line-strong,#cfd9c4);border-radius:16px;background:var(--surface,#fff);color:var(--ink,#1c2a1f);box-shadow:0 14px 38px rgba(0,0,0,.22);overscroll-behavior:contain;text-align:left}" +
    ".mbs-box[hidden]{display:none}" +
    ".mbs-head{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 8px 2px;font-size:.74rem;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:var(--muted,#5f6f60)}" +
    ".mbs-head button{min-height:36px;padding:0 10px;border:0;border-radius:8px;background:transparent;color:var(--green-700,#2f6b3a);font:inherit;font-size:.8rem;font-weight:800;text-transform:none;letter-spacing:0;cursor:pointer}" +
    ".mbs-row{display:flex;align-items:stretch;border-radius:12px}" +
    ".mbs-opt{flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:12px;min-height:48px;padding:6px 10px;border-radius:12px;cursor:pointer;font-size:1rem;line-height:1.25}" +
    ".mbs-opt.on,.mbs-opt:hover{background:var(--green-50,#eef5e8)}" +
    "html[data-theme=dark] .mbs-opt.on,html[data-theme=dark] .mbs-opt:hover{background:rgba(143,192,126,.14)}" +
    ".mbs-ico{flex:0 0 auto;width:20px;height:20px;color:var(--muted,#5f6f60)}" +
    ".mbs-main{flex:1 1 auto;min-width:0;display:flex;flex-direction:column}" +
    ".mbs-label{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}" +
    ".mbs-label strong{font-weight:800}" +
    ".mbs-note{font-size:.78rem;color:var(--muted,#5f6f60)}" +
    ".mbs-tag{flex:0 0 auto;font-size:.78rem;font-weight:700;color:var(--muted,#5f6f60);white-space:nowrap}" +
    ".mbs-x{flex:0 0 auto;width:44px;border:0;border-radius:12px;background:transparent;color:var(--muted,#5f6f60);font:inherit;font-size:1.25rem;cursor:pointer}" +
    ".mbs-x:hover{background:var(--green-50,#eef5e8);color:var(--ink,#1c2a1f)}" +
    ".mbs-empty{margin:6px 8px 4px;padding:10px 12px;border-radius:12px;background:var(--green-50,#eef5e8);font-size:.92rem}" +
    "html[data-theme=dark] .mbs-empty{background:rgba(143,192,126,.12)}" +
    ".mbs-empty a{display:inline-block;margin-top:6px;font-weight:800;color:var(--green-700,#2f6b3a);text-decoration:underline;text-underline-offset:3px}" +
    "html[data-theme=dark] .mbs-empty a,html[data-theme=dark] .mbs-head button{color:#9fd08d}" +
    ".mbs-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}" +
    ".mbs-opt:focus-visible,.mbs-x:focus-visible,.mbs-head button:focus-visible{outline:3px solid #8fc07e;outline-offset:-2px}" +
    "html.mb-easy .mbs-opt{min-height:60px;font-size:1.12rem}html.mb-easy .mbs-x{width:56px}html.mb-easy .mbs-head{font-size:.9rem}";

  // Mavuno theme: forest green, maize gold, cream.
  STYLE +=
    ".mbs-box{padding:0 8px 0;border:2px solid #2f6b3d;border-radius:20px;background:#fdfbf2;box-shadow:0 18px 44px rgba(16,50,28,.3)}" +
    ".mbs-brand{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:10px;margin:0 -8px 6px;padding:10px 14px;background:linear-gradient(120deg,#163d26,#2f6b3d);color:#fff;border-bottom:4px solid #e9b949}" +
    ".mbs-brand img{width:34px;height:34px;padding:3px;border-radius:50%;background:#fff;object-fit:contain}" +
    ".mbs-brand b{display:block;font-size:.98rem;line-height:1.2}" +
    ".mbs-brand small{display:block;font-size:.74rem;color:#f6dc92}" +
    ".mbs-foot{margin:8px -8px 0;padding:8px;text-align:center;font-size:.72rem;font-weight:800;letter-spacing:.06em;background:#f3edd5;color:#24502f}" +
    ".mbs-head{color:#7a5a08}" +
    ".mbs-row{margin-bottom:4px}" +
    ".mbs-opt{border:1px solid #e8e2c8;background:#fff;border-radius:14px}" +
    ".mbs-opt.on,.mbs-opt:hover{background:#eef5e4;border-color:#2f6b3d;box-shadow:inset 4px 0 0 #e9b949}" +
    ".mbs-ico{width:38px;height:38px;display:grid;place-items:center;border-radius:50%;background:#f6eecd;color:#2f6b3d}" +
    ".mbs-label strong{color:#1f6b35}" +
    ".mbs-tag{padding:3px 9px;border-radius:999px;background:#eaf3e0;color:#24502f}" +
    "html[data-theme=dark] .mbs-box{background:#101a13;border-color:#3d7a4c}" +
    "html[data-theme=dark] .mbs-opt{background:#17251b;border-color:#2b4232}" +
    "html[data-theme=dark] .mbs-opt.on,html[data-theme=dark] .mbs-opt:hover{background:#20372a;border-color:#8fc07e}" +
    "html[data-theme=dark] .mbs-ico{background:#2b3a22;color:#f0d48a}" +
    "html[data-theme=dark] .mbs-head{color:#f0d48a}" +
    "html[data-theme=dark] .mbs-label strong{color:#9fd08d}" +
    "html[data-theme=dark] .mbs-tag,html[data-theme=dark] .mbs-foot{background:#1f3426;color:#cfe6c4}" +
    "@media (max-width:420px){.mbs-tag{display:none}}" +
    "@media (prefers-reduced-motion:no-preference){.mbs-box:not([hidden]){animation:mbsSprout .18s ease-out}@keyframes mbsSprout{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}}";

  var st = document.createElement("style"); st.id = "mbs-style"; st.textContent = STYLE; document.head.appendChild(st);

  var anchor = input.closest(".search-box") || input.parentElement;
  var host = anchor.parentElement;
  if (host && getComputedStyle(host).position === "static") host.style.position = "relative";

  var box = document.createElement("div");
  box.className = "mbs-box"; box.id = "mbsBox"; box.hidden = true; box.setAttribute("role", "listbox"); box.setAttribute("aria-label", "Search suggestions");
  anchor.insertAdjacentElement("afterend", box);
  var live = document.createElement("div"); live.className = "mbs-sr"; live.setAttribute("aria-live", "polite"); live.setAttribute("role", "status");
  anchor.insertAdjacentElement("afterend", live);

  input.setAttribute("role", "combobox");
  input.setAttribute("aria-autocomplete", "list");
  input.setAttribute("aria-haspopup", "listbox");
  input.setAttribute("aria-controls", "mbsBox");
  input.setAttribute("aria-expanded", "false");

  var items = [], active = -1, isOpen = false;

  // Drawn icons: sprout for produce, basket for a category, pin for a county, clock for a past search.
  var ICONS = {
    produce: '<path d="M12 21v-9M12 12C12 8 9 6 4 6c0 4 3 6 8 6zM12 10c0-4 3-6 8-6 0 4-3 6-8 6zM7 21h10"/>',
    category: '<path d="M4 10h16l-1.6 9H5.6zM8 10l3-6M16 10l-3-6M9.5 13.5v2M14.5 13.5v2"/>',
    county: '<path d="M12 21s7-5.2 7-11a7 7 0 1 0-14 0c0 5.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    recent: '<path d="M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7v5l3 2"/>'
  };
  function icon(it) {
    var s = document.createElement("span"); s.className = "mbs-ico"; s.setAttribute("aria-hidden", "true");
    // fixed internal markup only, never user text
    s.innerHTML = '<svg viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[it.type] || ICONS.produce) + "</svg>";
    return s;
  }

  // bold the part the person already typed. Built with text nodes, so a seller's product name can never inject HTML.
  function labelNode(text, typed) {
    var span = document.createElement("span"); span.className = "mbs-label"; span.setAttribute("dir", "auto");
    var t = norm(typed), at = t ? String(text).toLowerCase().indexOf(String(typed).trim().toLowerCase()) : -1;
    if (at >= 0 && String(typed).trim()) {
      var n = String(typed).trim().length;
      span.append(document.createTextNode(text.slice(0, at)));
      var b = document.createElement("strong"); b.textContent = text.slice(at, at + n); span.append(b);
      span.append(document.createTextNode(text.slice(at + n)));
    } else span.textContent = text;
    return span;
  }

  function head(text, clearFn) {
    var h = document.createElement("div"); h.className = "mbs-head"; h.setAttribute("role", "presentation");
    var s = document.createElement("span"); s.textContent = text; h.append(s);
    if (clearFn) {
      var b = document.createElement("button"); b.type = "button"; b.setAttribute("data-no-guard", ""); b.textContent = T().clear;
      b.addEventListener("pointerdown", function (e) { e.preventDefault(); });
      b.addEventListener("click", function () { clearFn(); draw(); });
      h.append(b);
    }
    return h;
  }

  function draw() {
    var t = T(), typed = input.value, q = norm(typed);
    items = q ? suggest(typed) : startItems();
    box.textContent = "";
    active = -1;
    var idx = 0;

    var brand = document.createElement("div"); brand.className = "mbs-brand"; brand.setAttribute("role", "presentation");
    var logo = document.createElement("img"); logo.src = "images/logo-mark.png"; logo.alt = "";
    var words = document.createElement("span"), title = document.createElement("b"), sub = document.createElement("small");
    title.textContent = t.brand; sub.textContent = t.tagline; words.append(title, sub); brand.append(logo, words); box.append(brand);

    function addRow(it) {
      var row = document.createElement("div"); row.className = "mbs-row"; row.setAttribute("role", "presentation");
      var o = document.createElement("div"); o.className = "mbs-opt"; o.id = "mbs-opt-" + idx; o.setAttribute("role", "option");
      o.setAttribute("aria-selected", "false"); o.dataset.i = String(idx);
      o.append(icon(it));
      var main = document.createElement("span"); main.className = "mbs-main";
      main.append(labelNode(it.label, it.type === "recent" || it.type === "popular" ? "" : typed));
      var note = "";
      if (it.type === "fix") note = t.didYouMean + "?";
      else if (it.type === "term" && it.note) { note = it.note + " = " + it.label; main.firstChild.textContent = it.label; }   // alias explained underneath
      else if (it.type === "category" && it.note) note = it.note + " = " + it.label;
      if (note) { var n = document.createElement("span"); n.className = "mbs-note"; n.textContent = note; main.append(n); }
      o.append(main);
      var tag = document.createElement("span"); tag.className = "mbs-tag";
      if (it.type === "category") tag.textContent = it.count ? it.count + " " + (it.count === 1 ? t.listing : t.listings) : t.category;
      else if (it.type === "county") tag.textContent = t.county;
      else if (it.type === "term" || it.type === "popular" || it.type === "fix") tag.textContent = it.count ? it.count + " " + (it.count === 1 ? t.listing : t.listings) : (it.count === 0 ? t.noListings : "");
      if (tag.textContent) o.append(tag);
      row.append(o);
      if (it.type === "recent") {
        var x = document.createElement("button"); x.type = "button"; x.className = "mbs-x"; x.textContent = "\u00d7";
        x.setAttribute("aria-label", t.remove + ": " + it.label); x.setAttribute("data-no-guard", ""); x.tabIndex = -1;
        x.addEventListener("pointerdown", function (e) { e.preventDefault(); });
        x.addEventListener("click", function (e) { e.stopPropagation(); forget(it.q); draw(); });
        row.append(x);
      }
      box.append(row); idx++;
    }

    if (!q) {
      var rec = items.filter(function (i) { return i.type === "recent"; });
      var rest = items.filter(function (i) { return i.type !== "recent"; });
      if (rec.length) { box.append(head(t.recent, function () { writeRecent([]); })); rec.forEach(addRow); }
      if (rest.length) { box.append(head(rest[0].browse ? t.browse : t.popular)); rest.forEach(addRow); }
    } else {
      items.forEach(addRow);
      var anyReal = items.some(function (i) { return (i.type === "term" || i.type === "fix") && i.count > 0; });
      var hasPlace = items.some(function (i) { return i.type === "category" || i.type === "county"; });
      if (!anyReal && !hasPlace && q.length >= 2) {
        var e = document.createElement("div"); e.className = "mbs-empty"; e.setAttribute("role", "presentation");
        e.append(document.createTextNode(t.none + " "));
        var a = document.createElement("a"); a.href = "buyer-requests.html"; a.textContent = t.request; e.append(a);
        box.append(e);
      }
    }
    var has = idx > 0 || box.querySelector(".mbs-empty");
    var foot = document.createElement("div"); foot.className = "mbs-foot"; foot.setAttribute("role", "presentation"); foot.textContent = t.foot; box.append(foot);
    if (has) show(); else hide();
    live.textContent = has ? t.count(idx) : "";
  }

  function place() {
    box.style.left = anchor.offsetLeft + "px";
    box.style.top = (anchor.offsetTop + anchor.offsetHeight + 6) + "px";
    box.style.width = Math.max(anchor.offsetWidth, 280) + "px";
    var over = host.clientWidth - (anchor.offsetLeft + Math.max(anchor.offsetWidth, 280));
    if (over < 0) box.style.left = Math.max(0, anchor.offsetLeft + over) + "px";
  }
  function show() { place(); box.hidden = false; isOpen = true; input.setAttribute("aria-expanded", "true"); }
  function hide() { box.hidden = true; isOpen = false; active = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }

  function setActive(i) {
    var opts = box.querySelectorAll(".mbs-opt");
    if (!opts.length) return;
    active = (i + opts.length) % opts.length;
    [].forEach.call(opts, function (o, n) { o.classList.toggle("on", n === active); o.setAttribute("aria-selected", n === active ? "true" : "false"); });
    input.setAttribute("aria-activedescendant", opts[active].id);
    opts[active].scrollIntoView({ block: "nearest" });
  }

  function scrollToResults() {
    var m = document.getElementById("marketplace");
    if (m && m.scrollIntoView) m.scrollIntoView({ behavior: window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" });
  }
  function fire(el, type) { el.dispatchEvent(new Event(type, { bubbles: true })); }

  function choose(i) {
    var it = items[i]; if (!it) return;
    hide();
    if (it.type === "category") {
      input.value = ""; fire(input, "input");
      if (window.MBApp && window.MBApp.selectCategory) window.MBApp.selectCategory(it.q);
    } else if (it.type === "county") {
      var sel = document.getElementById("locationFilter");
      if (sel) { sel.value = it.q; fire(sel, "change"); }
      input.value = ""; fire(input, "input");
      scrollToResults();
    } else {
      input.value = it.q; fire(input, "input");
      remember(it.q);
      scrollToResults();
    }
    input.blur();   // closes the phone keyboard so the results are visible
  }

  box.addEventListener("pointerdown", function (e) { if (e.target.closest(".mbs-opt")) e.preventDefault(); });   // keep focus in the box
  box.addEventListener("click", function (e) {
    var o = e.target.closest(".mbs-opt"); if (o) choose(Number(o.dataset.i));
  });
  box.addEventListener("pointermove", function (e) {
    var o = e.target.closest(".mbs-opt"); if (o && Number(o.dataset.i) !== active) setActive(Number(o.dataset.i));
  });

  var timer = null;
  input.addEventListener("focus", function () { draw(); });
  input.addEventListener("click", function () { if (!isOpen) draw(); });
  input.addEventListener("input", function () {
    clearTimeout(timer); timer = setTimeout(draw, 70);
    clearTimeout(idle);
    var v = input.value;
    idle = setTimeout(function () {       // somebody who stops typing for a moment has probably searched: remember it, if it found something
      if (norm(v).length >= 3 && input.value === v && countMatches(allListings(), v) > 0) remember(v);
    }, 1800);
  });
  var idle = null;
  input.addEventListener("search", function () { if (!input.value) draw(); });
  input.addEventListener("keydown", function (e) {
    var k = e.key;
    if (k === "ArrowDown") { e.preventDefault(); if (!isOpen) draw(); setActive(active + 1); }
    else if (k === "ArrowUp") { e.preventDefault(); if (!isOpen) draw(); setActive(active < 0 ? -1 : active - 1); }
    else if (k === "Enter") {
      if (isOpen && active >= 0) { e.preventDefault(); choose(active); }
      else { remember(input.value); hide(); scrollToResults(); }
    }
    else if (k === "Escape") { if (isOpen) { e.preventDefault(); e.stopPropagation(); hide(); } }
    else if (k === "Tab") hide();
    else if ((k === "Delete" || k === "Backspace") && isOpen && active >= 0 && items[active] && items[active].type === "recent" && e.shiftKey) {
      e.preventDefault(); forget(items[active].q); draw();
    }
  });
  input.addEventListener("blur", function () { setTimeout(function () { if (document.activeElement !== input) hide(); }, 120); });
  document.addEventListener("pointerdown", function (e) { if (isOpen && !box.contains(e.target) && e.target !== input) hide(); });
  window.addEventListener("resize", function () { if (isOpen) place(); });

  window.MBSearch.suggest = suggest;
})();
