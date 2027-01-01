"use strict";
/* MavunoBridge page translator (every page).
   Looks for text that matches a phrase in the table below and swaps it for the visitor's language:
   English, Kiswahili or Sheng. It also handles placeholders, tooltips and screen-reader labels.
   Words not in the table stay as they are. To fix or add a translation, edit the table at the bottom of this file:
   each line is ["English", "Sheng", "Kiswahili"]. Text typed by people (messages, listings) is never changed. */
(() => {
  if (window.MBI18N) return;
  const KEY = "mavunobridge_language_v2";
  const code = () => { try { const v = (localStorage.getItem(KEY) || "").replace(/"/g, ""); return v === "en" || v === "sw" ? v : "mix"; } catch (e) { return "mix"; } };
  const ws = s => s.replace(/\s+/g, " ").trim();
  const index = new Map();
  function addPhrases(rows) {
    rows.forEach(r => {
      if (r[0].charAt(0) === "^") {
        const en = r[0].slice(1).replace(/^\s+/, ""), sw = (r[2] || r[1] || "").replace(/^\^/, ""), sh = r[1] === "=" || !r[1] ? sw : r[1];
        prefixes.push({ en, mix: sh.replace(/^\^/, ""), sw });
        return;
      }
      const en = ws(r[0]), sw = ws(r[2] || r[1] || r[0]), sh = ws(r[1] === "=" || !r[1] ? sw : r[1]);
      const e = { en, mix: sh, sw };
      [en, sh, sw].concat((r[3] || []).map(ws)).forEach(p => { if (p && !index.has(p)) index.set(p, e); });
    });
  }
  const prefixes = [];   // rows starting with ^ match the START of a text (for messages like "Could not save: <reason>")
  const SKIP = "script,style,noscript,textarea,input,[contenteditable='true'],.message-bubble,[data-i18n],[data-no-i18n]";
  function node(n, lang) {
    const raw = n.nodeValue; if (!raw || !/\S/.test(raw)) return;
    const p = n.parentElement; if (!p || p.closest(SKIP)) return;
    const key = ws(raw); const e = index.get(key);
    if (!e) {
      const bare = key.match(/^([+✓]\s*)?(.*?)(\s*[→←])?$/);
      if (bare && (bare[1] || bare[3])) {
        const b = index.get(bare[2]), to = b && (b[lang] || b.en);
        if (to && to !== bare[2]) { n.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, () => (bare[1] || "") + to + (bare[3] || "")); return; }
      }
      for (const pr of prefixes) {
        for (const from of [pr.en, pr.mix, pr.sw]) {
          if (from && key.indexOf(from) === 0 && from !== (pr[lang] || pr.en)) { n.nodeValue = raw.replace(from, pr[lang] || pr.en); return; }
        }
      }
      return;
    }
    const next = e[lang] || e.en; if (next === key) return;
    n.nodeValue = raw.replace(/\S[\s\S]*\S|\S/, next);
  }
  const ATTRS = ["placeholder", "aria-label", "title", "alt"];
  function attrs(el, lang) {
    if (el.closest && el.closest("[data-no-i18n]")) return;
    ATTRS.forEach(a => {
      const v = el.getAttribute && el.getAttribute(a); if (!v) return;
      const e = index.get(ws(v)); if (e) { const next = e[lang] || e.en; if (next !== v) el.setAttribute(a, next); }
    });
  }
  function walk(root, lang) {
    if (!root) return;
    if (root.nodeType === 3) return node(root, lang);
    if (root.nodeType !== 1) return;
    if (root.matches && root.matches("script,style,noscript")) return;
    attrs(root, lang);
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) node(tw.currentNode, lang);
    if (root.querySelectorAll) root.querySelectorAll(ATTRS.map(a => "[" + a + "]").join(",")).forEach(el => attrs(el, lang));
  }
  function title(lang) {
    const parts = document.title.split(" | ");
    const e = index.get(ws(parts[0]));
    if (e) { parts[0] = e[lang] || e.en; const t = parts.join(" | "); if (t !== document.title) document.title = t; }
  }
  let lang = code(), queued = new Set(), raf = 0;
  function flush() {
    raf = 0; lang = code(); const q = [...queued]; queued.clear();
    q.forEach(n => { if (n.isConnected) walk(n, lang); });
  }
  function all() { lang = code(); document.documentElement.lang = lang === "en" ? "en" : "sw"; walk(document.body, lang); title(lang); }
  function start() {
    all();
    new MutationObserver(ms => {
      ms.forEach(m => { m.addedNodes.forEach(n => queued.add(n)); if (m.type === "characterData") queued.add(m.target); });
      if (!raf) raf = requestAnimationFrame(flush);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
    document.addEventListener("change", e => { if (e.target && e.target.id === "languageSelect") setTimeout(all, 30); }, true);
    document.addEventListener("mavuno:languagechange", () => setTimeout(all, 0));
    window.addEventListener("storage", e => { if (e.key === KEY) all(); });
  }
  window.MBI18N = {
    code, add: rows => { addPhrases(rows); all(); },
    /* t("English text") gives the phrase in the visitor's language (or the same text when unknown) */
    t: s => { const e = index.get(ws(String(s))); return e ? (e[code()] || e.en) : s; },
    refresh: all
  };
  window.__MB_PHRASES__ = [
[
"Kituo cha SACCO",
"=",
"Kituo cha SACCO"
],
[
"My account",
"Akaunti yangu",
"Akaunti yangu"
],
[
"Who you are, how you sign in, and your data. Looks and privacy choices are in",
"Wewe ni nani, unavyoingia, na data yako. Mwonekano na chaguo za faragha ziko kwenye",
"Wewe ni nani, jinsi unavyoingia, na data yako. Mwonekano na chaguo za faragha ziko kwenye"
],
[
"Settings",
"Mipangilio",
"Mipangilio"
],
[
"Please sign in to manage or delete your account.",
"Ingia ili udhibiti au ufute akaunti yako.",
"Tafadhali ingia ili kusimamia au kufuta akaunti yako."
],
[
"Sign in",
"Ingia",
"Ingia"
],
[
"Your profile",
"Wasifu wako",
"Wasifu wako"
],
[
"Change photo",
"Badilisha picha",
"Badilisha picha"
],
[
"Remove",
"Ondoa",
"Ondoa"
],
[
"JPG, PNG or WebP. It is cropped to a square.",
"JPG, PNG au WebP. Inakatwa iwe mraba.",
"JPG, PNG au WebP. Hukatwa kuwa mraba."
],
[
"Username",
"Jina la mtumiaji",
"Jina la mtumiaji"
],
[
"3 to 20 letters, numbers, _ or . This is how people find and invite you.",
"Herufi 3 hadi 20, nambari, _ au . Hivi ndivyo watu wanakutafuta na kukualika.",
"Herufi 3 hadi 20, nambari, _ au . Hivi ndivyo watu wanavyokutafuta na kukualika."
],
[
"Short bio (optional)",
"Maelezo mafupi yako (si lazima)",
"Maelezo mafupi kukuhusu (si lazima)"
],
[
"Save profile",
"Hifadhi wasifu",
"Hifadhi wasifu"
],
[
"Your information",
"Maelezo yako",
"Taarifa zako"
],
[
"Loading your details...",
"Inaleta maelezo yako...",
"Inapakia taarifa zako..."
],
[
"Correct your details",
"Sahihisha maelezo yako",
"Sahihisha taarifa zako"
],
[
"Name",
"Jina",
"Jina"
],
[
"Phone number (shown to signed-in people so buyers can reach you)",
"Nambari ya simu (inaonekana kwa walioingia ili wanunuzi wakupate)",
"Nambari ya simu (huonekana kwa watu walioingia ili wanunuzi wakupate)"
],
[
"Save changes",
"Hifadhi mabadiliko",
"Hifadhi mabadiliko"
],
[
"Security",
"Usalama",
"Usalama"
],
[
"Change password",
"Badilisha nenosiri",
"Badilisha nenosiri"
],
[
"New password (8+ characters)",
"Nenosiri jipya (herufi 8 au zaidi)",
"Nenosiri jipya (herufi 8 au zaidi)"
],
[
"Repeat new password",
"Rudia nenosiri jipya",
"Rudia nenosiri jipya"
],
[
"Update password",
"Weka nenosiri jipya",
"Sasisha nenosiri"
],
[
"Two-factor sign-in",
"Kuingia kwa hatua mbili",
"Kuingia kwa hatua mbili"
],
[
"Two-factor sign-in is not available right now.",
"Kuingia kwa hatua mbili hakupatikani sasa hivi.",
"Kuingia kwa hatua mbili hakupatikani kwa sasa."
],
[
"Two-factor adds a code step when you sign in with your password. Keep your phone safe, and write down the key shown during setup in a safe place in case you lose the phone.",
"Hatua mbili inaongeza msimbo ukiingia na nenosiri. Linda simu yako, na uandike ufunguo unaoonyeshwa wakati wa kuweka mahali salama ukipoteza simu.",
"Hatua mbili huongeza hatua ya msimbo unapoingia kwa nenosiri. Linda simu yako, na uandike ufunguo unaoonyeshwa wakati wa kuweka mahali salama endapo utapoteza simu."
],
[
"Download a copy of your data",
"Pakua nakala ya data yako",
"Pakua nakala ya data yako"
],
[
"Get a file with your profile, listings, requests, orders, messages, reviews and notifications that you can see on MavunoBridge.",
"Pata faili yenye wasifu wako, mali ulizoweka, maombi, oda, jumbe, maoni na arifa unazoona kwenye MavunoBridge.",
"Pata faili yenye wasifu wako, bidhaa ulizoweka, maombi, oda, ujumbe, maoni na arifa unazoweza kuona kwenye MavunoBridge."
],
[
"Download my data",
"Pakua data yangu",
"Pakua data yangu"
],
[
"Messages from us",
"Jumbe kutoka kwetu",
"Ujumbe kutoka kwetu"
],
[
"We do not send marketing emails or text messages. The only emails you get are ones you ask for, such as sign-in confirmation and password reset, so there is nothing to switch off.",
"Hatutumi barua pepe wala SMS za matangazo. Barua pepe pekee unazopata ni zile unazoomba, kama uthibitisho wa kuingia na kuweka nenosiri upya, kwa hivyo hakuna cha kuzima.",
"Hatutumi barua pepe wala ujumbe wa matangazo. Barua pepe unazopata ni zile unazoomba tu, kama uthibitisho wa kuingia na kuweka upya nenosiri, kwa hivyo hakuna cha kuzima."
],
[
"Privacy choices",
"Chaguo za faragha",
"Chaguo za faragha"
],
[
"Analytics is off unless you allow it.",
"Takwimu za matumizi zimezimwa mpaka uziruhusu.",
"Uchanganuzi umezimwa isipokuwa uuruhusu."
],
[
"Open cookie settings",
"Fungua mipangilio ya vidakuzi",
"Fungua mipangilio ya vidakuzi"
],
[
"Privacy Policy",
"Sera ya Faragha",
"Sera ya Faragha"
],
[
"Cookie policy",
"Sera ya vidakuzi",
"Sera ya vidakuzi"
],
[
"Help Centre",
"Kituo cha Msaada",
"Kituo cha Msaada"
],
[
"Delete my account",
"Futa akaunti yangu",
"Futa akaunti yangu"
],
[
"This permanently deletes:",
"Hii inafuta kabisa:",
"Hii hufuta kabisa:"
],
[
"your profile, name and phone number",
"wasifu wako, jina na nambari ya simu",
"wasifu wako, jina na nambari ya simu"
],
[
"all your listings and their photos",
"mali zako zote ulizoweka na picha zake",
"bidhaa zako zote ulizoweka na picha zake"
],
[
"your messages, orders, reviews, requests and notifications",
"jumbe zako, oda, maoni, maombi na arifa",
"ujumbe wako, oda, maoni, maombi na arifa"
],
[
"your sign-in (email and Google link)",
"akaunti yako ya kuingia (barua pepe na kiungo cha Google)",
"njia yako ya kuingia (barua pepe na kiungo cha Google)"
],
[
"It",
"Hii",
"Hatua hii"
],
[
"cannot be undone",
"haiwezi kurudishwa",
"haiwezi kutenduliwa"
],
[
". Orders and messages that belong to your listings are removed for the other person too. No money is involved: MavunoBridge holds no payments and has no subscription to cancel.",
". Oda na jumbe za mali zako zinaondolewa kwa yule mwingine pia. Hakuna doh inayohusika: MavunoBridge haishikilii malipo wala haina usajili wa kughairi.",
". Oda na ujumbe wa bidhaa zako huondolewa kwa mtu mwingine pia. Hakuna pesa inayohusika: MavunoBridge haishikilii malipo na haina usajili wa kughairi."
],
[
"If you are in a SACCO group, the page will ask you to email us first so the group's records stay correct.",
"Ukiwa kwenye kikundi cha SACCO, ukurasa utakuomba utuandikie barua pepe kwanza ili rekodi za kikundi zibaki sawa.",
"Ukiwa kwenye kikundi cha SACCO, ukurasa utakuomba utuandikie barua pepe kwanza ili rekodi za kikundi zibaki sahihi."
],
[
"Type",
"Andika",
"Andika"
],
[
"to confirm",
"ili kuthibitisha",
"ili kuthibitisha"
],
[
"Delete my account and data",
"Futa akaunti na data yangu",
"Futa akaunti na data yangu"
],
[
"Read the Privacy Policy",
"Soma Sera ya Faragha",
"Soma Sera ya Faragha"
],
[
"Your cookie choices",
"Chaguo zako za vidakuzi",
"Chaguo zako za vidakuzi"
],
[
"We use essential storage so the site works (sign-in, cart, language). May we also use Google Analytics to count visits? It is off unless you say yes, and it never sees your messages or personal details. No advertising cookies.",
"Tunatumia hifadhi muhimu ili tovuti ifanye kazi (kuingia, kikapu, lugha). Tunaweza pia kutumia Google Analytics kuhesabu wageni? Imezimwa mpaka useme ndio, na haioni jumbe zako wala maelezo binafsi. Hakuna vidakuzi vya matangazo.",
"Tunatumia hifadhi muhimu ili tovuti ifanye kazi (kuingia, kikapu, lugha). Je, tunaweza pia kutumia Google Analytics kuhesabu wageni? Imezimwa isipokuwa useme ndiyo, na haioni ujumbe wako wala taarifa binafsi. Hakuna vidakuzi vya matangazo."
],
[
"Reject optional",
"Kataa vya hiari",
"Kataa vya hiari"
],
[
"Accept all",
"Kubali vyote",
"Kubali vyote"
],
[
"Customize",
"Chagua mwenyewe",
"Binafsisha"
],
[
"What you grow or buy, and where.",
"Unachokuza au kununua, na wapi.",
"Unachokuza au kununua, na wapi."
],
[
"MavunoBridge home",
"Nyumbani MavunoBridge",
"Ukurasa wa mwanzo wa MavunoBridge"
],
[
"Open navigation",
"Fungua menyu",
"Fungua menyu"
],
[
"Main navigation",
"Menyu kuu",
"Menyu kuu"
],
[
"Choose language",
"Chagua lugha",
"Chagua lugha"
],
[
"Cookie choices",
"Chaguo za vidakuzi",
"Chaguo za vidakuzi"
],
[
"Account and privacy",
"Akaunti na faragha",
"Akaunti na faragha"
],
[
"BUYER AND FARMER CONNECTIONS",
"MUUNGANO WA WANUNUZI NA WAKULIMA",
"MUUNGANISHO WA WANUNUZI NA WAKULIMA"
],
[
"Post what you need.",
"Weka unachohitaji.",
"Weka unachohitaji."
],
[
"Find the right harvest.",
"Pata mavuno unayotaka.",
"Pata mavuno sahihi."
],
[
"Post the product you are looking for, then farmers can see what buyers need and get in touch.",
"Weka ombi la bidhaa unatafuta, kisha wakulima wataona wanunuzi wanataka nini na kukupata.",
"Weka ombi la bidhaa unayotafuta, kisha wakulima wataona wanunuzi wanahitaji nini na kuwasiliana nawe.",
[
"Weka ombi la bidhaa unatafuta, then farmers can see what buyers need and get in touch."
]
],
[
"REQUEST BOARD",
"UKUTA WA MAOMBI",
"BODI YA MAOMBI"
],
[
"Buyer requests",
"Maombi ya wanunuzi",
"Maombi ya wanunuzi"
],
[
"Describe the product, quantity and county to help farmers understand your needs.",
"Elezea bidhaa, kiasi na kaunti ili wakulima waelewe unachohitaji.",
"Eleza bidhaa, kiasi na kaunti ili kuwasaidia wakulima kuelewa mahitaji yako."
],
[
"Post a request",
"Weka ombi",
"Weka ombi"
],
[
"Share only contact details you are comfortable showing to other users.",
"Weka tu mawasiliano ambayo uko sawa na watu wengine kuyaona.",
"Weka tu mawasiliano ambayo uko huru kuwaonyesha watumiaji wengine."
],
[
"Choose county",
"Chagua kaunti",
"Chagua kaunti"
],
[
"Sale type",
"Aina ya mauzo",
"Aina ya mauzo"
],
[
"Bulk",
"Kwa wingi",
"Kwa wingi"
],
[
"Retail",
"Rejareja",
"Rejareja"
],
[
"Either",
"Yoyote",
"Yoyote"
],
[
"Quantity needed",
"Kiasi kinachohitajika",
"Kiasi kinachohitajika"
],
[
"Needed by (optional)",
"Inahitajika kufikia (si lazima)",
"Inahitajika kufikia (si lazima)"
],
[
"Contact (optional)",
"Mawasiliano (si lazima)",
"Mawasiliano (si lazima)"
],
[
"Extra details",
"Maelezo ya ziada",
"Maelezo ya ziada"
],
[
"Current requests",
"Maombi ya sasa",
"Maombi ya sasa"
],
[
"What buyers are looking for right now.",
"Wanunuzi wanatafuta nini sasa hivi.",
"Kile wanunuzi wanachotafuta sasa hivi."
],
[
"No buyer requests yet. Post the first one.",
"Hakuna maombi ya wanunuzi bado. Weka la kwanza.",
"Hakuna maombi ya wanunuzi bado. Weka la kwanza."
],
[
"Support notes",
"Maelezo ya msaada",
"Maelezo ya msaada"
],
[
"Save a private reminder or question on this device. It is not sent to anyone.",
"Hifadhi kikumbusho au swali la siri kwenye kifaa hiki. Halitumwi kwa yeyote.",
"Hifadhi kikumbusho au swali la faragha kwenye kifaa hiki. Halitumwi kwa mtu yeyote."
],
[
"Note",
"Maelezo",
"Dokezo"
],
[
"Save note",
"Hifadhi dokezo",
"Hifadhi dokezo"
],
[
"No support notes saved.",
"Hakuna maelezo yaliyohifadhiwa.",
"Hakuna madokezo ya msaada yaliyohifadhiwa."
],
[
"Already found your product?",
"Umeshapata bidhaa yako?",
"Umeshapata bidhaa yako?"
],
[
"Return to the marketplace to browse sample sellers and listings.",
"Rudi sokoni kuangalia wauzaji na mali.",
"Rudi sokoni kuvinjari wauzaji na bidhaa."
],
[
"For your safety, confirm the seller and inspect the goods before you pay. MavunoBridge does not handle payments.",
"Kwa usalama wako, hakikisha muuzaji na ukague mali kabla ya kulipa. MavunoBridge haishughulikii malipo.",
"Kwa usalama wako, thibitisha muuzaji na ukague bidhaa kabla ya kulipa. MavunoBridge haishughulikii malipo."
],
[
"© 2027 MavunoBridge. All rights reserved. · Made for Kenyan agriculture.",
"© 2027 MavunoBridge. Haki zote zimehifadhiwa. · Imetengenezwa kwa kilimo cha Kenya.",
"© 2027 MavunoBridge. Haki zote zimehifadhiwa. · Imetengenezwa kwa kilimo cha Kenya."
],
[
"Terms and Conditions",
"Masharti na Vigezo",
"Masharti na Vigezo"
],
[
"Buyer and Seller Agreements",
"Makubaliano ya Mnunuzi na Muuzaji",
"Makubaliano ya Mnunuzi na Muuzaji"
],
[
"Refunds and disputes",
"Marejesho na migogoro",
"Marejesho na migogoro"
],
[
"AI disclaimer",
"Tahadhari kuhusu AI",
"Tahadhari kuhusu AI"
],
[
"Listing rules",
"Sheria za kuweka mali",
"Sheria za kuweka bidhaa"
],
[
"Cookie settings",
"Mipangilio ya vidakuzi",
"Mipangilio ya vidakuzi"
],
[
"Save data: off",
"Kuokoa data: imezimwa",
"Kuokoa data: imezimwa"
],
[
"Save data: on",
"Kuokoa data: imewashwa",
"Kuokoa data: imewashwa"
],
[
"Guide",
"Mwongozo",
"Mwongozo"
],
[
"Farmer Guide",
"Mwongozo wa Mkulima",
"Mwongozo wa Mkulima"
],
[
"Choose your guide",
"Chagua mwongozo wako",
"Chagua mwongozo wako"
],
[
"YOUR WEBSITE TOUR",
"ZIARA YAKO YA TOVUTI",
"ZIARA YAKO YA TOVUTI"
],
[
"Karibu to MavunoBridge!",
"Karibu MavunoBridge!",
"Karibu MavunoBridge!"
],
[
"Explore the website with your own guide.",
"Tembea tovuti ukiwa na mwongozo wako.",
"Gundua tovuti ukiwa na mwongozo wako mwenyewe."
],
[
"Choose Start tour to begin.",
"Bonyeza Anza ziara kuanza.",
"Chagua Anza ziara ili kuanza."
],
[
"Speaking language",
"Lugha ya kuongea",
"Lugha ya kuzungumza"
],
[
"Automatic — follow website",
"Otomatiki — fuata tovuti",
"Kiotomatiki — fuata tovuti"
],
[
"Sheng — English + Kiswahili",
"Sheng",
"Sheng"
],
[
"Voice",
"Sauti",
"Sauti"
],
[
"Automatic — match character",
"Otomatiki — fuata mhusika",
"Kiotomatiki — lingana na mhusika"
],
[
"Read steps aloud",
"Soma hatua kwa sauti",
"Soma hatua kwa sauti"
],
[
"Test voice",
"Jaribu sauti",
"Jaribu sauti"
],
[
"Kiswahili is selected, but no dedicated Swahili voice was detected. The browser will try its closest available voice; pronunciation may vary.",
"Kiswahili kimechaguliwa, lakini sauti ya Kiswahili haikupatikana. Kivinjari kitatumia sauti iliyo karibu zaidi; matamshi yanaweza kutofautiana.",
"Kiswahili kimechaguliwa, lakini sauti maalum ya Kiswahili haikugunduliwa. Kivinjari kitajaribu sauti iliyo karibu zaidi; matamshi yanaweza kutofautiana."
],
[
"Ready to begin",
"Tuko tayari kuanza",
"Tayari kuanza"
],
[
"Start tour",
"Anza ziara",
"Anza ziara"
],
[
"Ask Mavuno",
"Uliza Mavuno",
"Uliza Mavuno"
],
[
"Marketplace + farm assistant",
"Soko + msaidizi wa shamba",
"Soko + msaidizi wa shamba"
],
[
"Karibu! I'm Mavuno.",
"Karibu! Mimi ni Mavuno.",
"Karibu! Mimi ni Mavuno."
],
[
"Tell me what you need in your own words (English, Kiswahili or Sheng) and I'll search real MavunoBridge listings. I can also help you sell, check prices and answer farming questions.",
"Niambie unachohitaji kwa maneno yako (Kiingereza, Kiswahili au Sheng) nitatafuta mali halisi kwenye MavunoBridge. Naweza pia kukusaidia kuuza, kuangalia bei na kujibu maswali ya kilimo.",
"Niambie unachohitaji kwa maneno yako mwenyewe (Kiingereza, Kiswahili au Sheng) nami nitatafuta bidhaa halisi kwenye MavunoBridge. Naweza pia kukusaidia kuuza, kukagua bei na kujibu maswali ya kilimo."
],
[
"Find Hass avocados in Kiambu",
"Tafuta parachichi za Hass Kiambu",
"Tafuta parachichi aina ya Hass Kiambu"
],
[
"Is the tomato price fair in Nakuru?",
"Bei ya nyanya Nakuru iko poa?",
"Je, bei ya nyanya Nakuru ni ya haki?"
],
[
"Help me create a maize listing",
"Nisaidie kuweka mahindi sokoni",
"Nisaidie kuweka tangazo la mahindi"
],
[
"My tomato leaves have brown spots",
"Majani ya nyanya zangu yana madoadoa ya kahawia",
"Majani ya nyanya zangu yana madoa ya kahawia"
],
[
"Compare",
"Linganisha",
"Linganisha"
],
[
"Clear",
"Futa",
"Futa"
],
[
"Photo attached",
"Picha imeambatishwa",
"Picha imeambatishwa"
],
[
"AI can make mistakes. Check listing details with the seller and confirm farm advice with an extension officer. Never share passwords, PINs, OTP codes or card numbers here.",
"AI inaweza kukosea. Hakikisha maelezo ya mali na muuzaji na uthibitishe ushauri wa kilimo na afisa wa kilimo. Usiwahi kushiriki nenosiri, PIN, msimbo wa OTP au nambari za kadi hapa.",
"AI inaweza kukosea. Thibitisha maelezo ya bidhaa na muuzaji na uthibitishe ushauri wa kilimo na afisa ugani. Usishiriki kamwe nenosiri, PIN, misimbo ya OTP au nambari za kadi hapa."
],
[
"e.g. 100 kg of dry maize",
"mf. kilo 100 za mahindi makavu",
"mf. kilo 100 za mahindi makavu"
],
[
"Phone or email (optional)",
"Simu au barua pepe (si lazima)",
"Simu au barua pepe (si lazima)"
],
[
"Quality, packaging, delivery location or budget range",
"Ubora, ufungaji, mahali pa kupelekewa au bajeti",
"Ubora, ufungashaji, mahali pa kuletewa au kiwango cha bajeti"
],
[
"Write a question or reminder...",
"Andika swali au kikumbusho...",
"Andika swali au kikumbusho..."
],
[
"Ask in English, Kiswahili or Sheng...",
"Uliza kwa Kiingereza, Kiswahili au Sheng...",
"Uliza kwa Kiingereza, Kiswahili au Sheng..."
],
[
"Open MavunoBridge guide",
"Fungua mwongozo wa MavunoBridge",
"Fungua mwongozo wa MavunoBridge"
],
[
"MavunoBridge tour assistant",
"Msaidizi wa ziara ya MavunoBridge",
"Msaidizi wa ziara ya MavunoBridge"
],
[
"Stop speaking",
"Acha kuongea",
"Acha kuzungumza"
],
[
"Guide settings",
"Mipangilio ya mwongozo",
"Mipangilio ya mwongozo"
],
[
"Minimise guide",
"Punguza mwongozo",
"Punguza mwongozo"
],
[
"Close guide",
"Funga mwongozo",
"Funga mwongozo"
],
[
"Tour progress",
"Maendeleo ya ziara",
"Maendeleo ya ziara"
],
[
"Go to step 1",
"Nenda hatua 1",
"Nenda hatua ya 1"
],
[
"Go to step 2",
"Nenda hatua 2",
"Nenda hatua ya 2"
],
[
"Open Mavuno assistant",
"Fungua msaidizi Mavuno",
"Fungua msaidizi wa Mavuno"
],
[
"Mavuno assistant",
"Msaidizi Mavuno",
"Msaidizi wa Mavuno"
],
[
"Clear conversation",
"Futa mazungumzo",
"Futa mazungumzo"
],
[
"Close",
"Funga",
"Funga"
],
[
"Attach photo",
"Ambatisha picha",
"Ambatisha picha"
],
[
"Message",
"Ujumbe",
"Ujumbe"
],
[
"Send",
"Tuma",
"Tuma"
],
[
"Attach a crop photo",
"Ambatisha picha ya zao",
"Ambatisha picha ya zao"
],
[
"TRANSPORT",
"USAFIRI",
"USAFIRISHAJI"
],
[
"Deliveries",
"Usafirishaji",
"Usafirishaji"
],
[
"Move your produce, or earn by moving other people's. Watch every vehicle live on the map.",
"Safirisha mazao yako, au pata doh kwa kusafirisha ya wengine. Angalia kila gari moja kwa moja kwenye ramani.",
"Safirisha mazao yako, au pata kipato kwa kusafirisha ya watu wengine. Tazama kila gari moja kwa moja kwenye ramani."
],
[
"For your safety, confirm the driver and check the goods. MavunoBridge does not handle payments or insure goods in transit.",
"Kwa usalama wako, hakikisha dereva na ukague mzigo. MavunoBridge haishughulikii malipo wala haikatii bima mzigo njiani.",
"Kwa usalama wako, thibitisha dereva na ukague mizigo. MavunoBridge haishughulikii malipo wala haikatii bima mizigo inaposafirishwa."
],
[
"MAVUNO POOL",
"MAVUNO POOL",
"MAVUNO POOL"
],
[
"Group buys",
"Ununuzi wa kikundi",
"Ununuzi wa kikundi"
],
[
"Pool an order with other buyers. Invite people by @username and chat privately in the group. No money is handled here: agree prices and delivery with the seller yourselves.",
"Unganisheni oda na wanunuzi wengine. Alika watu kwa @username na mbonge faraghani kwenye kikundi. Hakuna doh inayoshughulikiwa hapa: kubalianeni bei na usafirishaji na muuzaji wenyewe.",
"Unganisheni oda na wanunuzi wengine. Alika watu kwa @username na mzungumze faraghani kwenye kikundi. Hakuna pesa inayoshughulikiwa hapa: kubalianeni bei na usafirishaji na muuzaji wenyewe."
],
[
"Please sign in",
"Tafadhali ingia",
"Tafadhali ingia"
],
[
"Invitations",
"Mialiko",
"Mialiko"
],
[
"Start a group",
"Anzisha kikundi",
"Anzisha kikundi"
],
[
"Product or input needed",
"Bidhaa au pembejeo inayohitajika",
"Bidhaa au pembejeo inayohitajika"
],
[
"Approximate quantity",
"Kiasi cha makadirio",
"Kiasi cha makadirio"
],
[
"County or delivery area",
"Kaunti au eneo la kupelekewa",
"Kaunti au eneo la kuletewa"
],
[
"Target date (optional)",
"Tarehe lengwa (si lazima)",
"Tarehe lengwa (si lazima)"
],
[
"Create group",
"Unda kikundi",
"Unda kikundi"
],
[
"Your groups",
"Vikundi vyako",
"Vikundi vyako"
],
[
"Loading...",
"Inaleta...",
"Inapakia..."
],
[
"Invite someone by @username",
"Alika mtu kwa @username",
"Alika mtu kwa @username"
],
[
"Send invitation",
"Tuma mwaliko",
"Tuma mwaliko"
],
[
"Never share passwords, PINs, OTP codes or card numbers in a group. Members only see your name and @username, never your phone number.",
"Usiwahi kushiriki nenosiri, PIN, msimbo wa OTP au nambari za kadi kwenye kikundi. Wanachama wanaona tu jina lako na @username, si nambari yako ya simu.",
"Usishiriki kamwe nenosiri, PIN, misimbo ya OTP au nambari za kadi kwenye kikundi. Wanachama huona jina lako na @username tu, kamwe si nambari yako ya simu."
],
[
"Write a message",
"Andika ujumbe",
"Andika ujumbe"
],
[
"Quick answers for farmers, buyers and service providers.",
"Majibu ya haraka kwa wakulima, wanunuzi na watoa huduma.",
"Majibu ya haraka kwa wakulima, wanunuzi na watoa huduma."
],
[
"Can't find what you need? Ask",
"Huwezi kupata unachohitaji? Uliza",
"Huwezi kupata unachohitaji? Uliza"
],
[
"Your Farm",
"Shamba Langu",
"Shamba Langu"
],
[
"for farming questions, tap",
"kwa maswali ya kilimo, bonyeza",
"kwa maswali ya kilimo, gusa"
],
[
"(the green button at the bottom of the",
"(kitufe cha kijani chini ya",
"(kitufe cha kijani chini ya"
],
[
") for help using MavunoBridge, or email",
") kwa msaada wa kutumia MavunoBridge, au tuandikie barua pepe",
") kwa msaada wa kutumia MavunoBridge, au tuma barua pepe"
],
[
"Your account",
"Akaunti yako",
"Akaunti yako"
],
[
"How do I create an account?",
"Nafungua akaunti aje?",
"Nitafunguaje akaunti?"
],
[
"Create account",
"Fungua akaunti",
"Fungua akaunti"
],
[
", tick the box to say you are 18 or older and agree to the Terms, then use your email or \"Continue with Google\".",
", weka tiki kusema una miaka 18 au zaidi na ukubali Masharti, kisha tumia barua pepe yako au \"Endelea na Google\".",
", weka tiki kuthibitisha una miaka 18 au zaidi na ukubali Masharti, kisha tumia barua pepe yako au \"Endelea na Google\"."
],
[
"I forgot my password",
"Nimesahau nenosiri",
"Nimesahau nenosiri langu"
],
[
"On the sign-in page, type your email and tap",
"Kwenye ukurasa wa kuingia, andika barua pepe yako na ubonyeze",
"Kwenye ukurasa wa kuingia, andika barua pepe yako kisha ugonge"
],
[
"Forgot password?",
"Umesahau nenosiri?",
"Umesahau nenosiri?"
],
[
". We email you a link to choose a new one. Check your spam folder too.",
". Tutakutumia kiungo cha kuchagua jipya kwa barua pepe. Angalia pia folda ya barua taka.",
". Tutakutumia kiungo cha kuchagua jipya kwa barua pepe. Angalia pia folda ya barua taka."
],
[
"How do I change my name or phone number?",
"Nabadilisha jina au nambari ya simu aje?",
"Nitabadilishaje jina au nambari yangu ya simu?"
],
[
"Go to the",
"Nenda kwenye",
"Nenda kwenye"
],
[
"Account and privacy page",
"ukurasa wa Akaunti na faragha",
"ukurasa wa Akaunti na faragha"
],
[
". You can correct your details there.",
". Unaweza kusahihisha maelezo yako huko.",
". Unaweza kusahihisha taarifa zako huko."
],
[
"How do I delete my account or download my data?",
"Nafuta akaunti au kupakua data yangu aje?",
"Nitafutaje akaunti yangu au kupakua data yangu?"
],
[
"Both are on the",
"Vyote viko kwenye",
"Vyote viko kwenye"
],
[
". Deleting is permanent.",
". Kufuta ni kwa kudumu.",
". Kufuta ni kudumu."
],
[
"Buying",
"Kununua",
"Kununua"
],
[
"How do I contact a seller?",
"Namfikia muuzaji aje?",
"Nitawasilianaje na muuzaji?"
],
[
"Sign in, then use the Call, WhatsApp or Chat buttons on the listing. Phone numbers are only shown to signed-in people.",
"Ingia, kisha tumia vitufe vya Piga simu, WhatsApp au Bonga kwenye mali. Nambari za simu zinaonekana kwa walioingia tu.",
"Ingia, kisha tumia vitufe vya Piga simu, WhatsApp au Ujumbe kwenye bidhaa. Nambari za simu huonyeshwa kwa watu walioingia tu."
],
[
"How do I pay?",
"Nalipa aje?",
"Nitalipaje?"
],
[
"MavunoBridge does not take or hold money. You agree the price and payment method directly with the seller. Pay only after you have checked what you are buying whenever possible.",
"MavunoBridge haichukui wala haishikilii doh. Mnakubaliana bei na njia ya kulipa na muuzaji moja kwa moja. Lipa tu baada ya kukagua unachonunua kila inapowezekana.",
"MavunoBridge haipokei wala haishikilii pesa. Mnakubaliana bei na njia ya malipo moja kwa moja na muuzaji. Lipa baada ya kukagua unachonunua kila inapowezekana."
],
[
"What does \"Verified seller\" mean?",
"\"Muuzaji aliyethibitishwa\" ni nini?",
"\"Muuzaji aliyethibitishwa\" ana maana gani?"
],
[
"It means we completed a limited check on that seller. It is not a guarantee about any product. Please still check the goods yourself.",
"Inamaanisha tumefanya ukaguzi mdogo wa muuzaji huyo. Si dhamana ya bidhaa yoyote. Bado kagua mali mwenyewe.",
"Inamaanisha tumefanya ukaguzi mdogo kwa muuzaji huyo. Si dhamana kuhusu bidhaa yoyote. Tafadhali bado kagua bidhaa mwenyewe."
],
[
"What if the price or product is not as described?",
"Je, bei au bidhaa si kama ilivyoelezwa?",
"Je, bei au bidhaa isipokuwa kama ilivyoelezwa?"
],
[
"Tell the seller first. If it is a scam or fake listing, use the",
"Mwambie muuzaji kwanza. Ikiwa ni utapeli au tangazo feki, tumia kitufe cha",
"Mwambie muuzaji kwanza. Ikiwa ni utapeli au tangazo bandia, tumia kitufe cha"
],
[
"Report",
"Ripoti",
"Ripoti"
],
[
"button. See",
". Tazama",
"kitufe. Tazama"
],
[
"Refunds, cancellations and disputes",
"Marejesho, kughairi na migogoro",
"Marejesho, kughairi na migogoro"
],
[
"Selling",
"Kuuza",
"Kuuza"
],
[
"How do I post a listing?",
"Naweka mali aje?",
"Nitaweka bidhaa vipi?"
],
[
"Sign in as a farmer or seller, tap",
"Ingia kama mkulima au muuzaji, bonyeza",
"Ingia kama mkulima au muuzaji, gusa"
],
[
"Sell your produce",
"Uza mazao yako",
"Uza mazao yako"
],
[
", fill in the details and add a photo of your",
", jaza maelezo na uweke picha ya",
", jaza maelezo na uongeze picha ya"
],
[
"Why was my listing blocked?",
"Kwa nini mali yangu imezuiwa?",
"Kwa nini bidhaa yangu imezuiwa?"
],
[
"Our automatic check blocks photos that look like they come from the internet or another seller, photos that do not match the product, and listings in the wrong category. Take a clear photo of the real item and try again. See the",
"Ukaguzi wetu wa kiotomatiki unazuia picha zinazoonekana kutoka mtandaoni au kwa muuzaji mwingine, picha zisizolingana na bidhaa, na mali zilizo kwenye aina isiyo sahihi. Piga picha safi ya kitu halisi ujaribu tena. Tazama",
"Ukaguzi wetu wa kiotomatiki huzuia picha zinazoonekana kuwa zimetoka mtandaoni au kwa muuzaji mwingine, picha zisizolingana na bidhaa, na bidhaa zilizo kwenye aina isiyo sahihi. Piga picha safi ya bidhaa halisi na ujaribu tena. Tazama"
],
[
"Why can't I post more listings today?",
"Kwa nini siwezi kuweka mali zaidi leo?",
"Kwa nini siwezi kuweka bidhaa zaidi leo?"
],
[
"There is a daily limit to stop spam. Try again tomorrow.",
"Kuna kikomo cha kila siku kuzuia barua taka. Jaribu kesho.",
"Kuna kikomo cha kila siku kuzuia ujumbe taka. Jaribu tena kesho."
],
[
"Reporting a problem",
"Kuripoti tatizo",
"Kuripoti tatizo"
],
[
"How do I report a listing or seller?",
"Naripoti mali au muuzaji aje?",
"Nitaripotije bidhaa au muuzaji?"
],
[
"Sign in and tap",
"Ingia na ubonyeze",
"Ingia na ugonge"
],
[
"on the listing. Choose a reason and add details. Our team reviews it. More in the",
"kwenye mali. Chagua sababu na uongeze maelezo. Timu yetu inakagua. Zaidi kwenye",
"kwenye bidhaa. Chagua sababu na uongeze maelezo. Timu yetu hulikagua. Zaidi katika"
],
[
"I think I have been scammed",
"Nadhani nimetapeliwa",
"Nadhani nimetapeliwa"
],
[
"Stop paying, keep your messages and payment records, report the listing, and report to the police or DCI. Email us a copy so we can act on the account.",
"Acha kulipa, hifadhi jumbe na rekodi za malipo, ripoti mali hiyo, na uripoti polisi au DCI. Tutumie nakala kwa barua pepe ili tuchukue hatua kwa akaunti hiyo.",
"Acha kulipa, hifadhi ujumbe na rekodi za malipo, ripoti bidhaa hiyo, na uripoti polisi au DCI. Tutumie nakala kwa barua pepe ili tuchukue hatua dhidi ya akaunti hiyo."
],
[
"Staying safe",
"Kukaa salama",
"Kuwa salama"
],
[
"Check goods in person before you pay whenever you can.",
"Kagua mali ana kwa ana kabla ya kulipa kila unapoweza.",
"Kagua bidhaa ana kwa ana kabla ya kulipa kila unapoweza."
],
[
"Be careful if someone rushes you to pay first or asks for a \"booking fee\".",
"Kuwa makini mtu akikuharakisha ulipe kwanza au akiomba \"ada ya kuhifadhi\".",
"Kuwa mwangalifu mtu akikuharakisha ulipe kwanza au akiomba \"ada ya kuhifadhi\"."
],
[
"Meet in a safe public place and tell someone where you are going.",
"Kutana mahali salama pa watu wengi na umwambie mtu unakoenda.",
"Kutana mahali salama pa umma na umwambie mtu unakoenda."
],
[
"Never share your password or any code sent to your phone.",
"Usiwahi kushiriki nenosiri lako wala msimbo wowote uliotumwa kwa simu yako.",
"Usishiriki kamwe nenosiri lako wala msimbo wowote unaotumwa kwenye simu yako."
],
[
"Contact support",
"Wasiliana na msaada",
"Wasiliana na msaada"
],
[
"Email",
"Tuandikie",
"Tuma barua pepe"
],
[
"with your name, the email on your account and what happened. Please do not send passwords.",
"na jina lako, barua pepe ya akaunti yako na kilichotokea. Usitume nenosiri.",
"ukiwa na jina lako, barua pepe ya akaunti yako na kilichotokea. Tafadhali usitume nenosiri."
],
[
"← Back to MavunoBridge",
"← Rudi MavunoBridge",
"← Rudi MavunoBridge"
],
[
"Marketplace and listing rules",
"Sheria za soko na kuweka mali",
"Sheria za soko na kuweka bidhaa"
],
[
"Cookie notice",
"Taarifa ya vidakuzi",
"Taarifa ya vidakuzi"
],
[
"Delete account",
"Futa akaunti",
"Futa akaunti"
],
[
"Skip to marketplace",
"Ruka hadi sokoni",
"Ruka hadi sokoni"
],
[
"Marketplace",
"Soko",
"Soko"
],
[
"My Listings",
"Mali Zangu",
"Matangazo Yangu"
],
[
"Orders",
"Oda",
"Oda"
],
[
"Friends",
"Marafiki",
"Marafiki"
],
[
"Get the app",
"Pata programu",
"Pata programu"
],
[
"Top Sellers",
"Wauzaji Bora",
"Wauzaji Bora"
],
[
"Your Recap",
"Muhtasari wako",
"Muhtasari wako"
],
[
"SACCO Hub",
"Kituo cha SACCO",
"Kituo cha SACCO"
],
[
"Buyer Requests",
"Maombi ya Wanunuzi",
"Maombi ya Wanunuzi"
],
[
"Messages",
"Jumbe",
"Ujumbe"
],
[
"My Account",
"Akaunti Yangu",
"Akaunti Yangu"
],
[
"Language",
"Lugha",
"Lugha"
],
[
"Help Guide",
"Mwongozo wa Msaada",
"Mwongozo wa Msaada"
],
[
"Sign out",
"Toka",
"Toka"
],
[
"Cart",
"Kikapu",
"Kikapu"
],
[
"KENYA'S FARM-TO-MARKET PLATFORM",
"JUKWAA LA KENYA LA SHAMBANI HADI SOKONI",
"JUKWAA LA KENYA LA KUTOKA SHAMBANI HADI SOKONI"
],
[
"Good harvests deserve",
"Mavuno mazuri yanastahili",
"Mavuno mazuri yanastahili"
],
[
"Connect directly with farmers, compare produce, discover farm services and grow your biashara. Yote in one place.",
"Ungana na wakulima moja kwa moja, linganisha mazao, pata huduma za shamba na ukuze biashara yako. Yote mahali pamoja.",
"Ungana moja kwa moja na wakulima, linganisha mazao, gundua huduma za shamba na ukuze biashara yako. Yote mahali pamoja.",
[
"Connect directly with farmers, compare produce, discover farm services and grow your biashara. Yote in one place."
]
],
[
"+ Sell your produce",
"+ Uza mazao yako",
"+ Uza mazao yako"
],
[
"Kenyan counties",
"Kaunti za Kenya",
"Kaunti za Kenya"
],
[
"Farm categories",
"Aina za mazao",
"Aina za bidhaa za shamba"
],
[
"Direct",
"Moja kwa moja",
"Moja kwa moja"
],
[
"Buyer connections",
"Miunganisho ya wanunuzi",
"Miunganisho ya wanunuzi"
],
[
"FIND WHAT YOU NEED",
"PATA UNACHOHITAJI",
"PATA UNACHOHITAJI"
],
[
"Explore categories",
"Angalia aina",
"Gundua aina za bidhaa"
],
[
"Choose a category to see available products.",
"Chagua aina uone mali zinazopatikana.",
"Chagua aina ya bidhaa kuona zinazopatikana.",
[
"Chagua category uone products zinazopatikana."
]
],
[
"View all products →",
"Angalia mali zote →",
"Angalia bidhaa zote →"
],
[
"FRESH FROM THE FARM",
"MAZAO MAPYA KUTOKA SHAMBANI",
"MAZAO MAPYA KUTOKA SHAMBANI"
],
[
"Discover products and services from Kenyan sellers.",
"Pata mali na huduma kutoka kwa wauzaji wa Kenya.",
"Gundua bidhaa na huduma kutoka kwa wauzaji wa Kenya."
],
[
"Buyer + Farmer Guide",
"Mwongozo wa Mnunuzi + Mkulima",
"Mwongozo wa Mnunuzi + Mkulima"
],
[
"Website guide",
"Mwongozo wa tovuti",
"Mwongozo wa tovuti"
],
[
"Filters",
"Vichujio",
"Vichujio"
],
[
"Saved",
"Zilizohifadhiwa",
"Zilizohifadhiwa"
],
[
"Saved searches",
"Utafutaji uliohifadhiwa",
"Utafutaji uliohifadhiwa"
],
[
"Explore Categories",
"Angalia Aina",
"Gundua Aina za Bidhaa"
],
[
"Discover products, produce and agricultural services.",
"Pata mali, mazao na huduma za kilimo.",
"Gundua bidhaa, mazao na huduma za kilimo."
],
[
"All Products",
"Mali Zote",
"Bidhaa Zote"
],
[
"Fruits",
"Matunda",
"Matunda"
],
[
"Vegetables",
"Mboga",
"Mboga"
],
[
"Nuts",
"Karanga na njugu",
"Karanga na njugu"
],
[
"Starchy Foods",
"Vyakula vya wanga",
"Vyakula vya wanga"
],
[
"Grains",
"Nafaka za punje",
"Nafaka za punje"
],
[
"Cereals",
"Nafaka",
"Nafaka"
],
[
"Legumes",
"Mikunde",
"Mikunde"
],
[
"Spices",
"Viungo",
"Viungo"
],
[
"Herbal Products",
"Bidhaa za mimea",
"Bidhaa za mimea"
],
[
"Livestock",
"Mifugo",
"Mifugo"
],
[
"Livestock Produce",
"Mazao ya mifugo",
"Mazao ya mifugo"
],
[
"Agricultural Inputs",
"Pembejeo za kilimo",
"Pembejeo za kilimo"
],
[
"Farm Tools & Equipment",
"Zana na vifaa vya shamba",
"Zana na vifaa vya shamba"
],
[
"Farmer Services",
"Huduma za wakulima",
"Huduma za wakulima"
],
[
"Category",
"Aina",
"Aina ya bidhaa"
],
[
"County",
"Kaunti",
"Kaunti"
],
[
"All counties",
"Kaunti zote",
"Kaunti zote"
],
[
"Nairobi City",
"Jiji la Nairobi",
"Jiji la Nairobi"
],
[
"All sale types",
"Aina zote za mauzo",
"Aina zote za mauzo"
],
[
"Retail + bulk",
"Rejareja + kwa wingi",
"Rejareja + kwa wingi"
],
[
"Price check",
"Ukaguzi wa bei",
"Ukaguzi wa bei"
],
[
"All price ranges",
"Bei zote",
"Viwango vyote vya bei"
],
[
"Fair price",
"Bei poa",
"Bei ya haki"
],
[
"Below market",
"Chini ya soko",
"Chini ya soko"
],
[
"Above market / unfairly priced",
"Juu ya soko / bei ya kuumiza",
"Juu ya soko / bei isiyo ya haki"
],
[
"No price data",
"Hakuna data ya bei",
"Hakuna data ya bei"
],
["Price", "Bei", "Bei"],
["Quantity", "Kiasi", "Kiasi"],
[
"Price (KSh)",
"Bei (KSh)",
"Bei (KSh)"
],
[
"Minimum quantity",
"Kiasi cha chini",
"Kiasi cha chini kabisa"
],
[
"Verified sellers only",
"Wauzaji waliothibitishwa pekee",
"Wauzaji waliothibitishwa pekee"
],
[
"Sort by",
"Panga kwa",
"Panga kwa"
],
[
"Recommended",
"Zinazopendekezwa",
"Zinazopendekezwa"
],
[
"Newest",
"Mpya zaidi",
"Mpya zaidi"
],
[
"Price: low to high",
"Bei: chini hadi juu",
"Bei: chini hadi juu"
],
[
"Price: high to low",
"Bei: juu hadi chini",
"Bei: juu hadi chini"
],
[
"Clear filters",
"Ondoa vichujio",
"Ondoa vichujio"
],
[
"Clear all",
"Ondoa vyote",
"Ondoa vyote"
],
[
"Show results",
"Onyesha matokeo",
"Onyesha matokeo"
],
[
"Showing 0 listings",
"Inaonyesha mali 0",
"Inaonyesha bidhaa 0"
],
[
"Live market trends",
"Mwenendo wa soko moja kwa moja",
"Mwenendo wa soko wa moja kwa moja"
],
[
"Typical prices and weekly changes, worked out from real listings on MavunoBridge. Listings priced far above the market are flagged.",
"Bei za kawaida na mabadiliko ya kila wiki, zilizokokotolewa kutoka kwa mali halisi kwenye MavunoBridge. Mali zenye bei ya juu mno kuliko soko zinawekwa alama.",
"Bei za kawaida na mabadiliko ya kila wiki, zilizokokotolewa kutoka bidhaa halisi kwenye MavunoBridge. Bidhaa zenye bei ya juu sana kuliko soko huwekewa alama."
],
[
"Market trends will appear here as more listings are posted.",
"Mwenendo wa soko utaonekana hapa mali zikiongezeka.",
"Mwenendo wa soko utaonekana hapa kadri bidhaa nyingi zinavyowekwa."
],
[
"No listings found",
"Hakuna mali iliyopatikana",
"Hakuna bidhaa zilizopatikana"
],
[
"Try another search or filter, or create a new listing.",
"Jaribu utafutaji au kichujio kingine, au weka mali mpya.",
"Jaribu utafutaji au kichujio kingine, au weka bidhaa mpya.",
[
"Try another search or filter, ama create a new listing."
]
],
[
"Create a listing",
"Weka mali",
"Weka bidhaa sokoni"
],
[
"Post a buyer request",
"Weka ombi la mnunuzi",
"Weka ombi la mnunuzi"
],
[
"MORE THAN A MARKETPLACE",
"ZAIDI YA SOKO",
"ZAIDI YA SOKO"
],
[
"Tools for your farming journey",
"Zana za safari yako ya kilimo",
"Zana za safari yako ya kilimo"
],
[
"Need help with crops, savings or a buyer? Choose where to go.",
"Unahitaji msaada na mazao, akiba au mnunuzi? Chagua unapoenda.",
"Unahitaji msaada kuhusu mazao, akiba au mnunuzi? Chagua unapotaka kwenda."
],
[
"Open website guide",
"Fungua mwongozo wa tovuti",
"Fungua mwongozo wa tovuti"
],
[
"Weather, crop planning, pest guidance and farm questions.",
"Hali ya hewa, kupanga mazao, ushauri wa wadudu na maswali ya shamba.",
"Hali ya hewa, kupanga mazao, ushauri kuhusu wadudu na maswali ya shamba."
],
[
"Open Your Farm →",
"Fungua Shamba Langu →",
"Fungua Shamba Langu →"
],
[
"Take me there",
"Nipeleke huko",
"Nipeleke huko"
],
[
"Join or start a savings group and keep records of savings and loans.",
"Jiunge au anzisha kikundi cha akiba na uweke rekodi za akiba na mikopo.",
"Jiunge au anzisha kikundi cha akiba na uweke rekodi za akiba na mikopo."
],
[
"Explore buyer requests and see what products people need.",
"Angalia maombi ya wanunuzi uone watu wanahitaji mali gani.",
"Gundua maombi ya wanunuzi na uone bidhaa ambazo watu wanahitaji."
],
[
"BUILT FOR KENYAN FARMERS",
"IMEUNDWA KWA WAKULIMA WA KENYA",
"IMEUNDWA KWA AJILI YA WAKULIMA WA KENYA"
],
[
"MavunoBridge Plus",
"MavunoBridge Plus",
"MavunoBridge Plus"
],
[
"More than a soko: pool orders, plan harvest sales, request logistics and learn locally. These tools save your requests on this device; they do not make live bookings or payments.",
"Zaidi ya soko: unganisha oda, panga mauzo ya mavuno, omba usafiri na ujifunze kutoka hapa kwetu. Zana hizi zinahifadhi maombi yako kwenye kifaa hiki; hazifanyi uhifadhi wala malipo ya moja kwa moja.",
"Zaidi ya soko: unganisha oda, panga mauzo ya mavuno, omba usafirishaji na ujifunze kutoka kwa wenyeji. Zana hizi huhifadhi maombi yako kwenye kifaa hiki; hazifanyi uhifadhi wala malipo ya moja kwa moja."
],
[
"Mavuno Pool",
"Mavuno Pool",
"Mavuno Pool"
],
[
"Record interest in buying inputs together with nearby farmers to explore bulk pricing.",
"Andika nia ya kununua pembejeo pamoja na wakulima wa karibu kupata bei ya jumla.",
"Rekodi nia ya kununua pembejeo pamoja na wakulima wa karibu ili kuchunguza bei ya jumla."
],
[
"Start a group-buy",
"Anzisha ununuzi wa kikundi",
"Anzisha ununuzi wa kikundi"
],
[
"AgriBundle Builder",
"AgriBundle Builder",
"AgriBundle Builder"
],
[
"Find starter bundles and coordinate seed, planting guide and input needs from one listing.",
"Pata vifurushi vya kuanzia na uratibu mbegu, mwongozo wa kupanda na pembejeo kutoka tangazo moja.",
"Pata vifurushi vya kuanzia na uratibu mahitaji ya mbegu, mwongozo wa kupanda na pembejeo kutoka kwa tangazo moja."
],
[
"Explore input bundles",
"Angalia vifurushi vya pembejeo",
"Gundua vifurushi vya pembejeo"
],
[
"HarvestLink",
"HarvestLink",
"HarvestLink"
],
[
"Register a local pre-order interest for a crop, quantity and expected harvest date.",
"Andika nia ya kuagiza mapema zao, kiasi na tarehe ya mavuno inayotarajiwa.",
"Sajili nia ya kuagiza mapema kwa zao, kiasi na tarehe ya mavuno inayotarajiwa."
],
[
"Plan a pre-order",
"Panga oda ya mapema",
"Panga oda ya mapema"
],
[
"FreshRoute",
"FreshRoute",
"FreshRoute"
],
[
"Capture a delivery-quote request with destination and quantity. No fake ETA or fee is shown.",
"Weka ombi la bei ya usafirishaji na mahali pa kupeleka na kiasi. Hakuna muda wala ada ya kubuni inayoonyeshwa.",
"Weka ombi la bei ya usafirishaji pamoja na mahali pa kupeleka na kiasi. Hakuna muda wala ada ya kubuni inayoonyeshwa."
],
[
"Request a quote",
"Omba bei",
"Omba bei"
],
[
"FarmProof notes",
"Madokezo ya FarmProof",
"Madokezo ya FarmProof"
],
[
"Keep a private delivery note and rating on this device. For public seller ratings, review a completed order.",
"Hifadhi dokezo la siri la usafirishaji na ukadiriaji kwenye kifaa hiki. Kwa ukadiriaji wa umma wa muuzaji, kadiria oda iliyokamilika.",
"Hifadhi dokezo la faragha la usafirishaji na ukadiriaji kwenye kifaa hiki. Kwa ukadiriaji wa wazi wa muuzaji, kagua oda iliyokamilika."
],
[
"Add a delivery note",
"Ongeza dokezo la usafirishaji",
"Ongeza dokezo la usafirishaji"
],
[
"County Grower Circles",
"Vikundi vya Wakulima wa Kaunti",
"Vikundi vya Wakulima wa Kaunti"
],
[
"Save your county and crop interests to model local groups for crop advice, transport and buyer leads.",
"Hifadhi kaunti yako na mazao unayopenda ili kuunda vikundi vya hapa kwa ushauri wa mazao, usafiri na wanunuzi.",
"Hifadhi kaunti yako na mazao unayopenda ili kubuni vikundi vya wenyeji kwa ushauri wa mazao, usafiri na wateja."
],
[
"Join a local circle",
"Jiunge na kikundi cha hapa",
"Jiunge na kikundi cha wenyeji"
],
[
"Planting Watch",
"Ufuatiliaji wa Upandaji",
"Ufuatiliaji wa Upandaji"
],
[
"Save county and crop alert preferences. Live SMS or WhatsApp alerts are not connected yet.",
"Hifadhi chaguo za arifa za kaunti na mazao. Arifa za SMS au WhatsApp za moja kwa moja bado hazijaunganishwa.",
"Hifadhi mapendeleo ya arifa za kaunti na mazao. Arifa za SMS au WhatsApp za moja kwa moja bado hazijaunganishwa."
],
[
"Set alert preferences",
"Weka chaguo za arifa",
"Weka mapendeleo ya arifa"
],
[
"Mavuno Learn",
"Mavuno Learn",
"Mavuno Learn"
],
[
"Explore bite-sized lessons on nursery preparation, safe pest checks and post-harvest handling.",
"Angalia masomo mafupi kuhusu kuandaa kitalu, ukaguzi salama wa wadudu na utunzaji baada ya mavuno.",
"Gundua masomo mafupi kuhusu uandaaji wa kitalu, ukaguzi salama wa wadudu na utunzaji baada ya mavuno."
],
[
"Open mini lessons",
"Fungua masomo mafupi",
"Fungua masomo mafupi"
],
[
"Ask an agronomy question",
"Uliza swali la kilimo",
"Uliza swali la kilimo"
],
[
"Use Your Farm to organise a crop or livestock question before consulting a local extension officer.",
"Tumia Shamba Langu kupanga swali la mazao au mifugo kabla ya kuuliza afisa wa kilimo wa hapa.",
"Tumia Shamba Langu kupanga swali la mazao au mifugo kabla ya kumwona afisa ugani wa eneo lako."
],
[
"Open Your Farm",
"Fungua Shamba Langu",
"Fungua Shamba Langu"
],
[
"Soil-test match",
"Kupata kipimo cha udongo",
"Kupata kipimo cha udongo"
],
[
"Find soil-testing service listings and ask the provider what the test covers.",
"Pata mali za huduma ya kupima udongo na umuulize mtoaji kipimo kinahusisha nini.",
"Pata huduma za kupima udongo na umuulize mtoaji kipimo kinahusisha nini."
],
[
"Find soil testing",
"Tafuta kipimo cha udongo",
"Tafuta kipimo cha udongo"
],
[
"JOIN THE MARKETPLACE",
"JIUNGE NA SOKO",
"JIUNGE NA SOKO"
],
[
"Fill in your details. Fields marked * are required.",
"Jaza maelezo yako. Sehemu zenye * ni za lazima.",
"Jaza maelezo yako. Sehemu zenye alama * ni za lazima.",
[
"Jaza details zako. Fields marked * are required."
]
],
[
"Product or service name *",
"Jina la mali au huduma *",
"Jina la bidhaa au huduma *"
],
[
"Choose a category",
"Chagua aina",
"Chagua aina ya bidhaa"
],
[
"Choose a county",
"Chagua kaunti",
"Chagua kaunti"
],
[
"Town or area",
"Mji au eneo",
"Mji au eneo"
],
[
"Price in KSh *",
"Bei kwa KSh *",
"Bei kwa KSh *"
],
[
"Per kg",
"Kwa kilo",
"Kwa kilo"
],
[
"Per piece",
"Kwa kipande",
"Kwa kipande"
],
[
"Per bag",
"Kwa gunia",
"Kwa gunia"
],
[
"Per bunch",
"Kwa mkungu",
"Kwa mkungu"
],
[
"Per tray",
"Kwa trei",
"Kwa trei"
],
[
"Per litre",
"Kwa lita",
"Kwa lita"
],
[
"Per animal",
"Kwa mnyama",
"Kwa mnyama"
],
[
"Per service",
"Kwa huduma",
"Kwa huduma"
],
[
"Per unit",
"Kwa kipimo",
"Kwa kipimo"
],
[
"Your name or farm name *",
"Jina lako au la shamba *",
"Jina lako au jina la shamba *"
],
[
"Use a Kenyan phone number, e.g. 0712345678.",
"Tumia nambari ya simu ya Kenya, mf. 0712345678.",
"Tumia nambari ya simu ya Kenya, mf. 0712345678."
],
[
"Availability",
"Upatikanaji",
"Upatikanaji"
],
[
"In stock now (confirmed)",
"Ipo sasa (imethibitishwa)",
"Ipo dukani sasa (imethibitishwa)"
],
[
"Harvest expected (estimate)",
"Mavuno yanatarajiwa (makadirio)",
"Mavuno yanatarajiwa (makadirio)"
],
[
"This is an estimate. Buyers will see it is not confirmed stock.",
"Haya ni makadirio. Wanunuzi wataona si mali iliyothibitishwa.",
"Haya ni makadirio. Wanunuzi wataona kuwa si bidhaa iliyothibitishwa."
],
[
"Condition",
"Hali",
"Hali ya bidhaa"
],
[
"Fresh / good condition",
"Mpya / hali nzuri",
"Mbichi / hali nzuri"
],
[
"Processed",
"Imechakatwa",
"Imechakatwa"
],
[
"Used",
"Iliyotumika",
"Iliyotumika"
],
[
"Other",
"Nyingine",
"Nyingine"
],
[
"Harvest date (optional)",
"Tarehe ya mavuno (si lazima)",
"Tarehe ya mavuno (si lazima)"
],
[
"Product photos (optional, up to 5)",
"Picha za mali (si lazima, hadi 5)",
"Picha za bidhaa (si lazima, hadi 5)"
],
[
"Choose clear photos of the actual item. The first one is the cover. Hold Ctrl (or tap several) to pick more than one. They are resized before uploading.",
"Chagua picha safi za kitu halisi. Ya kwanza ndiyo ya mbele. Shikilia Ctrl (au gusa kadhaa) kuchagua zaidi ya moja. Zinapunguzwa ukubwa kabla ya kupakiwa.",
"Chagua picha safi za bidhaa halisi. Ya kwanza ni jalada. Shikilia Ctrl (au gusa kadhaa) kuchagua zaidi ya moja. Hupunguzwa ukubwa kabla ya kupakiwa."
],
[
"Description",
"Maelezo",
"Maelezo"
],
[
"Cancel",
"Ghairi",
"Ghairi"
],
[
"Publish listing",
"Weka mali sokoni",
"Chapisha bidhaa"
],
[
"You must be signed in to post. Your listing is saved online and is visible to all visitors.",
"Lazima uwe umeingia ili kuweka. Mali yako inahifadhiwa mtandaoni na inaonekana kwa wageni wote.",
"Lazima uwe umeingia ili kuweka. Bidhaa yako huhifadhiwa mtandaoni na huonekana kwa wageni wote."
],
[
"YOUR SELECTIONS",
"ULIVYOCHAGUA",
"ULIVYOCHAGUA"
],
[
"Shopping cart",
"Kikapu cha manunuzi",
"Kikapu cha manunuzi"
],
[
"Your cart is empty.",
"Kikapu chako hakina kitu.",
"Kikapu chako ni tupu."
],
[
"Continue shopping",
"Endelea kununua",
"Endelea kununua"
],
[
"Clear cart",
"Futa kikapu",
"Futa kikapu"
],
[
"Your cart is saved on this device. Send an order request to the seller to buy.",
"Kikapu chako kimehifadhiwa kwenye kifaa hiki. Tuma ombi la oda kwa muuzaji ili kununua.",
"Kikapu chako kimehifadhiwa kwenye kifaa hiki. Tuma ombi la oda kwa muuzaji ili ununue."
],
[
"The MavunoBridge name, logo, design and code may not be copied or reused without written permission. ·",
"Jina, nembo, muundo na msimbo wa MavunoBridge haviruhusiwi kunakiliwa au kutumika tena bila ruhusa ya maandishi. ·",
"Jina, nembo, muundo na msimbo wa MavunoBridge haviruhusiwi kunakiliwa au kutumiwa tena bila ruhusa ya maandishi. ·"
],
[
"Install app",
"Weka programu",
"Sakinisha programu"
],
[
"↑ Back to top",
"↑ Rudi juu",
"↑ Rudi juu"
],
[
"MavunoBridge Guide",
"Mwongozo wa MavunoBridge",
"Mwongozo wa MavunoBridge"
],
[
"Auto-play",
"Cheza yenyewe",
"Cheza kiotomatiki"
],
[
"Speaking language: Sheng. Select Test voice to check audio.",
"Lugha ya kuongea: Sheng. Bonyeza Jaribu sauti kukagua sauti.",
"Lugha ya kuzungumza: Sheng. Chagua Jaribu sauti kukagua sauti."
],
[
"Skip tour",
"Ruka ziara",
"Ruka ziara"
],
[
"Back",
"Rudi",
"Rudi"
],
[
"0 of 3 selected",
"0 kati ya 3 zimechaguliwa",
"0 kati ya 3 zimechaguliwa"
],
[
"I'm a farmer",
"Mimi ni mkulima",
"Mimi ni mkulima"
],
[
"Buying checklist",
"Orodha ya kununua",
"Orodha ya kukagua unaponunua"
],
[
"Find products",
"Tafuta mali",
"Tafuta bidhaa"
],
[
"Create listing",
"Weka mali",
"Weka bidhaa"
],
[
"Open SACCO Hub",
"Fungua Kituo cha SACCO",
"Fungua Kituo cha SACCO"
],
[
"Offline website help is ready.",
"Msaada wa tovuti bila mtandao uko tayari.",
"Msaada wa tovuti bila mtandao uko tayari."
],
[
"Find a farmer or seller by name...",
"Tafuta mkulima au muuzaji kwa jina...",
"Tafuta mkulima au muuzaji kwa jina..."
],
[
"Search maize, beans, avocados...",
"Tafuta mahindi, maharagwe, parachichi...",
"Tafuta mahindi, maharagwe, parachichi..."
],
[
"Your farm or business name",
"Jina la shamba au biashara yako",
"Jina la shamba au biashara yako"
],
[
"Describe the product, packaging, delivery or harvest.",
"Elezea bidhaa, ufungaji, usafirishaji au mavuno.",
"Eleza bidhaa, ufungashaji, usafirishaji au mavuno."
],
[
"Ask a question or type Your Farm...",
"Uliza swali au andika Shamba Langu...",
"Uliza swali au andika Shamba Langu..."
],
[
"Open buyer and farmer guide",
"Fungua mwongozo wa mnunuzi na mkulima",
"Fungua mwongozo wa mnunuzi na mkulima"
],
[
"Platform highlights",
"Mambo muhimu ya jukwaa",
"Mambo muhimu ya jukwaa"
],
[
"Fresh agricultural produce ready for market",
"Mazao mapya ya kilimo tayari sokoni",
"Mazao mapya ya kilimo tayari sokoni"
],
[
"Search sellers by name",
"Tafuta wauzaji kwa jina",
"Tafuta wauzaji kwa jina"
],
[
"Search marketplace",
"Tafuta sokoni",
"Tafuta sokoni"
],
[
"Search suggestions",
"Mapendekezo ya utafutaji",
"Mapendekezo ya utafutaji"
],
[
"Active filters",
"Vichujio vinavyotumika",
"Vichujio vinavyotumika"
],
[
"Marketplace search and filters",
"Utafutaji na vichujio vya soko",
"Utafutaji na vichujio vya soko"
],
[
"Close filters",
"Funga vichujio",
"Funga vichujio"
],
[
"Filter by category",
"Chuja kwa aina",
"Chuja kwa aina ya bidhaa"
],
[
"Filter by county",
"Chuja kwa kaunti",
"Chuja kwa kaunti"
],
[
"Filter by sale type",
"Chuja kwa aina ya mauzo",
"Chuja kwa aina ya mauzo"
],
[
"Filter by market price check",
"Chuja kwa ukaguzi wa bei ya soko",
"Chuja kwa ukaguzi wa bei ya soko"
],
[
"Lowest price",
"Bei ya chini zaidi",
"Bei ya chini zaidi"
],
[
"Highest price",
"Bei ya juu zaidi",
"Bei ya juu zaidi"
],
[
"Minimum quantity available",
"Kiasi cha chini kinachopatikana",
"Kiasi cha chini kinachopatikana"
],
[
"Sort listings",
"Panga mali",
"Panga bidhaa"
],
[
"Close listing form",
"Funga fomu ya mali",
"Funga fomu ya bidhaa"
],
[
"Close cart",
"Funga kikapu",
"Funga kikapu"
],
[
"Go to step 3",
"Nenda hatua 3",
"Nenda hatua ya 3"
],
[
"Go to step 4",
"Nenda hatua 4",
"Nenda hatua ya 4"
],
[
"Go to step 5",
"Nenda hatua 5",
"Nenda hatua ya 5"
],
[
"Go to step 6",
"Nenda hatua 6",
"Nenda hatua ya 6"
],
[
"Go to step 7",
"Nenda hatua 7",
"Nenda hatua ya 7"
],
[
"Go to step 8",
"Nenda hatua 8",
"Nenda hatua ya 8"
],
[
"Go to step 9",
"Nenda hatua 9",
"Nenda hatua ya 9"
],
[
"Go to step 10",
"Nenda hatua 10",
"Nenda hatua ya 10"
],
[
"Go to step 11",
"Nenda hatua 11",
"Nenda hatua ya 11"
],
[
"Go to step 12",
"Nenda hatua 12",
"Nenda hatua ya 12"
],
[
"Go to step 13",
"Nenda hatua 13",
"Nenda hatua ya 13"
],
[
"Compare listings",
"Linganisha mali",
"Linganisha bidhaa"
],
[
"MavunoBridge buyer and farmer guide",
"Mwongozo wa mnunuzi na mkulima wa MavunoBridge",
"Mwongozo wa mnunuzi na mkulima wa MavunoBridge"
],
[
"Ask the buyer and farmer guide",
"Uliza mwongozo wa mnunuzi na mkulima",
"Uliza mwongozo wa mnunuzi na mkulima"
],
[
"Discover agricultural products, meet buyers and find tools to support your farming journey.",
"Pata bidhaa za kilimo, kutana na wanunuzi na upate zana za kukusaidia kwenye safari yako ya kilimo.",
"Gundua bidhaa za kilimo, kutana na wanunuzi na upate zana za kusaidia safari yako ya kilimo."
],
[
"FARMING. CONNECTED.",
"KILIMO. TUMEUNGANA.",
"KILIMO. KUMEUNGANISHWA."
],
[
"Create your account",
"Fungua akaunti yako",
"Fungua akaunti yako"
],
[
"Join MavunoBridge and connect with Kenya's agricultural marketplace.",
"Jiunge na MavunoBridge uungane na soko la kilimo la Kenya.",
"Jiunge na MavunoBridge na uungane na soko la kilimo la Kenya."
],
[
"I am 18 years or older. I have read and agree to the",
"Nina miaka 18 au zaidi. Nimesoma na nakubali",
"Nina umri wa miaka 18 au zaidi. Nimesoma na nakubali"
],
[
"and the",
"na",
"na"
],
[
". I understand MavunoBridge does not handle payments and is not responsible for scams between users.",
". Naelewa MavunoBridge haishughulikii malipo na haihusiki na utapeli kati ya watumiaji.",
". Naelewa kuwa MavunoBridge haishughulikii malipo na haiwajibiki kwa utapeli kati ya watumiaji."
],
[
"or use email",
"au tumia barua pepe",
"au tumia barua pepe"
],
[
"3 to 20 letters, numbers, _ or . People find you by this name.",
"Herufi 3 hadi 20, nambari, _ au . Watu wanakupata kwa jina hili.",
"Herufi 3 hadi 20, nambari, _ au . Watu hukutafuta kwa jina hili."
],
[
"Password",
"Nenosiri",
"Nenosiri"
],
[
"Your account will be securely managed by Supabase.",
"Akaunti yako inasimamiwa kwa usalama na Supabase.",
"Akaunti yako itasimamiwa kwa usalama na Supabase."
],
[
"Already have an account?",
"Una akaunti tayari?",
"Tayari una akaunti?"
],
[
"Enter your full name",
"Andika jina lako kamili",
"Andika jina lako kamili"
],
[
"At least 8 characters",
"Angalau herufi 8",
"Angalau herufi 8"
],
[
"Chat directly with farmers and buyers about their listings and requests.",
"Bonga moja kwa moja na wakulima na wanunuzi kuhusu mali na maombi yao.",
"Zungumza moja kwa moja na wakulima na wanunuzi kuhusu bidhaa na maombi yao."
],
[
"Live messaging: your messages are delivered to the other person, and you'll get a notification when they reply. Never share passwords or send money to someone you haven't verified.",
"Jumbe za moja kwa moja: jumbe zako zinafika kwa mwenzako, na utapata arifa akijibu. Usishiriki nenosiri wala kutuma doh kwa mtu ambaye hujamthibitisha.",
"Ujumbe wa moja kwa moja: ujumbe wako unafika kwa mtu mwingine, na utapata arifa atakapojibu. Usishiriki nenosiri wala kutuma pesa kwa mtu ambaye hujamthibitisha."
],
[
"Please sign in to send and read messages.",
"Ingia ili utume na usome jumbe.",
"Tafadhali ingia ili kutuma na kusoma ujumbe."
],
[
"Select a conversation to begin.",
"Chagua mazungumzo kuanza.",
"Chagua mazungumzo ili kuanza."
],
[
"Select a conversation on the left.",
"Chagua mazungumzo upande wa kushoto.",
"Chagua mazungumzo upande wa kushoto."
],
[
"Write a message...",
"Andika ujumbe...",
"Andika ujumbe..."
],
[
"Write your message",
"Andika ujumbe wako",
"Andika ujumbe wako"
],
[
"SELLER DASHBOARD",
"UKURASA WA MUUZAJI",
"DASHIBODI YA MUUZAJI"
],
[
"My listings",
"Mali zangu",
"Matangazo yangu"
],
[
"Everything you've posted in one place. Update prices, mark items as sold, relist them, or remove them.",
"Kila ulichoweka mahali pamoja. Badilisha bei, weka kama imeuzwa, iweke tena, au iondoe.",
"Kila ulichoweka mahali pamoja. Sasisha bei, weka alama kuwa imeuzwa, iweke tena, au iondoe."
],
[
"+ Post a new listing",
"+ Weka mali mpya",
"+ Weka bidhaa mpya"
],
[
"Please sign in to see your listings.",
"Ingia uone mali zako.",
"Tafadhali ingia ili uone bidhaa zako."
],
[
"ORDER REQUESTS",
"MAOMBI YA ODA",
"MAOMBI YA ODA"
],
[
"Buyers send order requests, sellers accept or decline them. Agree on payment and delivery directly in Messages; MavunoBridge does not handle money.",
"Wanunuzi wanatuma maombi ya oda, wauzaji wanakubali au kukataa. Kubalianeni malipo na usafirishaji moja kwa moja kwenye Jumbe; MavunoBridge haishughulikii doh.",
"Wanunuzi hutuma maombi ya oda, wauzaji hukubali au kukataa. Kubalianeni malipo na usafirishaji moja kwa moja kwenye Ujumbe; MavunoBridge haishughulikii pesa."
],
[
"Orders I received",
"Oda nilizopokea",
"Oda nilizopokea"
],
[
"People who want to buy from you.",
"Watu wanaotaka kununua kwako.",
"Watu wanaotaka kununua kutoka kwako."
],
[
"Orders I placed",
"Oda nilizoweka",
"Oda nilizotuma"
],
[
"Requests you sent to sellers.",
"Maombi uliyotuma kwa wauzaji.",
"Maombi uliyowatumia wauzaji."
],
[
"Please sign in to see your orders.",
"Ingia uone oda zako.",
"Tafadhali ingia ili uone oda zako."
],
[
"No seller selected.",
"Hakuna muuzaji aliyechaguliwa.",
"Hakuna muuzaji aliyechaguliwa."
],
[
"Week",
"Wiki",
"Wiki"
],
[
"Month",
"Mwezi",
"Mwezi"
],
[
"Year",
"Mwaka",
"Mwaka"
],
[
"The recap is not ready yet. Please check back soon.",
"Muhtasari bado haujawa tayari. Rudi baadaye kidogo.",
"Muhtasari bado haujawa tayari. Tafadhali rudi baadaye."
],
[
"Tap the right side to go on, the left to go back. Hold to pause.",
"Gusa upande wa kulia kuendelea, wa kushoto kurudi. Shikilia kusimamisha.",
"Gusa upande wa kulia kuendelea, wa kushoto kurudi nyuma. Shikilia ili kusimamisha."
],
[
"Choose a period",
"Chagua kipindi",
"Chagua kipindi"
],
[
"Marketplace recap",
"Muhtasari wa soko",
"Muhtasari wa soko"
],
[
"Previous",
"Iliyopita",
"Iliyotangulia"
],
[
"Next",
"Inayofuata",
"Inayofuata"
],
[
"Choose a new password",
"Chagua nenosiri jipya",
"Chagua nenosiri jipya"
],
[
"Checking your reset link...",
"Inakagua kiungo chako cha kuweka upya...",
"Inakagua kiungo chako cha kuweka upya..."
],
[
"New password",
"Nenosiri jipya",
"Nenosiri jipya"
],
[
"Type it again",
"Liandike tena",
"Liandike tena"
],
[
"Save new password",
"Hifadhi nenosiri jipya",
"Hifadhi nenosiri jipya"
],
[
"← Back to sign in",
"← Rudi kuingia",
"← Rudi kwenye kuingia"
],
[
"SAVE TOGETHER. BORROW FAIRLY.",
"WEKA AKIBA PAMOJA. KOPA KWA HAKI.",
"WEKA AKIBA PAMOJA. KOPA KWA HAKI."
],
[
"Start or join a savings group, keep a clear record of every contribution, and lend to members with approvals and repayments everyone can see. MavunoBridge keeps the books; money itself moves by cash or M-Pesa outside the app.",
"Anzisha au jiunge na kikundi cha akiba, weka rekodi wazi ya kila mchango, na ukopeshe wanachama kwa idhini na malipo ambayo kila mtu anaona. MavunoBridge inaweka vitabu; doh yenyewe inahamia kwa cash au M-Pesa nje ya programu.",
"Anzisha au jiunge na kikundi cha akiba, weka rekodi wazi ya kila mchango, na uwakopeshe wanachama kwa idhini na marejesho yanayoonekana kwa kila mtu. MavunoBridge huweka vitabu; pesa yenyewe huhamishwa kwa pesa taslimu au M-Pesa nje ya programu."
],
[
"+ Start a group",
"+ Anzisha kikundi",
"+ Anzisha kikundi"
],
[
"I have an invite code",
"Nina msimbo wa mwaliko",
"Nina msimbo wa mwaliko"
],
[
"My groups",
"Vikundi vyangu",
"Vikundi vyangu"
],
[
"Sign in to see your groups, start one or join one.",
"Ingia uone vikundi vyako, uanzishe au ujiunge.",
"Ingia ili uone vikundi vyako, uanzishe kimoja au ujiunge na kimoja."
],
[
"Find a group to join",
"Tafuta kikundi cha kujiunga",
"Tafuta kikundi cha kujiunga nacho"
],
[
"All types",
"Aina zote",
"Aina zote"
],
[
"SACCOs",
"SACCO",
"SACCO"
],
[
"Farmer groups",
"Vikundi vya wakulima",
"Vikundi vya wakulima"
],
[
"No public groups match. Start your own!",
"Hakuna kikundi cha umma kinachofanana. Anzisha chako!",
"Hakuna vikundi vya umma vinavyolingana. Anzisha chako!"
],
[
"Search by name...",
"Tafuta kwa jina...",
"Tafuta kwa jina..."
],
[
"YOUR ACCOUNT",
"AKAUNTI YAKO",
"AKAUNTI YAKO"
],
[
"How MavunoBridge looks, your language, and who can reach you. Your profile and security are in",
"MavunoBridge inavyoonekana, lugha yako, na nani anaweza kukufikia. Wasifu wako na usalama viko kwenye",
"Jinsi MavunoBridge inavyoonekana, lugha yako, na nani anaweza kukufikia. Wasifu wako na usalama viko kwenye"
],
[
"Sign in to manage your account and privacy.",
"Ingia udhibiti akaunti na faragha yako.",
"Ingia ili kusimamia akaunti na faragha yako."
],
[
"Your profile and security",
"Wasifu wako na usalama",
"Wasifu wako na usalama"
],
[
"Your name, photo, username, password, two-factor sign-in and data downloads are in My account.",
"Jina lako, picha, jina la mtumiaji, nenosiri, kuingia kwa hatua mbili na kupakua data viko kwenye Akaunti yangu.",
"Jina lako, picha, jina la mtumiaji, nenosiri, kuingia kwa hatua mbili na kupakua data viko kwenye Akaunti yangu."
],
[
"Open My account",
"Fungua Akaunti yangu",
"Fungua Akaunti yangu"
],
[
"Account information",
"Maelezo ya akaunti",
"Taarifa za akaunti"
],
[
"Only you can see your email. Your role is set when you register and can't be changed here.",
"Ni wewe tu unaweza kuona barua pepe yako. Aina ya akaunti yako huwekwa unapojisajili na haibadilishwi hapa.",
"Ni wewe tu unayeweza kuona barua pepe yako. Jukumu lako huwekwa unapojisajili na haliwezi kubadilishwa hapa."
],
[
"Edit profile",
"Hariri wasifu",
"Hariri wasifu"
],
[
"Name or farm name",
"Jina au jina la shamba",
"Jina au jina la shamba"
],
[
"Phone number",
"Nambari ya simu",
"Nambari ya simu"
],
[
"Used for the Contact and WhatsApp buttons, if you allow them below.",
"Inatumika kwa vitufe vya Mawasiliano na WhatsApp, ukiviruhusu hapa chini.",
"Hutumika kwa vitufe vya Wasiliana na WhatsApp, ukiviruhusu hapa chini."
],
[
"Privacy: who can reach you",
"Faragha: nani anaweza kukufikia",
"Faragha: nani anaweza kuwasiliana nawe"
],
[
"These are enforced by the database, not just hidden on the page. When off, other people's browsers are never sent your number.",
"Haya yanalindwa na hifadhidata, si kufichwa tu kwenye ukurasa. Yakizimwa, vivinjari vya watu wengine havitumiwi nambari yako kamwe.",
"Haya hulindwa na hifadhidata, si kufichwa tu kwenye ukurasa. Yakizimwa, vivinjari vya watu wengine havitumiwi nambari yako kamwe."
],
[
"Show a \"Contact seller\" (call) button",
"Onyesha kitufe cha \"Piga muuzaji\"",
"Onyesha kitufe cha \"Wasiliana na muuzaji\" (kupiga simu)"
],
[
"Signed-in users can see your phone number and call you.",
"Walioingia wanaweza kuona nambari yako na kukupigia.",
"Watumiaji walioingia wanaweza kuona nambari yako ya simu na kukupigia."
],
[
"Show a WhatsApp button",
"Onyesha kitufe cha WhatsApp",
"Onyesha kitufe cha WhatsApp"
],
[
"Signed-in users can start a WhatsApp chat with this number.",
"Walioingia wanaweza kuanza mazungumzo ya WhatsApp na nambari hii.",
"Watumiaji walioingia wanaweza kuanzisha mazungumzo ya WhatsApp na nambari hii."
],
[
"Appearance and language",
"Mwonekano na lugha",
"Mwonekano na lugha"
],
[
"Dark mode switches the site to a dark colour scheme on this device.",
"Hali ya giza inabadilisha tovuti kuwa na rangi nyeusi kwenye kifaa hiki.",
"Hali ya giza hubadilisha tovuti kuwa na rangi nyeusi kwenye kifaa hiki."
],
[
"Light",
"Mwanga",
"Mwanga"
],
[
"Dark",
"Giza",
"Giza"
],
[
"Match my phone",
"Fuata simu yangu",
"Fuata simu yangu"
],
[
"Easy mode: bigger text, bigger buttons and step-by-step posting",
"Hali rahisi: maandishi makubwa, vitufe vikubwa na kuweka mali hatua kwa hatua",
"Hali rahisi: maandishi makubwa, vitufe vikubwa na kuweka bidhaa hatua kwa hatua"
],
[
"Legal",
"Kisheria",
"Kisheria"
],
[
"Download or delete my data",
"Pakua au futa data yangu",
"Pakua au futa data yangu"
],
[
"Delete your account and all your data, or download a copy first. This can't be undone.",
"Futa akaunti yako na data yote, au upakue nakala kwanza. Hili haliwezi kurudishwa.",
"Futa akaunti yako na data yako yote, au pakua nakala kwanza. Hili haliwezi kutenduliwa."
],
[
"Open data and delete options",
"Fungua chaguo za data na kufuta",
"Fungua chaguo za data na kufuta"
],
[
"Show my phone number",
"Onyesha nambari yangu ya simu",
"Onyesha nambari yangu ya simu"
],
[
"Show my WhatsApp contact",
"Onyesha WhatsApp yangu",
"Onyesha mawasiliano yangu ya WhatsApp"
],
[
"Theme",
"Mandhari",
"Mandhari"
],
[
"Easy mode",
"Hali rahisi",
"Hali rahisi"
],
[
"Skip to farm planner",
"Ruka hadi mpangaji wa shamba",
"Ruka hadi mpangaji wa shamba"
],
[
"Smart farming starts here",
"Kilimo bora kinaanzia hapa",
"Kilimo bora huanzia hapa"
],
[
"PERSONALISED FARM PLANNER",
"MPANGAJI WA SHAMBA WAKO",
"MPANGAJI WA SHAMBA ULIOBINAFSISHWA"
],
[
"Describe where it appears and whether the problem is spreading.",
"Elezea inapoonekana na kama tatizo linasambaa.",
"Eleza mahali inapoonekana na kama tatizo linasambaa."
],
[
"Selected photo",
"Picha iliyochaguliwa",
"Picha iliyochaguliwa"
],
[
"Photo preview only. An image-analysis service is required for actual visual matching.",
"Hii ni onyesho la picha tu. Huduma ya kuchambua picha inahitajika kwa ulinganisho halisi.",
"Hii ni onyesho la picha tu. Huduma ya kuchambua picha inahitajika kwa ulinganishaji halisi wa kuona."
],
[
"Remove photo",
"Ondoa picha",
"Ondoa picha"
],
[
"This demo compares your selected signs and description with a built-in starter library. It does not establish the actual cause of a crop problem.",
"Mfano huu unalinganisha dalili ulizochagua na maelezo yako na maktaba ya kuanzia. Haithibitishi chanzo halisi cha tatizo la zao.",
"Mfano huu hulinganisha dalili ulizochagua na maelezo yako na maktaba ya kuanzia iliyojengwa ndani. Hauthibitishi chanzo halisi cha tatizo la zao."
],
[
"YOUR PERSONAL FARM REPORT",
"RIPOTI YAKO YA SHAMBA",
"RIPOTI YAKO BINAFSI YA SHAMBA"
],
[
"Save report on this device",
"Hifadhi ripoti kwenye kifaa hiki",
"Hifadhi ripoti kwenye kifaa hiki"
],
[
"Download text report",
"Pakua ripoti ya maandishi",
"Pakua ripoti ya maandishi"
],
[
"Print / Save as PDF",
"Chapisha / Hifadhi kama PDF",
"Chapisha / Hifadhi kama PDF"
],
[
"ASK A FARM QUESTION",
"ULIZA SWALI LA SHAMBA",
"ULIZA SWALI LA SHAMBA"
],
[
"Habari, farmer!",
"Habari, mkulima!",
"Habari, mkulima!"
],
[
"Ask about growing practices, watering, soil care, symptom matching and harvesting in English, Sheng, or Kiswahili.",
"Uliza kuhusu njia za kukuza, kumwagilia, utunzaji wa udongo, dalili na uvunaji kwa Kiingereza, Sheng au Kiswahili.",
"Uliza kuhusu njia za kukuza mazao, kumwagilia, utunzaji wa udongo, kulinganisha dalili na uvunaji kwa Kiingereza, Sheng au Kiswahili.",
[
"Ask about growing practices, watering, soil care, symptom matching and harvesting in English, Sheng + English, or Kiswahili."
]
],
[
"Similar symptoms can have different causes. For serious or spreading crop damage, contact a local agricultural extension officer before choosing a treatment.",
"Dalili zinazofanana zinaweza kuwa na sababu tofauti. Kwa uharibifu mkubwa au unaosambaa wa mazao, wasiliana na afisa wa kilimo wa eneo lako kabla ya kuchagua dawa.",
"Dalili zinazofanana zinaweza kuwa na vyanzo tofauti. Kwa uharibifu mkubwa au unaosambaa wa mazao, wasiliana na afisa ugani wa eneo lako kabla ya kuchagua matibabu."
],
[
"Sasa! Generate your farm report, then ask a follow-up about your chosen crop.",
"Sasa! Tengeneza ripoti ya shamba lako, kisha uulize swali la ziada kuhusu zao ulilochagua.",
"Sasa! Tengeneza ripoti ya shamba lako, kisha uliza swali la ziada kuhusu zao ulilochagua.",
[
"Sasa! Generate your farm report, then ask a follow-up about your chosen crop."
]
],
[
"Water management",
"Usimamizi wa maji",
"Usimamizi wa maji"
],
[
"Pest scouting",
"Kukagua wadudu",
"Kuchunguza wadudu"
],
[
"Soil health",
"Afya ya udongo",
"Afya ya udongo"
],
[
"Harvest and storage",
"Mavuno na uhifadhi",
"Mavuno na uhifadhi"
],
[
"Never share passwords, PINs, OTP codes or card numbers here. Your Farm gives general guidance, not a confirmed diagnosis.",
"Usiwahi kushiriki nenosiri, PIN, msimbo wa OTP au nambari za kadi hapa. Shamba Langu inatoa mwongozo wa jumla, si uchunguzi uliothibitishwa.",
"Usishiriki kamwe nenosiri, PIN, misimbo ya OTP au nambari za kadi hapa. Shamba Langu hutoa mwongozo wa jumla, si uchunguzi uliothibitishwa."
],
[
"LEARN BY CROP",
"JIFUNZE KWA ZAO",
"JIFUNZE KWA ZAO"
],
[
"Horticulture",
"Kilimo cha bustani",
"Kilimo cha bustani"
],
[
"Roots",
"Mizizi",
"Mizizi"
],
[
"Cash crops",
"Mazao ya biashara",
"Mazao ya biashara"
],
[
"Use quality seed suited to local conditions. Follow the seed label for spacing, planting depth and plant population.",
"=",
"Tumia mbegu bora zinazofaa hali ya hapa. Fuata lebo ya mbegu kwa nafasi, kina cha kupanda na idadi ya mimea."
],
[
"Use healthy seed and a variety suited to the area. Good drainage and rotation can help reduce some diseases.",
"=",
"Tumia mbegu zenye afya na aina inayofaa eneo lako. Mifereji mizuri na kubadilisha mazao kunaweza kupunguza magonjwa fulani."
],
[
"Start with healthy seedlings and suitable spacing. Avoid prolonged leaf wetness and manage watering carefully.",
"=",
"Anza na miche yenye afya na nafasi inayofaa. Epuka majani kukaa na unyevu muda mrefu na simamia umwagiliaji kwa uangalifu."
],
[
"Use certified seed potatoes and suitable rotation. Avoid waterlogging and follow locally recommended ridging practices.",
"=",
"Tumia mbegu za viazi zilizothibitishwa na ubadilishe mazao ipasavyo. Epuka maji kutuama na ufuate njia za kuweka matuta zinazopendekezwa eneo lako."
],
[
"Use healthy planting material and ensure drainage. Avoid damaging roots and monitor moisture during dry periods.",
"=",
"Tumia vipandikizi vyenye afya na uhakikishe mifereji ipo. Epuka kuharibu mizizi na ufuatilie unyevu wakati wa ukame."
],
[
"Choose a locally suitable variety and well-drained field. Plan around the expected rainfall and avoid prolonged waterlogging.",
"=",
"Chagua aina inayofaa eneo lako na shamba lenye mifereji mizuri. Panga kulingana na mvua inayotarajiwa na uepuke maji kutuama muda mrefu."
],
[
"Use healthy seedlings and maintain consistent moisture without waterlogging. Suitable spacing supports airflow.",
"=",
"Tumia miche yenye afya na udumishe unyevu thabiti bila maji kutuama. Nafasi inayofaa husaidia hewa kupita."
],
[
"Use healthy planting material, maintain soil moisture and protect the field from standing water.",
"=",
"Tumia vipandikizi vyenye afya, dumisha unyevu wa udongo na ulinde shamba dhidi ya maji yaliyotuama."
],
[
"Use healthy planting stakes from reliable sources. Select varieties recommended for the area and keep weeds under control.",
"=",
"Tumia vipandikizi vyenye afya kutoka vyanzo vya kuaminika. Chagua aina zinazopendekezwa eneo lako na udhibiti magugu."
],
[
"Use healthy vines and varieties suited to the local area. Manage weeds early and avoid waterlogged ground.",
"=",
"Tumia majani ya kupandia yenye afya na aina zinazofaa eneo lako. Dhibiti magugu mapema na uepuke ardhi yenye maji kutuama."
],
[
"Choose varieties suited to local rainfall and the intended use. Follow locally recommended seed rate and spacing.",
"=",
"Chagua aina zinazofaa mvua ya hapa na matumizi unayokusudia. Fuata kiasi cha mbegu na nafasi zinazopendekezwa eneo lako."
],
[
"Use seed and planting practices recommended for your locality. Keep the seedbed prepared and manage weeds early.",
"=",
"Tumia mbegu na njia za kupanda zinazopendekezwa eneo lako. Weka kitalu kikiwa tayari na udhibiti magugu mapema."
],
[
"Follow local rice scheme guidance for variety, planting method and water management.",
"=",
"Fuata mwongozo wa skimu ya mpunga ya eneo lako kuhusu aina, njia ya kupanda na usimamizi wa maji."
],
[
"Use healthy seedlings and follow recommended spacing. Avoid prolonged leaf wetness and improve airflow.",
"=",
"Tumia miche yenye afya na ufuate nafasi zinazopendekezwa. Epuka majani kukaa na unyevu muda mrefu na uboreshe mzunguko wa hewa."
],
[
"Use healthy seedlings and maintain spacing and drainage. Rotate away from related crops where practical.",
"=",
"Tumia miche yenye afya na udumishe nafasi na mifereji. Badilisha na mazao yasiyohusiana inapowezekana."
],
[
"Use healthy planting material and maintain appropriate tree spacing. Pruning and sanitation should follow local guidance.",
"=",
"Tumia vipandikizi vyenye afya na udumishe nafasi ifaayo kati ya miti. Kupogoa na usafi vifuate mwongozo wa eneo lako."
],
[
"Use recommended varieties and keep the field well managed. Follow local guidance on pruning, nutrition and shade.",
"=",
"Tumia aina zinazopendekezwa na usimamie shamba vizuri. Fuata mwongozo wa eneo lako kuhusu kupogoa, lishe na kivuli."
],
[
"Use planting material and pruning cycles recommended for your production area. Maintain soil cover and appropriate nutrition.",
"=",
"Tumia vipandikizi na ratiba za kupogoa zinazopendekezwa kwa eneo lako la uzalishaji. Dumisha ufunikaji wa udongo na lishe ifaayo."
],
[
"Select seed suited to local conditions and use well-drained soil. Check variety recommendations before planting.",
"=",
"Chagua mbegu zinazofaa hali ya hapa na utumie udongo wenye mifereji mizuri. Angalia mapendekezo ya aina kabla ya kupanda."
],
[
"Use locally recommended planting material and manage weeds early. Check the local planting window.",
"=",
"Tumia vipandikizi vinavyopendekezwa eneo lako na udhibiti magugu mapema. Angalia kipindi cha kupanda cha eneo lako."
],
[
"Use certified seed and planting dates recommended for the production area. Maintain field hygiene and suitable nutrition.",
"=",
"Tumia mbegu zilizothibitishwa na tarehe za kupanda zinazopendekezwa eneo lako la uzalishaji. Dumisha usafi wa shamba na lishe inayofaa."
],
[
"Use healthy planting material and follow local recommendations on variety, spacing and field preparation.",
"=",
"Tumia vipandikizi vyenye afya na ufuate mapendekezo ya eneo lako kuhusu aina, nafasi na maandalizi ya shamba."
],
[
"Give clean water and enough good-quality feed. Keep the shed dry, shaded and clean, and keep records of calving and milk yield.",
"=",
"Toa maji safi na chakula cha kutosha chenye ubora. Weka banda kavu, lenye kivuli na safi, na uweke kumbukumbu za kuzaa na kiasi cha maziwa."
],
[
"Plan grazing and water carefully, especially in the dry season. Keep stock records and a basic vaccination and dipping plan.",
"=",
"Panga malisho na maji kwa uangalifu, hasa wakati wa kiangazi. Weka kumbukumbu za mifugo na ratiba ya msingi ya chanjo na kuogesha."
],
[
"Keep goats dry and off wet ground, with clean water, shelter and enough browse. Separate kids and sick animals.",
"=",
"Weka mbuzi wakiwa kavu na mbali na ardhi yenye unyevu, wakiwa na maji safi, makazi na malisho ya kutosha. Watenge wana-mbuzi na wanyama wagonjwa."
],
[
"Provide dry shelter, clean water and good grazing. Check feet and wool regularly and keep a flock health plan.",
"=",
"Toa makazi makavu, maji safi na malisho mazuri. Kagua miguu na manyoya mara kwa mara na uwe na mpango wa afya ya kundi."
],
[
"Keep the house dry, ventilated and clean, with clean water and feed at all times. Keep new birds apart for two weeks and vaccinate on schedule.",
"=",
"Weka banda kavu, lenye hewa na safi, na maji safi na chakula kila wakati. Tenga ndege wapya kwa wiki mbili na uwachanje kwa ratiba."
],
[
"Use strong, clean, well-drained pens with shade and clean water. Limit visitors and keep new pigs separate.",
"=",
"Tumia mabanda imara, safi na yenye mifereji mizuri, yenye kivuli na maji safi. Punguza wageni na uwatenge nguruwe wapya."
],
[
"Keep hutches dry, raised, shaded and well ventilated. Give fresh water and a balanced diet, and clean hutches often.",
"=",
"Weka mabanda ya sungura makavu, yaliyoinuliwa, yenye kivuli na hewa ya kutosha. Wape maji safi na lishe kamili, na usafishe mabanda mara kwa mara."
],
[
"Keep pond water clean and well oxygenated. Do not overstock, and feed only what the fish finish in a few minutes.",
"=",
"Weka maji ya bwawa safi na yenye oksijeni ya kutosha. Usijaze samaki kupita kiasi, na ulishe tu kiasi wanachomaliza kwa dakika chache."
],
[
"3 common issue guides: Low oxygen / poor water quality, Fungal or bacterial skin infection, External parasites",
"=",
"Miongozo 3 ya matatizo ya kawaida: Oksijeni ndogo / maji duni, Maambukizi ya ngozi ya fangasi au bakteria, Vimelea vya nje"
],
[
"YOUR FARM NOTES",
"MADOKEZO YA SHAMBA LAKO",
"MADOKEZO YA SHAMBA LAKO"
],
[
"KEEP LEARNING",
"ENDELEA KUJIFUNZA",
"ENDELEA KUJIFUNZA"
],
[
"Use crop manuals and local extension advice to check recommendations before acting.",
"Tumia miongozo ya mazao na ushauri wa maafisa wa kilimo wa hapa kukagua mapendekezo kabla ya kutenda.",
"Tumia miongozo ya mazao na ushauri wa maafisa ugani wa eneo lako kukagua mapendekezo kabla ya kutenda."
],
[
"Explore crop-specific growing and management guides →",
"Angalia miongozo ya kukuza na kusimamia kila zao →",
"Gundua miongozo ya kukuza na kusimamia kila zao →"
],
[
"NEXT STEP",
"HATUA INAYOFUATA",
"HATUA INAYOFUATA"
],
[
"Turn your plan into action",
"Geuza mpango wako kuwa vitendo",
"Geuza mpango wako kuwa vitendo"
],
[
"Website help · Your Farm",
"Msaada wa tovuti · Shamba Langu",
"Msaada wa tovuti · Shamba Langu"
],
[
"TRUSTED BY BUYERS",
"WANAOAMINIWA NA WANUNUZI",
"WANAOAMINIWA NA WANUNUZI"
],
[
"Top sellers",
"Wauzaji bora",
"Wauzaji bora"
],
[
"Ranked by buyer ratings. A seller needs a few reviews to climb, so one lucky 5-star can't jump the queue. Open a seller's profile to rate them.",
"Wamepangwa kwa ukadiriaji wa wanunuzi. Muuzaji anahitaji maoni kadhaa kupanda, kwa hivyo nyota 5 moja ya bahati haiwezi kumruka mwingine. Fungua wasifu wa muuzaji umkadirie.",
"Wamepangwa kulingana na ukadiriaji wa wanunuzi. Muuzaji anahitaji maoni kadhaa ili kupanda, kwa hivyo nyota 5 moja ya bahati haiwezi kuruka foleni. Fungua wasifu wa muuzaji ili umkadirie."
],
[
"See your recap →",
"Ona muhtasari wako →",
"Tazama muhtasari wako →"
],
[
"Best overall",
"Bora kwa jumla",
"Bora kwa jumla"
],
[
"Best in every category",
"Bora kwa kila aina",
"Bora katika kila aina"
],
[
"The top three sellers in each category.",
"Wauzaji watatu bora kwa kila aina.",
"Wauzaji watatu bora katika kila aina."
],
[
"Could not load category leaders.",
"Imeshindwa kuleta viongozi wa aina.",
"Imeshindwa kupakia viongozi wa kila aina."
],
[
"MARKETPLACE",
"SOKO",
"SOKO"
],
[
"Explore agricultural products from farmers across Kenya.",
"Pata bidhaa za kilimo kutoka kwa wakulima kote Kenya.",
"Gundua bidhaa za kilimo kutoka kwa wakulima kote Kenya."
],
[
"MavunoBridge website tour",
"Ziara ya tovuti ya MavunoBridge",
"Ziara ya tovuti ya MavunoBridge"
],
[
"Pigeon peas (Mbaazi)",
"Mbaazi",
"Mbaazi"
],
[
"Waiting for seller",
"=",
"Inasubiri muuzaji"
],
[
"^Could not update the order:",
"=",
"Imeshindwa kusasisha oda:"
],
[
"Order updated. The other person has been notified.",
"=",
"Oda imesasishwa. Mtu mwingine amearifiwa."
],
[
"Tap the stars to choose a rating first.",
"Gusa nyota kuchagua ukadiriaji kwanza.",
"Gusa nyota kuchagua ukadiriaji kwanza."
],
[
"Saving your review...",
"=",
"Inahifadhi maoni yako..."
],
[
"^Could not save your review:",
"=",
"Imeshindwa kuhifadhi maoni yako:"
],
[
"Thank you! Your review has been saved and the seller has been told.",
"=",
"Asante! Maoni yako yamehifadhiwa na muuzaji amejulishwa."
],
[
"Waiting for the buyer to leave a review.",
"=",
"Inasubiri mnunuzi aache maoni."
],
[
"How did it go? (optional)",
"=",
"Ilikuwaje? (si lazima)"
],
[
"Submit review",
"=",
"Tuma maoni"
],
[
"Rate this seller:",
"=",
"Mkadirie muuzaji huyu:"
],
[
"Order progress",
"=",
"Maendeleo ya oda"
],
[
"Waiting for you: accept or decline this request.",
"=",
"Inakusubiri: kubali au kataa ombi hili."
],
[
"Waiting for the seller to accept or decline.",
"=",
"Inasubiri muuzaji akubali au akatae."
],
[
"Accepted. Agree collection or delivery with the buyer in Messages, then mark it completed.",
"=",
"Imekubaliwa. Kubaliana kuchukua au kupeleka na mnunuzi kwenye Ujumbe, kisha iweke kuwa imekamilika."
],
[
"Accepted. Agree collection or delivery with the seller in Messages. Inspect the goods before you pay.",
"=",
"Imekubaliwa. Kubaliana kuchukua au kuletewa na muuzaji kwenye Ujumbe. Kagua bidhaa kabla ya kulipa."
],
[
"Completed. The buyer can leave a review.",
"=",
"Imekamilika. Mnunuzi anaweza kuacha maoni."
],
[
"Completed. You can rate the seller below.",
"=",
"Imekamilika. Unaweza kumkadiria muuzaji hapa chini."
],
[
"This request was declined. You can message to ask why or look for another listing.",
"=",
"Ombi hili lilikataliwa. Unaweza kutuma ujumbe kuuliza kwa nini au utafute bidhaa nyingine."
],
[
"This request was cancelled.",
"=",
"Ombi hili lilighairiwa."
],
[
"A buyer",
"=",
"Mnunuzi"
],
[
"The seller",
"=",
"Muuzaji"
],
[
"^Estimated total:",
"=",
"Jumla ya makadirio:"
],
[
"^Buyer note:",
"=",
"Dokezo la mnunuzi:"
],
[
"^Seller reply:",
"=",
"Jibu la muuzaji:"
],
[
"Optional reply to the buyer",
"=",
"Jibu kwa mnunuzi (si lazima)"
],
[
"Mark completed",
"=",
"Weka imekamilika"
],
[
"Mark this order as completed?",
"=",
"Weka oda hii kuwa imekamilika?"
],
[
"Cancel order",
"=",
"Ghairi oda"
],
[
"Cancel this order request?",
"=",
"Ghairi ombi hili la oda?"
],
[
"Report a problem",
"=",
"Ripoti tatizo"
],
[
"Message seller",
"Bonga na muuzaji",
"Tuma ujumbe kwa muuzaji"
],
[
"No orders yet. Find something you need in the marketplace and press Request order.",
"=",
"Hakuna oda bado. Tafuta unachohitaji sokoni kisha ubonyeze Omba oda."
],
[
"Browse the marketplace",
"=",
"Tazama soko"
],
[
"Orders refresh failed",
"=",
"Kusasisha oda kumeshindwa"
],
[
"Live order updates unavailable",
"=",
"Masasisho ya oda ya moja kwa moja hayapatikani"
],
[
"Could not connect to the database. Please refresh the page.",
"=",
"Imeshindwa kuunganisha na hifadhidata. Tafadhali onyesha upya ukurasa."
],
[
"Loading your orders...",
"=",
"Inapakia oda zako..."
],
[
"^Could not load your orders:",
"=",
"Imeshindwa kupakia oda zako:"
],
[
"Still available",
"=",
"Bado inapatikana"
],
[
"^The database didn't accept that value (",
"=",
"Hifadhidata haikukubali thamani hiyo ("
],
[
"^Could not save:",
"=",
"Imeshindwa kuhifadhi:"
],
[
"^Could not delete:",
"=",
"Imeshindwa kufuta:"
],
[
"Listing deleted.",
"Mali imefutwa.",
"Bidhaa imefutwa."
],
[
"Product name",
"Jina la mali",
"Jina la bidhaa"
],
[
"Price unit",
"=",
"Kipimo cha bei"
],
[
"Quantity available",
"=",
"Kiasi kinachopatikana"
],
[
"Expected harvest date",
"=",
"Tarehe ya mavuno inayotarajiwa"
],
[
"Please enter a product name.",
"=",
"Tafadhali andika jina la bidhaa."
],
[
"Please enter a valid price.",
"=",
"Tafadhali andika bei halali."
],
[
"Please choose the expected harvest date.",
"=",
"Tafadhali chagua tarehe ya mavuno inayotarajiwa."
],
[
"Listing updated.",
"Mali imesasishwa.",
"Bidhaa imesasishwa."
],
[
"Price and stock updated.",
"=",
"Bei na hisa vimesasishwa."
],
[
"No listings low on stock.",
"Hakuna mali zinazoishia.",
"Hakuna bidhaa zinazoishia."
],
[
"^Remind me at or below:",
"=",
"Nikumbushe ikifika au chini ya:"
],
[
"Photo not available",
"=",
"Picha haipatikani"
],
[
"No photo",
"=",
"Hakuna picha"
],
[
"Low stock",
"=",
"Hisa inaisha"
],
[
"Quantity not set",
"=",
"Kiasi hakijawekwa"
],
[
"Share on WhatsApp",
"Tuma kwa WhatsApp",
"Shiriki kwenye WhatsApp"
],
[
"Yes, still available",
"=",
"Ndiyo, bado ipo"
],
[
"Thank you. Your listing is marked as confirmed today.",
"Asante. Mali yako imethibitishwa leo.",
"Asante. Bidhaa yako imewekwa kuwa imethibitishwa leo."
],
[
"Mark sold / unavailable",
"=",
"Weka imeuzwa / haipo"
],
[
"Marked as sold / unavailable.",
"=",
"Imewekwa kuwa imeuzwa / haipo."
],
[
"Listing is live again.",
"Mali iko sokoni tena.",
"Bidhaa iko sokoni tena."
],
[
"You haven't posted any listings yet.",
"Bado hujaweka mali yoyote.",
"Bado hujaweka bidhaa yoyote."
],
[
"Loading your listings...",
"Inaleta mali zako...",
"Inapakia bidhaa zako..."
],
[
"^Could not load your listings:",
"=",
"Imeshindwa kupakia bidhaa zako:"
],
[
"Something went wrong. Please try again.",
"=",
"Kuna hitilafu. Tafadhali jaribu tena."
],
[
"Leave this group",
"=",
"Ondoka kwenye kikundi hiki"
],
[
"SACCO (savings & loans)",
"=",
"SACCO (akiba na mikopo)"
],
[
"Farmer group",
"=",
"Kikundi cha wakulima"
],
[
"Something went wrong.",
"=",
"Kuna hitilafu."
],
[
"You don't have permission to do that.",
"=",
"Huna ruhusa ya kufanya hivyo."
],
[
"Connection problem. Check your internet and try again.",
"=",
"Tatizo la mtandao. Angalia intaneti yako ujaribu tena."
],
[
"^SACCO error:",
"=",
"Hitilafu ya SACCO:"
],
[
"Could not load. Please refresh the page.",
"=",
"Imeshindwa kupakia. Tafadhali onyesha upya ukurasa."
],
[
"Loading groups...",
"=",
"Inapakia vikundi..."
],
[
"You're not in a group yet. Start one, or find one below.",
"=",
"Bado hujajiunga na kikundi. Anzisha kimoja, au tafuta hapa chini."
],
[
"Please sign in first.",
"=",
"Tafadhali ingia kwanza."
],
[
"Request sent",
"=",
"Ombi limetumwa"
],
[
"^Saves",
"=",
"Akiba"
],
[
"^Loan interest",
"=",
"Riba ya mkopo"
],
[
"Open group",
"=",
"Fungua kikundi"
],
[
"Cancel request",
"=",
"Ghairi ombi"
],
[
"Request cancelled.",
"=",
"Ombi limeghairiwa."
],
[
"Request to join",
"=",
"Omba kujiunga"
],
[
"Request sent. The chair or secretary will review it.",
"=",
"Ombi limetumwa. Mwenyekiti au katibu atalikagua."
],
[
"Public: anyone can ask to join",
"=",
"Wazi: yeyote anaweza kuomba kujiunga"
],
[
"Private: invite code only",
"=",
"Faragha: kwa msimbo wa mwaliko tu"
],
[
"What is the group for? Who can join?",
"=",
"Kikundi ni cha nini? Nani anaweza kujiunga?"
],
[
"Who can find it",
"=",
"Nani anaweza kukipata"
],
[
"About the group",
"=",
"Kuhusu kikundi"
],
[
"Monthly saving per member (KSh)",
"=",
"Akiba ya kila mwezi kwa mwanachama (KSh)"
],
[
"A target members aim for.",
"=",
"Lengo ambalo wanachama wanalenga."
],
[
"Loan interest (%)",
"=",
"Riba ya mkopo (%)"
],
[
"Flat interest added once to each loan.",
"=",
"Riba ya kawaida inayoongezwa mara moja kwa kila mkopo."
],
[
"Group created. You are the chair.",
"=",
"Kikundi kimeundwa. Wewe ni mwenyekiti."
],
[
"Join with an invite code",
"=",
"Jiunge kwa msimbo wa mwaliko"
],
[
"Join group",
"=",
"Jiunge na kikundi"
],
[
"You joined the group.",
"=",
"Umejiunga na kikundi."
],
[
"Loading group...",
"=",
"Inapakia kikundi..."
],
[
"This group was not found, or it is private.",
"=",
"Kikundi hiki hakijapatikana, au ni cha faragha."
],
[
"Your request to join is waiting for the chair or secretary.",
"=",
"Ombi lako la kujiunga linasubiri mwenyekiti au katibu."
],
[
"Request sent.",
"=",
"Ombi limetumwa."
],
[
"Sign in to join",
"=",
"Ingia ili ujiunge"
],
[
"This group is private. Ask a member for the invite code.",
"=",
"Kikundi hiki ni cha faragha. Mwombe mwanachama msimbo wa mwaliko."
],
[
"Group savings",
"=",
"Akiba ya kikundi"
],
[
"Cash available",
"=",
"Pesa zilizopo"
],
[
"Loans out",
"=",
"Mikopo iliyotolewa"
],
[
"My savings",
"=",
"Akiba yangu"
],
[
"Post a notice",
"=",
"Weka tangazo"
],
[
"Post to members",
"=",
"Tuma kwa wanachama"
],
[
"Notice posted. Members were notified.",
"=",
"Tangazo limewekwa. Wanachama wamearifiwa."
],
[
"No notices yet.",
"=",
"Hakuna matangazo bado."
],
[
"Delete this notice?",
"=",
"Futa tangazo hili?"
],
[
"^Waiting to join (",
"=",
"Wanaosubiri kujiunga ("
],
[
"^Asked",
"=",
"Aliomba"
],
[
"^Members (",
"=",
"Wanachama ("
],
[
"^Joined",
"=",
"Alijiunga"
],
[
"^Role for",
"=",
"Jukumu la"
],
[
"Request declined.",
"=",
"Ombi limekataliwa."
],
[
"^Remove",
"=",
"Ondoa"
],
[
"Member removed.",
"=",
"Mwanachama ameondolewa."
],
[
"Record savings or a withdrawal",
"=",
"Rekodi akiba au utoaji"
],
[
"Savings deposit",
"=",
"Amana ya akiba"
],
[
"Share contribution",
"=",
"Mchango wa hisa"
],
[
"Withdrawal (paid out to member)",
"=",
"Utoaji (analipwa mwanachama)"
],
[
"Record entry",
"=",
"Rekodi"
],
[
"Record only what was really paid or handed over. Mistakes can be voided by the chair.",
"=",
"Rekodi tu kilicholipwa au kukabidhiwa kweli. Makosa yanaweza kufutwa na mwenyekiti."
],
[
"Entry recorded. The member was notified.",
"=",
"Imerekodiwa. Mwanachama amearifiwa."
],
[
"Member balances",
"=",
"Salio za wanachama"
],
[
"My balance",
"=",
"Salio langu"
],
[
"No balances yet.",
"=",
"Hakuna salio bado."
],
[
"No loan",
"=",
"Hakuna mkopo"
],
[
"Ledger (all entries)",
"=",
"Leja (rekodi zote)"
],
[
"My entries",
"=",
"Rekodi zangu"
],
[
"Nothing recorded yet.",
"=",
"Hakuna kilichorekodiwa bado."
],
[
"Why is this entry wrong? (short reason)",
"=",
"Kwa nini rekodi hii si sahihi? (sababu fupi)"
],
[
"Entry voided.",
"=",
"Rekodi imefutwa."
],
[
"Ask for a loan",
"=",
"Omba mkopo"
],
[
"^No loan limit.",
"=",
"Hakuna kikomo cha mkopo."
],
[
"^You can borrow up to",
"=",
"Unaweza kukopa hadi"
],
[
"^Interest is",
"=",
"Riba ni"
],
[
"^You would repay",
"=",
"Utarejesha"
],
[
"Amount (KSh)",
"=",
"Kiasi (KSh)"
],
[
"Repay within",
"=",
"Rejesha ndani ya"
],
[
"What is it for?",
"=",
"Ni kwa ajili ya nini?"
],
[
"Send loan request",
"=",
"Tuma ombi la mkopo"
],
[
"Loan request sent. The chair and treasurer were notified.",
"=",
"Ombi la mkopo limetumwa. Mwenyekiti na mweka hazina wamearifiwa."
],
[
"All loans",
"=",
"Mikopo yote"
],
[
"My loans",
"=",
"Mikopo yangu"
],
[
"No loans yet.",
"=",
"Hakuna mikopo bado."
],
[
"Waiting for approval",
"=",
"Inasubiri idhini"
],
[
"Total to repay",
"=",
"Jumla ya kurejesha"
],
[
"^Note:",
"=",
"Dokezo:"
],
[
"^Repayment",
"=",
"Marejesho"
],
[
"Why is this repayment wrong? (short reason)",
"=",
"Kwa nini marejesho haya si sahihi? (sababu fupi)"
],
[
"Repayment voided.",
"=",
"Marejesho yamefutwa."
],
[
"Record repayment",
"=",
"Rekodi marejesho"
],
[
"Repayment recorded.",
"=",
"Marejesho yamerekodiwa."
],
[
"Loan approved. Hand over the money, then record repayments here.",
"=",
"Mkopo umeidhinishwa. Kabidhi pesa, kisha rekodi marejesho hapa."
],
[
"Loan declined.",
"=",
"Mkopo umekataliwa."
],
[
"Invite code",
"=",
"Msimbo wa mwaliko"
],
[
"Share this code with people you want in the group. They join straight away, so only give it to people you trust.",
"=",
"Shiriki msimbo huu na watu unaotaka kwenye kikundi. Hujiunga moja kwa moja, kwa hivyo mpe tu unayemwamini."
],
[
"Code copied.",
"=",
"Msimbo umenakiliwa."
],
[
"^Copy this code:",
"=",
"Nakili msimbo huu:"
],
[
"Group rules",
"=",
"Kanuni za kikundi"
],
[
"Monthly saving",
"=",
"Akiba ya kila mwezi"
],
[
"Not set",
"=",
"Haijawekwa"
],
[
"Loan interest",
"=",
"Riba ya mkopo"
],
[
"Loan limit",
"=",
"Kikomo cha mkopo"
],
[
"No limit",
"=",
"Hakuna kikomo"
],
[
"Edit group (chair)",
"=",
"Hariri kikundi (mwenyekiti)"
],
[
"Group name",
"=",
"Jina la kikundi"
],
[
"Could not save. Only the chair can edit the group.",
"=",
"Imeshindwa kuhifadhi. Mwenyekiti pekee anaweza kuhariri kikundi."
],
[
"Group updated.",
"=",
"Kikundi kimesasishwa."
],
[
"^Leave",
"=",
"Ondoka"
],
[
"You left the group.",
"=",
"Umeondoka kwenye kikundi."
],
[
"That username is taken or not allowed. Please try another one.",
"=",
"Jina hilo la mtumiaji limechukuliwa au haliruhusiwi. Tafadhali jaribu lingine."
],
[
"Network problem. Please try again.",
"=",
"Tatizo la mtandao. Tafadhali jaribu tena."
],
[
"Please enter your name.",
"=",
"Tafadhali andika jina lako."
],
[
"Please wait...",
"=",
"Tafadhali subiri..."
],
[
"Welcome back",
"Karibu tena",
"Karibu tena"
],
[
"Sign in to continue to MavunoBridge.",
"Ingia uendelee na MavunoBridge.",
"Ingia ili kuendelea na MavunoBridge."
],
[
"New to MavunoBridge?",
"=",
"Mgeni wa MavunoBridge?"
],
[
"Enter your email and password to access your account.",
"=",
"Andika barua pepe na nenosiri lako ili uingie kwenye akaunti."
],
[
"MavunoBridge User",
"=",
"Mtumiaji wa MavunoBridge"
],
[
"Email sending limit reached. Please wait before requesting another email.",
"=",
"Kikomo cha kutuma barua pepe kimefikiwa. Tafadhali subiri kabla ya kuomba nyingine."
],
[
"Incorrect email or password. Please check your details.",
"=",
"Barua pepe au nenosiri si sahihi. Tafadhali kagua maelezo yako."
],
[
"Your email is not confirmed yet. Please check your inbox.",
"=",
"Barua pepe yako bado haijathibitishwa. Tafadhali angalia kikasha chako."
],
[
"This email already has an account. Please sign in instead.",
"=",
"Barua pepe hii tayari ina akaunti. Tafadhali ingia badala yake."
],
[
"Connection problem. Please check your internet and try again.",
"=",
"Tatizo la mtandao. Tafadhali angalia intaneti yako ujaribu tena."
],
[
"Supabase has not loaded correctly. Please refresh the page.",
"=",
"Supabase haijapakia vizuri. Tafadhali onyesha upya ukurasa."
],
[
"Your account is verified and you're signed in! Redirecting...",
"=",
"Akaunti yako imethibitishwa na umeingia! Inakupeleka..."
],
[
"That verification link has expired or is invalid. Please wait before requesting a new confirmation email.",
"=",
"Kiungo hicho cha uthibitisho kimeisha muda au si halali. Tafadhali subiri kabla ya kuomba barua pepe mpya."
],
[
"We couldn't verify that link. Please check your email or try again later.",
"=",
"Hatukuweza kuthibitisha kiungo hicho. Tafadhali angalia barua pepe yako au ujaribu baadaye."
],
[
"Processing your verification. Please wait...",
"=",
"Inashughulikia uthibitisho wako. Tafadhali subiri..."
],
[
"Please tick the box to agree to the Terms and Conditions and Privacy Policy before creating your account.",
"=",
"Tafadhali weka tiki kukubali Masharti na Vigezo na Sera ya Faragha kabla ya kufungua akaunti."
],
[
"Supabase is still loading. Please refresh and try again.",
"=",
"Supabase bado inapakia. Tafadhali onyesha upya ujaribu tena."
],
[
"Account created successfully! Redirecting...",
"=",
"Akaunti imefunguliwa! Inakupeleka..."
],
[
"Registration received! Please check your inbox and Spam folder for your confirmation email. Verify your account before signing in.",
"=",
"Usajili umepokelewa! Tafadhali angalia kikasha na folda ya barua taka kwa barua pepe ya uthibitisho. Thibitisha akaunti yako kabla ya kuingia."
],
[
"Your email is not verified yet. Please check your inbox for the confirmation email. No new email has been requested.",
"=",
"Barua pepe yako bado haijathibitishwa. Tafadhali angalia kikasha chako kwa barua ya uthibitisho. Hakuna barua mpya iliyoombwa."
],
[
"Could not retrieve your account details.",
"=",
"Imeshindwa kupata maelezo ya akaunti yako."
],
[
"Enter your sign-in code",
"=",
"Andika msimbo wako wa kuingia"
],
[
"Welcome back! Redirecting to MavunoBridge...",
"=",
"Karibu tena! Inakupeleka MavunoBridge..."
],
[
"Sign-in is not ready. Please refresh the page.",
"=",
"Kuingia hakuko tayari. Tafadhali onyesha upya ukurasa."
],
[
"Type your email in the box above, then tap Forgot password again.",
"=",
"Andika barua pepe yako kwenye kisanduku hapo juu, kisha ugonge Umesahau nenosiri tena."
],
[
"Could not send the email. Please try again in a minute.",
"=",
"Imeshindwa kutuma barua pepe. Tafadhali jaribu tena baada ya dakika moja."
],
[
"If that email has an account, we sent a link to reset your password. Check your inbox and spam folder.",
"=",
"Ikiwa barua pepe hiyo ina akaunti, tumetuma kiungo cha kuweka upya nenosiri. Angalia kikasha na folda ya barua taka."
],
[
"Ruka tour",
"=",
"Ruka ziara"
],
[
"Could not load your groups.",
"=",
"Imeshindwa kupakia vikundi vyako."
],
[
"^Invited by",
"=",
"Alialikwa na"
],
[
"You are not in any group yet. Start one above.",
"=",
"Bado hujajiunga na kikundi chochote. Anzisha kimoja hapo juu."
],
[
"^Target",
"=",
"Lengo"
],
[
"This group is closed",
"=",
"Kikundi hiki kimefungwa"
],
[
"Close this group",
"=",
"Funga kikundi hiki"
],
[
"Group created.",
"=",
"Kikundi kimeundwa."
],
[
"Invitation sent.",
"=",
"Mwaliko umetumwa."
],
[
"No one has that username.",
"=",
"Hakuna mtu mwenye jina hilo la mtumiaji."
],
[
"That is your own username.",
"=",
"Hilo ni jina lako mwenyewe."
],
[
"This group is full (20 people).",
"=",
"Kikundi hiki kimejaa (watu 20)."
],
[
"They are already invited or in the group.",
"=",
"Tayari wamealikwa au wako kwenye kikundi."
],
[
"Please do not share passwords, PINs, OTP codes or card numbers.",
"=",
"Tafadhali usishiriki nenosiri, PIN, misimbo ya OTP au nambari za kadi."
],
[
"Close this group for everyone?",
"=",
"Funga kikundi hiki kwa kila mtu?"
],
[
"Leave this group?",
"=",
"Ondoka kwenye kikundi hiki?"
],
[
"MavunoBridge user",
"=",
"Mtumiaji wa MavunoBridge"
],
[
"Direct message",
"=",
"Ujumbe wa moja kwa moja"
],
[
"Your chat is ready. Say hello to start.",
"Mazungumzo yako yako tayari. Sema sasa uanze.",
"Mazungumzo yako yako tayari. Salimia ili kuanza."
],
[
"Could not mark messages read",
"=",
"Imeshindwa kuweka jumbe kuwa zimesomwa"
],
[
"Message failed",
"=",
"Ujumbe umeshindwa kutumwa"
],
[
"^Could not send your message:",
"=",
"Imeshindwa kutuma ujumbe wako:"
],
[
"^Could not load your messages:",
"=",
"Imeshindwa kupakia jumbe zako:"
],
[
"Browser storage is full. Try removing old notes.",
"=",
"Hifadhi ya kivinjari imejaa. Jaribu kuondoa madokezo ya zamani."
],
[
"Retail or bulk",
"=",
"Rejareja au kwa wingi"
],
[
"Quantity flexible",
"=",
"Kiasi kinaweza kubadilika"
],
[
"Mark as fulfilled",
"=",
"Weka kuwa imetimizwa"
],
[
"Message buyer",
"Bonga na mnunuzi",
"Tuma ujumbe kwa mnunuzi"
],
[
"^Could not update:",
"=",
"Imeshindwa kusasisha:"
],
[
"Could not connect to the database. Please refresh.",
"=",
"Imeshindwa kuunganisha na hifadhidata. Tafadhali onyesha upya."
],
[
"Please sign in to post a request. Redirecting...",
"=",
"Tafadhali ingia ili uweke ombi. Inakupeleka..."
],
[
"That county isn't set up in the database yet.",
"=",
"Kaunti hiyo bado haijawekwa kwenye hifadhidata."
],
[
"^Could not post your request:",
"=",
"Imeshindwa kuweka ombi lako:"
],
[
"Request posted! Sellers with matching products in that county have been notified.",
"=",
"Ombi limewekwa! Wauzaji wenye bidhaa zinazolingana katika kaunti hiyo wamearifiwa."
],
[
"^Could not load requests:",
"=",
"Imeshindwa kupakia maombi:"
],
[
"Please choose a JPG, PNG or WebP photo.",
"=",
"Tafadhali chagua picha ya JPG, PNG au WebP."
],
[
"That photo is too large. Please choose one under 8 MB.",
"=",
"Picha hiyo ni kubwa mno. Tafadhali chagua iliyo chini ya MB 8."
],
[
"Could not read that photo.",
"=",
"Imeshindwa kusoma picha hiyo."
],
[
"Profiles are not switched on yet. Please try again later.",
"=",
"Wasifu bado haujawashwa. Tafadhali jaribu tena baadaye."
],
[
"Preparing photo...",
"=",
"Inaandaa picha..."
],
[
"Photo ready. Press Save profile.",
"=",
"Picha iko tayari. Bonyeza Hifadhi wasifu."
],
[
"Please sign in again.",
"=",
"Tafadhali ingia tena."
],
[
"^Photo upload failed:",
"=",
"Kupakia picha kumeshindwa:"
],
[
"That photo could not be used.",
"=",
"Picha hiyo haikuweza kutumika."
],
[
"Your bio is too long (150 characters at most).",
"=",
"Maelezo yako ni marefu mno (herufi 150 zaidi)."
],
[
"Could not save.",
"=",
"Imeshindwa kuhifadhi."
],
[
"Profile saved.",
"=",
"Wasifu umehifadhiwa."
],
[
"No reviews yet",
"=",
"Hakuna maoni bado"
],
[
"Could not load seller ratings",
"=",
"Imeshindwa kupakia ukadiriaji wa muuzaji"
],
[
"Looks like a scam",
"=",
"Inaonekana ni utapeli"
],
[
"The photo is fake or not the real product",
"=",
"Picha ni bandia au si bidhaa halisi"
],
[
"Wrong category / not what it says",
"=",
"Aina isiyo sahihi / si kama inavyosema"
],
[
"Price looks fake",
"=",
"Bei inaonekana ya uongo"
],
[
"Rude or abusive seller",
"=",
"Muuzaji mkorofi au mwenye matusi"
],
[
"Something else",
"=",
"Kitu kingine"
],
[
"Problem with my order (not delivered, wrong goods, payment issue)",
"=",
"Tatizo na oda yangu (haijafika, bidhaa isiyo sahihi, tatizo la malipo)"
],
[
"Reporting is not ready. Please refresh and try again.",
"=",
"Kuripoti hakuko tayari. Tafadhali onyesha upya ujaribu tena."
],
[
"Please sign in first, then you can report a listing.",
"=",
"Tafadhali ingia kwanza, kisha unaweza kuripoti bidhaa."
],
[
"Report a problem with this order",
"=",
"Ripoti tatizo la oda hii"
],
[
"^Order:",
"=",
"Oda:"
],
[
"^Listing:",
"=",
"Bidhaa:"
],
[
"Tell us more (optional)",
"=",
"Tuambie zaidi (si lazima)"
],
[
"Send report",
"=",
"Tuma ripoti"
],
[
"Could not send. Please try again.",
"=",
"Imeshindwa kutuma. Tafadhali jaribu tena."
],
[
"Thank you. We received your report and will look into it.",
"=",
"Asante. Tumepokea ripoti yako na tutaishughulikia."
],
[
"Save this listing",
"Hifadhi mali hii",
"Hifadhi bidhaa hii"
],
[
"^Add to comparison:",
"=",
"Ongeza kwenye ulinganisho:"
],
[
"You can compare up to 3 listings",
"=",
"Unaweza kulinganisha hadi bidhaa 3"
],
[
"Close comparison",
"=",
"Funga ulinganisho"
],
[
"Available quantity",
"=",
"Kiasi kinachopatikana"
],
[
"Not stated",
"=",
"Haijatajwa"
],
[
"Verified seller",
"=",
"Muuzaji aliyethibitishwa"
],
[
"Not verified",
"=",
"Hajathibitishwa"
],
[
"Seller profile",
"=",
"Wasifu wa muuzaji"
],
[
"View seller profile",
"=",
"Tazama wasifu wa muuzaji"
],
[
"Top three sellers",
"=",
"Wauzaji watatu bora"
],
[
"View and rate",
"=",
"Tazama na ukadirie"
],
[
"Loading sellers...",
"=",
"Inapakia wauzaji..."
],
[
"^Could not load the leaderboard:",
"=",
"Imeshindwa kupakia orodha ya bora:"
],
[
"Category leaders appear once sellers have ratings.",
"=",
"Viongozi wa kila aina wataonekana wauzaji wakipata ukadiriaji."
],
[
"Could not connect. Please refresh.",
"=",
"Imeshindwa kuunganisha. Tafadhali onyesha upya."
],
[
"MAVUNOBRIDGE RECAP",
"=",
"MUHTASARI WA MAVUNOBRIDGE"
],
[
"^Your marketplace, last",
"=",
"Soko lako, kipindi cha"
],
[
"^QUIET",
"=",
"UTULIVU"
],
[
"No completed orders yet",
"=",
"Hakuna oda zilizokamilika bado"
],
[
"When buyers and sellers mark orders as completed, this recap fills up with real numbers. Be one of the first on the board.",
"=",
"Wanunuzi na wauzaji wakiweka oda kuwa zimekamilika, muhtasari huu hujaa nambari halisi. Kuwa miongoni mwa wa kwanza kwenye orodha."
],
[
"THE NUMBERS",
"=",
"NAMBARI"
],
[
"WHAT PEOPLE BOUGHT",
"=",
"WALICHONUNUA WATU"
],
[
"Most ordered",
"=",
"Zilizoagizwa zaidi"
],
[
"ON THE PODIUM",
"=",
"JUUKWAANI"
],
[
"^Top sellers of the",
"=",
"Wauzaji bora wa"
],
[
"The leaderboard",
"=",
"Orodha ya bora"
],
[
"^SEE YOU NEXT",
"=",
"TUKUTANE"
],
[
"Keep growing your biashara",
"=",
"Endelea kukuza biashara yako"
],
[
"Complete your orders and earn good reviews to climb the board.",
"=",
"Kamilisha oda zako na upate maoni mazuri ili upande kwenye orodha."
],
[
"Share this recap",
"=",
"Shiriki muhtasari huu"
],
[
"^MavunoBridge recap, last",
"=",
"Muhtasari wa MavunoBridge, kipindi cha"
],
[
"MavunoBridge recap",
"=",
"Muhtasari wa MavunoBridge"
],
[
"Use the sides, or the arrow keys, to move through the recap.",
"=",
"Tumia pande za ukurasa, au vitufe vya mishale, kusonga kwenye muhtasari."
],
[
"Could not start. Please refresh the page.",
"=",
"Imeshindwa kuanza. Tafadhali onyesha upya ukurasa."
],
[
"^Signed in as",
"=",
"Umeingia kama"
],
[
"Account type",
"=",
"Aina ya akaunti"
],
[
"That phone number does not look right.",
"=",
"Nambari hiyo ya simu haionekani sahihi."
],
[
"Saved. Thank you.",
"=",
"Imehifadhiwa. Asante."
],
[
"Your file was downloaded.",
"=",
"Faili yako imepakuliwa."
],
[
"Deleting... please wait.",
"=",
"Inafuta... tafadhali subiri."
],
[
"Your account and data were deleted. Goodbye, and thank you for using MavunoBridge.",
"=",
"Akaunti na data yako vimefutwa. Kwaheri, na asante kwa kutumia MavunoBridge."
],
[
"Network problem. Nothing was deleted. Please try again.",
"=",
"Tatizo la mtandao. Hakuna kilichofutwa. Tafadhali jaribu tena."
],
[
"^Signed in with",
"=",
"Umeingia kwa"
],
[
"Email and password",
"=",
"Barua pepe na nenosiri"
],
[
"Member since",
"=",
"Mwanachama tangu"
],
[
"Seller verification",
"=",
"Uthibitisho wa muuzaji"
],
[
"Verified by MavunoBridge",
"=",
"Imethibitishwa na MavunoBridge"
],
[
"Your name: yes",
"=",
"Jina lako: ndiyo"
],
[
"^Contact (call) button:",
"=",
"Kitufe cha kupiga simu:"
],
[
"^WhatsApp button:",
"=",
"Kitufe cha WhatsApp:"
],
[
"Your email: never shown to other users",
"=",
"Barua pepe yako: haionyeshwi kamwe kwa watumiaji wengine"
],
[
"Add a phone number above to turn the buttons on.",
"=",
"Weka nambari ya simu hapo juu ili kuwasha vitufe."
],
[
"Privacy settings saved.",
"=",
"Mipangilio ya faragha imehifadhiwa."
],
[
"Enter a valid Kenyan number, e.g. 0712345678.",
"=",
"Andika nambari halali ya Kenya, mf. 0712345678."
],
[
"You sign in with Google, so there is no MavunoBridge password. Manage your password and security in your Google account.",
"=",
"Unaingia kwa Google, kwa hivyo hakuna nenosiri la MavunoBridge. Simamia nenosiri na usalama kwenye akaunti yako ya Google."
],
[
"Use at least 8 characters.",
"=",
"Tumia angalau herufi 8."
],
[
"The two passwords don't match.",
"=",
"Manenosiri mawili hayalingani."
],
[
"Password changed.",
"=",
"Nenosiri limebadilishwa."
],
[
"Your dashboard",
"=",
"Dashibodi yako"
],
[
"Waiting for seller reply",
"=",
"Inasubiri jibu la muuzaji"
],
[
"Saved listings (this device)",
"=",
"Bidhaa zilizohifadhiwa (kifaa hiki)"
],
[
"Live listings",
"=",
"Bidhaa zilizo sokoni"
],
[
"Orders awaiting your reply",
"=",
"Oda zinazosubiri jibu lako"
],
[
"Recent orders",
"=",
"Oda za hivi karibuni"
],
[
"Recently viewed",
"=",
"Ulizotazama hivi karibuni"
],
[
"Nothing to show yet.",
"=",
"Hakuna cha kuonyesha bado."
],
[
"Could not load your dashboard right now.",
"=",
"Imeshindwa kupakia dashibodi yako sasa."
],
[
"That image could not be opened.",
"=",
"Picha hiyo haikuweza kufunguliwa."
],
[
"^This picture looks like a screenshot or has a website watermark on it.",
"=",
"Picha hii inaonekana kama picha ya skrini au ina alama ya tovuti."
],
[
"Please upload a clear photo that you took yourself of the actual item.",
"=",
"Tafadhali pakia picha safi uliyopiga mwenyewe ya bidhaa halisi."
],
[
"Please upload a real photo of the item you are selling.",
"=",
"Tafadhali pakia picha halisi ya bidhaa unayouza."
],
[
"^This looks like a professional or internet photo, not a photo of your own item.",
"=",
"Hii inaonekana kama picha ya kitaalamu au ya mtandaoni, si picha ya bidhaa yako mwenyewe."
],
[
"Buyers trust real photos. Please take a photo of the actual item you are selling.",
"=",
"Wanunuzi huamini picha halisi. Tafadhali piga picha ya bidhaa halisi unayouza."
],
[
"That photo could not be read.",
"=",
"Picha hiyo haikuweza kusomwa."
],
[
"^This photo is already used by another seller on MavunoBridge.",
"=",
"Picha hii tayari inatumiwa na muuzaji mwingine kwenye MavunoBridge."
],
[
"Please take your own photo of the item you are selling.",
"=",
"Tafadhali piga picha yako mwenyewe ya bidhaa unayouza."
],
[
"Close photos",
"=",
"Funga picha"
],
[
"Previous photo",
"=",
"Picha iliyotangulia"
],
[
"Next photo",
"=",
"Picha inayofuata"
],
[
"Product photo",
"=",
"Picha ya bidhaa"
],
[
"Close details",
"=",
"Funga maelezo"
],
[
"Ask for the exact product name.",
"=",
"Uliza jina kamili la bidhaa."
],
[
"Confirm the county and collection point.",
"=",
"Thibitisha kaunti na mahali pa kuchukua."
],
[
"Confirm the final price and unit.",
"=",
"Thibitisha bei ya mwisho na kipimo."
],
[
"Confirm the available quantity before travelling.",
"=",
"Thibitisha kiasi kinachopatikana kabla ya kusafiri."
],
[
"Ask about the product condition and inspect it where practical.",
"=",
"Uliza kuhusu hali ya bidhaa na uikague inapowezekana."
],
[
"Ask the seller for a contact method.",
"=",
"Mwombe muuzaji njia ya mawasiliano."
],
[
"Confirm stock, quality, final price, units, transport and payment terms before agreeing.",
"=",
"Thibitisha hisa, ubora, bei ya mwisho, vipimo, usafiri na masharti ya malipo kabla ya kukubaliana."
],
[
"I'm a farmer. How do I list my produce?",
"=",
"Mimi ni mkulima. Naweka mazao yangu aje?"
],
[
"What should I check before buying?",
"=",
"Nikague nini kabla ya kununua?"
],
[
"How do I search and filter products?",
"=",
"Natafuta na kuchuja bidhaa aje?"
],
[
"I couldn't find that destination.",
"=",
"Sikuweza kupata mahali hapo."
],
[
"Offline guide",
"=",
"Mwongozo bila mtandao"
],
[
"Taking you to the requested section",
"=",
"Inakupeleka sehemu uliyoomba"
],
[
"AI connected. Verify important details before making a deal.",
"=",
"AI imeunganishwa. Thibitisha maelezo muhimu kabla ya kukubaliana."
],
[
"Offline help is active. You can also choose a destination above.",
"=",
"Msaada bila mtandao unatumika. Unaweza pia kuchagua mahali hapo juu."
],
[
"Offline fallback",
"=",
"Msaada mbadala bila mtandao"
],
[
"AI did not respond; showing built-in help instead.",
"=",
"AI haikujibu; inaonyesha msaada uliojengwa ndani badala yake."
],
[
"^At least",
"=",
"Angalau"
],
[
"Saved only",
"=",
"Zilizohifadhiwa tu"
],
[
"Verified sellers",
"=",
"Wauzaji waliothibitishwa"
],
[
"^Remove filter",
"=",
"Ondoa kichujio"
],
[
"Save this search",
"=",
"Hifadhi utafutaji huu"
],
[
"^Delete saved search",
"=",
"Futa utafutaji uliohifadhiwa"
],
[
"Mark all read",
"=",
"Weka zote kuwa zimesomwa"
],
[
"No notifications yet.",
"=",
"Hakuna arifa bado."
],
[
"Please type the 6-digit code.",
"=",
"Tafadhali andika msimbo wa tarakimu 6."
],
[
"That code was not right. Wait for the next code and try again.",
"=",
"Msimbo huo si sahihi. Subiri msimbo unaofuata ujaribu tena."
],
[
"Not now",
"=",
"Si sasa"
],
[
"Install MavunoBridge",
"=",
"Sakinisha MavunoBridge"
],
[
"Add it to your home screen. Opens like an app and loads faster.",
"=",
"Iweke kwenye skrini yako ya mwanzo. Inafunguka kama programu na inapakia haraka."
],
[
"Got it",
"=",
"Nimeelewa"
],
[
"Save data: ON (tap to turn off)",
"=",
"Kuokoa data: IMEWASHWA (gusa kuzima)"
],
[
"You are offline. Showing saved information.",
"=",
"Huna mtandao. Inaonyesha taarifa zilizohifadhiwa."
],
[
"Back online.",
"=",
"Mtandao umerudi."
],
[
"Type your new password (at least 8 characters).",
"=",
"Andika nenosiri lako jipya (angalau herufi 8)."
],
[
"This reset link is not valid or has expired. Go back to sign in and tap Forgot password to get a new one.",
"=",
"Kiungo hiki cha kuweka upya si halali au kimeisha muda. Rudi kwenye kuingia na ugonge Umesahau nenosiri upate kipya."
],
[
"The two passwords are not the same.",
"=",
"Manenosiri mawili hayafanani."
],
[
"Could not save. Please try again.",
"=",
"Imeshindwa kuhifadhi. Tafadhali jaribu tena."
],
[
"Your password was changed. Taking you to sign in...",
"=",
"Nenosiri lako limebadilishwa. Inakupeleka kuingia..."
],
[
"Post a listing",
"Weka mali",
"Weka bidhaa"
],
[
"Ask for the exact product name",
"=",
"Uliza jina kamili la bidhaa"
],
[
"Maize",
"=",
"Mahindi",
[
"Maize (Mahindi)",
"Mahindi (Maize)"
]
],
[
"Dry beans",
"=",
"Maharagwe",
[
"Dry beans (Maharagwe)",
"Maharagwe (Dry beans)"
]
],
[
"Tomatoes",
"=",
"Nyanya",
[
"Tomatoes (Nyanya)",
"Nyanya (Tomatoes)"
]
],
[
"Irish potatoes",
"=",
"Viazi",
[
"Irish potatoes (Viazi)",
"Viazi (Irish potatoes)"
]
],
[
"Avocado",
"=",
"Parachichi",
[
"Avocado (Parachichi)",
"Parachichi (Avocado)"
]
],
[
"Green grams",
"=",
"Ndengu",
[
"Green grams (Ndengu)",
"Ndengu (Green grams)"
]
],
[
"Kale / Sukuma wiki",
"=",
"Sukuma wiki",
[
"Kale / Sukuma wiki (Sukuma wiki)",
"Sukuma wiki (Kale / Sukuma wiki)"
]
],
[
"Bananas",
"=",
"Ndizi",
[
"Bananas (Ndizi)",
"Ndizi (Bananas)"
]
],
[
"Cassava",
"=",
"Muhogo",
[
"Cassava (Muhogo)",
"Muhogo (Cassava)"
]
],
[
"Sweet potatoes",
"=",
"Viazi vitamu",
[
"Sweet potatoes (Viazi vitamu)",
"Viazi vitamu (Sweet potatoes)"
]
],
[
"Sorghum",
"=",
"Mtama",
[
"Sorghum (Mtama)",
"Mtama (Sorghum)"
]
],
[
"Finger millet",
"=",
"Wimbi",
[
"Finger millet (Wimbi)",
"Wimbi (Finger millet)"
]
],
[
"Rice",
"=",
"Mchele",
[
"Rice (Mchele)",
"Mchele (Rice)"
]
],
[
"Onions",
"=",
"Vitunguu",
[
"Onions (Vitunguu)",
"Vitunguu (Onions)"
]
],
[
"Cabbage",
"=",
"Kabichi",
[
"Cabbage (Kabichi)",
"Kabichi (Cabbage)"
]
],
[
"Mango",
"=",
"Embe",
[
"Mango (Embe)",
"Embe (Mango)"
]
],
[
"Coffee",
"=",
"Kahawa",
[
"Coffee (Kahawa)",
"Kahawa (Coffee)"
]
],
[
"Tea",
"=",
"Chai",
[
"Tea (Chai)",
"Chai (Tea)"
]
],
[
"Cowpeas",
"=",
"Kunde",
[
"Cowpeas (Kunde)",
"Kunde (Cowpeas)"
]
],
[
"Pigeon peas",
"=",
"Mbaazi",
[
"Pigeon peas (Mbaazi)",
"Mbaazi (Pigeon peas)"
]
],
[
"Wheat",
"=",
"Ngano",
[
"Wheat (Ngano)",
"Ngano (Wheat)"
]
],
[
"Sugarcane",
"=",
"Miwa",
[
"Sugarcane (Miwa)",
"Miwa (Sugarcane)"
]
],
[
"Chicken (poultry)",
"=",
"Kuku",
[
"Chicken (poultry) (Kuku)",
"Kuku (Chicken (poultry))"
]
],
[
"Fish (tilapia / catfish)",
"=",
"Samaki",
[
"Fish (tilapia / catfish) (Samaki)",
"Samaki (Fish (tilapia / catfish))"
]
],
[
"Chicken (poultry) (Kuku)",
"=",
"Kuku"
],
[
"Fish (tilapia / catfish) (Samaki)",
"=",
"Samaki"
]
];
  // Added rows go first so they win over older ones with the same English text.
  window.__MB_PHRASES__ = [["01 / PLAN", "01 / MPANGO", "01 / MPANGO"], ["02 / REPORT", "02 / RIPOTI", "02 / RIPOTI"], ["30 CROPS", "MAZAO 30", "MAZAO 30"], ["Explore marketplace", "Cheki soko", "Tembelea soko"], ["Open SACCO Hub", "Fungua Kituo cha SACCO", "Fungua Kituo cha SACCO"], ["Open request board", "Cheki maombi", "Fungua ubao wa maombi"], ["Browse marketplace", "Cheki soko", "Vinjari soko"], ["Mavuno Learn", "Jifunze na Mavuno", "Jifunze na Mavuno"], ["Post your first listing", "Weka mali yako ya kwanza", "Weka tangazo lako la kwanza"], ["Explore horticulture crop manuals", "Cheki miongozo ya mboga na matunda", "Fungua miongozo ya mazao ya bustani"], ["Orders received", "Oda zimeingia", "Oda zilizopokelewa"], ["Numbers come from your own account records. Saved and recently viewed items are kept on this device only.", "=", "Takwimu zinatoka kwenye rekodi za akaunti yako. Vitu ulivyohifadhi na ulivyotazama vinabaki kwenye kifaa hiki pekee."], ["Email:", "Barua pepe:", "Barua pepe:"], ["Name:", "Jina:", "Jina:"], ["Phone:", "Simu:", "Simu:"], ["Account type:", "Aina ya akaunti:", "Aina ya akaunti:"], ["not set", "haijawekwa", "haijawekwa"], ["farmer", "mkulima", "mkulima"], ["Add a second step: a 6-digit code from an authenticator app (Google Authenticator, Microsoft Authenticator, Authy). It is free.", "Ongeza hatua ya pili: nambari 6 kutoka app ya uthibitisho (Google Authenticator, Microsoft Authenticator, Authy). Ni bure.", "Ongeza hatua ya pili: nambari yenye tarakimu 6 kutoka programu ya uthibitishaji (Google Authenticator, Microsoft Authenticator, Authy). Ni bure."], ["Turn on two-factor", "Washa ulinzi wa hatua mbili", "Washa uthibitishaji wa hatua mbili"], ["Farmer account.", "Akaunti ya mkulima.", "Akaunti ya mkulima."], ["These are buyers looking for produce. Open a request and chat the buyer if you can supply it. Posting requests is for Buyer and Buyer + Farmer accounts.", "Hawa ni wanunuzi wanasaka mazao. Fungua ombi na uchati na mnunuzi kama unaweza kumletea. Kutuma maombi ni kwa akaunti za Mnunuzi na Mnunuzi + Mkulima.", "Hawa ni wanunuzi wanaotafuta mazao. Fungua ombi na uwasiliane na mnunuzi kama unaweza kumletea. Kutuma maombi ni kwa akaunti za Mnunuzi na Mnunuzi + Mkulima."], [", choose", ", chagua", ", chagua"], ["listing rules", "sheria za matangazo", "sheria za matangazo"], ["marketplace", "soko", "soko"], ["No conversations yet. Open a listing in the marketplace and tap “Chat with seller”.", "Bado hakuna mazungumzo. Fungua mali sokoni kisha ubonyeze “Chati na muuzaji”.", "Bado hakuna mazungumzo. Fungua tangazo sokoni kisha ubonyeze “Ongea na muuzaji”."], ["Orders buyers place on your produce appear here.", "Oda za wanunuzi kwa mazao yako zitaonekana hapa.", "Oda za wanunuzi kwa mazao yako zitaonekana hapa."], ["What other signed-in users see on your listings:", "Watumiaji wengine walioingia wanaona nini kwa mali zako:", "Watumiaji wengine walioingia wanaona nini kwenye matangazo yako:"], ["No rated sellers here yet. Ratings come from buyers: open a seller's profile and leave one.", "Bado hakuna muuzaji aliyekadiriwa. Makadirio hutoka kwa wanunuzi: fungua wasifu wa muuzaji uache lako.", "Bado hakuna muuzaji aliyekadiriwa. Makadirio hutoka kwa wanunuzi: fungua wasifu wa muuzaji uache lako."], ["22 crops + 8 livestock profiles", "Mimea 22 + mifugo 8", "Mazao 22 + mifugo 8"], ["3 response languages", "Lugha 3 za majibu", "Lugha 3 za majibu"], ["Printable farm reports", "Ripoti za shamba za kuchapisha", "Ripoti za shamba zinazochapishwa"], ["Smart farming starts here", "Kilimo poa kinaanzia hapa", "Kilimo bora kinaanzia hapa"], ["Crop tips · Farm reports · Local context", "Vidokezo vya mimea · Ripoti za shamba · Mazingira ya kwako", "Vidokezo vya mazao · Ripoti za shamba · Mazingira ya eneo lako"]].concat(window.__MB_PHRASES__ || []);
  window.__MB_PHRASES__ = [["You are invited", "Umealikwa", "Umealikwa"], ["Public group buys", "Ununuzi wa kikundi wa wazi", "Ununuzi wa kikundi wa umma"], ["Public: anyone signed in can see and join", "Wazi: yeyote aliyeingia anaweza kuona na kujiunga", "Umma: yeyote aliyeingia anaweza kuona na kujiunga"], ["Invite with QR code or link", "Alika kwa msimbo wa QR au kiungo", "Alika kwa msimbo wa QR au kiungo"], ["Share link", "Shiriki kiungo", "Shiriki kiungo"], ["Send on WhatsApp", "Tuma kwa WhatsApp", "Tuma kwa WhatsApp"], ["Make a new link", "Tengeneza kiungo kipya", "Tengeneza kiungo kipya"], ["Join group", "Jiunge na kikundi", "Jiunge na kikundi"], ["No public group buys to join right now.", "Hakuna ununuzi wa wazi wa kujiunga sai.", "Hakuna ununuzi wa kikundi wa umma kwa sasa."]].concat(window.__MB_PHRASES__ || []);
  addPhrases(window.__MB_PHRASES__ || []);
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
