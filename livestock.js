/* ============================================================
   MAVUNOBRIDGE SMART ASSIST: LIVESTOCK
   Adds animals (cattle, goats, sheep, poultry, pigs, rabbits, fish)
   to the planner, symptom list and library. Loaded before smart-assist.js.
   General guidance only: never a confirmed diagnosis or a drug dose.
============================================================ */

window.MAVUNO_LIVESTOCK = function (ctx) {
  "use strict";
  const { SIGNS, CROPS, LANG, P } = ctx;

  /* ---- labels ---- */
  Object.assign(LANG.en, {
    groupLivestock: "Livestock",
    crop: "Crop or animal",
    searchCrop: "Search maize, coffee, goats, dairy cows...",
    signs: "Visible signs or symptoms",
    signsHelp: "Select any signs you can see on the crop or animal."
  });
  Object.assign(LANG.mix, {
    groupLivestock: "Mifugo (livestock)",
    crop: "Crop / mnyama",
    searchCrop: "Tafuta maize, coffee, mbuzi, ng'ombe...",
    signsHelp: "Chagua signs zote unazoona kwa crop ama mnyama."
  });
  Object.assign(LANG.sw, {
    groupLivestock: "Mifugo",
    crop: "Zao au mnyama",
    searchCrop: "Tafuta mahindi, kahawa, mbuzi, ng'ombe...",
    signsHelp: "Chagua dalili unazoziona kwenye zao au mnyama."
  });

  /* ---- animal signs (shown only when an animal is selected) ---- */
  const S = (id, en, mix, sw, terms) => SIGNS.push({ id, animal: true, en, mix, sw, terms });

  S("cough", "Coughing / hard breathing", "Kukohoa / kupumua kwa shida", "Kukohoa / kupumua kwa shida", ["cough", "coughing", "laboured breathing", "hard breathing", "gasping"]);
  S("nasal", "Nasal discharge / sneezing", "Makamasi / kupiga chafya", "Makamasi / kupiga chafya", ["nasal discharge", "runny nose", "sneezing", "snot"]);
  S("diarrhoea", "Diarrhoea / loose droppings", "Kuharisha", "Kuharisha", ["diarrhoea", "diarrhea", "loose droppings", "watery dung", "bloody droppings"]);
  S("fever", "Fever / dull and weak", "Homa / mnyama amechoka", "Homa / mnyama amedhoofika", ["fever", "high temperature", "dull", "weak", "listless"]);
  S("appetite", "Not eating / losing weight", "Hali kula / kupungua uzito", "Hali chakula / kukonda", ["not eating", "off feed", "loss of appetite", "weight loss", "thin", "losing weight"]);
  S("limp", "Limping / swollen joints", "Kuchechemea / viungo kuvimba", "Kuchechemea / viungo kuvimba", ["limp", "limping", "lame", "lameness", "swollen joint", "hoof"]);
  S("udder", "Hard or swollen udder / clotted milk", "Udder ngumu / maziwa yamegandamana", "Kiwele kigumu / maziwa yaliyoganda", ["mastitis", "hard udder", "swollen udder", "clots in milk", "clotted milk", "watery milk"]);
  S("production", "Sudden drop in milk or eggs", "Maziwa au mayai kupungua ghafla", "Maziwa au mayai kupungua ghafla", ["drop in milk", "less milk", "egg drop", "fewer eggs", "stopped laying"]);
  S("skinLumps", "Skin lumps / sores", "Uvimbe kwa ngozi / vidonda", "Uvimbe wa ngozi / vidonda", ["lumps on skin", "skin nodules", "skin lumps", "sores", "nodules"]);
  S("ticks", "Ticks / lice / mites on body", "Ticks / chawa / mites", "Kupe / chawa / utitiri", ["tick", "ticks", "lice", "mites", "mange", "scratching", "itching"]);
  S("bloat", "Swollen belly / bloating", "Tumbo kuvimba", "Tumbo kuvimba", ["bloat", "bloated", "swollen belly", "swollen left side"]);
  S("drooling", "Mouth blisters / drooling", "Mdomo kuwa na vidonda / mate mengi", "Vidonda mdomoni / mate mengi", ["drooling", "salivating", "mouth blisters", "mouth sores", "blisters on mouth"]);
  S("abortion", "Abortion / weak newborns", "Mimba kutoka / watoto dhaifu", "Mimba kuharibika / watoto dhaifu", ["abortion", "aborted", "stillborn", "weak newborn"]);
  S("nerve", "Twisted neck / staggering / paralysis", "Shingo kupinda / kuyumbayumba", "Shingo kupinda / kuyumbayumba", ["twisted neck", "staggering", "paralysis", "paralysed", "circling", "falls over", "trembling"]);
  S("suddenDeath", "Sudden deaths in the group", "Vifo vya ghafla", "Vifo vya ghafla", ["sudden death", "sudden deaths", "found dead", "many dying", "died suddenly"]);
  S("eyes", "Watery or swollen eyes", "Macho kutoa maji / kuvimba", "Macho kutoa maji / kuvimba", ["watery eyes", "swollen eyes", "eye discharge", "red eyes", "cloudy eye"]);
  S("scabs", "Scabs / blisters on comb, lips or skin", "Scabs kwa kidevu, midomo au ngozi", "Vipele kwenye upanga, midomo au ngozi", ["scabs", "pox", "blisters on comb", "scabs on lips", "crusts", "wart like"]);
  S("wormsSign", "Worms in droppings / rough coat", "Minyoo kwa kinyesi / manyoya mabaya", "Minyoo kwenye kinyesi / manyoya hafifu", ["worms", "worm", "rough coat", "pot belly", "bottle jaw"]);
  S("darkUrine", "Dark or red urine", "Mkojo mweusi au mwekundu", "Mkojo mweusi au mwekundu", ["red urine", "dark urine", "coffee coloured urine"]);
  S("anaemia", "Pale gums / eyelids", "Ufizi au kope kupauka", "Ufizi au kope kupauka", ["pale gums", "pale eyelids", "anaemia", "anemia", "pale"]);
  S("gasping", "Fish gasping at the surface", "Samaki kuhema juu ya maji", "Samaki kuhema juu ya maji", ["gasping at surface", "fish at the surface", "fish gasping", "fish dying"]);
  S("fishPatches", "White patches / ragged fins", "White patches / mapezi kuharibika", "Madoa meupe / mapezi kuharibika", ["white patches", "cotton like growth", "fin rot", "ragged fins", "ulcers on fish"]);

  /* ---- animals ---- */
  const A = (id, name, sw, counties, housing, checks, selling, issues) =>
    CROPS.push({ id, name, sw, group: "Livestock", counties, planting: housing, scouting: checks, harvest: selling, issues, animal: true });

  const NOTIFY = "Report suspected cases to the county veterinary officer and keep sick animals separate.";

  A("dairy-cattle", "Dairy cattle", "Ng'ombe wa maziwa",
    ["Kiambu", "Nyandarua", "Nakuru", "Nandi", "Uasin Gishu", "Meru", "Murang'a", "Kericho", "Trans Nzoia"],
    "Give clean water and enough good-quality feed. Keep the shed dry, shaded and clean, and keep records of calving and milk yield.",
    "Check every cow daily for appetite, milk yield, udder shape, breathing, dung and ticks. Note any animal that stands apart from the herd.",
    "Milk clean hands, clean udder, clean containers. Cool milk quickly and sell it promptly. Follow your vet's advice on vaccination and dipping.",
    [
      P("Mastitis", "Disease", ["udder", "production", "fever"], ["mastitis", "hard udder", "clots in milk", "swollen udder"]),
      P("East Coast fever (tick-borne)", "Disease", ["fever", "ticks", "appetite", "cough"], ["east coast fever", "swollen lymph", "ticks", "theileriosis"]),
      P("Anaplasmosis / redwater (tick-borne)", "Disease", ["darkUrine", "anaemia", "fever", "ticks"], ["redwater", "anaplasmosis", "babesiosis", "red urine"]),
      P("Foot-and-mouth disease (notifiable)", "Disease", ["drooling", "limp", "fever"], ["foot and mouth", "mouth blisters", "drooling", "hoof blisters"]),
      P("Lumpy skin disease (notifiable)", "Disease", ["skinLumps", "fever", "eyes"], ["lumpy skin", "skin nodules", "lumps on skin"]),
      P("Bloat", "Condition", ["bloat", "appetite"], ["bloat", "swollen left side", "bloated"])
    ]);

  A("beef-cattle", "Beef cattle", "Ng'ombe wa nyama",
    ["Narok", "Kajiado", "Laikipia", "Machakos", "Kitui", "Baringo", "Samburu", "Makueni"],
    "Plan grazing and water carefully, especially in the dry season. Keep stock records and a basic vaccination and dipping plan.",
    "Check body condition, coat, eyes, gait and ticks every day. Watch for animals that lag behind the herd.",
    "Sell through recognised markets with the right movement permits. Avoid selling sick animals.",
    [
      P("East Coast fever (tick-borne)", "Disease", ["fever", "ticks", "appetite", "cough"], ["east coast fever", "ticks", "swollen lymph"]),
      P("Trypanosomiasis (nagana)", "Disease", ["appetite", "anaemia", "fever"], ["nagana", "trypanosomiasis", "tsetse", "weight loss"]),
      P("Internal worms", "Parasite", ["wormsSign", "appetite", "anaemia"], ["worms", "rough coat", "pot belly", "bottle jaw"]),
      P("Foot-and-mouth disease (notifiable)", "Disease", ["drooling", "limp", "fever"], ["foot and mouth", "drooling", "mouth blisters"]),
      P("Black quarter", "Disease", ["suddenDeath", "limp", "fever"], ["black quarter", "swollen leg", "sudden death"])
    ]);

  A("goats", "Goats", "Mbuzi",
    ["Kitui", "Makueni", "Machakos", "Kajiado", "Baringo", "West Pokot", "Turkana", "Meru", "Kisii"],
    "Keep goats dry and off wet ground, with clean water, shelter and enough browse. Separate kids and sick animals.",
    "Check eyelids, coat, breathing, droppings and hooves. Watch kids closely in the first weeks.",
    "Sell at healthy weight through proper markets. Keep records of births, treatments and sales.",
    [
      P("Peste des petits ruminants (PPR, notifiable)", "Disease", ["fever", "nasal", "drooling", "diarrhoea", "cough"], ["ppr", "peste des petits ruminants", "nasal discharge", "mouth sores"]),
      P("Contagious caprine pleuropneumonia (CCPP)", "Disease", ["cough", "nasal", "fever", "appetite"], ["ccpp", "pleuropneumonia", "cough", "breathing"]),
      P("Worms (e.g. barber's pole)", "Parasite", ["anaemia", "wormsSign", "appetite"], ["worms", "pale eyelids", "bottle jaw", "weight loss"]),
      P("Orf (contagious ecthyma)", "Disease", ["scabs", "drooling"], ["orf", "scabs on lips", "mouth scabs"]),
      P("Mange and external parasites", "Parasite", ["ticks", "skinLumps"], ["mange", "itching", "lice", "ticks"])
    ]);

  A("sheep", "Sheep", "Kondoo",
    ["Nyandarua", "Laikipia", "Narok", "Kajiado", "Nakuru", "Baringo", "Samburu"],
    "Provide dry shelter, clean water and good grazing. Check feet and wool regularly and keep a flock health plan.",
    "Check breathing, droppings, eyes, feet and wool daily. Watch lambs and ewes at lambing time.",
    "Shear and sell on time. Follow your vet's advice on vaccination and deworming.",
    [
      P("Peste des petits ruminants (PPR, notifiable)", "Disease", ["fever", "nasal", "drooling", "diarrhoea"], ["ppr", "nasal discharge", "mouth sores"]),
      P("Sheep pox", "Disease", ["skinLumps", "scabs", "fever"], ["sheep pox", "skin lesions", "scabs"]),
      P("Worms", "Parasite", ["wormsSign", "anaemia", "appetite"], ["worms", "bottle jaw", "pale eyelids"]),
      P("Foot rot", "Disease", ["limp"], ["foot rot", "limping", "smelly hoof"]),
      P("Rift Valley fever (notifiable)", "Disease", ["abortion", "suddenDeath", "fever"], ["rift valley fever", "abortions", "deaths of lambs"])
    ]);

  A("chicken", "Chicken (poultry)", "Kuku",
    ["Kiambu", "Nakuru", "Machakos", "Kakamega", "Kisii", "Migori", "Kitui", "Nairobi City", "Kajiado"],
    "Keep the house dry, ventilated and clean, with clean water and feed at all times. Keep new birds apart for two weeks and vaccinate on schedule.",
    "Check droppings, eyes, comb, breathing and egg numbers every day. Remove sick or dead birds quickly.",
    "Collect and store eggs clean and cool. Never sell or eat birds that died of disease. Keep records of vaccines and deaths.",
    [
      P("Newcastle disease (notifiable)", "Disease", ["nerve", "cough", "diarrhoea", "suddenDeath", "eyes"], ["newcastle", "twisted neck", "greenish diarrhoea", "gasping"]),
      P("Fowl pox", "Disease", ["scabs", "eyes"], ["fowl pox", "scabs on comb", "wart like"]),
      P("Gumboro (infectious bursal disease)", "Disease", ["diarrhoea", "suddenDeath", "appetite"], ["gumboro", "watery diarrhoea", "chicks dying"]),
      P("Coccidiosis", "Disease", ["diarrhoea", "appetite"], ["coccidiosis", "bloody droppings", "bloody diarrhoea"]),
      P("Mites and lice", "Parasite", ["ticks", "production"], ["mites", "lice", "red mite", "scratching"])
    ]);

  A("pigs", "Pigs", "Nguruwe",
    ["Kiambu", "Murang'a", "Nyeri", "Busia", "Kakamega", "Meru", "Nairobi City"],
    "Use strong, clean, well-drained pens with shade and clean water. Limit visitors and keep new pigs separate.",
    "Check appetite, skin colour, breathing and droppings every day. Watch for pigs that hide or refuse feed.",
    "Do not feed uncooked swill. Sell through legal, inspected channels and keep movement records.",
    [
      P("African swine fever (notifiable)", "Disease", ["fever", "suddenDeath", "appetite", "skinLumps"], ["african swine fever", "asf", "red skin", "sudden death", "purple skin"]),
      P("Pneumonia / respiratory disease", "Disease", ["cough", "fever", "appetite"], ["cough", "pneumonia", "laboured breathing"]),
      P("Worms", "Parasite", ["wormsSign", "appetite"], ["worms", "poor growth", "rough coat"]),
      P("Mange and lice", "Parasite", ["ticks", "skinLumps"], ["mange", "itching", "lice", "scabs"])
    ]);

  A("rabbits", "Rabbits", "Sungura",
    ["Kiambu", "Nairobi City", "Nakuru", "Machakos", "Kakamega", "Murang'a"],
    "Keep hutches dry, raised, shaded and well ventilated. Give fresh water and a balanced diet, and clean hutches often.",
    "Check droppings, eyes, nose, ears and feet daily. Separate any rabbit that sneezes or has loose droppings.",
    "Handle gently and sell healthy stock. Keep breeding records.",
    [
      P("Coccidiosis / diarrhoea", "Disease", ["diarrhoea", "appetite"], ["coccidiosis", "diarrhoea", "loose droppings"]),
      P("Snuffles (respiratory infection)", "Disease", ["nasal", "eyes", "cough"], ["snuffles", "sneezing", "nasal discharge"]),
      P("Ear mange", "Parasite", ["scabs", "ticks"], ["ear mange", "ear canker", "crusts in ears", "shaking head"])
    ]);

  A("fish", "Fish (tilapia / catfish)", "Samaki",
    ["Kisumu", "Siaya", "Homa Bay", "Busia", "Kakamega", "Kirinyaga", "Nyeri", "Meru", "Machakos"],
    "Keep pond water clean and well oxygenated. Do not overstock, and feed only what the fish finish in a few minutes.",
    "Check fish behaviour, colour and water clarity every day, especially early morning. Remove dead fish at once.",
    "Harvest at market size and handle gently. Keep ponds fenced against theft and predators.",
    [
      P("Low oxygen / poor water quality", "Condition", ["gasping", "suddenDeath", "appetite"], ["gasping at surface", "low oxygen", "green water", "fish dying"]),
      P("Fungal or bacterial skin infection", "Disease", ["fishPatches"], ["white patches", "cotton like growth", "fin rot", "ulcers"]),
      P("External parasites", "Parasite", ["ticks", "fishPatches"], ["lice", "flashing", "rubbing against pond wall"])
    ]);

  /* ---- helpers used by smart-assist.js ---- */
  window.MAVUNO_IS_ANIMAL = function (id) {
    const item = CROPS.find(c => c.id === id);
    return Boolean(item && item.animal);
  };
};

