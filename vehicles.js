"use strict";
/* MavunoBridge vehicle pictures: simple original side-view drawings, one per vehicle type.
   window.MBVehicles.svg(type)  -> SVG markup string
   window.MBVehicles.dataUri(type) -> data: URL for <img> and map markers
   window.MBVehicles.TYPES -> [{id, en, sw, hint}] */
(() => {
  const G = "#2f6b3a", D = "#183522", L = "#cfe5c4", W = "#2b2b2b", Y = "#e8b730";
  const wheel = (x, y = 56, r = 9) =>
    `<circle cx="${x}" cy="${y}" r="${r}" fill="${W}"/><circle cx="${x}" cy="${y}" r="${r * 0.45}" fill="#bdbdbd"/>`;
  const PARTS = {
    motorbike:
      `<path d="M30 54 L52 34 L72 34 L90 54" fill="none" stroke="${D}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M52 34 L48 24 L58 22" fill="none" stroke="${D}" stroke-width="4" stroke-linecap="round"/>` +
      `<rect x="34" y="26" width="22" height="8" rx="3" fill="${G}"/><rect x="2" y="8" width="26" height="22" rx="3" fill="${Y}"/>` +
      `<rect x="62" y="30" width="22" height="6" rx="3" fill="${D}"/>` + wheel(28, 56, 11) + wheel(92, 56, 11),
    tuktuk:
      `<path d="M14 50 L14 28 Q14 14 34 14 L78 14 Q86 14 88 24 L96 40 L96 50 Z" fill="${G}"/>` +
      `<path d="M22 28 Q24 20 34 20 L60 20 L60 36 L22 36 Z" fill="${L}"/><rect x="64" y="20" width="16" height="16" fill="${L}"/>` +
      `<rect x="10" y="8" width="72" height="7" rx="3" fill="${D}"/>` + wheel(28, 56, 9) + wheel(82, 56, 9),
    pickup:
      `<path d="M62 46 L62 26 Q62 18 70 18 L84 18 L98 34 L110 38 L110 50 L62 50 Z" fill="${G}"/>` +
      `<path d="M70 24 L82 24 L92 34 L70 34 Z" fill="${L}"/>` +
      `<path d="M8 28 L60 28 L60 50 L8 50 Z" fill="${D}"/><path d="M12 32 L56 32" stroke="${L}" stroke-width="2" opacity=".5"/>` +
      wheel(28) + wheel(88),
    van:
      `<path d="M6 12 Q6 8 10 8 L74 8 L74 50 L6 50 Z" fill="#fff" stroke="${D}" stroke-width="2"/>` +
      `<path d="M74 16 L92 16 L106 34 L112 38 L112 50 L74 50 Z" fill="${G}"/>` +
      `<path d="M80 22 L90 22 L100 34 L80 34 Z" fill="${L}"/><rect x="14" y="20" width="44" height="8" rx="2" fill="${G}"/>` +
      wheel(28) + wheel(92),
    small_truck:
      `<path d="M4 8 L72 8 L72 50 L4 50 Z" fill="${D}"/><rect x="8" y="12" width="60" height="4" fill="${L}" opacity=".5"/>` +
      `<path d="M76 20 L96 20 L108 36 L112 40 L112 50 L76 50 Z" fill="${G}"/><path d="M82 26 L94 26 L102 36 L82 36 Z" fill="${L}"/>` +
      wheel(24) + wheel(54) + wheel(96),
    lorry:
      `<path d="M2 6 L82 6 L82 48 L2 48 Z" fill="${D}"/><rect x="6" y="10" width="72" height="4" fill="${L}" opacity=".5"/>` +
      `<path d="M86 18 L102 18 L112 34 L116 38 L116 48 L86 48 Z" fill="${G}"/><path d="M91 24 L100 24 L107 34 L91 34 Z" fill="${L}"/>` +
      wheel(18, 56, 8) + wheel(36, 56, 8) + wheel(60, 56, 8) + wheel(104, 56, 8)
  };
  const TYPES = [
    { id: "motorbike",   en: "Motorbike",   sw: "Pikipiki",       hint: "up to 50 kg" },
    { id: "tuktuk",      en: "Tuk-tuk",     sw: "Tuk-tuk",        hint: "up to 300 kg" },
    { id: "pickup",      en: "Pickup",      sw: "Pickup",         hint: "up to 1 ton" },
    { id: "van",         en: "Van",         sw: "Gari la mizigo", hint: "up to 1.5 tons" },
    { id: "small_truck", en: "Small truck", sw: "Lori ndogo",     hint: "3 to 5 tons" },
    { id: "lorry",       en: "Lorry",       sw: "Lori kubwa",     hint: "7 tons and above" }
  ];
  function svg(type) {
    const p = PARTS[type] || PARTS.pickup;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 70" role="img" aria-label="${type}">${p}</svg>`;
  }
  const cache = {};
  function dataUri(type) {
    return cache[type] || (cache[type] = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg(type)));
  }
  window.MBVehicles = { svg, dataUri, TYPES };
})();
