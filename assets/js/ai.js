(function () {
  "use strict";

  function parseSearchIntent(query) {
    const q = String(query || "").toLowerCase().trim();
    const { CRAFTS, REGIONS } = window.TapyData;
    const chips = [];
    const menswear = /\b(?:men(?:['’]?s)?(?:\s*wear)?|male|gents|him)\b/.test(q);
    const garment = /\b(?:nehru|waistcoat|jackets?)\b/.test(q) ? "jacket"
      : /\bshirts?\b/.test(q) ? "shirt"
      : /\bshort kurtas?\b/.test(q) ? "short kurta"
      : /\blong kurtas?\b/.test(q) ? "long kurta"
      : /\bkurtas?\b/.test(q) ? "kurta" : "";
    if (menswear) chips.push({key:"collection", label:"Menswear"});
    let craftSlug = "";
    const craftKeywords = {
      "handloom-textiles": ["kurta", "kurtas", "saree", "sarees", "dupatta", "clothing", "clothes", "apparel", "outfit", "wear", "handloom", "textile", "fabric", "embroidered", "embroidery", "cotton", "stole", "runner", "cushion", "indigo", "weave", "ilkal", "chanderi", "kala cotton"],
      "tableware-ceramics": ["plate", "plates", "dinner", "dinnerware", "tableware", "bowl", "bowls", "serving", "dining", "ceramic", "glazed", "hand-painted"],
      "jewellery": ["jewellery", "jewelry", "earring", "earrings", "jhumka", "jhumkas", "necklace", "cuff", "bracelet", "silver", "gold", "tarakasi", "filigree"],
      "woodcraft-inlay": ["wood", "wooden", "rosewood", "sheesham", "inlay", "tray", "spice", "dabba", "desk", "timber", "teak", "carved", "furniture"],
      "metalwork": ["brass", "metal", "dhokra", "lamp", "diya", "urli", "bronze", "bell metal", "bidri"],
      "handcrafted-bags": ["bag", "bags", "tote", "handbag", "handbags", "sling", "pouch", "clutch", "lambani", "mirrorwork"],
      "home-decor": ["bamboo", "cane", "decor", "décor", "decoration", "basket", "baskets", "pendant", "platter", "sabai", "rattan", "wall", "living room"],
      "folk-painting": ["painting", "paintings", "pattachitra", "scroll", "wall art", "palm leaf", "miniature", "folk", "madhubani", "warli"],
      "lacquer-toys": ["toy", "toys", "lacquer", "channapatna", "doll", "stacker", "child", "toddler", "lac", "mortar"],
      "pottery-terracotta": ["pottery", "terracotta", "clay", "jug", "handi", "planter", "pot", "surahi", "earthen"]
    };

    for (const [slug, words] of Object.entries(craftKeywords)) {
      if (words.some((w) => q.includes(w))) {
        craftSlug = slug;
        const craft = CRAFTS.find((c) => c.slug === slug);
        if (craft) chips.push({ key: "craft", label: "Craft: " + craft.name, value: slug });
        break;
      }
    }

    let regionSlug = "";
    for (const region of REGIONS) {
      const short = region.shortLabel.toLowerCase();
      if (
        q.includes(region.name.toLowerCase()) ||
        q.includes(short) ||
        (region.slug === "north-india" && (q.includes("rajasthan") || q.includes("jaipur") || q.includes("moradabad") || q.includes("saharanpur"))) ||
        (region.slug === "west-india" && (q.includes("kutch") || q.includes("gujarat") || q.includes("bhuj"))) ||
        (region.slug === "south-india" && (q.includes("karnataka") || q.includes("mysuru") || q.includes("ilkal") || q.includes("channapatna"))) ||
        (region.slug === "east-india" && (q.includes("odisha") || q.includes("cuttack") || q.includes("raghurajpur") || q.includes("mithila"))) ||
        (region.slug === "central-india" && (q.includes("bastar") || q.includes("chhattisgarh") || q.includes("kondagaon"))) ||
        (region.slug === "north-east-india" && (q.includes("assam") || q.includes("barpeta") || q.includes("manipur")))
      ) {
        regionSlug = region.slug;
        chips.push({ key: "region", label: "Region: " + region.name, value: region.slug });
        break;
      }
    }

    let maxPricePaise = null;
    const underMatch = q.match(/(?:under|below|less than|within|max)\s*₹?\s*([\d,]+)/);
    if (underMatch) {
      const rupees = Number(underMatch[1].replace(/,/g, ""));
      if (Number.isFinite(rupees) && rupees > 0) {
        maxPricePaise = rupees * 100;
        chips.push({ key: "price_max", label: "Under ₹" + rupees.toLocaleString("en-IN"), value: String(rupees) });
      }
    }

    let minPricePaise = null;
    const overMatch = q.match(/(?:above|over|more than|min)\s*₹?\s*([\d,]+)/);
    if (overMatch) {
      const rupees = Number(overMatch[1].replace(/,/g, ""));
      if (Number.isFinite(rupees) && rupees > 0) {
        minPricePaise = rupees * 100;
        chips.push({ key: "price_min", label: "Over ₹" + rupees.toLocaleString("en-IN"), value: String(rupees) });
      }
    }

    let materialKeyword = "";
    for (const mat of ["brass", "terracotta", "clay", "cotton", "rosewood", "sheesham", "bamboo", "cane", "silver", "lac", "palm leaf"]) {
      if (q.includes(mat)) {
        materialKeyword = mat;
        chips.push({ key: "material", label: "Material: " + mat, value: mat });
        break;
      }
    }

    let roomTag = "";
    for (const rm of ["reading corner", "living room", "kitchen", "dining", "study", "entryway"]) {
      if (q.includes(rm)) {
        roomTag = rm;
        chips.push({ key: "room", label: "Space: " + rm, value: rm });
        break;
      }
    }

    let intentTag = "";
    if (q.includes("gift") || q.includes("mother") || q.includes("wedding") || q.includes("housewarming") || q.includes("birthday")) {
      intentTag = "gift";
      chips.push({ key: "intent", label: "Intent: Gift-ready", value: "gift" });
    }

    const stopWords = new Set(["show", "me", "for", "my", "under", "below", "above", "over", "with", "made", "in", "a", "an", "the", "and", "or", "to", "from", "handmade", "handcrafted", "pieces", "piece", "find"]);
    const keywords = q
      .replace(/₹[\d,]+/g, "")
      .split(/[\s,?.!]+/)
      .filter((w) => w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w));

    return { menswear, garment, craftSlug, regionSlug, maxPricePaise, minPricePaise, materialKeyword, roomTag, intentTag, keywords, chips };
  }

  function matchesApparel(p, intent) {
    if (intent?.menswear && p.collection !== "menswear") return false;
    if (!intent?.garment) return true;
    if (intent.garment === "kurta") return p.tags.includes("kurta");
    return p.garment === intent.garment;
  }

  function matchProductsWithIntent(intent) {
    const catalogue = window.TapyData.PRODUCTS.filter(p => matchesApparel(p, intent));
    function run(useCraft, useRegion, usePrice, useMat) {
      return catalogue.filter((p) => {
        if (useCraft && intent.craftSlug && p.craftSlug !== intent.craftSlug) return false;
        if (useRegion && intent.regionSlug && p.regionSlug !== intent.regionSlug) return false;
        if (usePrice && intent.maxPricePaise && p.pricePaise > intent.maxPricePaise) return false;
        if (usePrice && intent.minPricePaise && p.pricePaise < intent.minPricePaise) return false;
        if (
          useMat &&
          intent.materialKeyword &&
          !p.materials.some((m) => m.toLowerCase().includes(intent.materialKeyword)) &&
          !p.tags.includes(intent.materialKeyword)
        ) {
          return false;
        }
        return true;
      });
    }

    let results = run(true, true, true, true);
    if (results.length > 0) return { results };

    results = run(true, false, true, true);
    if (results.length > 0) return { results, relaxedReason: "Expanded beyond the selected region to show matching craft pieces." };

    results = run(true, false, false, false);
    if (results.length > 0) return { results, relaxedReason: "Relaxed budget or material filters to show closest pieces in this craft." };

    if (intent.keywords.length > 0) {
      const kwMatches = catalogue.filter((p) => {
        const hay = (p.name + " " + p.description + " " + p.craft + " " + p.artisanName + " " + p.artisanTown + " " + p.tags.join(" ")).toLowerCase();
        return intent.keywords.some((k) => hay.includes(k));
      });
      if (kwMatches.length > 0) return { results: kwMatches };
    }

    return { results: catalogue.slice(0, 6), relaxedReason: "No exact match found—showing curated pieces from active studios." };
  }

  function describeImageAttributes(fileName) {
    const lower = String(fileName || "").toLowerCase();
    if (lower.includes("brass") || lower.includes("lamp") || lower.includes("metal") || lower.includes("dhokra")) {
      return { colors: ["Warm Brass", "Antique Bronze"], materials: ["Cast Brass", "Bell Metal"], forms: ["Perforated Table Lamp"], craftSlug: "metalwork" };
    }
    if (lower.includes("wood") || lower.includes("tray") || lower.includes("rosewood")) {
      return { colors: ["Rosewood Brown", "Natural Cream"], materials: ["Seasoned Timber", "Floral Inlay"], forms: ["Carved Serving Tray"], craftSlug: "woodcraft-inlay" };
    }
    if (lower.includes("toy") || lower.includes("lac") || lower.includes("channapatna")) {
      return { colors: ["Turmeric Ochre", "Kumkum Terracotta", "Forest Green"], materials: ["Hale Wood", "Natural Lac"], forms: ["Turned Nesting Set"], craftSlug: "lacquer-toys" };
    }
    if (lower.includes("cloth") || lower.includes("indigo") || lower.includes("cotton") || lower.includes("stole")) {
      return { colors: ["Deep Indigo", "Unbleached Ivory", "Terracotta"], materials: ["Handloom Cotton"], forms: ["Woven Stole"], craftSlug: "handloom-textiles" };
    }
    if (lower.includes("bamboo") || lower.includes("cane") || lower.includes("basket")) {
      return { colors: ["Smoked Bamboo", "Sunlit Cane"], materials: ["Assam Bamboo", "Split Rattan"], forms: ["Dome Pendant Shade"], craftSlug: "home-decor" };
    }
    if (lower.includes("scroll") || lower.includes("paint") || lower.includes("patta")) {
      return { colors: ["Earth Ochre", "Lampblack", "Hingula Red"], materials: ["Cotton Patta", "Mineral Pigment"], forms: ["Narrative Scroll"], craftSlug: "folk-painting" };
    }
    if (lower.includes("silver") || lower.includes("earring") || lower.includes("jewel") || lower.includes("necklace")) {
      return { colors: ["Oxidised Silver", "Terracotta Clay"], materials: ["92.5 Silver Wire", "Fired Clay"], forms: ["Filigree Drop Earrings"], craftSlug: "jewellery" };
    }
    return { colors: ["Terracotta Red", "Warm Ochre", "Ivory Slip"], materials: ["Natural River Clay", "Mineral Slip"], forms: ["Wheel-Thrown Vessel"], craftSlug: "pottery-terracotta" };
  }

  function answerShopper(message) {
    const q = String(message || "").toLowerCase();
    const catalogue = window.TapyData.PRODUCTS;

    if (q.includes("compare")) {
      const intent = parseSearchIntent(message);
      const { results } = matchProductsWithIntent(intent);
      if (results.length < 2) return { text: "Try a broader search to compare two pieces.", productIds: results.map(p => p.id), basis: "Catalogue matches" };
      const a = results[0];
      const b = results[1];
      return {
        text: `Comparing ${a.name} (${a.craft}, ${a.artisanName}, ${a.materials.join(", ")}) with ${b.name} (${b.craft}, ${b.artisanName}, ${b.materials.join(", ")}).`,
        productIds: [a.id, b.id],
        comparison: [a, b],
        basis: "Deterministic comparison using catalogue specifications, materials, and studio records."
      };
    }
    if (q.includes("order") || q.includes("track")) {
      return {
        text: "You can inspect your placed demo orders and per-artisan shipment timelines on the Account page.",
        productIds: [],
        basis: "Order status tools read your local demo session."
      };
    }
    if (q.includes("iphone") || q.includes("laptop") || q.includes("plastic") || q.includes("shoes") || q.includes("headphone")) {
      return {
        text: "Tapy store carries only traditional Indian handmade crafts—we do not stock electronics or factory-moulded items. Here are nearby handmade study and lighting pieces from our catalogue.",
        productIds: ["prod-09", "prod-10", "prod-22"],
        basis: "Out-of-catalogue guardrail; offered handmade study & lighting pieces."
      };
    }

    const intent = parseSearchIntent(message);
    const { results, relaxedReason } = matchProductsWithIntent(intent);
    const top = results.slice(0, 3);
    const chipText = intent.chips.map((c) => c.label).join(", ");
    return {
      text: `Here are ${top.length} matching pieces from our catalogue${chipText ? " (" + chipText + ")" : ""}. ${relaxedReason || "Each listing shows its maker, town, and care instructions."}`,
      productIds: top.map((p) => p.id),
      basis: chipText ? "Deterministic catalogue filter match: " + chipText : "Deterministic keyword match across craft titles, materials, and towns."
    };
  }

  function draftArtisanDescription(facts) {
    const title = (facts.productName || "Handcrafted piece").trim();
    const keywords = (facts.keywords || []).filter(Boolean).join(", ");
    const materials = (facts.materials || "locally sourced natural materials").trim();
    const technique = (facts.technique || "traditional hand-finished studio work").trim();
    const story = (facts.storyNotes || "Created in small batches following regional craft traditions.").trim();
    return `${title} shaped using ${technique} with ${materials}.${keywords ? " Highlights: " + keywords + "." : ""} ${story} Care gently according to the studio note so the natural finish ages well.`;
  }

  window.TapyAI = {
    matchesApparel,
    parseSearchIntent,
    matchProductsWithIntent,
    describeImageAttributes,
    answerShopper,
    draftArtisanDescription
  };
})();
