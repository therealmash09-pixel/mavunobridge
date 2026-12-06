(function () {
  "use strict";

  const FUNCTION_NAME = "check-listing";
  const MAX_HAMMING = 5;
  const MAX_COMPARE_ROWS = 3000;

  function loadImage(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image could not be opened.")); };
      img.src = url;
    });
  }

  function dHash(img) {
    const w = 9, h = 8;
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const px = ctx.getImageData(0, 0, w, h).data;
    const gray = [];
    for (let i = 0; i < px.length; i += 4) {
      gray.push(px[i] * 0.299 + px[i + 1] * 0.587 + px[i + 2] * 0.114);
    }
    let bits = "";
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w - 1; x++) {
        bits += gray[y * w + x] > gray[y * w + x + 1] ? "1" : "0";
      }
    }
    let hex = "";
    for (let i = 0; i < 64; i += 4) hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    return hex;
  }

  function hamming(a, b) {
    if (!a || !b || a.length !== b.length) return 64;
    let diff = 0;
    for (let i = 0; i < a.length; i++) {
      let x = parseInt(a[i], 16) ^ parseInt(b[i], 16);
      while (x) { diff += x & 1; x >>= 1; }
    }
    return diff;
  }

  function smallBase64(img, max = 640) {
    const ratio = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * ratio));
    canvas.height = Math.max(1, Math.round(img.height * ratio));
    canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.7).split(",")[1] || "";
  }

  async function findDuplicate(client, userId, hash) {
    const { data, error } = await client
      .from("listings")
      .select("id,user_id,image_hash")
      .not("image_hash", "is", null)
      .neq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(MAX_COMPARE_ROWS);

    if (error) {
      console.warn("MavunoBridge guard: duplicate check skipped:", error.message);
      return { hashColumnExists: false, duplicate: false };
    }
    const duplicate = (data || []).some(row => hamming(hash, row.image_hash) <= MAX_HAMMING);
    return { hashColumnExists: true, duplicate };
  }

  async function askAi(client, payload) {
    try {
      const { data, error } = await client.functions.invoke(FUNCTION_NAME, { body: payload });
      if (error || !data || typeof data !== "object" || data.error) return null;
      return data;
    } catch (e) {
      console.warn("MavunoBridge guard: AI check unavailable:", e);
      return null;
    }
  }

  function judge(ai, name, category, hasPhoto) {
    if (!ai) return null;

    const conf = Number(ai.confidence);
    const sure = Number.isFinite(conf) ? conf : 0;

    if (ai.category_match === "no" && sure >= 0.7) {
      return `"${name}" does not look like it belongs in the "${category}" category. ` +
             `Please choose the correct category, and only list farm produce, livestock, inputs, tools or farm services.`;
    }
    if (!hasPhoto) return null;

    if ((ai.photo === "screenshot" || ai.photo === "watermark") && sure >= 0.7) {
      return "This picture looks like a screenshot or has a website watermark on it. " +
             "Please upload a clear photo that you took yourself of the actual item.";
    }
    if ((ai.photo_matches_product === "no" || ai.photo === "unrelated") && sure >= 0.7) {
      return `The photo does not seem to show "${name}". ` +
             "Please upload a real photo of the item you are selling.";
    }
    if (ai.photo === "stock" && sure >= 0.85) {
      return "This looks like a professional or internet photo, not a photo of your own item. " +
             "Buyers trust real photos. Please take a photo of the actual item you are selling.";
    }
    return null;
  }

  async function check({ client, userId, name, category, description, file }) {
    let hash = null;
    let img = null;

    try {
      if (file) {
        img = await loadImage(file);
        hash = dHash(img);
      }
    } catch (e) {
      return { ok: false, message: e.message || "That photo could not be read." };
    }

    let hashColumnExists = false;
    if (hash) {
      const dup = await findDuplicate(client, userId, hash);
      hashColumnExists = dup.hashColumnExists;
      if (dup.duplicate) {
        return {
          ok: false,
          message: "This photo is already used by another seller on MavunoBridge. " +
                   "Please take your own photo of the item you are selling."
        };
      }
    }

    const ai = await askAi(client, {
      name: String(name || "").slice(0, 120),
      category: String(category || "").slice(0, 80),
      description: String(description || "").slice(0, 400),
      image: img ? smallBase64(img) : null
    });

    const problem = judge(ai, name, category, !!file);
    if (problem) return { ok: false, message: problem };

    return { ok: true, hash: hashColumnExists ? hash : null };
  }

  window.MBListingGuard = { check, _dHash: dHash, _hamming: hamming, _judge: judge };
})();