/* ============================================================
   OFFLINE ANIMAL ANSWERS
   Used by smart-assist.js when the AI service cannot be reached.
============================================================ */
window.MAVUNO_ANIMAL_ANSWER = function (question, report) {
  "use strict";
  const norm = t => String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9\s-]/g, " ").replace(/\s+/g, " ").trim();
  const q = " " + norm(question) + " ";
  const ANIMAL_WORDS = {
    "dairy-cattle": ["cow", "cows", "cattle", "dairy", "calf", "calves", "heifer", "bull", "ngombe", "ng ombe", "udder", "milk"],
    "goats": ["goat", "goats", "mbuzi", "kid goat"],
    "sheep": ["sheep", "kondoo", "lamb", "lambs", "ewe"],
    "chicken": ["chicken", "chickens", "hen", "hens", "kuku", "poultry", "chick", "chicks", "layers", "broiler", "broilers", "rooster", "egg", "eggs"],
    "pigs": ["pig", "pigs", "nguruwe", "piglet", "piglets", "sow", "swine"],
    "rabbits": ["rabbit", "rabbits", "sungura"],
    "fish": ["fish", "samaki", "tilapia", "catfish", "pond"]
  };

  let animal = null;
  for (const id of Object.keys(ANIMAL_WORDS)) {
    if (ANIMAL_WORDS[id].some(w => q.includes(" " + w + " ") || q.includes(" " + w + "s "))) { animal = id; break; }
  }
  if (!animal && report && window.MAVUNO_IS_ANIMAL && window.MAVUNO_IS_ANIMAL(report.cropId)) animal = report.cropId;
  if (!animal) return null;

  const data = window.MAVUNO_ANIMAL_DATA && window.MAVUNO_ANIMAL_DATA[animal];
  if (!data) return null;

  const signs = window.MAVUNO_ANIMAL_SIGNS || [];
  const hit = new Set();
  signs.forEach(s => (s.terms || []).forEach(term => { if (q.includes(" " + norm(term) + " ") || q.includes(norm(term))) hit.add(s.id); }));
  if (/sneez|snot|runny nose/.test(q)) hit.add("nasal");
  if (/cough/.test(q)) hit.add("cough");
  if (/diarrh|loose dropp|runny dung|watery dung/.test(q)) hit.add("diarrhoea");
  if (/not eating|off feed|stopped eating|no appetite|weight loss|losing weight|thin/.test(q)) hit.add("appetite");
  if (/limp|lame/.test(q)) hit.add("limp");
  if (/tick|lice|mite|mange|itch|scratch/.test(q)) hit.add("ticks");
  if (/fever|hot|dull|weak/.test(q)) hit.add("fever");
  if (/die|dying|dead|death/.test(q)) hit.add("suddenDeath");
  if (/swollen udder|hard udder|mastitis/.test(q)) hit.add("udder");
  if (/bloat|swollen belly/.test(q)) hit.add("bloat");

  const scored = data.issues.map(issue => {
    let score = 0;
    issue.signs.forEach(id => { if (hit.has(id)) score += 4; });
    issue.keywords.forEach(k => { if (q.includes(norm(k))) score += 3; });
    return { issue, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).slice(0, 4);

  const out = [];
  if (scored.length) {
    out.push("Possible causes in " + data.name.toLowerCase() + " with these signs (a guide only, not a diagnosis): " +
      scored.map(x => x.issue.name).join("; ") + ".");
    out.push("Signs like these can come from several different illnesses, so a vet needs to examine the animal to confirm.");
  } else {
    out.push("I could not match those signs to a specific illness for " + data.name.toLowerCase() + ", but that does not mean it is nothing.");
  }
  out.push("What to do now: separate the sick animal, give clean water and shade, note when it started and how many animals are affected, and take its temperature if you can.");
  out.push("Daily checks: " + data.scouting);
  out.push("Call a vet or your county veterinary officer, especially if several animals are sick, animals are dying, or you see mouth blisters, skin lumps or sudden deaths. Some diseases must be reported by law. Do not give human medicines or guess drug doses.");
  return out.join(" ");
};

/* share the animal data with the offline answers above */
(function () {
  const original = window.MAVUNO_LIVESTOCK;
  window.MAVUNO_LIVESTOCK = function (ctx) {
    original(ctx);
    window.MAVUNO_ANIMAL_DATA = Object.fromEntries(ctx.CROPS.filter(c => c.animal).map(c => [c.id, c]));
    window.MAVUNO_ANIMAL_SIGNS = ctx.SIGNS.filter(s => s.animal);
  };
})();
