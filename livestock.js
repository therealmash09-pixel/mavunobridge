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

  /* ---- ANIMAL MODE: planner, report and advice wording switch when an animal is chosen ---- */
  const ANIMAL_TEXT = {
    en: {
      stage: "Animal stage",
      stagePlanning: "Planning / before getting animals",
      stageSeedling: "Young animals (calves, kids, chicks)",
      stageVegetative: "Growing animals",
      stageFlowering: "Breeding, pregnant, milking or laying",
      stageHarvest: "Selling / slaughter / marketing",
      issueNormal: "General care and housing",
      issueDry: "Not enough water or feed (dry season)",
      issueWet: "Wet, muddy or cold conditions",
      issuePest: "Ticks, lice, worms or other parasites",
      issueDisease: "Possible illness signs",
      issueYellow: "Weak, thin or slow growth",
      issueHarvest: "Milk, egg or selling problem",
      issueSoil: "Feeding and nutrition question",
      soil: "How are the animals kept?",
      soilUnknown: "Not sure",
      soilLoam: "Zero grazing (kept in a shed)",
      soilClay: "Free range / open grazing",
      soilSandy: "Semi-intensive (housed and grazed)",
      soilVolcanic: "Pond or tank (fish)",
      water: "Water and feed",
      waterRain: "Clean water and feed always available",
      waterIrrigation: "Water available, feed supplemented",
      waterLimited: "Limited water or feed",
      waterUncertain: "Not sure",
      farmSize: "Number of animals",
      growingTips: "Care and management tips",
      reportIntro: "Your selected animal, observations and recommended next steps.",
      waterAdvice: "Make sure every animal can drink clean water at all times. Check troughs and drinkers daily and keep them clean.",
      dryAdvice: "In dry periods, plan extra water, shade and stored feed. Reduce stocking if feed is running short.",
      wetAdvice: "Keep animals dry and off muddy ground. Check housing for leaks and drainage, and watch for foot and breathing problems.",
      pestAdvice: "Check animals for ticks, lice, mites and worms. Keep a record and ask your vet about dipping or deworming plans.",
      diseaseAdvice: "Note which animals are affected, when it began and whether it is spreading. Separate sick animals and call a vet if several are ill.",
      yellowAdvice: "Thin or weak animals can have worms, poor feed, low water or illness. Check feed, water and body condition, and ask a vet if it continues.",
      soilAdvice: "Check that feed is balanced and enough. Ask your vet or extension officer about minerals and supplements for your animals.",
      harvestAdvice: "Keep milk, eggs and animals clean and handled gently. Follow withdrawal times after any treatment and sell only healthy animals.",
      questionFallback: "Ask about animal feeding, water, housing, signs of illness, parasites, breeding or selling. For important diagnoses and treatments, consult a vet or county veterinary officer.",
      urgent: "Important: if several animals are sick or dying, or you see mouth blisters, skin lumps or sudden deaths, separate them and call your vet or county veterinary officer. Do not move or sell sick animals.",
      sourceNote: "Built-in demonstration content. Confirm animal health decisions with a qualified vet."
    },
    mix: {
      stage: "Animal stage",
      stagePlanning: "Planning / kabla ya kupata animals",
      stageSeedling: "Young animals (ndama, kids, vifaranga)",
      stageVegetative: "Animals wanaokua",
      stageFlowering: "Breeding, mimba, kukamua au kutaga",
      stageHarvest: "Kuuza / kuchinja / soko",
      issueNormal: "General care na makazi",
      issueDry: "Maji au chakula kidogo (kiangazi)",
      issueWet: "Unyevu, matope au baridi",
      issuePest: "Ticks, chawa, minyoo au parasites",
      issueDisease: "Possible illness signs",
      issueYellow: "Weak, kukonda au kukua polepole",
      issueHarvest: "Tatizo la maziwa, mayai au kuuza",
      issueSoil: "Swali la feeding na nutrition",
      soil: "Animals wanafugwaje?",
      soilUnknown: "Sijui",
      soilLoam: "Zero grazing (bandani)",
      soilClay: "Free range / malisho wazi",
      soilSandy: "Semi-intensive (bandani na malishoni)",
      soilVolcanic: "Pond au tank (samaki)",
      water: "Maji na chakula",
      waterRain: "Maji safi na chakula vipo kila wakati",
      waterIrrigation: "Maji yapo, chakula cha ziada kinatolewa",
      waterLimited: "Maji au chakula ni kidogo",
      waterUncertain: "Sijui",
      farmSize: "Idadi ya wanyama",
      growingTips: "Care na management tips",
      reportIntro: "Animal uliyochagua, observations na steps za kufuata.",
      waterAdvice: "Hakikisha kila mnyama ana maji safi wakati wote. Check troughs kila siku na uziweke safi.",
      dryAdvice: "Kiangazi, panga maji ya ziada, shade na chakula cha akiba. Punguza idadi ya animals kama chakula hakitoshi.",
      wetAdvice: "Weka animals mahali pakavu, mbali na matope. Check banda kama linavuja na drainage, na uangalie miguu na kupumua.",
      pestAdvice: "Check animals kwa ticks, chawa, mites na minyoo. Weka record na uulize vet kuhusu dipping au deworming plan.",
      diseaseAdvice: "Andika animals walioathirika, lini ilianza na kama inaenea. Tenga wagonjwa na umwite vet kama wengi ni wagonjwa.",
      yellowAdvice: "Animals wanaokonda au dhaifu wanaweza kuwa na minyoo, chakula duni, maji kidogo au ugonjwa. Check chakula, maji na body condition, na uulize vet kama inaendelea.",
      soilAdvice: "Check kama chakula kina balance na kinatosha. Uliza vet au extension officer kuhusu minerals na supplements.",
      harvestAdvice: "Weka maziwa, mayai na animals safi na ushughulikie vizuri. Fuata withdrawal times baada ya matibabu na uuze animals wenye afya tu.",
      questionFallback: "Uliza kuhusu chakula, maji, banda, dalili za ugonjwa, parasites, breeding ama kuuza. Kwa diagnosis muhimu, ongea na vet au county veterinary officer.",
      urgent: "Muhimu: kama animals wengi ni wagonjwa au wanakufa, au unaona vidonda mdomoni, uvimbe wa ngozi au vifo vya ghafla, watenge na umwite vet au county veterinary officer. Usisafirishe au kuuza animals wagonjwa.",
      sourceNote: "Demo content. Confirm animal health decisions na vet aliyehitimu."
    },
         sw: {
      stage: "Hatua ya mnyama",
      stagePlanning: "Kupanga / kabla ya kupata mifugo",
      stageSeedling: "Wanyama wachanga (ndama, watoto, vifaranga)",
      stageVegetative: "Wanyama wanaokua",
      stageFlowering: "Kuzaliana, mimba, kukamua au kutaga",
      stageHarvest: "Kuuza / kuchinja / soko",
      issueNormal: "Utunzaji wa jumla na makazi",
      issueDry: "Maji au chakula kidogo (kiangazi)",
      issueWet: "Unyevu, matope au baridi",
      issuePest: "Kupe, chawa, minyoo au vimelea vingine",
      issueDisease: "Dalili zinazoweza kuwa ugonjwa",
      issueYellow: "Udhaifu, kukonda au kukua polepole",
      issueHarvest: "Tatizo la maziwa, mayai au kuuza",
      issueSoil: "Swali la lishe na chakula",
      soil: "Wanyama wanafugwaje?",
      soilUnknown: "Sijui",
      soilLoam: "Ufugaji wa ndani (bandani)",
      soilClay: "Ufugaji huria / malisho wazi",
      soilSandy: "Nusu-ndani (bandani na malishoni)",
      soilVolcanic: "Bwawa au tanki (samaki)",
      water: "Maji na chakula",
      waterRain: "Maji safi na chakula vipo kila wakati",
      waterIrrigation: "Maji yapo, chakula cha ziada kinatolewa",
      waterLimited: "Maji au chakula ni vichache",
      waterUncertain: "Sijui",
      farmSize: "Idadi ya wanyama",
      growingTips: "Vidokezo vya utunzaji",
      reportIntro: "Mnyama ulichagua, dalili na hatua zinazopendekezwa.",
      waterAdvice: "Hakikisha kila mnyama anapata maji safi wakati wote. Kagua vyombo vya maji kila siku na uvihifadhi safi.",
      dryAdvice: "Wakati wa kiangazi, panga maji ya ziada, kivuli na chakula cha akiba. Punguza idadi ya wanyama chakula kikiwa kidogo.",
      wetAdvice: "Weka wanyama mahali pakavu, mbali na matope. Kagua banda kama linavuja na mifereji, na uangalie miguu na kupumua.",
      pestAdvice: "Kagua wanyama kwa kupe, chawa, utitiri na minyoo. Weka kumbukumbu na umwulize daktari wa mifugo kuhusu kuogesha au kutoa dawa ya minyoo.",
      diseaseAdvice: "Andika wanyama walioathirika, lini ilianza na kama inasambaa. Watenge wagonjwa na umwite daktari wa mifugo kama wengi ni wagonjwa.",
      yellowAdvice: "Wanyama wanaokonda au dhaifu wanaweza kuwa na minyoo, chakula duni, maji kidogo au ugonjwa. Kagua chakula, maji na hali ya mwili, na umwulize daktari wa mifugo ikiendelea.",
      soilAdvice: "Kagua kama chakula kina mchanganyiko mzuri na kinatosha. Muulize daktari wa mifugo au afisa ugani kuhusu madini na virutubisho.",
      harvestAdvice: "Weka maziwa, mayai na wanyama safi na washughulikie kwa upole. Fuata muda wa kusubiri baada ya matibabu na uuze wanyama wenye afya tu.",
      questionFallback: "Uliza kuhusu chakula, maji, banda, dalili za ugonjwa, vimelea, uzazi au kuuza. Kwa utambuzi muhimu, wasiliana na daktari wa mifugo au afisa wa mifugo wa kaunti.",
      urgent: "Muhimu: wanyama wengi wakiwa wagonjwa au wanakufa, au ukiona vidonda mdomoni, uvimbe wa ngozi au vifo vya ghafla, watenge na umwite daktari wa mifugo au afisa wa mifugo wa kaunti. Usisafirishe wala kuuza wanyama wagonjwa.",
      sourceNote: "Maudhui ya mfano. Thibitisha maamuzi ya afya ya wanyama na daktari wa mifugo aliyehitimu."
    }
  };

  const ORIGINAL_TEXT = { en: {}, mix: {}, sw: {} };
  let animalMode = false;
  const isAnimalId = id => CROPS.some(c => c.id === id && c.animal);

  function setMode(on) {
    if (on === animalMode) return;
    animalMode = on;
    ["en", "mix", "sw"].forEach(lang => {
      const table = ANIMAL_TEXT[lang];
      Object.keys(table).forEach(key => {
        if (on) {
          if (!(key in ORIGINAL_TEXT[lang])) ORIGINAL_TEXT[lang][key] = { had: key in LANG[lang], value: LANG[lang][key] };
          LANG[lang][key] = table[key];
        } else if (key in ORIGINAL_TEXT[lang]) {
          const old = ORIGINAL_TEXT[lang][key];
          if (old.had) LANG[lang][key] = old.value; else delete LANG[lang][key];
        }
      });
    });
    const size = document.getElementById("saFarmSize");
    if (size) {
      size.placeholder = on ? "e.g. 20" : "e.g. 0.5";
      size.min = on ? "1" : "0.01";
      size.step = on ? "1" : "0.01";
    }
  }

  /* re-run the page's own language refresh so labels and options update, keeping any report on screen */
  function refreshPage() {
    const out = document.getElementById("saReportOutput");
    const keep = out && out.querySelector("#saPrintableReport") ? out.innerHTML : null;
    const select = document.getElementById("languageSelect");
    if (select) select.dispatchEvent(new Event("change", { bubbles: true }));
    if (keep !== null && out) out.innerHTML = keep;
  }

  function syncFromSelect() {
    const select = document.getElementById("saCrop");
    if (!select || !select.value) return;
    const want = isAnimalId(select.value);
    if (want !== animalMode) {
      setMode(want);
      refreshPage();
    }
  }

  document.addEventListener("change", e => { if (e.target && e.target.id === "saCrop") syncFromSelect(); }, true);
  document.addEventListener("focusin", e => { if (e.target && e.target.id === "saCrop") syncFromSelect(); }, true);
  document.addEventListener("submit", e => { if (e.target && e.target.id === "smartPlanForm") syncFromSelect(); }, true);
  document.addEventListener("reset", e => {
    if (e.target && e.target.id === "smartPlanForm") window.setTimeout(syncFromSelect, 20);
  }, true);

  /* viewing a saved report: use that report's wording */
  document.addEventListener("click", e => {
    const button = e.target && e.target.closest ? e.target.closest("#saSavedReports .sa-saved-report-card button.sa-button-secondary") : null;
    if (!button) return;
    const card = button.closest(".sa-saved-report-card");
    const cards = [...document.querySelectorAll("#saSavedReports .sa-saved-report-card")];
    try {
      const saved = JSON.parse(localStorage.getItem("mavunobridge_crop_health_reports_v1") || "[]");
      const report = saved[cards.indexOf(card)];
      if (report) setMode(isAnimalId(report.cropId));
    } catch (error) { /* ignore */ }
  }, true);

  /* the report always prints "acres" after farm size: remove it for animals */
  function tidyReport() {
    const out = document.getElementById("saReportOutput");
    if (!out) return;
    out.querySelectorAll("p").forEach(p => {
      const first = p.firstElementChild;
      if (!first || !/^(Number of animals|Idadi ya wanyama)/.test(first.textContent)) return;
      const last = p.lastChild;
      if (last && last.nodeType === 3 && /\s+acres\s*$/.test(last.nodeValue)) last.nodeValue = last.nodeValue.replace(/\s+acres\s*$/, "");
    });
  }
  function watchReport() {
    const out = document.getElementById("saReportOutput");
    if (out) new MutationObserver(tidyReport).observe(out, { childList: true, subtree: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", watchReport, { once: true });
  else watchReport();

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
