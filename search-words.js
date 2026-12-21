/* MavunoBridge search words in more languages.

   HOW TO ADD A LANGUAGE (no coding needed):
   Each line is ONE idea. The first word is the name people see in the suggestions, and the rest are the same thing
   in other languages (any script is fine). Words are separated by | and each line ends with a comma.
   If the first word already exists (for example "tomatoes"), your new words are simply added to it.

   Example: to teach search that "nyanya", "tomates" and "yaanyo" all mean tomatoes you do not need to do anything,
   it is already below. To add a Kikuyu or Luo word, add a line like:   "maize|your word here|another word",

   The Swahili / Sheng / English words live in search-suggest.js. Please have a native speaker check any list you add:
   a wrong word would show people the wrong products. */
window.MBSearchWords = [
  /* French, Arabic, Hindi, Chinese, Russian and Somali starter lists (commonly traded produce) */
  "tomatoes|tomates|tomate|طماطم|بندورة|टमाटर|番茄|помидоры|томаты|yaanyo",
  "potatoes|pommes de terre|pomme de terre|بطاطس|بطاطا|आलू|土豆|картофель|baradho",
  "onions|oignons|oignon|بصل|प्याज|洋葱|лук|basal",
  "maize|maïs|ذرة|मक्का|玉米|кукуруза",
  "beans|haricots|haricot|فاصوليا|राजमा|四季豆|фасоль",
  "bananas|bananes|banane|موز|केला|香蕉|бананы|moos",
  "mangoes|mangues|mangue|مانجو|مانجا|आम|芒果|манго|cambe",
  "avocados|avocats|avocat|أفوكادو|افوكادو|एवोकाडो|牛油果|авокадо",
  "rice|riz|أرز|رز|चावल|大米|рис|bariis",
  "milk|lait|حليب|दूध|牛奶|молоко|caano",
  "eggs|oeufs|œufs|oeuf|بيض|अंडा|अंडे|鸡蛋|яйца|ukun",
  "chicken|poulet|poulets|دجاج|चिकन|鸡肉|курица|digaag",
  "goats|chèvre|ماعز|बकरी|山羊|коза",
  "fish|poisson|سمك|मछली|鱼|рыба|kalluun",
  "coffee|قهوة|कॉफी|咖啡|кофе",
  "tea|شاي|चाय|茶叶|чай|shaah",
  "honey|miel|عسل|शहद|蜂蜜|мед|malab",
  "wheat|قمح|गेहूं|小麦|пшеница|qamadi",
  "cabbage|chou|choux|كرنب|ملفوف|पत्ता गोभी|卷心菜|капуста",
  "carrots|carottes|carotte|جزر|गाजर|胡萝卜|морковь",
  "garlic|ثوم|लहसुन|大蒜|чеснок",
  "cassava|manioc|كسافا|कसावा|木薯|маниока",
  "sweet potatoes|patate douce|بطاطا حلوة|शकरकंद|红薯",
  "pineapples|ananas|أناناس|अनानास|菠萝|ананас",
  "watermelons|pastèque|بطيخ|तरबूज|西瓜|арбуз",
  "lemons|citron|ليمون|नींबू|柠檬|лимон|liin",
  "oranges|برتقال|संतरा|橙子|апельсин",
  "spinach|épinards|سبانخ|पालक|菠菜|шпинат",
  "groundnuts|arachides|cacahuètes|فول سوداني|मूंगफली|花生|арахис",
  "sugarcane|canne à sucre|قصب السكر|गन्ना|甘蔗",
  "coconut|noix de coco|جوز الهند|नारियल|椰子"
];
