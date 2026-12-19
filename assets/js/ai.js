(function () {
  function parseSearchIntent(query) {
    const q = String(query || "").toLowerCase().trim();
    const { CRAFTS, REGIONS } = window.TapyData;
    const chips = [];
    let craftSlug = "";
    const craftKeywords = {
      "pottery-terracotta": ["pottery", "terracotta", "clay", "jug", "handi", "planter", "pot", "surahi"],
      "handloom-textiles": ["handloom", "textile", "cotton", "stole", "runner", "cushion", "indigo", "weave"],
      "woodcraft-inlay": ["wood", "rosewood", "inlay", "tray", "spice", "dabba", "desk", "timber"],
      "metalwork": ["brass", "metal", "dhokra", "lamp", "diya", "urli", "bronze"],
      "lacquer-toys": ["toy", "toys", "lacquer", "channapatna", "doll", "stacker", "child", "toddler"],
      "folk-painting": ["painting", "pattachitra", "scroll", "wall art", "palm leaf", "miniature", "folk"],
      "jewellery": ["jewellery", "jewelry", "earring", "jhumka", "necklace", "cuff", "bracelet", "silver"],
      "home-decor": ["bamboo", "cane", "decor", "décor", "basket", "pendant", "platter", "wall"]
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
        (region.slug === "west-india" && (q.includes("kutch") || q.includes("gujarat") || q.includes("bhuj"))) ||
        (region.slug === "south-india" && (q.includes("karnataka") || q.includes("mysuru") || q.includes("ilkal") || q.includes("channapatna"))) ||
        (region.slug === "east-india" && (q.includes("odisha") || q.includes("cuttack") || q.includes("raghurajpur"))) ||
        (region.slug === "central-india" && (q.includes("bastar") || q.includes("chhattisgarh"))) ||
        (region.slug === "north-east-india" && (q.includes("assam") || q.includes("barpeta")))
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

    let materialKeyword = "";
    for (const mat of ["brass", "terracotta", "clay", "cotton", "rosewood", "bamboo", "cane", "silver", "lac"]) {
      if (q.includes(mat)) {
        materialKeyword = mat;
        chips.push({ key: "material", label: "Material: " + mat, value: mat });
        break;
      }
    }

    let intentTag = "";
    if (q.includes("gift") || q.includes("mother") || q.includes("wedding") || q.includes("housewarming")) {
      intentTag = "gift";
      chips.push({ key: "intent", label: "Intent: Gift-ready", value: "gift" });
    }

    const stopWords = new Set(["show", "me", "for", "my", "under", "below", "above", "with", "made", "in", "a", "an", "the", "and", "or", "to", "from", "handmade", "handcrafted", "pieces", "piece"]);
    const keywords = q
      .replace(/₹[\d,]+/g, "")
      .split(/[\s,?.!]+/)
      .filter((w) => w.length > 2 && !stopWords.has(w) && !/^\d+$/.test(w));

    return { craftSlug, regionSlug, maxPricePaise, materialKeyword, intentTag, keywords, chips };
  }

  function matchProductsWithIntent(intent) {
    const catalogue = window.TapyData.PRODUCTS;
    function run(useCraft, useRegion, usePrice, useMat) {
      return catalogue.filter((p) => {
        if (useCraft && intent.craftSlug && p.craftSlug !== intent.craftSlug) return false;
        if (useRegion && intent.regionSlug && p.regionSlug !== intent.regionSlug) return false;
        if (usePrice && intent.maxPricePaise && p.pricePaise > intent.maxPricePaise) return false;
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
    if (lower.includes("brass") || lower.includes("lamp") || lower.includes("metal")) {
      return { colors: ["Warm Brass", "Antique Bronze"], materials: ["Cast Brass", "Bell Metal"], forms: ["Perforated Table Lamp"], craftSlug: "metalwork" };
    }
    if (lower.includes("wood") || lower.includes("tray") || lower.includes("toy")) {
      return { colors: ["Rosewood Brown", "Natural Cream"], materials: ["Seasoned Timber", "Lacquer"], forms: ["Carved Tray", "Turned Object"], craftSlug: "woodcraft-inlay" };
    }
    if (lower.includes("cloth") || lower.includes("indigo") || lower.includes("cotton")) {
      return { colors: ["Deep Indigo", "Unbleached Ivory", "Terracotta"], materials: ["Handloom Cotton"], forms: ["Woven Stole"], craftSlug: "handloom-textiles" };
    }
    return { colors: ["Terracotta Red", "Warm Ochre", "Ivory Slip"], materials: ["Natural River Clay", "Mineral Slip"], forms: ["Wheel-Thrown Vessel"], craftSlug: "pottery-terracotta" };
  }

  function answerShopper(message) {
    const q = String(message || "").toLowerCase();
    const catalogue = window.TapyData.PRODUCTS;

    if (q.includes("compare")) {
      const a = catalogue[0], b = catalogue[3];
      return {
        text: `Comparing ${a.name} (${a.craft}, by ${a.artisanName}) crafted from ${a.materials.join(", ")} with ${b.name} (${b.craft}, by ${b.artisanName}) woven from ${b.materials.join(", ")}.`,
        productIds: [a.id, b.id],
        basis: "Compared catalogue specifications, materials, and artisan studio records."
      };
    }
    if (q.includes("order") || q.includes("track")) {
      return {
        text: "You can inspect your placed demo orders and per-artisan shipment timelines on the Account page.",
        productIds: [],
        basis: "Order status tools read your signed-in demo session."
      };
    }
    if (q.includes("iphone") || q.includes("laptop") || q.includes("plastic") || q.includes("shoes")) {
      return {
        text: "Tapy store carries only traditional Indian handmade crafts—we do not stock electronics or factory-moulded items. Here are nearby handmade study and lighting pieces from our catalogue.",
        productIds: ["prod-09", "prod-10", "prod-22"],
        basis: "Out-of-catalogue query; offered nearby handmade catalogue options."
      };
    }

    const intent = parseSearchIntent(message);
    const { results, relaxedReason } = matchProductsWithIntent(intent);
    const top = results.slice(0, 3);
    const chipText = intent.chips.map((c) => c.label).join(", ");
    return {
      text: `Here are ${top.length} matching pieces from our catalogue${chipText ? " (" + chipText + ")" : ""}. ${relaxedReason || "Each listing shows its maker, town, and care instructions."}`,
      productIds: top.map((p) => p.id),
      basis: chipText ? "Matched catalogue items using parsed filters: " + chipText : "Matched catalogue keywords and craft metadata."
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
    parseSearchIntent,
    matchProductsWithIntent,
    describeImageAttributes,
    answerShopper,
    draftArtisanDescription
  };
})();
