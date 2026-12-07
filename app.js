(() => {
  "use strict";

  /* =========================================================
     MAVUNOBRIDGE — MARKETPLACE ENGINE
     Live listings, cart order requests and market prices come
     from Supabase. The cart, language choice and MavunoBridge
     Plus entries are saved in the visitor's own browser.
  ========================================================= */

  const STORAGE = {
    listings: "mavunobridge_listings_v6",
    cart: "mavunobridge_cart_v6",
    language: "mavunobridge_language_v2",
    user: "mavunobridge_demo_user_v1",
    pendingChat: "mavunobridge_pending_chat_v1",
    groupBuys: "mavunobridge_group_buys_v1",
    preOrders: "mavunobridge_preorders_v1",
    deliveryRequests: "mavunobridge_delivery_requests_v1",
    countyCircles: "mavunobridge_county_circles_v1",
    plantingAlerts: "mavunobridge_planting_alerts_v1",
    demoReviews: "mavunobridge_demo_reviews_v1",
    learningProgress: "mavunobridge_learning_progress_v1"
  };

  const LEGACY_LISTING_KEYS = [
    "mavunobridge_listings_v5",
    "mavunobridge_listings_v4",
    "shambamarket_listings_v4"
  ];

  const PREFILL_KEY = "mavunobridge_prefill_demand";
  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  const CATEGORIES = [
    ["Fruits", "images/category-fruits.jpg"],
    ["Vegetables", "images/category-vegetables.jpg"],
    ["Nuts", "images/category-nuts.jpg"],
    ["Starchy Foods", "images/category-starchy-foods.jpg"],
    ["Grains", "images/category-grains.jpg"],
    ["Cereals", "images/category-cereals.jpg"],
    ["Legumes", "images/category-legumes.jpg"],
    ["Spices", "images/category-spices.jpg"],
    ["Herbal Products", "images/category-herbal-products.jpg"],
    ["Livestock", "images/category-livestock.jpg"],
    ["Livestock Produce", "images/category-livestock-produce.jpg"],
    ["Agricultural Inputs", "images/category-agricultural-inputs.jpg"],
    ["Farm Tools & Equipment", "images/category-farm-tools-equipment.jpg"],
    ["Farmer Services", "images/category-farmer-services.jpg"]
  ];

  // Self-hosted category pictures (images/ folder) load much faster than outside links.
  const CATEGORY_IMAGE_FILES = {
    "Fruits": "fruits", "Vegetables": "vegetables", "Nuts": "nuts", "Starchy Foods": "starchy-foods",
    "Grains": "grains", "Cereals": "cereals", "Legumes": "legumes", "Spices": "spices",
    "Herbal Products": "herbal-products", "Livestock": "livestock", "Livestock Produce": "livestock-produce",
    "Agricultural Inputs": "agricultural-inputs", "Farm Tools & Equipment": "farm-tools-equipment",
    "Farmer Services": "farmer-services"
  };
  CATEGORIES.forEach(entry => {
    if (CATEGORY_IMAGE_FILES[entry[0]]) entry[1] = "images/category-" + CATEGORY_IMAGE_FILES[entry[0]] + ".jpg";
  });

  const CATEGORY_NAMES = CATEGORIES.map(([name]) => name);

  const COUNTIES = [
    "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu",
    "Garissa", "Homa Bay", "Isiolo", "Kajiado", "Kakamega", "Kericho",
    "Kiambu", "Kilifi", "Kirinyaga", "Kisii", "Kisumu", "Kitui", "Kwale",
    "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera", "Marsabit",
    "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi City", "Nakuru",
    "Nandi", "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya",
    "Taita-Taveta", "Tana River", "Tharaka-Nithi", "Trans Nzoia", "Turkana",
    "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
  ];

  // Fallback price ranges, used only when there is no live or reference price.
  const FAIR_GUIDE = [
    { name: "Tomatoes", min: 60, max: 110, match: n => n.includes("tomato") },
    { name: "Hass Avocados", min: 90, max: 180, match: n => n.includes("hass avocado") },
    { name: "Maize", min: 45, max: 80, match: n => n.includes("maize") }
  ];

  const DEMO_LISTINGS = [
    // FRUITS
    {
      id: "demo-avocado", demo: true, name: "Hass Avocados",
      category: "Fruits", county: "Kiambu", town: "Limuru",
      price: 120, unit: "kg", qty: "80 kg", sale: "Both",
      seller: "Limuru Fresh Farm", phone: "0711223344",
      image: "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=700&q=80",
      description: "Fresh Hass avocados from a sample farm.", createdAt: 1
    },
    {
      id: "demo-bananas", demo: true, name: "Bananas",
      category: "Fruits", county: "Kisumu", town: "Kisumu",
      price: 120, unit: "bunch", qty: "30 bunches", sale: "Retail",
      seller: "Lake Region Farm", phone: "0777889900",
      image: "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=700&q=80",
      description: "Bananas available in bunches.", createdAt: 2
    },
    {
      id: "demo-mango", demo: true, name: "Apple Mangoes",
      category: "Fruits", county: "Makueni", town: "Wote",
      price: 100, unit: "kg", qty: "100 kg", sale: "Both",
      seller: "Wote Fruit Farm", phone: "0701234590",
      image: "https://images.unsplash.com/photo-1553279768-865429fa0078?auto=format&fit=crop&w=700&q=80",
      description: "Sample seasonal mango listing.", createdAt: 3
    },

    // VEGETABLES
    {
      id: "demo-tomatoes", demo: true, name: "Fresh Tomatoes",
      category: "Vegetables", county: "Nakuru", town: "Naivasha",
      price: 75, unit: "kg", qty: "120 kg", sale: "Both",
      seller: "Naivasha Growers", phone: "0722334455",
      image: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?auto=format&fit=crop&w=700&q=80",
      description: "Fresh tomatoes. Sample demo listing.", createdAt: 4
    },
    {
      id: "demo-onions", demo: true, name: "Red Onions",
      category: "Vegetables", county: "Nakuru", town: "Gilgil",
      price: 95, unit: "kg", qty: "90 kg", sale: "Both",
      seller: "Gilgil Onion Growers", phone: "0788990011",
      image: "https://images.unsplash.com/photo-1618512496248-a07fe83aa8cb?auto=format&fit=crop&w=700&q=80",
      description: "Red onions for cooking and retail.", createdAt: 5
    },
    {
      id: "demo-kales", demo: true, name: "Sukuma Wiki (Kale)",
      category: "Vegetables", county: "Kiambu", town: "Thika",
      price: 35, unit: "bunch", qty: "60 bunches", sale: "Retail",
      seller: "Thika Green Farm", phone: "0700112233",
      image: "https://cdn.mafrservices.com/pim-content/KEN/media/product/1482/1776092400/1482_main.jpg",
      description: "Fresh kale in bunches from a sample produce listing.", createdAt: 6
    },
    {
      id: "demo-cabbage", demo: true, name: "Green Cabbages",
      category: "Vegetables", county: "Nyandarua", town: "Ol Kalou",
      price: 45, unit: "piece", qty: "100 heads", sale: "Both",
      seller: "Ol Kalou Vegetable Farm", phone: "0700112244",
      image: "https://cdn.shopify.com/s/files/1/0470/7306/7165/files/freshpoint-green-cabbage-1000x1000.jpg?v=1728919839",
      description: "Green cabbages sold by piece or in bulk.", createdAt: 7
    },

    // NUTS
    {
      id: "demo-groundnuts", demo: true, name: "Groundnuts (Peanuts)",
      category: "Nuts", county: "Kilifi", town: "Malindi",
      price: 220, unit: "kg", qty: "35 kg", sale: "Both",
      seller: "Coastal Harvest", phone: "0712345601",
      image: "https://finefolk.ch/cdn/shop/files/finefolk-runner-peanuts.jpg?v=1757598353&width=1200",
      description: "Groundnuts from a sample coastal seller.", createdAt: 8
    },

    // STARCHY FOODS
    {
      id: "demo-potatoes", demo: true, name: "Irish Potatoes",
      category: "Starchy Foods", county: "Nyandarua", town: "Ol Kalou",
      price: 65, unit: "kg", qty: "200 kg", sale: "Bulk",
      seller: "Nyandarua Potato Farm", phone: "0755667788",
      image: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=700&q=80",
      description: "Potatoes for retailers and food businesses.", createdAt: 9
    },
    {
      id: "demo-sweet-potatoes", demo: true, name: "Orange-Fleshed Sweet Potatoes",
      category: "Starchy Foods", county: "Busia", town: "Bumala",
      price: 55, unit: "kg", qty: "85 kg", sale: "Both",
      seller: "Bumala Root Crop Farm", phone: "0712345612",
      image: "https://www.akkerbouwbedrijf.nl/content/uploads/sites/10/2021/12/zoeteaardappelennetuitdegrond.jpg",
      description: "Orange-fleshed sweet potatoes sold by kilogram.", createdAt: 10
    },

    // GRAINS
    {
      id: "demo-maize", demo: true, name: "Dry Maize Grain",
      category: "Grains", county: "Uasin Gishu", town: "Eldoret",
      price: 58, unit: "kg", qty: "300 kg", sale: "Bulk",
      seller: "Rift Valley Grain Hub", phone: "0733445566",
      image: "https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=700&q=80",
      description: "Dry maize grain for bulk buyers.", createdAt: 11
    },
    {
      id: "demo-wheat", demo: true, name: "Wheat Grain",
      category: "Grains", county: "Narok", town: "Narok",
      price: 72, unit: "kg", qty: "250 kg", sale: "Bulk",
      seller: "Narok Grain Growers", phone: "0790123489",
      image: "https://i.brecorder.com/large/2026/03/31112158329b037.webp",
      description: "Sample wheat grain listing for bulk buyers.", createdAt: 12
    },

    // CEREALS
    {
      id: "demo-millet", demo: true, name: "Finger Millet (Wimbi)",
      category: "Cereals", county: "Kakamega", town: "Kakamega",
      price: 140, unit: "kg", qty: "70 kg", sale: "Bulk",
      seller: "Kakamega Wimbi Group", phone: "0799001122",
      image: "https://ppmoilmill.com/cdn/shop/files/Finger_Millet_1.webp?v=1758176944&width=1200",
      description: "Finger millet for food preparation and milling.", createdAt: 13
    },
    {
      id: "demo-sorghum", demo: true, name: "Sorghum Grain",
      category: "Cereals", county: "Kitui", town: "Kitui",
      price: 95, unit: "kg", qty: "90 kg", sale: "Both",
      seller: "Kitui Cereal Growers", phone: "0712345623",
      image: "https://img500.exportersindia.com/product_images/bc-500/2024/8/13582260/richbloom-sorghum-seeds-1722589470-7524009.jpg",
      description: "Sorghum grain available in sample quantities.", createdAt: 14
    },

    // LEGUMES
    {
      id: "demo-beans", demo: true, name: "Rosecoco Beans",
      category: "Legumes", county: "Meru", town: "Meru",
      price: 150, unit: "kg", qty: "60 kg", sale: "Both",
      seller: "Meru Bean Farmers", phone: "0744556677",
      image: "https://britnuts.co.uk/cdn/shop/files/rosecoco-beans.jpg?v=1694121682",
      description: "Dry Rosecoco beans for home and business use.", createdAt: 15
    },
    {
      id: "demo-green-grams", demo: true, name: "Green Grams (Ndengu)",
      category: "Legumes", county: "Machakos", town: "Mwala",
      price: 180, unit: "kg", qty: "45 kg", sale: "Both",
      seller: "Machakos Dry Foods", phone: "0766778899",
      image: "https://www.grocery.com/store/image/cache/catalog/aiva-we-believe-in-quality/aiva-green-moong-whole-mung-beans-green-gram-natur-0-500x500w.jpg",
      description: "Green grams from a sample seller.", createdAt: 16
    },
    {
      id: "demo-cowpeas", demo: true, name: "Cowpeas (Kunde Seeds)",
      category: "Legumes", county: "Kitui", town: "Mwingi",
      price: 130, unit: "kg", qty: "50 kg", sale: "Bulk",
      seller: "Mwingi Legume Group", phone: "0712345634",
      image: "https://organicsphere.com/cdn/shop/files/il_1588xN.3243093955_ox5e.jpg?v=1758899103",
      description: "Dry cowpeas for cooking or planting only when seed suitability is confirmed with the seller.", createdAt: 17
    },

    // SPICES
    {
      id: "demo-cinnamon", demo: true, name: "Cinnamon Sticks",
      category: "Spices", county: "Kwale", town: "Ukunda",
      price: 450, unit: "kg", qty: "15 kg", sale: "Retail",
      seller: "Coast Spice Farm", phone: "0723456712",
      image: "https://images.unsplash.com/photo-1532336414038-cf19250c5757?auto=format&fit=crop&w=700&q=80",
      description: "Cinnamon for cooking and food businesses.", createdAt: 18
    },
    {
      id: "demo-ginger", demo: true, name: "Fresh Ginger Root",
      category: "Spices", county: "Kakamega", town: "Mumias",
      price: 160, unit: "kg", qty: "25 kg", sale: "Both",
      seller: "Mumias Spice Growers", phone: "0712345645",
      image: "https://images.ctfassets.net/3s5io6mnxfqz/3l70gsqlimAbkHsfA6jLkb/4a530ade13a910b3792103aafb56d1b6/AdobeStock_384941354_2.jpeg?w=1200",
      description: "Fresh ginger root for cooking.", createdAt: 19
    },

    // HERBAL PRODUCTS
    {
      id: "demo-lemongrass", demo: true, name: "Dried Lemongrass",
      category: "Herbal Products", county: "Kiambu", town: "Thika",
      price: 250, unit: "kg", qty: "12 kg", sale: "Retail",
      seller: "Thika Herb Garden", phone: "0700112255",
      image: "https://dehaat.in/_next/image?q=75&url=https%3A%2F%2Fdehaat-kheti-prod.s3.amazonaws.com%2Fdjango-summernote%2F2021-07-26%2F147502b5-893c-4eff-8648-aed85183b153.png&w=3840",
      description: "Dried lemongrass sold as a herbal plant product. No medical claims are made.", createdAt: 20
    },
    {
      id: "demo-aloe", demo: true, name: "Aloe Vera Leaves",
      category: "Herbal Products", county: "Makueni", town: "Wote",
      price: 30, unit: "piece", qty: "80 leaves", sale: "Retail",
      seller: "Wote Plant Nursery", phone: "0700112266",
      image: "https://greenparadiselive.com/cdn/shop/files/Aloe_vera_plant_1.png?v=1729578285&width=1920",
      description: "Aloe vera leaves sold as a plant product; use and suitability should be checked independently.", createdAt: 21
    },

    // LIVESTOCK
    {
      id: "demo-chicken", demo: true, name: "Indigenous Chickens",
      category: "Livestock", county: "Kakamega", town: "Shinyalu",
      price: 1200, unit: "animal", qty: "12 birds", sale: "Retail",
      seller: "Western Poultry Demo Farm", phone: "0700223344",
      image: "https://images.unsplash.com/photo-1548550023-2bdb3c5beed7?auto=format&fit=crop&w=700&q=80",
      description: "Sample livestock listing. Confirm age and availability with the seller.", createdAt: 22
    },
    {
      id: "demo-goat", demo: true, name: "Dairy Goat",
      category: "Livestock", county: "Nyeri", town: "Othaya",
      price: 12500, unit: "animal", qty: "2 goats", sale: "Retail",
      seller: "Othaya Livestock Demo Farm", phone: "0700223355",
      image: "https://images.pexels.com/photos/15084412/pexels-photo-15084412.jpeg?auto=compress&cs=tinysrgb&w=900",
      description: "Sample dairy-goat listing. Confirm breed, health records and availability with the seller.", createdAt: 23
    },

    // LIVESTOCK PRODUCE
    {
      id: "demo-eggs", demo: true, name: "Fresh Chicken Eggs",
      category: "Livestock Produce", county: "Kiambu", town: "Ruiru",
      price: 450, unit: "tray", qty: "20 trays", sale: "Both",
      seller: "Ruiru Poultry Demo Farm", phone: "0700334455",
      image: "https://www.puga.es/php/thumbnail.php?alto=550&ancho=550&carpeta=articulos&img=articulo12343_1.jpg",
      description: "Sample egg listing. Confirm tray size and availability with seller.", createdAt: 24
    },
    {
      id: "demo-milk", demo: true, name: "Raw Cow's Milk",
      category: "Livestock Produce", county: "Nakuru", town: "Njoro",
      price: 70, unit: "litre", qty: "40 litres", sale: "Retail",
      seller: "Njoro Dairy Demo Farm", phone: "0700334466",
      image: "https://static.tygodnik-rolniczy.pl/images/2022/10/21/219264.webp",
      description: "Illustrative raw-milk listing. Buyers should follow local food-safety and handling requirements.", createdAt: 25
    },

    // AGRICULTURAL INPUTS
    {
      id: "demo-onion-seedlings", demo: true, name: "Onion Seedlings",
      category: "Agricultural Inputs", county: "Nakuru", town: "Njoro",
      price: 2, unit: "piece", qty: "2,000 onion seedlings", sale: "Both",
      seller: "Njoro Seedling Nursery", phone: "0700445566",
      image: "https://www.jains.com/Tissue/Nursery/images/Seedling/Onion_770x441.jpg",
      description: "Onion seedlings for transplanting. Confirm onion variety, seedling age and quantity before purchase.", createdAt: 26
    },
    {
      id: "demo-tomato-seedlings", demo: true, name: "Tomato Seedlings",
      category: "Agricultural Inputs", county: "Kiambu", town: "Limuru",
      price: 3, unit: "piece", qty: "1,500 tomato seedlings", sale: "Both",
      seller: "Limuru Seedling Nursery", phone: "0700445577",
      image: "https://tarimdanhabercom.teimg.com/tarimdanhaber-com/images/upload/domatesfidesi_1.jpg",
      description: "Tomato seedlings. Ask the nursery which tomato variety is available.", createdAt: 27
    },
    {
      id: "demo-cabbage-seedlings", demo: true, name: "Cabbage Seedlings",
      category: "Agricultural Inputs", county: "Nyandarua", town: "Ol Kalou",
      price: 2, unit: "piece", qty: "1,000 cabbage seedlings", sale: "Both",
      seller: "Ol Kalou Seedling Nursery", phone: "0700445588",
      image: "https://www.epicgardening.com/wp-content/uploads/2023/05/Sowing-Cabbage-Seeds-Indoor.jpeg",
      description: "Cabbage seedlings ready for transplanting. Confirm the variety with the nursery.", createdAt: 28
    },
    {
      id: "demo-maize-seeds", demo: true, name: "Certified Maize Seeds",
      category: "Agricultural Inputs", county: "Trans Nzoia", town: "Kitale",
      price: 450, unit: "unit", qty: "15 packets", sale: "Retail",
      seller: "Kitale Farm Inputs Demo Shop", phone: "0700445599",
      image: "https://imaginecare.co.ke/wp-content/uploads/2022/09/Kenya-Seed-Maize-H629-Highland-2kg.jpg",
      description: "Sample maize-seed listing. Confirm seed variety, packet weight and certification details with seller.", createdAt: 29
    },
    {
      id: "demo-compost", demo: true, name: "Organic Farm Compost",
      category: "Agricultural Inputs", county: "Murang'a", town: "Kangema",
      price: 250, unit: "bag", qty: "40 bags", sale: "Both",
      seller: "Kangema Soil Care Demo", phone: "0700445500",
      image: "https://grow.ifa.coop/hs-fs/hubfs/Imported_Blog_Media/webimg_oakdell_compost.jpg?height=1800&name=webimg_oakdell_compost.jpg&width=1800",
      description: "Sample compost listing; check bag size and contents with seller.", createdAt: 30
    },

    // FARM TOOLS & EQUIPMENT
    {
      id: "demo-jembe", demo: true, name: "Jembe Hand Hoe",
      category: "Farm Tools & Equipment", county: "Nairobi City", town: "Nairobi",
      price: 650, unit: "unit", qty: "20 hoes", sale: "Retail",
      seller: "Farm Tools Demo Shop", phone: "0700556677",
      image: "https://www.lehmans.com/cdn/shop/files/504eb2714521519b1600d3b4e45e9fe278213a48_100068957_1_L.png?v=1778777825&width=800",
      description: "Sample listing for jembe hand hoes. Confirm handle and head type with seller.", createdAt: 31
    },
    {
      id: "demo-sprayer", demo: true, name: "Knapsack Sprayer",
      category: "Farm Tools & Equipment", county: "Nakuru", town: "Nakuru",
      price: 3500, unit: "unit", qty: "8 sprayers", sale: "Retail",
      seller: "Nakuru Equipment Demo Shop", phone: "0700556688",
      image: "https://image.made-in-china.com/2f0j00OZTiVaWgHlry/16-Litres-Agriculture-Knapsack-Hand-Sprayer-Pump-for-Farm.webp",
      description: "Sample knapsack sprayer listing. Confirm capacity and condition before purchase.", createdAt: 32
    },

    // FARMER SERVICES
    {
      id: "demo-plough", demo: true, name: "Land Ploughing Service",
      category: "Farmer Services", county: "Trans Nzoia", town: "Kitale",
      price: 3500, unit: "service", qty: "Bookings by arrangement", sale: "Both",
      seller: "Kitale Farm Services Demo", phone: "0700667788",
      image: "https://stories.cpre.org.uk/saveoursoils/assets/hgVcNoUE0l/tractor-ploughing-2560x1707.jpeg",
      description: "Example ploughing service. Confirm acreage, date and final cost.", createdAt: 33
    },
    {
      id: "demo-tractor-hire", demo: true, name: "Tractor Hire Service",
      category: "Farmer Services", county: "Uasin Gishu", town: "Eldoret",
      price: 5000, unit: "service", qty: "Bookings by arrangement", sale: "Both",
      seller: "Eldoret Machinery Demo", phone: "0700667799",
      image: "https://images.stockcake.com/public/2/4/5/245849e8-dc80-4a6f-9982-b48584318807_large/tractor-on-field-stockcake.jpg",
      description: "Sample tractor-hire service. Confirm hourly/acre rate, fuel, schedule and travel costs.", createdAt: 34
    },
    {
      id: "demo-soil-test", demo: true, name: "Farm Soil Testing Service",
      category: "Farmer Services", county: "Nairobi City", town: "Nairobi",
      price: 1500, unit: "service", qty: "Appointments available", sale: "Retail",
      seller: "Agri Test Demo Service", phone: "0700667700",
      image: "https://orbitoglobal.com/wp-content/uploads/2024/05/Lab-Tester-4-1024x678.jpg",
      description: "Illustrative soil-testing service. Ask the provider what the test includes and how to submit a sample.", createdAt: 35
    },
    {
      id: "demo-maize-starter-bundle", demo: true, name: "Quarter-Acre Maize Starter Bundle",
      category: "Agricultural Inputs", county: "Trans Nzoia", town: "Kitale",
      price: 3600, unit: "bundle", qty: "1 sample starter bundle", sale: "Retail",
      seller: "MavunoBridge Input Bundle Demo", phone: "0700445501",
      image: "https://imaginecare.co.ke/wp-content/uploads/2022/09/Kenya-Seed-Maize-H629-Highland-2kg.jpg",
      description: "Illustrative input bundle concept: maize seed, a crop-planning checklist and a fertiliser-planning guide. Confirm product varieties, quantities and suitability with the supplier; delivery and fertiliser are not guaranteed to be included.", createdAt: 36
    }
  ];

  // Keep the sample marketplace small: at most 2 demo listings per category.
  const HIDDEN_DEMO_IDS = [
    "demo-mango", "demo-kales", "demo-cabbage", "demo-cowpeas",
    "demo-onion-seedlings", "demo-tomato-seedlings", "demo-cabbage-seedlings",
    "demo-compost", "demo-tractor-hire"
  ];
  for (let i = DEMO_LISTINGS.length - 1; i >= 0; i--) {
    if (HIDDEN_DEMO_IDS.includes(DEMO_LISTINGS[i].id)) DEMO_LISTINGS.splice(i, 1);
  }
  // All sample listings removed: only real seller listings show.
  DEMO_LISTINGS.length = 0;

  let listings = [];
  let cart = [];
  let activeCategory = "All";
  let visibleListingLimit = 12;
  let categoryImageObserver = null;
  let toastTimeout = null;
  let isPublishing = false;
  let currentLang = "mix";
  let remoteListingsLoaded = false; // CART: becomes true once the live listings have been checked

  const D = {
    mix: {
      addCart: "Add to cart", chatSeller: "Chat seller", contact: "Contact seller",
      demoBadge: "DEMO LISTING", saleRetail: "Retail", saleBulk: "Bulk", saleBoth: "Both",
      qtyOnRequest: "Quantity on request", sellerFallback: "Seller", fairNoLabel: "No guide yet",
      fairNoDetail: "No price guide for this product yet.", fairBelow: "Below price guide",
      fairAbove: "Above price guide", fairWithin: "Within price guide",
      showing: n => `Showing ${n} listing${n === 1 ? "" : "s"}`,
      categoryLabel: c => `Category: ${c}`,
      hintAll: "Discover products and services from Kenyan sellers.",
      hintCat: c => `Showing ${c}. Chagua product unayohitaji.`,
      noContact: "No contact number was provided for this listing.",
      chatDraft: n => `${n} bado iko? Bei ya mwisho ni ngapi?`,
      chatFailed: "Imeshindwa kufungua chat. Hakikisha browser inaruhusu local storage.",
      greeting: n => `Sasa, ${n}`, signedOut: "Umetoka kwa account.",
      cartEmpty: "Your cart is empty. Browse the marketplace to add items.",
      remove: "Remove", subtotal: v => `Subtotal: ${v}`,
      cartAdded: n => `${n} added to your cart.`,
      cartNotFound: "Listing not found. Refresh the page and try again.",
      cartSaveFail: "Cart could not be saved in this browser.",
      cartRemoved: "Item removed from cart.", cartCleared: "Cart cleared.",
      cartTotalLabel: "Total",
      cartSummary: (n, m) => `${n} item${n === 1 ? "" : "s"} from ${m} seller${m === 1 ? "" : "s"}`,
      cartQty: "Quantity",
      cartSample: "Sample listing. It cannot be ordered.",
      cartOwn: "This is your own listing.",
      cartReady: "Ready to send to the seller.",
      cartCheckout: n => n > 0 ? `Send order requests (${n})` : "Send order requests",
      cartSending: "Sending...",
      cartNote: "Order requests go to each seller, who accepts or declines. No payment is taken here. Agree price, payment and delivery in Messages.",
      cartNothingToOrder: "Your cart only has sample or your own listings. Add a real seller's listing to send an order request.",
      cartOrdersSent: n => `${n} order request${n === 1 ? "" : "s"} sent. The sellers have been notified. Track them on the Orders page.`,
      cartOrdersPartial: (ok, bad) => `${ok} sent, ${bad} could not be sent. The failed items are still in your cart.`,
      cartOrderFailed: "Could not send the order requests. Please try again.",
      cartNeedSignin: "Please sign in to send order requests. Taking you to the sign-in page...",
      cartNoDb: "Could not reach the database. Please refresh and try again.",
      publish: "Publish listing", publishing: "Publishing...",
      published: "Listing published! Iko live kwenye marketplace.",
      publishedNoPhoto: "Listing published without the photo (it was too big to save).",
      publishedNoSave: "Listing added, but your browser blocked saving. It will disappear when you refresh.",
      formMissing: "Listing form could not be found.", fillAll: "Tafadhali jaza required fields zote.",
      badCategory: "Please choose a valid product category.", badCounty: "Please choose a valid county.",
      badPrice: "Enter a price greater than zero.",
      badPhone: "Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.",
      publishFailed: "Could not publish the listing. Please try again.",
      langChanged: "Language set to Sheng + English."
    },
    en: {
      addCart: "Add to cart", chatSeller: "Chat seller", contact: "Contact seller",
      demoBadge: "DEMO LISTING", saleRetail: "Retail", saleBulk: "Bulk", saleBoth: "Retail + bulk",
      qtyOnRequest: "Quantity on request", sellerFallback: "Seller", fairNoLabel: "No guide yet",
      fairNoDetail: "No price guide for this product yet.", fairBelow: "Below price guide",
      fairAbove: "Above price guide", fairWithin: "Within price guide",
      showing: n => `Showing ${n} listing${n === 1 ? "" : "s"}`,
      categoryLabel: c => `Category: ${c}`,
      hintAll: "Discover products and services from Kenyan sellers.",
      hintCat: c => `Showing ${c}. Pick the product you need.`,
      noContact: "No contact number was provided for this listing.",
      chatDraft: n => `Is the ${n} still available? What is your best price?`,
      chatFailed: "Could not open the chat. Check that your browser allows local storage.",
      greeting: n => `Hi, ${n}`, signedOut: "You have signed out.",
      cartEmpty: "Your cart is empty. Browse the marketplace to add items.",
      remove: "Remove", subtotal: v => `Subtotal: ${v}`,
      cartAdded: n => `${n} added to your cart.`,
      cartNotFound: "Listing not found. Refresh the page and try again.",
      cartSaveFail: "Cart could not be saved in this browser.",
      cartRemoved: "Item removed from cart.", cartCleared: "Cart cleared.",
      cartTotalLabel: "Total",
      cartSummary: (n, m) => `${n} item${n === 1 ? "" : "s"} from ${m} seller${m === 1 ? "" : "s"}`,
      cartQty: "Quantity",
      cartSample: "Sample listing. It cannot be ordered.",
      cartOwn: "This is your own listing.",
      cartReady: "Ready to send to the seller.",
      cartCheckout: n => n > 0 ? `Send order requests (${n})` : "Send order requests",
      cartSending: "Sending...",
      cartNote: "Order requests go to each seller, who accepts or declines. No payment is taken here. Agree price, payment and delivery in Messages.",
      cartNothingToOrder: "Your cart only has sample or your own listings. Add a real seller's listing to send an order request.",
      cartOrdersSent: n => `${n} order request${n === 1 ? "" : "s"} sent. The sellers have been notified. Track them on the Orders page.`,
      cartOrdersPartial: (ok, bad) => `${ok} sent, ${bad} could not be sent. The failed items are still in your cart.`,
      cartOrderFailed: "Could not send the order requests. Please try again.",
      cartNeedSignin: "Please sign in to send order requests. Taking you to the sign-in page...",
      cartNoDb: "Could not reach the database. Please refresh and try again.",
      publish: "Publish listing", publishing: "Publishing...",
      published: "Listing published! It is now live on the marketplace.",
      publishedNoPhoto: "Listing published without the photo (it was too big to save).",
      publishedNoSave: "Listing added, but your browser blocked saving. It will disappear when you refresh.",
      formMissing: "Listing form could not be found.", fillAll: "Please fill in all required fields.",
      badCategory: "Please choose a valid product category.", badCounty: "Please choose a valid county.",
      badPrice: "Enter a price greater than zero.",
      badPhone: "Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.",
      publishFailed: "Could not publish the listing. Please try again.", langChanged: "Language changed to English."
    },
    sw: {
      addCart: "Weka kikapuni", chatSeller: "Ongea na muuzaji", contact: "Wasiliana na muuzaji",
      demoBadge: "TANGAZO LA MFANO", saleRetail: "Rejareja", saleBulk: "Jumla", saleBoth: "Rejareja + jumla",
      qtyOnRequest: "Kiasi kwa ombi", sellerFallback: "Muuzaji", fairNoLabel: "Hakuna mwongozo bado",
      fairNoDetail: "Hakuna mwongozo wa bei unaolingana.", fairBelow: "Chini ya mwongozo wa bei",
      fairAbove: "Juu ya mwongozo wa bei", fairWithin: "Ndani ya mwongozo wa bei",
      showing: n => n === 1 ? "Tangazo 1 linaonyeshwa" : `Matangazo ${n} yanaonyeshwa`,
      categoryLabel: c => `Aina: ${c}`, hintAll: "Gundua bidhaa na huduma kutoka kwa wauzaji wa Kenya.",
      hintCat: c => `Inaonyesha ${c}. Chagua bidhaa unayohitaji.`,
      noContact: "Hakuna namba ya mawasiliano iliyotolewa kwa tangazo hili.",
      chatDraft: n => `Je, ${n} bado ipo? Bei yako ya mwisho ni ngapi?`,
      chatFailed: "Imeshindwa kufungua mazungumzo. Hakikisha kivinjari kinaruhusu hifadhi ya ndani.",
      greeting: n => `Habari, ${n}`, signedOut: "Umetoka kwenye akaunti.",
      cartEmpty: "Kikapu chako ni tupu. Tazama soko ili uongeze bidhaa.", remove: "Ondoa",
      subtotal: v => `Jumla ndogo: ${v}`,
      cartAdded: n => `${n} imewekwa kwenye kikapu chako.`,
      cartNotFound: "Tangazo halikupatikana. Onyesha upya ukurasa kisha ujaribu tena.",
      cartSaveFail: "Kikapu hakikuweza kuhifadhiwa kwenye kivinjari hiki.",
      cartRemoved: "Bidhaa imeondolewa kwenye kikapu.", cartCleared: "Kikapu kimefutwa.",
      cartTotalLabel: "Jumla",
      cartSummary: (n, m) => `Bidhaa ${n} kutoka kwa wauzaji ${m}`,
      cartQty: "Kiasi",
      cartSample: "Tangazo la mfano. Haliwezi kuagizwa.",
      cartOwn: "Hili ni tangazo lako mwenyewe.",
      cartReady: "Tayari kutumwa kwa muuzaji.",
      cartCheckout: n => n > 0 ? `Tuma maombi ya oda (${n})` : "Tuma maombi ya oda",
      cartSending: "Inatuma...",
      cartNote: "Maombi ya oda huenda kwa kila muuzaji, ambaye hukubali au kukataa. Hakuna malipo yanayochukuliwa hapa. Kubaliana bei, malipo na uwasilishaji kwenye Ujumbe.",
      cartNothingToOrder: "Kikapu chako kina matangazo ya mfano au yako mwenyewe tu. Ongeza tangazo la muuzaji halisi ili utume ombi la oda.",
      cartOrdersSent: n => `Maombi ya oda ${n} yametumwa. Wauzaji wamearifiwa. Yafuatilie kwenye ukurasa wa Oda.`,
      cartOrdersPartial: (ok, bad) => `${ok} yametumwa, ${bad} hayakuweza kutumwa. Bidhaa zilizoshindwa bado ziko kikapuni.`,
      cartOrderFailed: "Imeshindwa kutuma maombi ya oda. Tafadhali jaribu tena.",
      cartNeedSignin: "Tafadhali ingia ili utume maombi ya oda. Inakupeleka kwenye ukurasa wa kuingia...",
      cartNoDb: "Imeshindwa kufikia hifadhidata. Onyesha upya ukurasa kisha ujaribu tena.",
      publish: "Chapisha tangazo", publishing: "Inachapisha...",
      published: "Tangazo limechapishwa! Sasa lipo kwenye soko.",
      publishedNoPhoto: "Tangazo limechapishwa bila picha (ilikuwa kubwa mno kuhifadhiwa).",
      publishedNoSave: "Tangazo limeongezwa, lakini kivinjari kimezuia kuhifadhi. Litatoweka ukionyesha upya ukurasa.",
      formMissing: "Fomu ya tangazo haikupatikana.", fillAll: "Tafadhali jaza sehemu zote zinazohitajika.",
      badCategory: "Tafadhali chagua aina halali ya bidhaa.", badCounty: "Tafadhali chagua kaunti halali.",
      badPrice: "Weka bei inayozidi sifuri.",
      badPhone: "Weka namba halali ya simu ya Kenya, mfano 0712345678 au +254712345678.",
      publishFailed: "Imeshindwa kuchapisha tangazo. Tafadhali jaribu tena.", langChanged: "Lugha imebadilishwa."
    }
  };

  function t(key, ...args) {
    const table = D[currentLang] || D.mix;
    const value = table[key] !== undefined ? table[key] : D.mix[key];
    return typeof value === "function" ? value(...args) : value;
  }

  function saleLabel(sale) {
    if (sale === "Bulk") return t("saleBulk");
    if (sale === "Both") return t("saleBoth");
    return t("saleRetail");
  }

  function money(value) {
    return "KSh " + Number(value || 0).toLocaleString("en-KE", { maximumFractionDigits: 2 });
  }

  function normalizePhone(value) {
    return String(value || "").trim().replace(/[\s()-]/g, "");
  }

  function validPhone(value) {
    return /^(\+?254|0)?[17]\d{8}$/.test(normalizePhone(value));
  }

  function makeId() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") return "listing-" + window.crypto.randomUUID();
    return "listing-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
  }

  function loadStorage(key, fallback) {
    try {
      const saved = localStorage.getItem(key);
      if (!saved) return fallback;
      return JSON.parse(saved);
    } catch (error) {
      console.warn("MavunoBridge: could not read local storage", error);
      return fallback;
    }
  }

  function saveStorage(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (error) {
      console.error("MavunoBridge: could not save local storage", error);
      return false;
    }
  }

  function updateHint() {
    const hint = $("#marketHint");
    if (hint) hint.textContent = activeCategory === "All" ? t("hintAll") : t("hintCat", activeCategory);
  }

  function normalizeCategory(category) {
    const aliases = {
      "Livestock Products": "Livestock Produce",
      "Farm Inputs": "Agricultural Inputs",
      "Tools & Equipment": "Farm Tools & Equipment",
      "Starchy food": "Starchy Foods",
      "Herbs": "Herbal Products"
    };
    const cleaned = aliases[String(category || "").trim()] || String(category || "").trim();
    return CATEGORY_NAMES.includes(cleaned) ? cleaned : cleaned;
  }

  /* =========================================================
     SUPABASE DATA LAYER
     Real listings live in the Supabase `listings` table and are
     shared by every visitor.
  ========================================================= */
  let db = null;
  let currentUserId = null;
  let remoteListings = [];
  const categoryIdByName = {};
  const categoryNameById = {};
  const countyIdByKey = {};
  const countyNameById = {};

  function getDb() {
    if (db) return db;
    if (window.mavunoDb) { db = window.mavunoDb; return db; }
    if (!window.supabase || !window.MAVUNO_SUPABASE_URL || !window.MAVUNO_SUPABASE_ANON_KEY) return null;
    db = window.supabase.createClient(window.MAVUNO_SUPABASE_URL, window.MAVUNO_SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true }
    });
    return db;
  }

  // "Nairobi City County" and "Nairobi" must match; so must "Murang'a" and "Muranga".
  function countyKey(name) {
    let key = String(name || "").toLowerCase().replace(/\s*county$/, "").replace(/[^a-z]/g, "");
    if (key === "nairobicity") key = "nairobi";
    return key;
  }

  async function loadLookups() {
    const client = getDb();
    if (!client) throw new Error("Supabase is not available.");
    const [cats, counties] = await Promise.all([
      client.from("categories").select("id,name"),
      client.from("counties").select("*")
    ]);
    if (cats.error) throw cats.error;
    if (counties.error) throw counties.error;

    (cats.data || []).forEach(row => {
      const name = normalizeCategory(row.name);
      categoryIdByName[name] = row.id;
      categoryNameById[row.id] = name;
    });

    const appCountyByKey = {};
    COUNTIES.forEach(name => { appCountyByKey[countyKey(name)] = name; });
    (counties.data || []).forEach(row => {
      const dbName = row.name || row.county_name || row.title || "";
      const key = countyKey(dbName);
      const appName = appCountyByKey[key] || dbName;
      countyIdByKey[key] = row.id;
      countyNameById[row.id] = appName;
    });
  }

  function rowToListing(row, profile) {
    const created = Date.parse(row.created_at);
    return {
      id: row.id,
      demo: false,
      remote: true,
      ownerId: row.user_id,
      name: row.product_name,
      category: categoryNameById[row.category_id] || "",
      county: countyNameById[row.county_id] || "",
      town: row.town || "",
      price: Number(row.price),
      unit: row.price_unit || "kg",
      qty: row.quantity_available || "",
      sale: row.sale_type || "Both",
      condition: row.condition || "",
      description: row.description || "",
      image: row.image_url || "",
      seller: (profile && profile.display_name) || "MavunoBridge seller",
      phone: (profile && profile.phone) || "",
      createdAt: Number.isFinite(created) ? created : Date.now()
    };
  }

  // Step 1 of 2: the listing rows (runs at the same time as the lookups and the session check).
  async function fetchListingRows() {
    const client = getDb();
    if (!client) return [];
    const { data, error } = await client
      .from("listings")
      .select("id,user_id,category_id,county_id,product_name,town,price,price_unit,quantity_available,sale_type,condition,description,image_url,created_at")
      .eq("status", "active")
      .order("created_at", { ascending: false })
      .limit(120);
    if (error) throw error;
    return data || [];
  }

  // Step 2 of 2: seller names and phones for those rows, then build the listing objects.
  async function buildRemoteListings(rows) {
    const client = getDb();
    const ids = [...new Set(rows.map(row => row.user_id))];
    const profiles = {};
    if (client && ids.length) {
      let res = await client.from("profiles").select("id,display_name,phone").in("id", ids);
      if (res.error) res = await client.from("profiles").select("id,display_name").in("id", ids);
      (res.data || []).forEach(profile => { profiles[profile.id] = profile; });
    }
    return rows.map(row => rowToListing(row, profiles[row.user_id]));
  }

  // Owner actions: only the seller sees these buttons; the database enforces it too (RLS).
  async function deleteOwnListing(item) {
    if (!window.confirm(`Delete "${item.name}"? This cannot be undone.`)) return;
    const client = getDb();
    if (!client) { showToast("Could not reach the database."); return; }
    const { error } = await client.from("listings").delete().eq("id", item.id);
    if (error) { console.error(error); showToast("Could not delete: " + error.message); return; }
    remoteListings = remoteListings.filter(listing => listing.id !== item.id);
    listings = [...DEMO_LISTINGS, ...remoteListings];
    renderListings();
    showToast("Listing deleted.");
  }

  async function markOwnListingSold(item) {
    if (!window.confirm(`Mark "${item.name}" as sold? It will disappear from the marketplace.`)) return;
    const client = getDb();
    if (!client) { showToast("Could not reach the database."); return; }
    const { error } = await client.from("listings").update({ status: "sold" }).eq("id", item.id);
    if (error) { console.error(error); showToast("Could not update: " + error.message); return; }
    remoteListings = remoteListings.filter(listing => listing.id !== item.id);
    listings = [...DEMO_LISTINGS, ...remoteListings];
    renderListings();
    showToast("Marked as sold.");
  }

  const LIVE_CACHE_KEY = "mavunobridge_live_listings_cache_v1";

  async function refreshRemoteListings() {
    // 1. Show the last known live listings straight away (refreshed below).
    try {
      const cached = JSON.parse(localStorage.getItem(LIVE_CACHE_KEY) || "null");
      if (cached && Array.isArray(cached.listings) && cached.listings.length) {
        remoteListings = cached.listings;
        listings = [...DEMO_LISTINGS, ...remoteListings];
        renderListings();
      }
    } catch (_) { /* no cache: fine */ }

    try {
      const client = getDb();

      // 2. Run the three independent requests at the same time instead of one after another.
      const sessionRequest = client
        ? client.auth.getSession().then(res => { currentUserId = res?.data?.session?.user?.id || null; }).catch(() => {})
        : Promise.resolve();
      const [, rows] = await Promise.all([
        Promise.all([loadLookups(), sessionRequest]),
        fetchListingRows()
      ]);

      // 3. Seller names, then draw.
      remoteListings = await buildRemoteListings(rows);
      listings = [...DEMO_LISTINGS, ...remoteListings];
      renderListings();

      // CART: only a successful, complete load (under the 120-row cap) may be used to
      // decide that an item is gone. A failed or partial load must never empty the cart.
      if (rows.length < 120) remoteListingsLoaded = true;

      try { localStorage.setItem(LIVE_CACHE_KEY, JSON.stringify({ savedAt: Date.now(), listings: remoteListings.map(l => ({ ...l, phone: "" })) })); }
      catch (_) { /* storage full or blocked: fine */ }
    } catch (error) {
      console.error("MavunoBridge: could not load live listings", error);
      showToast("Could not load live listings. Please refresh and try again.");
    } finally {
      refreshCartIfOpen();
    }
  }

  /* LOAD DATA: the cart loads instantly; live listings follow from Supabase. */
  function loadData() {
    listings = [...DEMO_LISTINGS];
    const savedCart = loadStorage(STORAGE.cart, []);
    cart = Array.isArray(savedCart) ? savedCart : [];
  }

  function getUser() {
    const saved = loadStorage(STORAGE.user, null);
    return saved && typeof saved === "object" && saved.name ? saved : null;
  }

  function renderUser() {
    const user = getUser();
    const link = $("#authLink");
    const chip = $("#userChip");
    const greeting = $("#userGreeting");
    if (link) link.classList.toggle("hidden", Boolean(user));
    if (chip) chip.classList.toggle("hidden", !user);
    if (user && greeting) greeting.textContent = t("greeting", String(user.name).trim().split(/\s+/)[0].slice(0, 18));
  }

  function signOut() {
    try { localStorage.removeItem(STORAGE.user); } catch (error) { console.warn("Could not clear the saved session", error); }
    const client = getDb();
    if (client) client.auth.signOut().catch(error => console.warn("Supabase sign-out failed", error));
    renderUser();
    showToast(t("signedOut"));
  }

  function populateSelects() {
    const categoryFilter = $("#categoryFilter");
    const productCategory = $("#productCategory");
    const locationFilter = $("#locationFilter");
    const productCounty = $("#productCounty");

    if (categoryFilter) {
      const current = categoryFilter.value || "All";
      categoryFilter.innerHTML = '<option value="All">All Products</option>';
      CATEGORIES.forEach(([name]) => categoryFilter.add(new Option(name, name)));
      categoryFilter.value = CATEGORY_NAMES.includes(current) || current === "All" ? current : "All";
    }

    if (productCategory) {
      const current = productCategory.value;
      productCategory.innerHTML = '<option value="">Choose a category</option>';
      CATEGORIES.forEach(([name]) => productCategory.add(new Option(name, name)));
      if (CATEGORY_NAMES.includes(current)) productCategory.value = current;
    }

    if (locationFilter) {
      const current = locationFilter.value || "All";
      locationFilter.innerHTML = '<option value="All">All counties</option>';
      COUNTIES.forEach(county => locationFilter.add(new Option(county, county)));
      locationFilter.value = COUNTIES.includes(current) || current === "All" ? current : "All";
    }

    if (productCounty) {
      const current = productCounty.value;
      productCounty.innerHTML = '<option value="">Choose a county</option>';
      COUNTIES.forEach(county => productCounty.add(new Option(county, county)));
      if (COUNTIES.includes(current)) productCounty.value = current;
    }
  }

  function renderCategories() {
    const grid = $("#categoryGrid");
    if (!grid) return;

    grid.innerHTML = "";

    if (categoryImageObserver) {
      categoryImageObserver.disconnect();
      categoryImageObserver = null;
    }

    const canObserve = "IntersectionObserver" in window;

    if (canObserve) {
      categoryImageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          const imageEl = entry.target;
          const imageUrl = lightImage(imageEl.dataset.categoryImage);
          if (imageUrl) {
            imageEl.style.backgroundImage = `url("${imageUrl.replace(/"/g, "%22")}")`;
            imageEl.removeAttribute("data-category-image");
          }
          observer.unobserve(imageEl);
        });
      }, { rootMargin: "600px 0px" });
    }

    // All Products is a marketplace view only; never add it to seller categories.
    const categoryCards = [
      ["All Products", "images/category-all.jpg", "All"],
      ...CATEGORIES.map(([name, image]) => [name, image, name])
    ];

    categoryCards.forEach(([label, image, categoryValue]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "category-card";
      button.dataset.category = categoryValue;
      const selected = activeCategory === categoryValue;
      button.setAttribute("aria-pressed", String(selected));
      if (selected) button.classList.add("selected");
      button.innerHTML = `<span class="cat-image"></span><span class="cat-shade"></span><span class="cat-name">${escapeHTML(label)}</span>`;

      const imageEl = button.querySelector(".cat-image");
      imageEl.style.backgroundImage = "linear-gradient(135deg, #edf4e7, #cfe0c3)";

      if (canObserve) {
        imageEl.dataset.categoryImage = image;
        categoryImageObserver.observe(imageEl);
      } else {
        imageEl.style.backgroundImage = `url("${image.replace(/"/g, "%22")}")`;
      }

      grid.appendChild(button);
    });
  }

  function selectCategory(category) {
    activeCategory = CATEGORY_NAMES.includes(category) ? category : "All";
    visibleListingLimit = 12;
    const filter = $("#categoryFilter");
    if (filter) filter.value = activeCategory;
    renderCategories();
    renderListings();
    updateHint();
    $("#marketplace")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* =========================================================
     MARKET TRENDS — live prices from Supabase
     Reads the market_stats / market_trend views and the
     reference_prices table, flags overpriced listings, shows a
     trends panel and checks the price while a seller types.
     (Same rules as the SQL price_check function.)
  ========================================================= */
  const MT_CACHE = { stats: [], refs: [] };
  let mtRealtimeTimer = null;

  const MT_TEXT = {
    mix: {
      liveFair: "Fair price", liveLow: "Below market", liveHigh: "Above market", liveOver: "Unfairly priced",
      noData: "No market data for this product yet.",
      overHint: "Buyers may skip listings priced this far above the market.",
      detail: (lo, hi, range) => range.source === "live"
        ? `Typical range: ${money(lo)}–${money(hi)} · based on ${range.n} recent listings`
        : `Typical range: ${money(lo)}–${money(hi)} · reference guide`
    },
    sw: {
      liveFair: "Bei ya haki", liveLow: "Chini ya soko", liveHigh: "Juu ya soko", liveOver: "Bei isiyo ya haki",
      noData: "Hakuna data ya soko ya bidhaa hii bado.",
      overHint: "Wanunuzi wanaweza kupuuza matangazo yenye bei ya juu mno kuliko soko.",
      detail: (lo, hi, range) => range.source === "live"
        ? `Kiwango cha kawaida: ${money(lo)}–${money(hi)} · kulingana na matangazo ${range.n} ya hivi karibuni`
        : `Kiwango cha kawaida: ${money(lo)}–${money(hi)} · mwongozo wa marejeo`
    }
  };
  MT_TEXT.en = MT_TEXT.mix;

  function mtT(key, ...args) {
    const table = MT_TEXT[currentLang] || MT_TEXT.mix;
    const value = table[key] !== undefined ? table[key] : MT_TEXT.mix[key];
    return typeof value === "function" ? value(...args) : value;
  }

  // "Tomatoes " / "tomatoes" and "Per kg" / "kg" must match (same as the SQL helpers).
  function mtNormProduct(value) {
    return String(value || "").trim().replace(/\s+/g, " ").toLowerCase();
  }

  function mtNormUnit(value) {
    return String(value || "").replace(/^\s*per\s+/i, "").trim().toLowerCase();
  }

  // Typical price range: live listings when there are at least 5, otherwise the price guide.
  function mtRange(name, unit) {
    const product = mtNormProduct(name);
    const priceUnit = mtNormUnit(unit);
    const stat = MT_CACHE.stats.find(row => row.product === product && row.price_unit === priceUnit);
    if (stat && Number(stat.n) >= 5) {
      return {
        lo: Number(stat.p25) * 0.8,
        hi: Math.max(Number(stat.p75), Number(stat.median) * 1.15),
        n: Number(stat.n),
        source: "live"
      };
    }

    // Guide: exact name first, then the longest guide name found as whole words in the listing name.
    const sameUnit = MT_CACHE.refs.filter(row => mtNormUnit(row.price_unit) === priceUnit);
    let ref = sameUnit.find(row => mtNormProduct(row.product) === product);
    if (!ref) {
      const words = " " + product.replace(/[^a-z0-9]+/g, " ").trim() + " ";
      ref = sameUnit
        .filter(row => {
          const key = mtNormProduct(row.product);
          return words.includes(" " + key + " ") ||
                 words.includes(" " + key + "s ") ||
                 words.includes(" " + key + "es ");
        })
        .sort((a, b) => String(b.product).length - String(a.product).length)[0];
    }
    if (ref) return { lo: Number(ref.low) * 0.8, hi: Number(ref.high), n: 0, source: "guide" };
    return null;
  }

  // Fill the product-name suggestions from the price guide.
  function fillProductSuggestions() {
    let list = $("#productNameSuggestions");
    const nameInput = $("#productName");
    if (!list && nameInput) {
      list = document.createElement("datalist");
      list.id = "productNameSuggestions";
      document.body.appendChild(list);
    }
    if (!list) return;
    if (nameInput && !nameInput.getAttribute("list")) nameInput.setAttribute("list", "productNameSuggestions");
    const names = [...new Set(MT_CACHE.refs.map(row => String(row.product || "").trim()).filter(Boolean))].sort();
    list.innerHTML = "";
    names.forEach(name => {
      const option = document.createElement("option");
      option.value = name.replace(/\b\w/g, letter => letter.toUpperCase());
      list.appendChild(option);
    });
  }

  // Returns null when there is no market data, so the fallback guide can take over.
  function mtClassify(name, unit, price) {
    const value = Number(price);
    const range = mtRange(name, unit);
    if (!range || !Number.isFinite(value) || value <= 0) return null;

    let level = "fair";
    if (value > range.hi * 1.3) level = "overpriced";
    else if (value > range.hi) level = "high";
    else if (value < range.lo) level = "low";

    const status = level === "fair" ? "within" : level === "low" ? "below" : "above";
    const labels = {
      fair: mtT("liveFair"), low: mtT("liveLow"), high: mtT("liveHigh"), overpriced: mtT("liveOver")
    };
    return {
      status,
      level,
      label: labels[level],
      detail: mtT("detail", Math.round(range.lo), Math.round(range.hi), range)
    };
  }

  function mtAddStyles() {
    if ($("#mtStyles")) return;
    const style = document.createElement("style");
    style.id = "mtStyles";
    style.textContent = `
      .mt-panel { margin: 0 0 22px; padding: 18px; border: 1px solid #dfe7dc; border-radius: 16px; background: #fff; }
      .mt-head h3 { margin: 0 0 4px; color: #1e402b; font-size: 1.05rem; }
      .mt-head p { margin: 0 0 14px; color: #5a6c5b; font-size: .82rem; line-height: 1.5; }
      .mt-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 10px; }
      .mt-card { display: grid; gap: 3px; padding: 12px; border: 1px solid #e1eadd; border-radius: 12px; background: #f8fbf6; }
      .mt-card strong { text-transform: capitalize; color: #1e402b; font-size: .9rem; }
      .mt-card span { font-weight: 700; font-size: .92rem; }
      .mt-card em { font-style: normal; font-size: .76rem; font-weight: 700; }
      .mt-up { color: #a11d1d; } .mt-down { color: #1d6b32; } .mt-flat { color: #666; }
      .mt-empty { margin: 0; color: #6d796e; font-size: .82rem; }
      .mt-feedback { margin-top: 6px; display: flex; flex-wrap: wrap; gap: 6px; align-items: center; font-size: .78rem; }
      .mt-feedback:empty { display: none; }
      .mt-badge { display: inline-block; padding: 2px 9px; border-radius: 999px; font-size: .76rem; font-weight: 700; }
      .mt-b-fair { background: #e3f4e6; color: #1d6b32; }
      .mt-b-low { background: #e3eefb; color: #1d4f8f; }
      .mt-b-high { background: #fff1d6; color: #8a5a00; }
      .mt-b-overpriced { background: #fde2e1; color: #a11d1d; }
      .fair.mt-high { background: #fff1d6 !important; color: #8a5a00 !important; }
      .fair.mt-overpriced { background: #fde2e1 !important; color: #a11d1d !important; }
    `;
    document.head.appendChild(style);
  }

  function renderMarketTrendsPanel() {
    mtAddStyles();
    if ($("#mtTrends")) return;
    const grid = $("#listingGrid");
    if (!grid) return;

    const panel = document.createElement("section");
    panel.id = "mtTrends";
    panel.className = "mt-panel";
    panel.innerHTML = `
      <div class="mt-head">
        <h3>📈 Live market trends</h3>
        <p>Typical prices and weekly changes, worked out from real listings on MavunoBridge. Listings priced far above the market are flagged.</p>
      </div>
      <div class="mt-grid" id="mtTrendCards"><p class="mt-empty">Loading market prices...</p></div>
    `;
    grid.insertAdjacentElement("beforebegin", panel);
  }

  function renderTrendCards(rows) {
    const box = $("#mtTrendCards");
    if (!box) return;

    const live = rows.map(row => {
      const change = Number(row.pct_change);
      const hasChange = row.pct_change !== null && row.pct_change !== undefined && Number.isFinite(change);
      const flat = !hasChange || Math.abs(change) < 1;
      const arrow = flat ? "▬" : change > 0 ? "▲" : "▼";
      const cls = flat ? "mt-flat" : change > 0 ? "mt-up" : "mt-down";
      const text = hasChange ? `${arrow} ${Math.abs(change)}% this week` : "▬ New this week";
      return `<div class="mt-card">
          <strong>${escapeHTML(row.product)}</strong>
          <span>${money(row.median_now)} / ${escapeHTML(row.price_unit)}</span>
          <em class="${cls}">${escapeHTML(text)}</em>
        </div>`;
    });

    const shown = new Set(rows.map(row => mtNormProduct(row.product)));
    const featured = ["tomato", "onion", "maize", "bean", "irish potato", "kale", "hass avocado", "green gram", "egg", "milk", "chicken", "dap fertilizer"];
    const rank = name => {
      const index = featured.indexOf(mtNormProduct(name));
      return index === -1 ? 999 : index;
    };

    const guide = MT_CACHE.refs
      .filter(ref => !shown.has(mtNormProduct(ref.product)))
      .sort((a, b) => rank(a.product) - rank(b.product) || String(a.product).localeCompare(String(b.product)))
      .map(ref => `<div class="mt-card">
          <strong>${escapeHTML(ref.product)}</strong>
          <span>${money(ref.low)}–${money(ref.high)} / ${escapeHTML(ref.price_unit)}</span>
          <em class="mt-flat">Guide range</em>
        </div>`);

    const cards = live.concat(guide);

    if (!cards.length) {
      box.innerHTML = '<p class="mt-empty">Market trends will appear here as more listings are posted.</p>';
      return;
    }

    const LIMIT = 12;
    box.innerHTML = cards
      .map((card, index) => index < LIMIT ? card : card.replace('class="mt-card"', 'class="mt-card mt-more hidden"'))
      .join("")
      + (cards.length > LIMIT
        ? `<button type="button" class="outline-btn mt-toggle" id="mtToggle" style="grid-column:1/-1">Show all ${cards.length} prices</button>`
        : "");

    const toggle = $("#mtToggle");
    if (toggle) {
      toggle.addEventListener("click", () => {
        const open = toggle.dataset.open === "yes";
        box.querySelectorAll(".mt-more").forEach(el => el.classList.toggle("hidden", open));
        toggle.dataset.open = open ? "no" : "yes";
        toggle.textContent = open ? `Show all ${cards.length} prices` : "Show fewer";
      });
    }
  }

  async function loadMarketTrends() {
    const client = getDb();
    if (!client) return;
    try {
      const [trend, stats, refs] = await Promise.all([
        client.from("market_trend").select("*").order("n", { ascending: false }).limit(6),
        client.from("market_stats").select("*"),
        client.from("reference_prices").select("*")
      ]);
      if (stats.error) console.warn("MavunoBridge: market_stats unavailable", stats.error);
      else MT_CACHE.stats = stats.data || [];
      if (refs.error) console.warn("MavunoBridge: reference_prices unavailable", refs.error);
      else MT_CACHE.refs = refs.data || [];
      fillProductSuggestions();

      renderTrendCards(trend.error ? [] : (trend.data || []));
      renderListings();
      mtCheckFormPrice();
    } catch (error) {
      console.warn("MavunoBridge: could not load market trends", error);
    }
  }

  // Live check while the seller fills in the create-listing form.
  function mtCheckFormPrice() {
    const nameEl = $("#productName");
    const priceEl = $("#productPrice");
    const unitEl = $("#productPriceUnit");
    if (!nameEl || !priceEl || !unitEl) return;

    let box = $("#mtPriceFeedback");
    if (!box) {
      box = document.createElement("div");
      box.id = "mtPriceFeedback";
      box.className = "mt-feedback";
      box.setAttribute("aria-live", "polite");
      (priceEl.closest("label") || priceEl).insertAdjacentElement("afterend", box);
    }

    const price = Number(priceEl.value);
    if (!nameEl.value.trim() || !Number.isFinite(price) || price <= 0) { box.innerHTML = ""; return; }

    const result = mtClassify(nameEl.value, unitEl.value, price);
    if (!result) { box.innerHTML = `<small>${escapeHTML(mtT("noData"))}</small>`; return; }

    box.innerHTML = `<span class="mt-badge mt-b-${result.level}">${escapeHTML(result.label)}</span> <small>${escapeHTML(result.detail)}</small>`
      + (result.level === "overpriced" ? ` <small>${escapeHTML(mtT("overHint"))}</small>` : "");
  }

  function bindPriceCheck() {
    ["#productName", "#productPrice", "#productPriceUnit"].forEach(selector => {
      const el = $(selector);
      if (!el) return;
      el.addEventListener("input", mtCheckFormPrice);
      el.addEventListener("change", mtCheckFormPrice);
    });
  }

  // Refresh the numbers when anyone posts or changes a listing, and every 5 minutes as a backup.
  function startMarketLive() {
    const client = getDb();
    if (!client) return;
    const refresh = () => {
      window.clearTimeout(mtRealtimeTimer);
      mtRealtimeTimer = window.setTimeout(loadMarketTrends, 1500);
    };
    try {
      if (typeof client.channel === "function") {
        client.channel("mavuno-market-live")
          .on("postgres_changes", { event: "*", schema: "public", table: "listings" }, refresh)
          .subscribe();
      }
    } catch (error) {
      console.warn("MavunoBridge: realtime market updates unavailable", error);
    }
    window.setInterval(loadMarketTrends, 5 * 60 * 1000);
  }

  function getFairPrice(item) {
    // MARKET TRENDS: use live market prices first; fall back to the small guide below.
    const live = mtClassify(item.name, item.unit, item.price);
    if (live) return live;

    const name = String(item.name || "").toLowerCase();
    const guide = FAIR_GUIDE.find(entry => entry.match(name));
    if (!guide || item.unit !== "kg") return { status: "no-guide", label: t("fairNoLabel"), detail: t("fairNoDetail") };

    const detail = `${guide.name}: ${money(guide.min)}–${money(guide.max)} / kg`;
    if (Number(item.price) < guide.min) return { status: "below", label: t("fairBelow"), detail };
    if (Number(item.price) > guide.max) return { status: "above", label: t("fairAbove"), detail };
    return { status: "within", label: t("fairWithin"), detail };
  }

  function getFilteredListings() {
    const search = ($("#searchInput")?.value || "").trim().toLowerCase();
    const county = $("#locationFilter")?.value || "All";
    const saleType = $("#saleFilter")?.value || "All";
    const fairFilter = $("#fairPriceFilter")?.value || "All";
    const sort = $("#sortFilter")?.value || "recommended";

    const results = listings.filter(item => {
      const searchText = [item.name, item.category, item.county, item.town, item.seller, item.description, item.condition].join(" ").toLowerCase();
      const categoryMatches = activeCategory === "All" || normalizeCategory(item.category) === activeCategory;
      const countyMatches = county === "All" || item.county === county;
      const saleMatches = saleType === "All" || item.sale === saleType || item.sale === "Both";
      const fairMatches = fairFilter === "All" || getFairPrice(item).status === fairFilter;
      const searchMatches = !search || searchText.includes(search);
      return categoryMatches && countyMatches && saleMatches && fairMatches && searchMatches;
    });

    if (sort === "newest") results.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
    else if (sort === "price-low") results.sort((a, b) => Number(a.price) - Number(b.price));
    else if (sort === "price-high") results.sort((a, b) => Number(b.price) - Number(a.price));
    else results.sort((a, b) => Number(Boolean(a.demo)) - Number(Boolean(b.demo)) || Number(b.createdAt || 0) - Number(a.createdAt || 0));

    return results;
  }

  // Ask Unsplash for a smaller picture: cards are small, so 420px wide is plenty and loads much faster.
  function lightImage(url) {
    const value = String(url || "");
    if (!value.includes("images.unsplash.com")) return value;
    return value.replace(/([?&])w=\d+/, "$1w=420").replace(/([?&])q=\d+/, "$1q=62");
  }

  function categoryImage(item) {
    const slug = normalizeCategory(item && item.category).toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
    return slug ? "images/category-" + slug + ".jpg" : "";
  }

  function setImageFallback(image, item) {
    if (!image || image.dataset.fallbackApplied === "yes") return;
    image.dataset.fallbackApplied = "yes";

    const fallback = document.createElement("div");
    fallback.className = "product-image-fallback";
    fallback.setAttribute("role", "img");
    fallback.setAttribute("aria-label", `Photo unavailable for ${item?.name || "this product"}`);
    fallback.textContent = "Photo not available";
    fallback.style.display = "flex";
    fallback.style.alignItems = "center";
    fallback.style.justifyContent = "center";
    fallback.style.flexDirection = "column";
    fallback.style.minHeight = "150px";
    fallback.style.width = "100%";
    fallback.style.padding = "16px";
    fallback.style.boxSizing = "border-box";
    fallback.style.background = "linear-gradient(135deg, #edf4e7, #dce8d3)";
    fallback.style.color = "#36553b";
    fallback.style.textAlign = "center";
    fallback.style.fontSize = "0.9rem";
    fallback.style.fontWeight = "700";
    image.replaceWith(fallback);
  }

  function renderListings() {
    const grid = $("#listingGrid");
    if (!grid) return;

    const results = getFilteredListings();
    const visibleResults = results.slice(0, visibleListingLimit);
    grid.innerHTML = "";

    visibleResults.forEach(item => {
      const fair = getFairPrice(item);
      const card = document.createElement("article");
      card.className = "product-card";
      card.dataset.listingId = item.id;

      const imageWrap = document.createElement("div");
      imageWrap.className = "product-image-wrap";
      const image = document.createElement("img");
      image.className = "product-image";
      image.alt = `${item.name || "Farm product"} product photo`;
      image.loading = "lazy";
      image.decoding = "async";
      image.fetchPriority = "low";
      // Photo order: your own file images/<listing id>.jpg (sample listings), then the listing's photo, then the category photo.
      const photoChoices = [
        item.demo ? "images/" + item.id + ".jpg" : "",
        typeof item.image === "string" ? item.image.trim() : "",
        categoryImage(item)
      ].filter((url, index, all) => url && all.indexOf(url) === index);
      let photoStep = 0;
      image.addEventListener("error", () => {
        photoStep += 1;
        if (photoStep < photoChoices.length) image.src = photoChoices[photoStep];
        else setImageFallback(image, item);
      });
      if (photoChoices.length) image.src = photoChoices[0];
      imageWrap.appendChild(image);
      if (!photoChoices.length) setImageFallback(image, item);

      const saleBadge = document.createElement("span");
      saleBadge.className = "sale-badge";
      saleBadge.textContent = saleLabel(item.sale);
      imageWrap.appendChild(saleBadge);

      if (item.demo) {
        const badge = document.createElement("span");
        badge.className = "demo-badge";
        badge.textContent = t("demoBadge");
        imageWrap.appendChild(badge);
      }

      const body = document.createElement("div");
      body.className = "product-body";

      const category = document.createElement("small");
      category.textContent = normalizeCategory(item.category) || "Agriculture";

      const title = document.createElement("h3");
      title.textContent = item.name || "Untitled listing";

      const location = document.createElement("p");
      location.className = "location";
      location.textContent = `📍 ${[item.town, item.county].filter(Boolean).join(", ")}`;

      const profileStatus = document.createElement("p");
      profileStatus.className = "seller-trust-note";
      profileStatus.textContent = item.demo
        ? "Sample seller profile · not independently verified"
        : "Seller-provided profile · confirm details before agreeing";

      // Delivery notes saved on this device (only shown when there are some).
      const reviewSummary = document.createElement("p");
      reviewSummary.className = "seller-review-summary";
      const localReviews = getLocalArray(STORAGE.demoReviews).filter(review => review.productId === item.id);
      if (localReviews.length) {
        const average = localReviews.reduce((sum, review) => sum + Number(review.rating || 0), 0) / localReviews.length;
        reviewSummary.textContent = `⭐ ${average.toFixed(1)}/5 · ${localReviews.length} delivery note${localReviews.length === 1 ? "" : "s"} saved on this device`;
      } else {
        reviewSummary.hidden = true;
      }

      const price = document.createElement("div");
      price.className = "price";
      price.append(document.createTextNode(money(item.price)));
      const unit = document.createElement("span");
      unit.textContent = ` / ${item.unit || "unit"}`;
      price.appendChild(unit);

      const fairBadge = document.createElement("div");
      fairBadge.className = `fair fair-${fair.status}`;
      if (fair.level) fairBadge.classList.add("mt-" + fair.level); // MARKET TRENDS: amber/red styles
      fairBadge.textContent = fair.label;

      const fairDetail = document.createElement("p");
      fairDetail.className = "fair-detail";
      fairDetail.textContent = fair.detail;

      const quantity = document.createElement("p");
      quantity.className = "quantity";
      quantity.textContent = `${item.qty || t("qtyOnRequest")} · ${item.seller || t("sellerFallback")}`;

      const description = document.createElement("p");
      description.className = "product-description";
      description.textContent = item.description || "";

      const actions = document.createElement("div");
      actions.className = "card-actions";

      const addButton = document.createElement("button");
      addButton.type = "button";
      addButton.className = "small primary";
      addButton.dataset.addCart = item.id;
      addButton.textContent = t("addCart");

      const chatButton = document.createElement("button");
      chatButton.type = "button";
      chatButton.className = "small";
      chatButton.dataset.chat = item.id;
      chatButton.textContent = t("chatSeller");

      const groupButton = document.createElement("button");
      groupButton.type = "button";
      groupButton.className = "small mb-action-button";
      groupButton.dataset.mbAction = "group-buy";
      groupButton.dataset.listingId = item.id;
      groupButton.textContent = "Join group buy";

      const preorderButton = document.createElement("button");
      preorderButton.type = "button";
      preorderButton.className = "small mb-action-button";
      preorderButton.dataset.mbAction = "preorder";
      preorderButton.dataset.listingId = item.id;
      preorderButton.textContent = "Pre-order interest";

      const deliveryButton = document.createElement("button");
      deliveryButton.type = "button";
      deliveryButton.className = "small mb-action-button";
      deliveryButton.dataset.mbAction = "delivery";
      deliveryButton.dataset.listingId = item.id;
      deliveryButton.textContent = "Request delivery quote";

      const reviewButton = document.createElement("button");
      reviewButton.type = "button";
      reviewButton.className = "small mb-action-button";
      reviewButton.dataset.mbAction = "review";
      reviewButton.dataset.listingId = item.id;
      reviewButton.textContent = "Delivery note";

      const callLink = document.createElement("a");
      callLink.className = "small call-link";
      callLink.textContent = t("contact");
      const phone = normalizePhone(item.phone);
      if (phone) {
        callLink.href = `tel:${phone}`;
      } else {
        callLink.href = "#";
        callLink.addEventListener("click", event => {
          event.preventDefault();
          showToast(t("noContact"));
        });
      }

      const reportLink = document.createElement("a");
      reportLink.className = "small report-link";
      reportLink.textContent = "Report";
      reportLink.title = "Report a scam or problem with this listing";
      reportLink.rel = "noopener";
      reportLink.href =
        "mailto:mavunobridge@gmail.com?subject=" +
        encodeURIComponent("Report listing: " + String(item.name || item.title || "listing").slice(0, 80)) +
        "&body=" +
        encodeURIComponent(
          "Listing: " + String(item.name || item.title || "") +
          "\nSeller: " + String(item.seller || item.sellerName || "") +
          "\nListing ID: " + String(item.id || "") +
          "\n\nWhat is the problem? (scam, fake listing, wrong price, abuse...)\n\n"
        );

      // WhatsApp: opens a chat with the seller with a message already written.
      let waLink = null;
      if (item.phone && !(currentUserId && item.ownerId === currentUserId)) {
        let wa = normalizePhone(item.phone).replace(/^\+/, "");
        if (/^0[17]\d{8}$/.test(wa)) wa = "254" + wa.slice(1);
        else if (/^[17]\d{8}$/.test(wa)) wa = "254" + wa;
        if (/^254[17]\d{8}$/.test(wa)) {
          waLink = document.createElement("a");
          waLink.className = "small whatsapp-link";
          waLink.textContent = "WhatsApp";
          waLink.title = "Chat with the seller on WhatsApp";
          waLink.target = "_blank";
          waLink.rel = "noopener noreferrer";
          waLink.href = "https://wa.me/" + wa + "?text=" + encodeURIComponent(
            'Hello, I saw "' + String(item.name || "your listing").slice(0, 80) +
            '" on MavunoBridge. Is it still available?'
          );
        }
      }

      actions.append(
        addButton,
        chatButton,
        groupButton,
        preorderButton,
        deliveryButton,
        reviewButton,
        callLink,
        ...(waLink ? [waLink] : []),
        reportLink
      );

      if (item.remote && item.ownerId && item.ownerId !== currentUserId) {
        const orderButton = document.createElement("button");
        orderButton.type = "button";
        orderButton.className = "small primary";
        orderButton.dataset.mbAction = "order";
        orderButton.dataset.listingId = item.id;
        orderButton.textContent = "Request order";
        actions.insertBefore(orderButton, addButton.nextSibling);
      }

      if (item.remote && currentUserId && item.ownerId === currentUserId) {
        const soldButton = document.createElement("button");
        soldButton.type = "button";
        soldButton.className = "small";
        soldButton.textContent = "Mark as sold";
        soldButton.addEventListener("click", () => markOwnListingSold(item));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "small";
        deleteButton.textContent = "Delete my listing";
        deleteButton.addEventListener("click", () => deleteOwnListing(item));

        actions.append(soldButton, deleteButton);
      }

      body.append(category, title, location, profileStatus, reviewSummary, price, fairBadge, fairDetail, quantity);
      if (description.textContent) body.appendChild(description);
      body.appendChild(actions);
      card.append(imageWrap, body);
      grid.appendChild(card);
    });

    const resultCount = $("#resultCount");
    if (resultCount) resultCount.textContent = t("showing", results.length);

    const active = $("#activeCategory");
    if (active) {
      active.textContent = activeCategory === "All" ? "" : t("categoryLabel", activeCategory);
    }

    const empty = $("#emptyState");
    if (empty) empty.classList.toggle("hidden", results.length > 0);
    grid.classList.toggle("hidden", results.length === 0);

    let moreButton = $("#loadMoreListingsButton");
    if (!moreButton) {
      moreButton = document.createElement("button");
      moreButton.id = "loadMoreListingsButton";
      moreButton.type = "button";
      moreButton.className = "primary-btn mb-load-more";
      moreButton.textContent = "Load more listings";
      grid.insertAdjacentElement("afterend", moreButton);
      moreButton.addEventListener("click", () => {
        visibleListingLimit += 12;
        renderListings();
      });
    }

    const remaining = Math.max(0, results.length - visibleResults.length);
    moreButton.hidden = remaining === 0;
    moreButton.textContent = remaining > 0
      ? `Load ${Math.min(12, remaining)} more listings (${remaining} remaining)`
      : "All listings shown";
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.remove("hidden");
    document.body.classList.add("modal-open");
    modal.querySelector("input:not([type=file]), select, textarea, button")?.focus();
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.classList.add("hidden");
    if (!$$(".modal:not(.hidden)").length) document.body.classList.remove("modal-open");
  }

  function openListingModal() {
    const modal = $("#listingModal");
    if (!modal) {
      console.error("MavunoBridge: #listingModal is missing from index.html");
      showToast("The listing form is missing. Check index.html and refresh.");
      return;
    }
    const user = getUser();
    const sellerName = $("#sellerName");
    if (user && sellerName && !sellerName.value.trim()) {
      sellerName.value = String(user.name).trim();
    }
    openModal("listingModal");
    window.setTimeout(() => $("#productName")?.focus(), 0);
  }

  function showToast(message) {
    const toast = $("#toast");
    if (!toast) { console.info(message); return; }
    toast.textContent = message;
    toast.classList.add("show");
    if (toastTimeout) window.clearTimeout(toastTimeout);
    toastTimeout = window.setTimeout(() => toast.classList.remove("show"), 3200);
  }

  function showListingError(message) {
    const error = $("#listingError");
    if (!error) { showToast(message); return; }
    error.textContent = message;
    error.classList.remove("hidden");
  }

  function clearListingError() {
    const error = $("#listingError");
    if (error) { error.textContent = ""; error.classList.add("hidden"); }
  }

  // Resizes the chosen photo and returns a JPEG Blob ready for Supabase Storage.
  function resizeImageToBlob(file) {
    return new Promise((resolve, reject) => {
      if (!file) { resolve(null); return; }
      if (!file.type.startsWith("image/")) { reject(new Error("Please choose an image file.")); return; }
      if (file.size > 8 * 1024 * 1024) { reject(new Error("That photo is too large. Please choose one under 8 MB.")); return; }
      const url = URL.createObjectURL(file);
      const source = new Image();
      source.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image could not be opened.")); };
      source.onload = () => {
        URL.revokeObjectURL(url);
        const ratio = Math.min(1, 1200 / Math.max(source.width, source.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(source.width * ratio));
        canvas.height = Math.max(1, Math.round(source.height * ratio));
        const context = canvas.getContext("2d");
        if (!context) { reject(new Error("Your browser could not process that photo.")); return; }
        context.drawImage(source, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(
          blob => blob ? resolve(blob) : reject(new Error("Could not prepare the photo. Try a smaller image.")),
          "image/jpeg",
          0.82
        );
      };
      source.src = url;
    });
  }

  function readAndResizeImage(file) {
    return new Promise((resolve, reject) => {
      if (!file) { resolve(""); return; }
      if (!file.type.startsWith("image/")) { reject(new Error("Please choose an image file.")); return; }
      if (file.size > 8 * 1024 * 1024) { reject(new Error("That photo is too large. Please choose one under 8 MB.")); return; }

      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Could not read the selected photo."));
      reader.onload = () => {
        const source = new Image();
        source.onerror = () => reject(new Error("That image could not be opened."));
        source.onload = () => {
          const maxDimension = 900;
          const ratio = Math.min(1, maxDimension / Math.max(source.width, source.height));
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(source.width * ratio));
          canvas.height = Math.max(1, Math.round(source.height * ratio));
          const context = canvas.getContext("2d");
          if (!context) { reject(new Error("Your browser could not process that photo.")); return; }
          context.drawImage(source, 0, 0, canvas.width, canvas.height);
          try { resolve(canvas.toDataURL("image/jpeg", 0.78)); }
          catch { reject(new Error("Could not prepare the photo. Try a smaller image.")); }
        };
        source.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleListingSubmit(event) {
    event.preventDefault();
    if (isPublishing) return;
    clearListingError();

    const form = $("#listingForm");
    const publishButton = $("#publishListingButton");
    if (!form) { showToast(t("formMissing")); return; }
    if (!form.checkValidity()) { form.reportValidity(); return; }

    const name = $("#productName")?.value.trim() || "";
    const category = normalizeCategory($("#productCategory")?.value || "");
    const county = $("#productCounty")?.value || "";
    const town = $("#productTown")?.value.trim() || "";
    const qty = $("#productQuantity")?.value.trim() || "";
    const price = Number($("#productPrice")?.value);
    const unit = $("#productPriceUnit")?.value || "kg";
    const saleRaw = $("#productSaleType")?.value || "Retail";
    const sale = ["Retail", "Bulk", "Both"].includes(saleRaw) ? saleRaw : "Retail";
    const seller = $("#sellerName")?.value.trim() || "";
    const phone = normalizePhone($("#sellerPhone")?.value);
    const condition = $("#productCondition")?.value || "";
    const description = $("#productDescription")?.value.trim() || "";
    const harvestDate = $("#productHarvestDate")?.value || "";
    const file = $("#productImage")?.files?.[0] || null;

    if (!name || !category || !county || !qty || !seller || !phone) { showListingError(t("fillAll")); return; }
    if (!CATEGORY_NAMES.includes(category)) { showListingError(t("badCategory")); return; }
    if (!COUNTIES.includes(county)) { showListingError(t("badCounty")); return; }
    if (!Number.isFinite(price) || price <= 0) { showListingError(t("badPrice")); return; }
    if (!validPhone(phone)) { showListingError(t("badPhone")); return; }

    isPublishing = true;
    if (publishButton) { publishButton.disabled = true; publishButton.textContent = t("publishing"); }

    try {
      const client = getDb();
      if (!client) throw new Error("Could not reach the database. Please refresh and try again.");

      const { data: sessionData } = await client.auth.getSession();
      const session = sessionData?.session;
      if (!session) {
        showListingError("Please sign in to post a listing. Redirecting you to the sign-in page...");
        window.setTimeout(() => { window.location.href = "login.html"; }, 1800);
        return;
      }
      const userId = session.user.id;
      currentUserId = userId;

      if (!Object.keys(categoryIdByName).length) await loadLookups();
      const categoryId = categoryIdByName[category];
      const countyId = countyIdByKey[countyKey(county)];
      if (!categoryId) throw new Error("That category isn't set up in the database yet.");
      if (!countyId) throw new Error("That county isn't set up in the database yet.");
            // 0. Stop re-used / fake photos and listings that don't fit the category.
      let imageHash = null;
      if (window.MBListingGuard) {
        if (publishButton) publishButton.textContent = "Checking your listing...";
        const guard = await window.MBListingGuard.check({ client, userId, name, category, description, file });
        if (!guard.ok) { showListingError(guard.message); return; }
        imageHash = guard.hash;
        if (publishButton) publishButton.textContent = t("publishing");
      }

      // 1. Upload the photo (if any) into this user's own folder.
      let imageUrl = null;
      const blob = await resizeImageToBlob(file);
      if (blob) {
        const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
        const upload = await client.storage.from("listing-images").upload(path, blob, {
          contentType: "image/jpeg", cacheControl: "31536000"
        });
        if (upload.error) throw new Error("Photo upload failed: " + upload.error.message);
        imageUrl = client.storage.from("listing-images").getPublicUrl(path).data.publicUrl;
      }

      // 2. Save the listing.
      const dbCondition = condition === "Fresh / good condition" ? "Fresh" : (condition || "Fresh");
      const { data: saved, error: insertError } = await client.from("listings").insert({
        user_id: userId,
        category_id: categoryId,
        county_id: countyId,
        product_name: name,
        town: town || null,
        price,
        price_unit: unit,
        quantity_available: qty,
        sale_type: sale,
        condition: dbCondition,
        description: description || null,
           image_url: imageUrl,
        ...(imageHash ? { image_hash: imageHash } : {})
      }).select("id,created_at").single();
      if (insertError) {
        if (insertError.code === "23514") {
          throw new Error("The database rejected one of the values (" + insertError.message + "). Please tell the site admin.");
        }
        throw insertError;
      }

      // 3. Remember the seller's name and phone on their profile (best effort).
      let profileUpdate = await client.from("profiles").update({ display_name: seller, phone }).eq("id", userId);
      if (profileUpdate.error) await client.from("profiles").update({ display_name: seller }).eq("id", userId);

      const newListing = {
        id: saved.id, demo: false, remote: true, ownerId: userId,
        name, category, county, town, price, unit, qty, sale, seller, phone,
        condition: dbCondition, description, image: imageUrl || "",
        createdAt: Date.parse(saved.created_at) || Date.now()
      };
      remoteListings = [newListing, ...remoteListings];
      listings = [...DEMO_LISTINGS, ...remoteListings];
      const storageWorked = true;
      const photoDropped = false;

      activeCategory = "All";
      if ($("#searchInput")) $("#searchInput").value = "";
      if ($("#categoryFilter")) $("#categoryFilter").value = "All";
      if ($("#locationFilter")) $("#locationFilter").value = "All";
      if ($("#saleFilter")) $("#saleFilter").value = "All";
      if ($("#fairPriceFilter")) $("#fairPriceFilter").value = "All";
      if ($("#sortFilter")) $("#sortFilter").value = "newest";

      renderCategories();
      renderListings();
      updateHint();
      form.reset();
      mtCheckFormPrice(); // MARKET TRENDS: clear the price feedback after publishing
      closeModal("listingModal");

      if (!storageWorked) showToast(t("publishedNoSave"));
      else if (photoDropped) showToast(t("publishedNoPhoto"));
      else showToast(t("published"));

      $("#marketplace")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch (error) {
      console.error("MavunoBridge listing publish error:", error);
      showListingError(error.message || t("publishFailed"));
    } finally {
      isPublishing = false;
      if (publishButton) { publishButton.disabled = false; publishButton.textContent = t("publish"); }
    }
  }

  function openChat(id) {
    const item = listings.find(listing => listing.id === id);
    if (!item) { showToast(t("cartNotFound")); return; }

    if (!item.remote || !item.ownerId) {
      showToast("This is a sample listing. Chat works with real sellers' listings.");
      return;
    }
    if (currentUserId && item.ownerId === currentUserId) {
      showToast("This is your own listing.");
      return;
    }

    const payload = {
      productId: item.id, sellerId: item.ownerId, productName: item.name,
      seller: item.seller, county: item.county,
      message: t("chatDraft", item.name)
    };

    if (!saveStorage(STORAGE.pendingChat, payload)) { showToast(t("chatFailed")); return; }
    window.location.href = "messages.html";
  }

  function requestProduct() {
    const search = ($("#searchInput")?.value || "").trim();
    const wanted = search || (activeCategory !== "All" ? activeCategory : "");
    try { if (wanted) sessionStorage.setItem(PREFILL_KEY, wanted); }
    catch (error) { console.warn("Could not pass the search to the request board:", error); }
    window.location.href = "buyer-requests.html";
  }

  function saveCart() {
    if (!saveStorage(STORAGE.cart, cart)) { showToast(t("cartSaveFail")); return false; }
    return true;
  }

  function addToCart(id) {
    const item = listings.find(listing => listing.id === id);
    if (!item) { showToast(t("cartNotFound")); return; }
    const existing = cart.find(entry => entry.id === id);
    if (existing) existing.quantity = Math.max(1, Number(existing.quantity || 1)) + 1;
    else cart.push({ id, quantity: 1 });
    if (saveCart()) { updateCartCount(); showToast(t("cartAdded", item.name)); }
  }

  // CART: the badge shows how many different items are in the cart.
  function updateCartCount() {
    const count = $("#cartCount");
    if (!count) return;
    count.textContent = String(cart.length);
  }

  // CART: re-read the saved cart so a tab never works from an old copy.
  function syncCartFromStorage() {
    const saved = loadStorage(STORAGE.cart, null);
    if (!Array.isArray(saved)) return;
    if (JSON.stringify(saved) === JSON.stringify(cart)) return;
    cart = saved;
    refreshCartIfOpen();
  }
  window.addEventListener("storage", event => {
    if (event.key === STORAGE.cart) syncCartFromStorage();
  });
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") syncCartFromStorage();
  });
  window.addEventListener("pageshow", syncCartFromStorage);

  // CART: redraw the cart if it is open (used after live listings finish loading).
  function refreshCartIfOpen() {
    updateCartCount();
    const modal = $("#cartModal");
    if (modal && !modal.classList.contains("hidden")) renderCart();
  }

  // CART: change how many of an item the buyer wants (1 to 9999).
  function setCartQuantity(id, value) {
    const entry = cart.find(item => item.id === id);
    if (!entry) return;
    const next = Math.round(Number(value));
    entry.quantity = Number.isFinite(next) ? Math.min(9999, Math.max(1, next)) : 1;
    saveCart();
    renderCart();
  }

  // CART: the "Send order requests" button lives in the cart's button row.
  function ensureCheckoutButton() {
    let button = $("#checkoutCartButton");
    if (button) return button;

    button = document.createElement("button");
    button.type = "button";
    button.id = "checkoutCartButton";
    button.className = "primary-btn";
    button.addEventListener("click", checkoutCart);

    const actions = $("#cartModal .modal-actions");
    if (actions) actions.insertBefore(button, actions.firstChild);
    return button;
  }

  function renderCart() {
    const container = $("#cartItems");
    if (!container) return;
    const previousScroll = container.scrollTop;
    container.innerHTML = "";

    // Only drop missing items once the live listings have been checked,
    // so a quick cart-open never wipes real items.
    if (remoteListingsLoaded) {
      cart = cart.filter(entry => listings.some(item => item.id === entry.id));
      saveStorage(STORAGE.cart, cart);
    }

    const checkoutButton = ensureCheckoutButton();
    const note = $("#cartModal .modal-demo-note");
    if (note) note.textContent = t("cartNote");

    let total = 0;
    let orderable = 0;
    let rows = 0;
    const sellers = new Set();

    cart.forEach(entry => {
      const item = listings.find(listing => listing.id === entry.id);
      if (!item) return;
      rows += 1;

      const quantity = Math.max(1, Number(entry.quantity || 1));
      const lineTotal = Number(item.price) * quantity;
      total += lineTotal;
      sellers.add(item.seller || item.id);

      const isOwn = Boolean(item.remote && currentUserId && item.ownerId === currentUserId);
      const canOrder = Boolean(item.remote && item.ownerId && !isOwn);
      if (canOrder) orderable += 1;

      const row = document.createElement("div");
      row.className = "cart-item";

      const thumb = document.createElement("div");
      thumb.className = "cart-thumb";
      if (item.image) {
        const picture = document.createElement("img");
        picture.alt = "";
        picture.loading = "lazy";
        picture.src = lightImage(item.image);
        picture.addEventListener("error", () => picture.remove(), { once: true });
        thumb.appendChild(picture);
      }

      const info = document.createElement("div");
      info.className = "cart-info";

      const title = document.createElement("h4");
      title.textContent = item.name;

      const detail = document.createElement("p");
      detail.className = "cart-meta";
      detail.textContent = `${money(item.price)} / ${item.unit || "unit"} · ${item.seller || t("sellerFallback")}`;

      const status = document.createElement("p");
      status.className = "cart-status " + (canOrder ? "cart-status-ok" : "cart-status-sample");
      status.textContent = canOrder ? t("cartReady") : (isOwn ? t("cartOwn") : t("cartSample"));

      const qtyBox = document.createElement("div");
      qtyBox.className = "cart-qty";

      const minus = document.createElement("button");
      minus.type = "button";
      minus.dataset.cartQty = "dec";
      minus.dataset.cartId = item.id;
      minus.setAttribute("aria-label", "Decrease quantity");
      minus.textContent = "−";
      minus.disabled = quantity <= 1;

      const input = document.createElement("input");
      input.type = "number";
      input.min = "1";
      input.max = "9999";
      input.step = "1";
      input.value = String(quantity);
      input.dataset.cartInput = item.id;
      input.setAttribute("aria-label", `${t("cartQty")}: ${item.name}`);

      const plus = document.createElement("button");
      plus.type = "button";
      plus.dataset.cartQty = "inc";
      plus.dataset.cartId = item.id;
      plus.setAttribute("aria-label", "Increase quantity");
      plus.textContent = "+";

      const unitLabel = document.createElement("span");
      unitLabel.className = "cart-unit";
      unitLabel.textContent = item.unit || "unit";

      qtyBox.append(minus, input, plus, unitLabel);
      info.append(title, detail, status, qtyBox);

      const side = document.createElement("div");
      side.className = "cart-side";

      const lineTotalEl = document.createElement("strong");
      lineTotalEl.className = "cart-line-total";
      lineTotalEl.textContent = money(lineTotal);

      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = t("remove");
      remove.dataset.removeCart = item.id;

      side.append(lineTotalEl, remove);
      row.append(thumb, info, side);
      container.appendChild(row);
    });

    if (!rows) {
      const empty = document.createElement("p");
      empty.textContent = t("cartEmpty");
      container.appendChild(empty);
      checkoutButton.hidden = true;
      updateCartCount();
      return;
    }

    const totalRow = document.createElement("div");
    totalRow.className = "cart-total";

    const totalText = document.createElement("div");
    const totalLabel = document.createElement("span");
    totalLabel.textContent = t("cartTotalLabel");
    const totalSummary = document.createElement("small");
    totalSummary.textContent = t("cartSummary", rows, sellers.size);
    totalText.append(totalLabel, totalSummary);

    const totalAmount = document.createElement("strong");
    totalAmount.textContent = money(total);

    totalRow.append(totalText, totalAmount);
    container.appendChild(totalRow);

    checkoutButton.hidden = false;
    checkoutButton.disabled = orderable === 0;
    checkoutButton.textContent = t("cartCheckout", orderable);

    container.scrollTop = previousScroll;
    updateCartCount();
  }

  // CART: send one order request to the seller of every real listing in the cart.
  async function checkoutCart() {
    const button = $("#checkoutCartButton");
    const client = getDb();

    if (!client) { showToast(t("cartNoDb")); return; }

    const orderable = cart.filter(entry => {
      const item = listings.find(listing => listing.id === entry.id);
      return item && item.remote && item.ownerId && item.ownerId !== currentUserId;
    });

    if (!orderable.length) { showToast(t("cartNothingToOrder")); return; }

    if (button) { button.disabled = true; button.textContent = t("cartSending"); }

    try {
      const { data: sessionData } = await client.auth.getSession();

      if (!sessionData?.session) {
        showToast(t("cartNeedSignin"));
        window.setTimeout(() => { window.location.href = "login.html"; }, 1500);
        return;
      }

      currentUserId = sessionData.session.user.id;

      let sent = 0;
      let failed = 0;

      for (const entry of orderable) {
        const item = listings.find(listing => listing.id === entry.id);
        if (!item || item.ownerId === currentUserId) continue;

        const { error } = await client.from("orders").insert({
          listing_id: item.id,
          quantity: Math.max(1, Number(entry.quantity || 1)),
          note: null
        });

        if (error) {
          console.error("MavunoBridge cart order error:", error);
          failed += 1;
        } else {
          sent += 1;
          cart = cart.filter(other => other.id !== entry.id);
        }
      }

      saveCart();

      if (sent && !failed) showToast(t("cartOrdersSent", sent));
      else if (sent) showToast(t("cartOrdersPartial", sent, failed));
      else showToast(t("cartOrderFailed"));
    } catch (error) {
      console.error("MavunoBridge cart checkout error:", error);
      showToast(error.message || t("cartOrderFailed"));
    } finally {
      if (button) { button.disabled = false; }
      renderCart();
    }
  }

  function removeFromCart(id) {
    cart = cart.filter(entry => entry.id !== id);
    saveCart();
    renderCart();
    showToast(t("cartRemoved"));
  }

  function clearCart() {
    cart = [];
    saveCart();
    renderCart();
    showToast(t("cartCleared"));
  }

  function clearFilters() {
    activeCategory = "All";
    visibleListingLimit = 12;
    if ($("#searchInput")) $("#searchInput").value = "";
    if ($("#categoryFilter")) $("#categoryFilter").value = "All";
    if ($("#locationFilter")) $("#locationFilter").value = "All";
    if ($("#saleFilter")) $("#saleFilter").value = "All";
    if ($("#fairPriceFilter")) $("#fairPriceFilter").value = "All";
    if ($("#sortFilter")) $("#sortFilter").value = "recommended";
    updateHint();
    renderCategories();
    renderListings();
  }

  /* =========================================================
     MAVUNOBRIDGE PLUS FEATURES
     Mavuno Pool, HarvestLink, FreshRoute, FarmProof, GrowCircles,
     Planting Watch and Mavuno Learn. These save entries on the
     visitor's device; they do not make live bookings, delivery
     ETAs, SMS or payments.
  ========================================================= */

  let mavunoFeatureModal = null;
  let mavunoFeatureContext = null;

  function getLocalArray(storageKey) {
    const value = loadStorage(storageKey, []);
    return Array.isArray(value) ? value : [];
  }

  function saveLocalRecord(storageKey, record) {
    const records = getLocalArray(storageKey);
    records.push({ ...record, createdAt: Date.now(), demoOnly: true });
    return saveStorage(storageKey, records);
  }

  function addMavunoFeatureStyles() {
    if ($("#mavunoFeatureStyles")) return;

    const style = document.createElement("style");
    style.id = "mavunoFeatureStyles";

    style.textContent = `
      .mb-innovation-hub { margin: 8px auto 62px; }
      .mb-innovation-header { max-width: 760px; margin: 0 0 20px; }
      .mb-innovation-header h2 { margin-bottom: 8px; color: var(--green-950, #163321); }
      .mb-innovation-grid { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 14px; }
      .mb-innovation-card { min-width: 0; padding: 19px; border: 1px solid #dfe7dc; border-radius: 16px; background: #fff; box-shadow: 0 4px 14px rgba(27,56,34,.06); }
      .mb-innovation-card h3 { margin: 9px 0 8px; font-size: 1rem; color: #1e402b; }
      .mb-innovation-card p { margin: 0 0 14px; font-size: .82rem; line-height: 1.55; }
      .mb-innovation-icon { font-size: 1.55rem; }
      .mb-innovation-card button, .mb-innovation-card a { width: 100%; min-height: 38px; }
      .seller-trust-note { margin: -3px 0 4px; color: #6d796e; font-size: .67rem; line-height: 1.4; }
      .seller-review-summary { margin: 0 0 10px; color: #536d48; font-size: .68rem; line-height: 1.4; }
      .mb-action-button { border-color: #d2e2cb !important; background: #f5faf1 !important; color: #315b36 !important; }
      .mb-action-button:hover { background: #e8f2e2 !important; }
      .mb-load-more { display: flex; margin: 20px auto 0; }
      .mb-load-more[hidden] { display:none!important; }
      .mb-feature-modal { position:fixed; inset:0; z-index:7000; display:flex; align-items:center; justify-content:center; padding:16px; background:rgba(15,31,20,.62); }
      .mb-feature-modal[hidden] { display:none!important; }
      .mb-feature-dialog { width:min(560px,100%); max-height:90vh; overflow:auto; padding:24px; border-radius:19px; background:#fff; box-shadow:0 20px 70px #0f23154d; }
      .mb-feature-dialog h2 { margin:0 44px 8px 0; color:#163321; font-size:1.45rem; }
      .mb-feature-dialog > p { font-size:.86rem; line-height:1.6; }
      .mb-feature-close { float:right; width:36px; height:36px; border:1px solid #dfe7dc; border-radius:50%; background:#f7faf5; color:#1e402b; font-size:22px; cursor:pointer; }
      .mb-feature-form { display:grid; gap:13px; margin-top:17px; }
      .mb-feature-form label { display:grid; gap:6px; color:#34483a; font-size:.83rem; font-weight:700; }
      .mb-feature-form input, .mb-feature-form select, .mb-feature-form textarea { width:100%; min-height:42px; padding:10px 12px; border:1px solid #d5dfd2; border-radius:10px; font:inherit; }
      .mb-feature-modal-actions { display:flex; justify-content:flex-end; flex-wrap:wrap; gap:9px; margin-top:18px; }
      .mb-feature-note { padding:10px 12px; border-radius:10px; background:#f4f8f1; color:#5a6c5b; font-size:.76rem; line-height:1.5; }
      @media(max-width:1000px){.mb-innovation-grid{grid-template-columns:repeat(2,minmax(0,1fr));}}
      @media(max-width:560px){.mb-innovation-grid{grid-template-columns:1fr;}.mb-feature-dialog{padding:18px;}}
    `;

    document.head.appendChild(style);
  }

  function renderMavunoInnovationHub() {
    addMavunoFeatureStyles();

    if ($("#mavunoInnovationHub")) return;

    const anchor = $(".feature-strip");
    if (!anchor) return;

    const section = document.createElement("section");
    section.id = "mavunoInnovationHub";
    section.className = "section-wrap mb-innovation-hub";

    section.innerHTML = `
      <div class="mb-innovation-header">
        <span class="eyebrow">BUILT FOR KENYAN FARMERS</span>
        <h2>MavunoBridge Plus</h2>
        <p>More than a soko: pool orders, plan harvest sales, request logistics and learn locally. These tools save your requests on this device; they do not make live bookings or payments.</p>
      </div>

      <div class="mb-innovation-grid">
        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🤝</span>
          <h3>Mavuno Pool</h3>
          <p>Record interest in buying inputs together with nearby farmers to explore bulk pricing.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="group-buy">Start a group-buy</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🌱</span>
          <h3>AgriBundle Builder</h3>
          <p>Find starter bundles and coordinate seed, planting guide and input needs from one listing.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="bundle">Explore input bundles</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🗓️</span>
          <h3>HarvestLink</h3>
          <p>Register a local pre-order interest for a crop, quantity and expected harvest date.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="preorder">Plan a pre-order</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🚚</span>
          <h3>FreshRoute</h3>
          <p>Capture a delivery-quote request with destination and quantity. No fake ETA or fee is shown.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="delivery">Request a quote</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🧾</span>
          <h3>FarmProof notes</h3>
          <p>Keep a private delivery note and rating on this device. For public seller ratings, review a completed order.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="review">Add a delivery note</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">👩🏽‍🌾</span>
          <h3>County Grower Circles</h3>
          <p>Save your county and crop interests to model local groups for crop advice, transport and buyer leads.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="circle">Join a local circle</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🌦️</span>
          <h3>Planting Watch</h3>
          <p>Save county and crop alert preferences. Live SMS or WhatsApp alerts are not connected yet.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="alerts">Set alert preferences</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">📚</span>
          <h3>Mavuno Learn</h3>
          <p>Explore bite-sized lessons on nursery preparation, safe pest checks and post-harvest handling.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="learn">Open mini lessons</button>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🧑🏽‍🌾</span>
          <h3>Ask an agronomy question</h3>
          <p>Use Smart Assist to organise a crop or livestock question before consulting a local extension officer.</p>
          <a class="outline-btn" href="smart-assist.html">Open Smart Assist</a>
        </article>

        <article class="mb-innovation-card">
          <span class="mb-innovation-icon">🧪</span>
          <h3>Soil-test match</h3>
          <p>Find soil-testing service listings and ask the provider what the test covers.</p>
          <button type="button" class="outline-btn" data-mavuno-feature="soil-test">Find soil testing</button>
        </article>
      </div>
    `;

    anchor.insertAdjacentElement("afterend", section);
  }

  function ensureMavunoFeatureModal() {
    if (mavunoFeatureModal) return mavunoFeatureModal;

    const modal = document.createElement("div");
    modal.id = "mavunoFeatureModal";
    modal.className = "mb-feature-modal";
    modal.hidden = true;

    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-labelledby", "mbFeatureTitle");

    modal.innerHTML = `
      <div class="mb-feature-dialog">
        <button type="button" class="mb-feature-close" aria-label="Close">×</button>
        <h2 id="mbFeatureTitle">MavunoBridge feature</h2>
        <p id="mbFeatureDescription"></p>
        <form class="mb-feature-form" id="mbFeatureForm"></form>
        <div class="mb-feature-modal-actions">
          <button type="button" class="outline-btn" id="mbFeatureCancel">Cancel</button>
          <button type="submit" form="mbFeatureForm" class="primary-btn" id="mbFeatureSubmit">Save</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector(".mb-feature-close").addEventListener(
      "click",
      closeMavunoFeatureModal
    );

    modal.querySelector("#mbFeatureCancel").addEventListener(
      "click",
      closeMavunoFeatureModal
    );

    modal.addEventListener("click", event => {
      if (event.target === modal) closeMavunoFeatureModal();
    });

    modal.querySelector("#mbFeatureForm").addEventListener(
      "submit",
      submitMavunoFeature
    );

    document.addEventListener("keydown", event => {
      if (event.key === "Escape" && !modal.hidden) {
        closeMavunoFeatureModal();
      }
    });

    mavunoFeatureModal = modal;
    return modal;
  }

  function addFeatureCountySelect(form, value = "") {
    const label = document.createElement("label");
    label.textContent = "County *";

    const select = document.createElement("select");
    select.name = "county";
    select.required = true;
    select.add(new Option("Choose a county", ""));

    COUNTIES.forEach(county => select.add(new Option(county, county)));

    if (COUNTIES.includes(value)) select.value = value;

    label.appendChild(select);
    form.appendChild(label);
  }

  function addFeatureField(
    form,
    labelText,
    name,
    placeholder,
    type = "text",
    required = true
  ) {
    const label = document.createElement("label");
    label.appendChild(
      document.createTextNode(labelText + (required ? " *" : ""))
    );

    let field;

    if (type === "textarea") {
      field = document.createElement("textarea");
      field.rows = 3;
    } else {
      field = document.createElement("input");
      field.type = type;
    }

    field.name = name;
    field.placeholder = placeholder || "";
    field.required = required;

    if (type === "number") field.min = "1";
    if (type === "date") field.min = new Date().toISOString().slice(0, 10);

    label.appendChild(field);
    form.appendChild(label);
  }

  function openMavunoFeature(type, item = null) {
    if (type === "bundle") {
      const search = $("#searchInput");
      if (search) search.value = "starter bundle";

      activeCategory = "Agricultural Inputs";
      visibleListingLimit = 12;

      const filter = $("#categoryFilter");
      if (filter) filter.value = "Agricultural Inputs";

      updateHint();
      renderCategories();
      renderListings();

      $("#marketplace")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });

      showToast(
        "Showing input bundles. Confirm the actual contents with the supplier."
      );
      return;
    }

    if (type === "soil-test") {
      const search = $("#searchInput");
      if (search) search.value = "soil";

      activeCategory = "Farmer Services";
      visibleListingLimit = 12;

      const filter = $("#categoryFilter");
      if (filter) filter.value = "Farmer Services";

      updateHint();
      renderCategories();
      renderListings();

      $("#marketplace")?.scrollIntoView({
        behavior: "smooth",
        block: "start"
      });
      return;
    }

    const modal = ensureMavunoFeatureModal();
    const title = modal.querySelector("#mbFeatureTitle");
    const description = modal.querySelector("#mbFeatureDescription");
    const form = modal.querySelector("#mbFeatureForm");
    const submit = modal.querySelector("#mbFeatureSubmit");

    submit.hidden = false;
    modal.querySelector("#mbFeatureCancel").textContent = "Cancel";
    form.innerHTML = "";

    mavunoFeatureContext = { type, item };

    const name = item ? item.name : "";
    const demoNote = document.createElement("p");
    demoNote.className = "mb-feature-note";

    if (type === "group-buy") {
      title.textContent = item
        ? `Mavuno Pool: ${name}`
        : "Mavuno Pool · Group buying";

      description.textContent =
        "Register interest in pooling an order with other farmers or buyers. This does not place an order or guarantee a bulk discount.";

      if (item) {
        const product = document.createElement("input");
        product.type = "hidden";
        product.name = "productName";
        product.value = item.name;
        form.appendChild(product);
      } else {
        addFeatureField(
          form,
          "Product or input needed",
          "productName",
          "e.g. certified maize seed"
        );
      }

      addFeatureField(
        form,
        "Approximate quantity needed",
        "quantity",
        "e.g. 5 bags or 200 kg"
      );

      addFeatureField(
        form,
        "Preferred county or delivery area",
        "area",
        item?.county || "e.g. Nakuru",
        "text",
        true
      );

      addFeatureField(form, "Target date (optional)", "targetDate", "", "date", false);

      demoNote.textContent =
        "Saved on this device only. No buyer group, price negotiation or payment is created.";

      form.appendChild(demoNote);
      submit.textContent = "Save group-buy interest";

    } else if (type === "preorder") {
      title.textContent = item
        ? `HarvestLink: ${name}`
        : "HarvestLink · Pre-order interest";

      description.textContent =
        "Record the quantity and expected date so the buyer and seller know what needs to be discussed.";

      if (item) {
        const product = document.createElement("input");
        product.type = "hidden";
        product.name = "productName";
        product.value = item.name;
        form.appendChild(product);
      } else {
        addFeatureField(
          form,
          "Crop or product",
          "productName",
          "e.g. tomatoes, avocados"
        );
      }

      addFeatureField(form, "Quantity wanted", "quantity", "e.g. 30 crates");
      addFeatureField(
        form,
        "Expected harvest / delivery date",
        "targetDate",
        "",
        "date",
        false
      );
      addFeatureField(form, "County", "county", item?.county || "e.g. Meru");

      demoNote.textContent =
        "This is a pre-order interest saved on this device, not a contract, stock reservation or confirmed price.";

      form.appendChild(demoNote);
      submit.textContent = "Save pre-order interest";

    } else if (type === "delivery") {
      title.textContent = item
        ? `FreshRoute: ${name}`
        : "FreshRoute · Delivery quote";

      description.textContent =
        "Capture the delivery details needed for a quote. MavunoBridge will not invent a driver, fee or arrival time.";

      if (item) {
        const product = document.createElement("input");
        product.type = "hidden";
        product.name = "productName";
        product.value = item.name;
        form.appendChild(product);
      } else {
        addFeatureField(
          form,
          "Items to transport",
          "productName",
          "e.g. 10 sacks of maize"
        );
      }

      addFeatureField(
        form,
        "Quantity / load size",
        "quantity",
        "e.g. 10 sacks or 100 kg"
      );

      addFeatureField(
        form,
        "Destination / town",
        "destination",
        "e.g. Nakuru Town"
      );

      addFeatureField(
        form,
        "Pickup county",
        "county",
        item?.county || "Choose a county"
      );

      demoNote.textContent =
        "Saved on this device only. No transport provider is contacted yet.";

      form.appendChild(demoNote);
      submit.textContent = "Save quote request";

    } else if (type === "review") {
      title.textContent = item
        ? `FarmProof note: ${name}`
        : "FarmProof · Delivery note";

      description.textContent =
        "Keep a private delivery note and rating on this device. To leave a public rating for a seller, review a completed order on the Orders page.";

      if (item) {
        const product = document.createElement("input");
        product.type = "hidden";
        product.name = "productName";
        product.value = item.name;
        form.appendChild(product);
      } else {
        addFeatureField(
          form,
          "Product or service",
          "productName",
          "e.g. beans or ploughing"
        );
      }

      const proofLabel = document.createElement("label");
      const proof = document.createElement("input");
      proof.type = "checkbox";
      proof.name = "received";
      proof.required = true;

      proofLabel.append(
        proof,
        document.createTextNode(
          " I confirm I received this delivery. *"
        )
      );

      form.appendChild(proofLabel);

      const ratingLabel = document.createElement("label");
      ratingLabel.appendChild(document.createTextNode("Rating *"));

      const rating = document.createElement("select");
      rating.name = "rating";
      rating.required = true;
      rating.add(new Option("Choose a rating", ""));

      [5, 4, 3, 2, 1].forEach(n =>
        rating.add(new Option(`${n} / 5 stars`, String(n)))
      );

      ratingLabel.appendChild(rating);
      form.appendChild(ratingLabel);

      addFeatureField(
        form,
        "Note (optional)",
        "note",
        "What went well or needs improvement?",
        "textarea",
        false
      );

      demoNote.textContent =
        "Notes stay in this browser only. They are not public seller ratings.";

      form.appendChild(demoNote);
      submit.textContent = "Save note";

    } else if (type === "circle") {
      title.textContent = "County Grower Circles";

      description.textContent =
        "Choose a county and crop interest to model a local farmer group.";

      addFeatureCountySelect(form);

      addFeatureField(
        form,
        "Crop or shared interest",
        "crop",
        "e.g. dairy, maize, tomatoes"
      );

      addFeatureField(
        form,
        "Group goal (optional)",
        "goal",
        "e.g. share transport or learn together",
        "text",
        false
      );

      demoNote.textContent =
        "This records your interest on this device only. It does not create a public group or share your details with others.";

      form.appendChild(demoNote);
      submit.textContent = "Save circle preference";

    } else if (type === "alerts") {
      title.textContent = "Planting Watch";

      description.textContent =
        "Save the crop and county you would like alerts for. Weather and pest alerts are not connected yet.";

      addFeatureCountySelect(form);
      addFeatureField(form, "Crop of interest", "crop", "e.g. maize or beans");

      const channelLabel = document.createElement("label");
      channelLabel.textContent = "Preferred future alert channel";

      const channel = document.createElement("select");
      channel.name = "channel";

      [["in-app", "In-app"], ["sms", "SMS"], ["whatsapp", "WhatsApp"]]
        .forEach(([v, l]) => channel.add(new Option(l, v)));

      channelLabel.appendChild(channel);
      form.appendChild(channelLabel);

      demoNote.textContent =
        "Preference only. No SMS, WhatsApp, weather service or notification will be sent yet.";

      form.appendChild(demoNote);
      submit.textContent = "Save alert preference";

    } else if (type === "learn") {
      title.textContent = "Mavuno Learn · Mini lessons";

      description.textContent =
        "Choose a short practical lesson. These are starter notes, not a substitute for local professional advice.";

      const courseLabel = document.createElement("label");
      courseLabel.textContent = "Choose a mini lesson *";

      const course = document.createElement("select");
      course.name = "course";
      course.required = true;
      course.add(new Option("Choose a lesson", ""));

      [
        ["nursery", "Seedling nursery basics"],
        ["pest", "Observe pests before acting"],
        ["postharvest", "Post-harvest handling"],
        ["records", "Simple farm cost records"]
      ].forEach(([v, l]) => course.add(new Option(l, v)));

      courseLabel.appendChild(course);
      form.appendChild(courseLabel);

      demoNote.textContent =
        "Lessons are short text notes. No accredited certification is awarded.";

      form.appendChild(demoNote);
      submit.textContent = "Open lesson";
    }

    modal.hidden = false;
    modal.querySelector(".mb-feature-dialog").scrollTop = 0;
    modal.querySelector("input:not([type=hidden]), select, textarea, button")?.focus();
  }

  function closeMavunoFeatureModal() {
    if (mavunoFeatureModal) mavunoFeatureModal.hidden = true;
    mavunoFeatureContext = null;
  }

  function readFeatureForm() {
    const form = $("#mbFeatureForm");
    const data = {};

    if (!form) return data;

    new FormData(form).forEach((value, key) => {
      if (key !== "received") data[key] = String(value).trim();
    });

    data.received = Boolean(form.elements.received?.checked);
    return data;
  }

  function submitMavunoFeature(event) {
    event.preventDefault();
    if (!mavunoFeatureContext) return;

    const { type, item } = mavunoFeatureContext;
    const form = event.currentTarget;

    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    const data = readFeatureForm();

    const listing = item
      ? {
          productId: item.id,
          productName: item.name,
          seller: item.seller || "",
          listingCounty: item.county || ""
        }
      : {};

    let key = "";
    let success = "Saved on this device.";

    if (type === "group-buy") {
      key = STORAGE.groupBuys;
      success =
        "Mavuno Pool interest saved on this device. No group order or discount has been confirmed.";

    } else if (type === "preorder") {
      key = STORAGE.preOrders;
      success =
        "HarvestLink pre-order interest saved. Confirm availability and terms directly with the seller before agreeing.";

    } else if (type === "delivery") {
      key = STORAGE.deliveryRequests;
      success =
        "FreshRoute quote request saved on this device. No driver, fee or ETA has been booked.";

    } else if (type === "review") {
      if (!data.received) {
        showToast("Tick the delivery checkbox before saving your note.");
        return;
      }

      key = STORAGE.demoReviews;
      success = "Delivery note saved on this device. It is not a public seller rating.";

    } else if (type === "circle") {
      key = STORAGE.countyCircles;
      success =
        "County Grower Circle preference saved on this device; no public group was created.";

    } else if (type === "alerts") {
      key = STORAGE.plantingAlerts;
      success =
        "Planting Watch preference saved. Live alerts are not connected yet.";

    } else if (type === "learn") {
      key = STORAGE.learningProgress;

      const lessons = {
        nursery: {
          title: "Seedling nursery basics",
          text: "Use clean trays or a prepared, well-drained nursery bed. Label each variety, water gently, and check for damping-off or uneven growth daily. Transplant only when seedlings are suitable for the crop and local conditions. Ask a local extension officer about variety-specific timing."
        },
        pest: {
          title: "Observe pests before acting",
          text: "Inspect several plants and both leaf surfaces. Note the crop, location, affected plant parts and how quickly symptoms are spreading. Take a clear photo if safe. Do not mix pesticides; identify the problem and follow the product label and local extension advice before treatment."
        },
        postharvest: {
          title: "Post-harvest handling",
          text: "Harvest at the suitable stage, keep produce shaded, use clean containers, separate damaged items, and avoid crushing. Keep food products away from chemicals and fuel. Confirm buyer requirements for grade, packaging and delivery before harvest when possible."
        },
        records: {
          title: "Simple farm cost records",
          text: "Record date, input, quantity, cost, labour, harvest quantity, sold quantity and selling price. Keep receipts where available. Comparing total costs with sales over a full crop cycle helps you understand margin; one good sale alone does not show the whole profit picture."
        }
      };

      const lesson = lessons[data.course];

      if (!lesson) {
        showToast("Choose a lesson first.");
        return;
      }

      saveLocalRecord(key, {
        course: data.course,
        title: lesson.title
      });

      const title = $("#mbFeatureTitle");
      const description = $("#mbFeatureDescription");
      const formEl = $("#mbFeatureForm");

      title.textContent = lesson.title;
      description.textContent = lesson.text;
      formEl.innerHTML = "";

      const note = document.createElement("p");
      note.className = "mb-feature-note";
      note.textContent =
        "Lesson marked as opened in this browser. No certificate is issued.";

      formEl.appendChild(note);

      $("#mbFeatureSubmit").hidden = true;
      $("#mbFeatureCancel").textContent = "Close lesson";
      return;

    } else {
      return;
    }

    const saved = saveLocalRecord(key, { ...listing, ...data });

    closeMavunoFeatureModal();

    showToast(
      saved
        ? success
        : "Could not save this in your browser's storage."
    );
  }

  function bindMavunoHubEvents() {
    safely("render market trends panel", renderMarketTrendsPanel);
    safely("price check on listing form", bindPriceCheck);
    $("#mavunoInnovationHub")?.addEventListener("click", event => {
      const button = event.target.closest("[data-mavuno-feature]");
      if (button) openMavunoFeature(button.dataset.mavunoFeature, null);
    });

    $("#listingGrid")?.addEventListener("click", event => {
      const button = event.target.closest("[data-mb-action]");
      if (!button) return;

      const item = listings.find(entry => entry.id === button.dataset.listingId);

      if (!item) {
        showToast("Listing not found. Refresh and try again.");
        return;
      }

      openMavunoFeature(button.dataset.mbAction, item);
    });
  }

  const TRANSLATIONS = [
    [".main-nav a[href=\"#marketplace\"]", "Marketplace", "Soko"],
    [".main-nav a[href=\"smart-assist.html\"]", "Smart Assist", "Msaidizi Mahiri"],
    [".main-nav a[href=\"sacco.html\"]", "SACCO Hub", "Kituo cha SACCO"],
    [".main-nav a[href=\"buyer-requests.html\"]", "Buyer Requests", "Maombi ya Wanunuzi"],
    [".main-nav a[href=\"messages.html\"]", "Messages", "Ujumbe"],
    ["#authLink", "Sign in", "Ingia"],
    ["#signOutButton", "Sign out", "Toka"],
    [".hero .eyebrow", "KENYA'S FARM-TO-MARKET PLATFORM", "JUKWAA LA KENYA LA SHAMBANI HADI SOKONI"],
    [".hero h1", "Good harvests deserve <span>better markets.</span>", "Mavuno mazuri yanastahili <span>masoko bora.</span>", "html"],
    [".hero-description", "Connect directly with farmers, compare produce, discover opportunities and grow your business. Everything in one place.", "Wasiliana moja kwa moja na wakulima, linganisha mazao, gundua fursa na ukuze biashara yako. Yote mahali pamoja."],
    ["#heroSellButton", "+ Sell your produce", "+ Uza mazao yako"],
    [".category-section h2", "Explore categories", "Tazama aina za bidhaa"],
    [".marketplace h2", "Marketplace", "Soko"],
    ["#sellButton", "+ Create listing", "+ Tengeneza tangazo"],
    ["#searchInput", "Search maize, beans, avocados...", "Tafuta mahindi, maharagwe, parachichi...", "placeholder"],
    ["#showAllButton", "View all products →", "Tazama bidhaa zote →"],
    ["#clearFiltersButton", "Clear filters", "Futa vichujio"],
    ["#emptyState h3", "No listings found", "Hakuna matangazo yaliyopatikana"],
    ["#emptyState p", "Try another search or filter, or create a new listing.", "Jaribu utafutaji au kichujio kingine, au tengeneza tangazo jipya."],
    ["#emptySellButton", "Create a listing", "Tengeneza tangazo"],
    ["#emptyRequestButton", "Post a buyer request", "Weka ombi la mnunuzi"],
    ["#listingModalTitle", "Create a listing", "Tengeneza tangazo"],
    ["#listingModal .modal-card > p", "Fill in your details. Fields marked * are required.", "Jaza maelezo yako. Sehemu zenye * ni lazima."],
    ["#cartTitle", "Shopping cart", "Kikapu cha ununuzi"],
    ["#clearCartButton", "Clear cart", "Futa kikapu"]
  ];

  const originalTexts = new Map();
  let originalsCaptured = false;

  function findTarget(selector) {
    if (selector.charAt(0) === "^") {
      const field = $(selector.slice(1));
      return field ? field.closest("label") : null;
    }
    return $(selector);
  }

  function readText(element, mode) {
    if (mode === "placeholder") return element.placeholder;
    if (mode === "html") return element.innerHTML;
    if (element.children.length === 0) return element.textContent;
    const node = [...element.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim());
    return node ? node.nodeValue : "";
  }

  function writeText(element, mode, value) {
    if (mode === "placeholder") element.placeholder = value;
    else if (mode === "html") element.innerHTML = value;
    else if (element.children.length === 0) element.textContent = value;
    else {
      const node = [...element.childNodes].find(n => n.nodeType === 3 && n.nodeValue.trim());
      if (node) node.nodeValue = value;
    }
  }

  function captureOriginals() {
    if (originalsCaptured) return;
    originalsCaptured = true;
    TRANSLATIONS.forEach(([selector, , , mode]) => {
      const element = findTarget(selector);
      if (element && !originalTexts.has(element)) originalTexts.set(element, readText(element, mode));
    });
  }

  function applyLanguage(language) {
    currentLang = ["mix", "en", "sw"].includes(language) ? language : "mix";
    document.documentElement.lang = currentLang === "sw" ? "sw" : "en";
    captureOriginals();

    TRANSLATIONS.forEach(([selector, english, swahili, mode]) => {
      const element = findTarget(selector);
      if (!element) return;
      const original = originalTexts.get(element);
      const value = currentLang === "mix" ? original : currentLang === "sw" ? swahili : english;
      if (value !== undefined && value !== null) writeText(element, mode, value);
    });

    updateHint();
    renderListings();
    renderUser();

    const cartModal = $("#cartModal");
    if (cartModal && !cartModal.classList.contains("hidden")) renderCart();

    const year = $("#currentYear");
    if (year) year.textContent = String(new Date().getFullYear());
  }

  function restoreLanguage() {
    const saved = loadStorage(STORAGE.language, "mix");
    const select = $("#languageSelect");

    if (select) {
      select.value = ["mix", "en", "sw"].includes(saved) ? saved : "mix";
      applyLanguage(select.value);
    } else {
      applyLanguage(saved);
    }
  }

  function bindEvents() {
    $("#sellButton")?.addEventListener("click", openListingModal);
    $("#heroSellButton")?.addEventListener("click", openListingModal);
    $("#emptySellButton")?.addEventListener("click", openListingModal);
    $("#emptyRequestButton")?.addEventListener("click", requestProduct);
    $("#signOutButton")?.addEventListener("click", signOut);
    $("#listingForm")?.addEventListener("submit", handleListingSubmit);

    $("#showAllButton")?.addEventListener("click", () => {
      clearFilters();
      $("#marketplace")?.scrollIntoView({ behavior: "smooth" });
    });

    $("#categoryGrid")?.addEventListener("click", event => {
      const button = event.target.closest("[data-category]");
      if (button) selectCategory(button.dataset.category);
    });

    $("#categoryFilter")?.addEventListener(
      "change",
      event => selectCategory(event.target.value || "All")
    );

    ["searchInput", "locationFilter", "saleFilter", "fairPriceFilter", "sortFilter"].forEach(id => {
      document.getElementById(id)?.addEventListener(
        id === "searchInput" ? "input" : "change",
        () => {
          visibleListingLimit = 12;
          renderListings();
        }
      );
    });

    $("#clearFiltersButton")?.addEventListener("click", clearFilters);

    $("#listingGrid")?.addEventListener("click", event => {
      const addButton = event.target.closest("[data-add-cart]");

      if (addButton) {
        addToCart(addButton.dataset.addCart);
        return;
      }

      const chatButton = event.target.closest("[data-chat]");

      if (chatButton) {
        openChat(chatButton.dataset.chat);
      }
    });

    $("#cartButton")?.addEventListener("click", () => {
      renderCart();
      openModal("cartModal");
    });

    $("#cartItems")?.addEventListener("click", event => {
      const qtyButton = event.target.closest("[data-cart-qty]");
      if (qtyButton) {
        const entry = cart.find(item => item.id === qtyButton.dataset.cartId);
        const current = entry ? Math.max(1, Number(entry.quantity || 1)) : 1;
        setCartQuantity(qtyButton.dataset.cartId, qtyButton.dataset.cartQty === "inc" ? current + 1 : current - 1);
        return;
      }
      const button = event.target.closest("[data-remove-cart]");
      if (button) removeFromCart(button.dataset.removeCart);
    });

    $("#cartItems")?.addEventListener("change", event => {
      const field = event.target.closest("[data-cart-input]");
      if (field) setCartQuantity(field.dataset.cartInput, field.value);
    });

    $("#clearCartButton")?.addEventListener("click", clearCart);

    $$("[data-close]").forEach(button => {
      button.addEventListener("click", () => closeModal(button.dataset.close));
    });

    $$(".modal").forEach(modal => {
      modal.addEventListener("click", event => {
        if (event.target === modal) closeModal(modal.id);
      });
    });

    document.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        $$(".modal:not(.hidden)").forEach(modal => closeModal(modal.id));
      }
    });

    $("#menuButton")?.addEventListener("click", () => {
      const nav = $("#mainNav");
      const button = $("#menuButton");

      if (!nav || !button) return;

      const isOpen = nav.classList.toggle("open");

      button.setAttribute("aria-expanded", String(isOpen));
      button.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
    });

    $("#mainNav")?.addEventListener("click", event => {
      if (event.target.closest("a")) {
        $("#mainNav")?.classList.remove("open");
        $("#menuButton")?.setAttribute("aria-expanded", "false");
      }
    });

    $("#languageSelect")?.addEventListener("change", event => {
      saveStorage(STORAGE.language, event.target.value);
      applyLanguage(event.target.value);
      showToast(t("langChanged"));
    });
  }

  function safely(label, step) {
    try {
      step();
    } catch (error) {
      console.error(`MavunoBridge: "${label}" failed`, error);
    }
  }

  function init() {
    if (!$("#listingGrid")) {
      console.info(
        "MavunoBridge: marketplace grid is not on this page; no marketplace startup needed."
      );
      return;
    }

    safely("load data", loadData);
    safely("fill dropdowns", populateSelects);
    safely("connect buttons", bindEvents);
    safely("draw categories", renderCategories);
    safely("draw listings", renderListings);
    safely("render MavunoBridge Plus features", renderMavunoInnovationHub);
    safely("bind MavunoBridge Plus features", bindMavunoHubEvents);
    safely("show signed-in user", renderUser);
    safely("cart count", updateCartCount);
    safely("restore language", restoreLanguage);
    refreshRemoteListings();
    loadMarketTrends();
    startMarketLive();

    const year = $("#currentYear");
    if (year) year.textContent = String(new Date().getFullYear());

    console.info(
      `MavunoBridge ready: ${listings.length} listings loaded.`
    );
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
