(function () {
  const CRAFTS = [
    {
      id: "craft-textiles",
      slug: "handloom-textiles",
      name: "Apparel & Handloom",
      shortNote: "Men’s kurtas, shirts and Nehru jackets, Chanderi sarees, embroidered dupattas, and pit-loom weaves.",
      story: [
        "Every yard on a pit loom or wooden printing block carries centuries of regional dye and shuttle memory—from Bagru vat indigo kurtas to gossamer Chanderi zari sarees and Ilkal borders.",
        "Our partner apparel and textile studios work with rain-fed kala cotton, silk-cotton blends, and hand-stitched embroidery without synthetic shortcuts."
      ],
      subCrafts: ["Men’s Shirts & Kurtas", "Nehru Jackets", "Handwoven Sarees", "Embroidered Dupattas", "Pit-Loom Textiles"],
      image: "assets/images/craft/indigo-kurta.jpg",
      imageAlt: "Folded deep indigo hand-block-printed cotton kurta with floral motifs on natural linen",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-tableware",
      slug: "tableware-ceramics",
      name: "Hand-Painted Tableware",
      shortNote: "Hand-painted ceramic dinner plates, stoneware bowls, and artisanal dining pieces.",
      story: [
        "Inspired by Jaipur blue-floral brushwork and studio stoneware traditions, each dinner plate and serving bowl is glazed and painted freehand before kiln firing.",
        "Subtle variations in cobalt-blue and saffron brushstrokes mark the living hand at your dining table."
      ],
      subCrafts: ["Hand-Painted Plates", "Stoneware Bowls", "Serving Platters", "Tea & Dining Sets"],
      image: "assets/images/craft/painted-plates.jpg",
      imageAlt: "Stack of ivory ceramic dinner plates and bowl hand-painted with blue and saffron floral motifs",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-jewellery",
      slug: "jewellery",
      name: "Traditional Jewellery",
      shortNote: "Antique-gold jhumkas, Tarakasi silver filigree, and hand-forged brass cuffs.",
      story: [
        "Traditional adornment balances feather-light comfort with intricate wirework—twisting fine silver strands, assembling pearl-drop jhumkas, or forging brass cuffs.",
        "Every clasp and granule is assembled by hand in small family workshops."
      ],
      subCrafts: ["Golden Jhumkas", "Silver Filigree", "Hand-forged Brass", "Terracotta Beads"],
      image: "assets/images/craft/golden-jhumkas.jpg",
      imageAlt: "Handcrafted antique-gold jhumka earrings and hammered brass cuff on indigo silk",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-woodcraft",
      slug: "woodcraft-inlay",
      name: "Woodcraft & Inlay",
      shortNote: "Seasoned rosewood trays, carved masala boxes, and delicate botanical inlay.",
      story: [
        "Woodcarving studios in Mysuru and Saharanpur work with seasoned timber, letting planks rest for months before chiselling relief botanicals or geometric jali.",
        "Fine inlay uses contrasting sustainably sourced wood tones fitted seamlessly into hand-carved recesses."
      ],
      subCrafts: ["Rosewood Inlay", "Jali Carving", "Serving Trays", "Carved Boxes"],
      image: "assets/images/craft/rosewood-tray.jpg",
      imageAlt: "Carved Mysuru rosewood serving tray with pale floral timber inlay",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-metalwork",
      slug: "metalwork",
      name: "Brass & Metalwork",
      shortNote: "Lost-wax dhokra lamps, hammered brass urlis, and silver-inlaid Bidriware.",
      story: [
        "In Bastar and Moradabad, beeswax threads are coiled over clay cores or brass sheets planished by mallet to cast lamps and vessels where no two moulds repeat.",
        "Elsewhere, Bidri artisans inlay pure silver wire into blackened zinc-copper alloy before polishing with fort soil."
      ],
      subCrafts: ["Dhokra Lamps", "Hammered Brass", "Bidriware", "Bell Metal"],
      image: "assets/images/craft/dhokra-lamp.jpg",
      imageAlt: "Lost-wax dhokra cast brass reading lamp beside a hammered brass urli",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-bags",
      slug: "handcrafted-bags",
      name: "Handcrafted Bags",
      shortNote: "Embroidered Lambani totes, woven cane handles, and block-printed slings.",
      story: [
        "Combining handloom cotton canvas, mirror-and-thread embroidery, and woven rattan handles, our bag-making studios turn textile heritage into everyday carry.",
        "Every seam is reinforced with indigo piping and stitched in small studio runs."
      ],
      subCrafts: ["Embroidered Totes", "Cane-Handle Bags", "Block-Print Slings", "Craft Clutches"],
      image: "assets/images/craft/embroidered-bag.jpg",
      imageAlt: "Handcrafted embroidered Indian cotton tote bag with indigo trim and cane handles",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-decor",
      slug: "home-decor",
      name: "Home Décor & Cane",
      shortNote: "Split-bamboo lanterns, sabai grass baskets, and woven wall platters.",
      story: [
        "Functional objects crafted from renewable grasses, cane, and natural-dyed cotton bring breathable warmth to contemporary living rooms.",
        "Split-cane weaving from Assam and coiled sabai baskets from Odisha balance structural tension with lightness."
      ],
      subCrafts: ["Bamboo Lamps", "Woven Baskets", "Wall Platters", "Cane Décor"],
      image: "assets/images/craft/bamboo-lantern.jpg",
      imageAlt: "Split-bamboo dome pendant casting woven light beside a coiled sabai grass basket",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-painting",
      slug: "folk-painting",
      name: "Folk Painting",
      shortNote: "Mineral and lampblack pigments brushed onto handmade paper and treated cloth.",
      story: [
        "Narrative scroll painters from Cheriyal, Raghurajpur, and Mithila grind rice paste, lampblack, turmeric, and stone ochre before outlining stories with bamboo nibs.",
        "Each scroll preserves regional epics, agricultural calendars, and village flora."
      ],
      subCrafts: ["Pattachitra", "Madhubani Linework", "Warli Motifs", "Palm-Leaf Scrolls"],
      image: "assets/images/craft/pattachitra-scroll.jpg",
      imageAlt: "Hand-painted Tree of Life Pattachitra cotton scroll unrolled on warm limestone",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-pottery",
      slug: "pottery-terracotta",
      name: "Pottery & Terracotta",
      shortNote: "River-silt clay thrown on slow wheels and fired in low-smoke kilns.",
      story: [
        "From the black-burnished vessels of Manipur and Kutch to the red-slip water pots of Khanapur, Indian pottery carries the mineral memory of its riverbank.",
        "Each studio prepares clay by foot-kneading local silt, throwing forms by hand, and burnishing surfaces with river pebbles before open-pit or updraft firing."
      ],
      subCrafts: ["Wheel-thrown Terracotta", "Curd Handis", "Floor Planters", "Mineral Slip"],
      image: "assets/images/craft/pottery-vessel.jpg",
      imageAlt: "Wheel-thrown Bhujodi terracotta water jug with white mineral slip bands",
      tagLabel: "Illustrative"
    },
    {
      id: "craft-lacquer",
      slug: "lacquer-toys",
      name: "Lacquer & Toys",
      shortNote: "Ivory-wood lathes finished with plant-dyed lac and screwpine leaf polish.",
      story: [
        "Along the Bengaluru-Mysuru corridor in Channapatna and in coastal Etikoppaka, soft hale wood is turned on a spinning lathe and coloured using natural lac fused by friction heat.",
        "Finished surfaces are buffed gently with dried screwpine (kewda) leaves for a child-safe satin sheen."
      ],
      subCrafts: ["Channapatna Toys", "Nesting Dolls", "Wood Turning", "Desk Objects"],
      image: "assets/images/craft/lacquer-nesting.jpg",
      imageAlt: "Hand-turned Channapatna natural-lac nesting dolls in plant dyes",
      tagLabel: "Illustrative"
    }
  ];

  const REGIONS = [
    {
      id: "reg-north",
      slug: "north-india",
      name: "North India",
      shortLabel: "North",
      pinState: "rj",
      pinCity: "Jaipur & Saharanpur Belt",
      stateCodes: ["jk", "lh", "hp", "pb", "hr", "ut", "up", "dl", "ch", "rj"],
      note: "Brass repoussé from Moradabad, wood jali from Saharanpur, and natural-dyed block printing from Rajasthan's neighbouring craft belts.",
      featuredCrafts: ["Brass Metalwork", "Wood Jali Carving", "Blue Glazed Pottery"],
      image: "assets/images/craft/rosewood-tray.jpg",
      imageAlt: "Carved and inlaid timber craft representing North Indian woodworking traditions",
      tagLabel: "Illustrative"
    },
    {
      id: "reg-south",
      slug: "south-india",
      name: "South India",
      shortLabel: "South",
      pinState: "ka",
      pinCity: "Channapatna · Mysuru · Ilkal",
      stateCodes: ["ka", "kl", "tn", "ap", "tg", "py"],
      note: "Turned lacquerware from Channapatna, Ilkal pit-loom weaves, Bidri silver inlay, and terracotta vessels from Karnataka's Belagavi belt.",
      featuredCrafts: ["Channapatna Lacquer", "Bidriware", "Ilkal Handloom"],
      image: "assets/images/craft/channapatna-toys.jpg",
      imageAlt: "Finished lacquered wooden Channapatna toys from South India",
      tagLabel: "CC BY-SA 4.0"
    },
    {
      id: "reg-east",
      slug: "east-india",
      name: "East India",
      shortLabel: "East",
      pinState: "or",
      pinCity: "Raghurajpur · Cuttack · Mithila",
      stateCodes: ["br", "jh", "wb", "or"],
      note: "Tassar palm-leaf pattachitra from Raghurajpur, coiled sabai grass baskets, Bankura terracotta, and Mithila ink linework.",
      featuredCrafts: ["Pattachitra Scrolls", "Terracotta Horses", "Sabai Baskets"],
      /* VERIFY: East region primary (craft/madhubani-krishna-rada.jpg unconfirmed on Commons); using verified East region alternate regions/madhubani-mural.jpg */
      image: "assets/images/regions/madhubani-mural.jpg",
      imageAlt: "Madhubani mural paintings along walls at Madhubani Railway Station",
      tagLabel: "CC BY-SA 4.0"
    },
    {
      id: "reg-west",
      slug: "west-india",
      name: "West India",
      shortLabel: "West",
      pinState: "gj",
      pinCity: "Bhujodi, Kutch · Thane",
      stateCodes: ["gj", "mh", "ga", "dn", "diu", "daman"],
      note: "Kutch rain-fed kala cotton looms, painted desert clay vessels, Rogan brushwork, and hand-carved copper bells.",
      featuredCrafts: ["Kala Cotton Looms", "Kutch Terracotta", "Copper Bells"],
      image: "assets/images/craft/pottery-vessel.jpg",
      imageAlt: "Wheel-thrown terracotta water jug with white mineral slip from West India",
      tagLabel: "Illustrative"
    },
    {
      id: "reg-central",
      slug: "central-india",
      name: "Central India",
      shortLabel: "Central",
      pinState: "ct",
      pinCity: "Kondagaon, Bastar",
      stateCodes: ["mp", "ct"],
      note: "Lost-wax dhokra brass casting from Bastar, Gond tree-and-river brushwork, and Maheshwari fine cotton-silk weaves.",
      featuredCrafts: ["Dhokra Lost-Wax", "Gond Folk Art", "Maheshwari Weaves"],
      image: "assets/images/craft/dhokra-lamp.jpg",
      imageAlt: "Lost-wax dhokra cast brass lamp and hammered urli from Central India",
      tagLabel: "Illustrative"
    },
    {
      id: "reg-northeast",
      slug: "north-east-india",
      name: "North-East India",
      shortLabel: "North-East",
      pinState: "as",
      pinCity: "Barpeta, Assam · Manipur",
      stateCodes: ["as", "ar", "mn", "ml", "mz", "nl", "sk", "tr"],
      note: "Split-bamboo lampshades from Assam, Longpi serpentine-stone black pottery from Manipur, and backstrap loom textiles.",
      featuredCrafts: ["Split-Bamboo Lamps", "Longpi Black Pottery", "Backstrap Looms"],
      image: "assets/images/regions/north-east.jpg",
      imageAlt: "Illustrative split-bamboo weave and lantern motif from North-East India",
      tagLabel: "Illustrative"
    }
  ];

  const ARTISANS = [
    {
      id: "art-1",
      slug: "mohan-kumhar-demo",
      storeSlug: "kumhar-kiln-demo",
      name: "Mohan Kumhar (Demo)",
      studioName: "Kumhar River Kiln — Demo Studio",
      craft: "Pottery & Terracotta",
      craftSlug: "pottery-terracotta",
      town: "Bhujodi",
      state: "Gujarat",
      regionSlug: "west-india",
      quote: "Good clay remembers the river long after the kiln has cooled.",
      story: [
        "This is a sample studio profile created for the Tapy store academic demonstration. In the live community deployment, participating potters review and approve their exact words and photographs before publication.",
        "The studio demonstrates wheel-thrown terracotta water jugs, unglazed curd pots, and white-slip painted planters cured in low-smoke brick kilns."
      ],
      portrait: "assets/images/placeholders/portrait-1.svg",
      portraitAlt: "Illustrated portrait motif for Mohan Kumhar demo potter profile",
      accentPalette: "terracotta",
      policies: {
        dispatchDays: "Ships within 3–5 working days",
        packaging: "Double-walled corrugated boxes with rice-husk cushioning",
        careNote: "Soak unglazed water vessels for 12 hours before first fill."
      }
    },
    {
      id: "art-2",
      slug: "lakshmi-vankar-demo",
      storeSlug: "vankar-pitloom-demo",
      name: "Lakshmi Vankar (Demo)",
      studioName: "Vankar Pitloom Collective — Demo Studio",
      craft: "Handloom Textiles",
      craftSlug: "handloom-textiles",
      town: "Ilkal",
      state: "Karnataka",
      regionSlug: "south-india",
      quote: "Every border carries the rhythm of four pedals and quiet mornings.",
      story: [
        "Sample weaver profile representing handloom weavers in North Karnataka. Real consenting weaver stories from our VTU community field visits replace demo copy when onboarded.",
        "Showcases breathable rain-fed cotton stoles, kitchen runners, and natural-dyed cushion covers woven on traditional pit looms."
      ],
      portrait: "assets/images/placeholders/portrait-2.svg",
      portraitAlt: "Illustrated portrait motif for Lakshmi Vankar demo weaver profile",
      accentPalette: "forest",
      policies: {
        dispatchDays: "Ships within 2–4 working days",
        packaging: "Wrapped in unbleached cotton muslin sleeves",
        careNote: "Cold hand wash separately with mild plant-based soap; dry in shade."
      }
    },
    {
      id: "art-3",
      slug: "rafiq-channapatna-demo",
      storeSlug: "hale-lathe-demo",
      name: "Rafiq Ahmad (Demo)",
      studioName: "Hale Lathe Works — Demo Studio",
      craft: "Lacquer & Toys",
      craftSlug: "lacquer-toys",
      town: "Channapatna",
      state: "Karnataka",
      regionSlug: "south-india",
      quote: "The wood warms under the lac stick until colour seals itself into grain.",
      story: [
        "Demo profile illustrating Channapatna wood-turning craft using seasoned Wrightia tinctoria (hale) timber and plant-dyed shellac.",
        "Every toy edge is rounded on the lathe and finished solely with natural waxes and screwpine leaf buffing."
      ],
      portrait: "assets/images/placeholders/portrait-3.svg",
      portraitAlt: "Illustrated portrait motif for Rafiq Ahmad demo wood-turner profile",
      accentPalette: "loom",
      policies: {
        dispatchDays: "Ships within 2–3 working days",
        packaging: "Recycled kraft box with paper shavings",
        careNote: "Wipe gently with a dry cotton cloth; avoid prolonged soaking."
      }
    },
    {
      id: "art-4",
      slug: "savitri-bastar-demo",
      storeSlug: "bastar-waxcast-demo",
      name: "Savitri Nag (Demo)",
      studioName: "Bastar Wax & Brass — Demo Studio",
      craft: "Metalwork",
      craftSlug: "metalwork",
      town: "Kondagaon",
      state: "Chhattisgarh",
      regionSlug: "central-india",
      quote: "The clay mould breaks once, so no two lamps ever share the same shadow.",
      story: [
        "Sample studio profile representing Central Indian lost-wax dhokra casting.",
        "Thin hand-rolled beeswax threads form lattice details around a sun-dried clay core before molten brass replaces the wax."
      ],
      portrait: "assets/images/placeholders/portrait-4.svg",
      portraitAlt: "Illustrated portrait motif for Savitri Nag demo metalworker profile",
      accentPalette: "charcoal",
      policies: {
        dispatchDays: "Ships within 4–6 working days",
        packaging: "Foam-free corrugated wrap with cloth pouch",
        careNote: "Buff occasionally with tamarind pulp or dry soft flannel."
      }
    },
    {
      id: "art-5",
      slug: "gopal-patua-demo",
      storeSlug: "raghuraj-scrolls-demo",
      name: "Gopal Maharana (Demo)",
      studioName: "Raghurajpur Chitra Studio — Demo Studio",
      craft: "Folk Painting",
      craftSlug: "folk-painting",
      town: "Raghurajpur",
      state: "Odisha",
      regionSlug: "east-india",
      quote: "Before the first line dries, the story already knows where the border ends.",
      story: [
        "Demo profile illustrating East Indian pattachitra and natural-pigment scroll painting.",
        "Canvases are prepared by laminating two layers of cotton sari cloth with tamarind seed paste and chalk stone."
      ],
      portrait: "assets/images/placeholders/portrait-5.svg",
      portraitAlt: "Illustrated portrait motif for Gopal Maharana demo painter profile",
      accentPalette: "terracotta",
      policies: {
        dispatchDays: "Ships within 3–5 working days",
        packaging: "Rolled in moisture-sealed cardboard tubes",
        careNote: "Frame behind UV glass away from direct afternoon sun."
      }
    },
    {
      id: "art-6",
      slug: "imran-inlay-demo",
      storeSlug: "mysuru-inlay-demo",
      name: "Imran Sharief (Demo)",
      studioName: "Nandi Rosewood Inlay — Demo Studio",
      craft: "Woodcraft & Inlay",
      craftSlug: "woodcraft-inlay",
      town: "Mysuru",
      state: "Karnataka",
      regionSlug: "south-india",
      quote: "A blade width is enough space for light wood to meet dark timber.",
      story: [
        "Demo profile highlighting Mysuru wood inlay craftsmanship using ethically seasoned timber offcuts.",
        "Every petal and creeper is sawn by hand and flush-planed before beeswax finishing."
      ],
      portrait: "assets/images/placeholders/portrait-6.svg",
      portraitAlt: "Illustrated portrait motif for Imran Sharief demo woodcraft profile",
      accentPalette: "forest",
      policies: {
        dispatchDays: "Ships within 3–5 working days",
        packaging: "Corner-protected timber-safe carton",
        careNote: "Condition twice a year with food-grade beeswax."
      }
    },
    {
      id: "art-7",
      slug: "meera-filigree-demo",
      storeSlug: "cuttack-silver-demo",
      name: "Meera Behera (Demo)",
      studioName: "Tarakasi Bench — Demo Studio",
      craft: "Jewellery",
      craftSlug: "jewellery",
      town: "Cuttack",
      state: "Odisha",
      regionSlug: "east-india",
      quote: "Fine wire bends willingly only when you respect where the fire touched it.",
      story: [
        "Sample jewellery studio demonstrating filigree wirework and kiln-fired terracotta beads.",
        "Lightweight earrings and neckpieces are shaped with brass tweezers and soldered over charcoal blocks."
      ],
      portrait: "assets/images/placeholders/portrait-7.svg",
      portraitAlt: "Illustrated portrait motif for Meera Behera demo jewellery profile",
      accentPalette: "loom",
      policies: {
        dispatchDays: "Ships within 2–3 working days",
        packaging: "Anti-tarnish cloth pouch inside rigid gift box",
        careNote: "Store dry in sealed pouch; keep away from perfume spray."
      }
    },
    {
      id: "art-8",
      slug: "bina-cane-demo",
      storeSlug: "brahmaputra-cane-demo",
      name: "Bina Kalita (Demo)",
      studioName: "Barpeta Cane Weave — Demo Studio",
      craft: "Home Décor",
      craftSlug: "home-decor",
      town: "Barpeta",
      state: "Assam",
      regionSlug: "north-east-india",
      quote: "Bamboo yields without snapping when you split it along the morning dew.",
      story: [
        "Demo profile illustrating Assam split-bamboo lighting and cane storage baskets.",
        "Cured bamboo strips are smoke-seasoned over kitchen hearths for natural pest resistance before weaving."
      ],
      portrait: "assets/images/placeholders/portrait-8.svg",
      portraitAlt: "Illustrated portrait motif for Bina Kalita demo cane weaver profile",
      accentPalette: "charcoal",
      policies: {
        dispatchDays: "Ships within 4–5 working days",
        packaging: "Breathable kraft wrap in rigid crate",
        careNote: "Dust with a soft brush; use warm LED bulbs only."
      }
    },
    {
      id: "art-9",
      slug: "rukmini-chhipa-demo",
      storeSlug: "bagru-indigo-demo",
      name: "Rukmini Chhipa (Demo)",
      studioName: "Bagru Vat & Block Studio — Demo Studio",
      craft: "Apparel & Handloom",
      craftSlug: "handloom-textiles",
      town: "Bagru",
      state: "Rajasthan",
      regionSlug: "north-india",
      quote: "Indigo wakes up in the morning vat; the carved teak block simply remembers the petals.",
      story: [
        "Demo studio profile showcasing Rajasthan hand-block-printed kurtas, Chanderi weaves, and mirror-embroidered accessories.",
        "Every garment is printed with carved teakwood blocks using natural indigo and pomegranate-rind mordants before hand-stitching."
      ],
      portrait: "assets/images/placeholders/portrait-2.svg",
      portraitAlt: "Illustrated portrait motif for Rukmini Chhipa demo block-print profile",
      accentPalette: "forest",
      policies: {
        dispatchDays: "Ships within 2–4 working days",
        packaging: "Folded in unbleached cotton garment bag",
        careNote: "Gentle cold hand wash inside out; dry in shade."
      }
    },
    {
      id: "art-10",
      slug: "harish-kumawat-demo",
      storeSlug: "amber-tableware-demo",
      name: "Harishchandra Kumawat (Demo)",
      studioName: "Amber Floral Tableware — Demo Studio",
      craft: "Hand-Painted Tableware",
      craftSlug: "tableware-ceramics",
      town: "Jaipur",
      state: "Rajasthan",
      regionSlug: "north-india",
      quote: "A dinner plate carries hospitality before a single dish is served upon it.",
      story: [
        "Demo studio profile representing hand-painted ivory ceramic dinner plates and glazed stoneware serving bowls.",
        "Each piece is trimmed by hand, painted freehand with cobalt and saffron mineral oxides, and lead-free glazed."
      ],
      portrait: "assets/images/placeholders/portrait-1.svg",
      portraitAlt: "Illustrated portrait motif for Harishchandra Kumawat demo tableware profile",
      accentPalette: "loom",
      policies: {
        dispatchDays: "Ships within 3–5 working days",
        packaging: "Recycled honeycomb dividers with kraft wrapping",
        careNote: "Food-safe, microwave-safe; gentle hand wash recommended."
      }
    }
  ];

  /* PERMISSION: Terracotta products (craft/barpali-products.jpg — Google Arts & Culture, Dastkari Haat Samiti); The Making terracotta step (process/terracotta-wheel.jpg — Google Arts & Culture); The Making lacquer step (process/channapatna-lathe.jpg — Google Arts & Culture). Kept on illustrative placeholders until permission arrives. */
  function steps(craftLabel, a, b, c) {
    return [
      { step: 1, title: "Raw Material Preparation", detail: "Sourcing and seasoning local materials for " + craftLabel.toLowerCase() + " in small studio batches.", image: a },
      { step: 2, title: "Hand Shaping & Structure", detail: "Primary form shaped manually on wheel, loom, lathe, or bench without factory moulds.", image: b },
      { step: 3, title: "Surface Ornament & Curing", detail: "Natural mineral slips, lac, beeswax, or hand-stitched borders applied before curing.", image: c },
      { step: 4, title: "Studio Inspection & Packing", detail: "Checked by the maker for proportion and packed in plastic-free cushioning.", image: a }
    ];
  }

  const PRODUCTS = [
    { id: "prod-01", slug: "bhujodi-terracotta-water-jug", name: "Bhujodi Slip-Painted Water Jug", craft: "Pottery & Terracotta", craftSlug: "pottery-terracotta", region: "West India", regionSlug: "west-india", artisanId: "art-1", artisanName: "Mohan Kumhar (Demo)", artisanTown: "Bhujodi, Gujarat", storeSlug: "kumhar-kiln-demo", pricePaise: 145000, stock: 9, materials: ["Alluvial river clay", "White geru mineral slip"], dimensions: "26 cm H × 16 cm Ø", weightGrams: 1180, careNote: "Soak for 12 hours before first use; rinse with clean water only.", description: "Illustrative wheel-thrown terracotta surahi jug with subtle porous cooling and hand-brushed white mineral slip rings.", images: ["assets/images/craft/pottery-vessel.jpg"], variants: [{ id: "v-01-1", label: "1.5 Litre · Natural Terracotta", pricePaise: 145000, stock: 9 }, { id: "v-01-2", label: "2.2 Litre · White Slip Band", pricePaise: 179000, stock: 4 }], makingSteps: steps("Pottery & Terracotta", "assets/images/craft/pottery-hands.jpg", "assets/images/story/hands-wet-clay.jpg", "assets/images/craft/pottery-vessel.jpg"), tags: ["terracotta", "water jug", "kitchen", "gift", "kutch"] },
    { id: "prod-02", slug: "terracotta-curd-handi-pair", name: "Unglazed Terracotta Curd Handi Set", craft: "Pottery & Terracotta", craftSlug: "pottery-terracotta", region: "West India", regionSlug: "west-india", artisanId: "art-1", artisanName: "Mohan Kumhar (Demo)", artisanTown: "Bhujodi, Gujarat", storeSlug: "kumhar-kiln-demo", pricePaise: 98000, stock: 14, materials: ["Unbleached red clay", "Fitted clay lid"], dimensions: "14 cm H × 18 cm Ø each", weightGrams: 1420, careNote: "Air-dry upside down after rinsing with baking soda.", description: "Set of two breathable clay bowls fired at low temperature to set thick homemade curd.", images: ["assets/images/catalogue/terracotta-curd-handi-pair.webp"], variants: [{ id: "v-02-1", label: "Pair of 2 (750 ml each)", pricePaise: 98000, stock: 14 }], makingSteps: steps("Terracotta Handi", "assets/images/story/earth.jpg", "assets/images/craft/pottery-hands.jpg", "assets/images/craft/pottery-vessel.jpg"), tags: ["terracotta", "kitchen", "under 1000", "gift"] },
    { id: "prod-03", slug: "fluted-terracotta-floor-planter", name: "Fluted River-Clay Floor Planter", craft: "Pottery & Terracotta", craftSlug: "pottery-terracotta", region: "West India", regionSlug: "west-india", artisanId: "art-1", artisanName: "Mohan Kumhar (Demo)", artisanTown: "Bhujodi, Gujarat", storeSlug: "kumhar-kiln-demo", pricePaise: 245000, stock: 6, materials: ["Seasoned terracotta", "Drainage saucer"], dimensions: "34 cm H × 28 cm Ø", weightGrams: 3400, careNote: "Suitable for covered balconies and sunlit living corners.", description: "Tall hand-ribbed planter thrown in two joined coils for indoor palms.", images: ["assets/images/catalogue/fluted-terracotta-floor-planter.webp"], variants: [{ id: "v-03-1", label: "Medium 34 cm", pricePaise: 245000, stock: 6 }, { id: "v-03-2", label: "Tall 42 cm", pricePaise: 315000, stock: 3 }], makingSteps: steps("Floor Planter", "assets/images/story/earth.jpg", "assets/images/story/hands-wet-clay.jpg", "assets/images/craft/pottery-vessel.jpg"), tags: ["planter", "terracotta", "living room", "home decor"] },
    { id: "prod-04", slug: "ilkal-kasuti-cotton-stole", name: "Ilkal Pit-Loom Cotton Stole", craft: "Handloom Textiles", craftSlug: "handloom-textiles", region: "South India", regionSlug: "south-india", artisanId: "art-2", artisanName: "Lakshmi Vankar (Demo)", artisanTown: "Ilkal, Karnataka", storeSlug: "vankar-pitloom-demo", pricePaise: 185000, stock: 11, materials: ["Unbleached rain-fed cotton", "Madder & indigo yarn"], dimensions: "210 cm × 68 cm", weightGrams: 240, careNote: "Gentle cold hand wash; dry flat in shade.", description: "Soft pit-loom cotton stole finished with traditional terracotta end bands and hand-knotted tassels.", images: ["assets/images/catalogue/ilkal-kasuti-cotton-stole.webp"], variants: [{ id: "v-04-1", label: "Forest & Terracotta Border", pricePaise: 185000, stock: 11 }, { id: "v-04-2", label: "Natural Ivory & Gold Border", pricePaise: 195000, stock: 5 }], makingSteps: steps("Ilkal Handloom", "assets/images/story/earth.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["handloom", "stole", "mother", "gift", "cotton"] },
    { id: "prod-05", slug: "indigo-kala-cotton-table-runner", name: "Indigo Kala Cotton Table Runner", craft: "Handloom Textiles", craftSlug: "handloom-textiles", region: "South India", regionSlug: "south-india", artisanId: "art-2", artisanName: "Lakshmi Vankar (Demo)", artisanTown: "Ilkal, Karnataka", storeSlug: "vankar-pitloom-demo", pricePaise: 135000, stock: 10, materials: ["Hand-spun kala cotton", "Natural vat indigo"], dimensions: "180 cm × 38 cm", weightGrams: 310, careNote: "Wash with pH-neutral soap; iron while slightly damp.", description: "Textured dining runner woven from coarse organic cotton yarns dyed in fermented indigo vats.", images: ["assets/images/catalogue/indigo-kala-cotton-table-runner.webp"], variants: [{ id: "v-05-1", label: "6-Seater (180 cm)", pricePaise: 135000, stock: 10 }], makingSteps: steps("Kala Cotton", "assets/images/story/earth.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["table runner", "indigo", "cotton", "dining", "gift"] },
    { id: "prod-06", slug: "handwoven-cushion-cover-duo", name: "Extra-Weft Loom Cushion Covers (Set of 2)", craft: "Handloom Textiles", craftSlug: "handloom-textiles", region: "South India", regionSlug: "south-india", artisanId: "art-2", artisanName: "Lakshmi Vankar (Demo)", artisanTown: "Ilkal, Karnataka", storeSlug: "vankar-pitloom-demo", pricePaise: 148000, stock: 8, materials: ["20s handloom cotton", "Coconut-shell buttons"], dimensions: "40 cm × 40 cm each", weightGrams: 340, careNote: "Remove filler before gentle wash; line dry.", description: "Pair of tactile loom-woven cushion covers featuring geometric extra-weft motifs.", images: ["assets/images/catalogue/handwoven-cushion-cover-duo.webp"], variants: [{ id: "v-06-1", label: "16 × 16 inch Pair", pricePaise: 148000, stock: 8 }], makingSteps: steps("Extra-Weft Weaving", "assets/images/story/earth.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["cushion", "cotton", "handloom", "living room"] },
    { id: "prod-07", slug: "mysuru-rosewood-inlay-serving-tray", name: "Mysuru Floral Inlay Serving Tray", craft: "Woodcraft & Inlay", craftSlug: "woodcraft-inlay", region: "South India", regionSlug: "south-india", artisanId: "art-6", artisanName: "Imran Sharief (Demo)", artisanTown: "Mysuru, Karnataka", storeSlug: "mysuru-inlay-demo", pricePaise: 325000, stock: 5, materials: ["Seasoned rosewood", "Contrasting hale & teak inlay", "Beeswax"], dimensions: "38 cm × 26 cm × 4 cm", weightGrams: 920, careNote: "Wipe spills immediately; avoid soaking.", description: "Deep-edged serving tray inlaid with botanical creeper motifs over seasoned timber.", images: ["assets/images/craft/rosewood-tray.jpg"], variants: [{ id: "v-07-1", label: "Rectangular 38 cm", pricePaise: 325000, stock: 5 }, { id: "v-07-2", label: "Round 32 cm", pricePaise: 295000, stock: 3 }], makingSteps: steps("Rosewood Inlay", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/rosewood-tray.jpg", "assets/images/story/home.jpg"), tags: ["woodcraft", "tray", "inlay", "mysuru", "gift"] },
    { id: "prod-08", slug: "carved-jali-spice-box", name: "Carved Timber Masala Dabba", craft: "Woodcraft & Inlay", craftSlug: "woodcraft-inlay", region: "North India", regionSlug: "north-india", artisanId: "art-6", artisanName: "Imran Sharief (Demo)", artisanTown: "Mysuru, Karnataka", storeSlug: "mysuru-inlay-demo", pricePaise: 215000, stock: 7, materials: ["Sheesham wood", "Seven removable cups", "Brass clasp"], dimensions: "21 cm Ø × 7.5 cm H", weightGrams: 840, careNote: "Keep dry; condition exterior annually with oil.", description: "Heirloom seven-compartment spice box topped with a hand-carved floral lid.", images: ["assets/images/catalogue/carved-jali-spice-box.webp"], variants: [{ id: "v-08-1", label: "7-Cup Standard", pricePaise: 215000, stock: 7 }], makingSteps: steps("Wood Carving", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/rosewood-tray.jpg", "assets/images/story/home.jpg"), tags: ["spice box", "wood", "kitchen", "mother", "gift"] },
    { id: "prod-09", slug: "turned-teak-desk-organiser", name: "Inlaid Rosewood Pen & Desk Valet", craft: "Woodcraft & Inlay", craftSlug: "woodcraft-inlay", region: "South India", regionSlug: "south-india", artisanId: "art-6", artisanName: "Imran Sharief (Demo)", artisanTown: "Mysuru, Karnataka", storeSlug: "mysuru-inlay-demo", pricePaise: 129000, stock: 12, materials: ["Reclaimed rosewood offcuts", "Natural shellac"], dimensions: "22 cm × 11 cm × 3 cm", weightGrams: 360, careNote: "Dust with dry cloth.", description: "Slim study desk tray milled from workshop offcuts with an inlaid horizon line.", images: ["assets/images/catalogue/turned-teak-desk-organiser.webp"], variants: [{ id: "v-09-1", label: "Single Valet", pricePaise: 129000, stock: 12 }], makingSteps: steps("Desk Valet", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/rosewood-tray.jpg", "assets/images/story/home.jpg"), tags: ["desk", "wood", "study", "under 1500"] },
    { id: "prod-10", slug: "bastar-dhokra-reading-lamp", name: "Bastar Lost-Wax Brass Reading Lamp", craft: "Metalwork", craftSlug: "metalwork", region: "Central India", regionSlug: "central-india", artisanId: "art-4", artisanName: "Savitri Nag (Demo)", artisanTown: "Kondagaon, Chhattisgarh", storeSlug: "bastar-waxcast-demo", pricePaise: 285000, stock: 5, materials: ["Recycled bell-metal brass", "Cotton braided cord", "Warm E27 holder"], dimensions: "29 cm H × 15 cm Ø", weightGrams: 1650, careNote: "Use LED bulb up to 9W; buff gently with dry cloth.", description: "Perforated lost-wax dhokra brass lamp base that casts geometric light across reading corners.", images: ["assets/images/catalogue/bastar-dhokra-reading-lamp.webp"], variants: [{ id: "v-10-1", label: "Table Lamp (Warm Brass)", pricePaise: 285000, stock: 5 }, { id: "v-10-2", label: "Antiqued Patina", pricePaise: 299000, stock: 3 }], makingSteps: steps("Dhokra Lamp", "assets/images/story/earth.jpg", "assets/images/craft/dhokra-lamp.jpg", "assets/images/story/home.jpg"), tags: ["brass", "lamp", "reading corner", "under 3000", "dhokra"] },
    { id: "prod-11", slug: "hammered-brass-urli-bowl", name: "Hand-Hammered Brass Floating Urli", craft: "Metalwork", craftSlug: "metalwork", region: "North India", regionSlug: "north-india", artisanId: "art-4", artisanName: "Savitri Nag (Demo)", artisanTown: "Kondagaon, Chhattisgarh", storeSlug: "bastar-waxcast-demo", pricePaise: 239000, stock: 8, materials: ["Heavy-gauge brass sheet"], dimensions: "26 cm Ø × 9 cm H", weightGrams: 1320, careNote: "Dry thoroughly after floating flowers.", description: "Wide-rimmed entryway brass vessel textured with rhythmic hammer blows.", images: ["assets/images/catalogue/hammered-brass-urli-bowl.webp"], variants: [{ id: "v-11-1", label: "26 cm Entryway Size", pricePaise: 239000, stock: 8 }], makingSteps: steps("Hammered Brass", "assets/images/story/earth.jpg", "assets/images/craft/dhokra-lamp.jpg", "assets/images/story/home.jpg"), tags: ["brass", "urli", "home decor", "mother", "gift"] },
    { id: "prod-12", slug: "dhokra-tea-light-diya-pair", name: "Dhokra Coiled Brass Diya Pair", craft: "Metalwork", craftSlug: "metalwork", region: "Central India", regionSlug: "central-india", artisanId: "art-4", artisanName: "Savitri Nag (Demo)", artisanTown: "Kondagaon, Chhattisgarh", storeSlug: "bastar-waxcast-demo", pricePaise: 115000, stock: 16, materials: ["Lost-wax cast brass"], dimensions: "9 cm Ø × 6 cm H each", weightGrams: 480, careNote: "Clean residual oil or wax with warm water.", description: "Pair of solid cast oil-and-tealight lamps framed in concentric wax-thread spirals.", images: ["assets/images/catalogue/dhokra-tea-light-diya-pair.webp"], variants: [{ id: "v-12-1", label: "Set of 2", pricePaise: 115000, stock: 16 }], makingSteps: steps("Dhokra Diya", "assets/images/story/earth.jpg", "assets/images/craft/dhokra-lamp.jpg", "assets/images/story/home.jpg"), tags: ["brass", "diya", "lamp", "under 1500", "gift"] },
    { id: "prod-13", slug: "channapatna-nesting-dolls", name: "Channapatna Natural-Lac Nesting Set", craft: "Lacquer & Toys", craftSlug: "lacquer-toys", region: "South India", regionSlug: "south-india", artisanId: "art-3", artisanName: "Rafiq Ahmad (Demo)", artisanTown: "Channapatna, Karnataka", storeSlug: "hale-lathe-demo", pricePaise: 119000, stock: 15, materials: ["Hale wood (Wrightia tinctoria)", "Turmeric & kumkum lac"], dimensions: "Largest 15 cm H × 6.5 cm Ø", weightGrams: 390, careNote: "Non-toxic natural dyes; wipe dry after play.", description: "Five-piece hand-turned nesting stack coloured solely with plant pigments.", images: ["assets/images/catalogue/channapatna-nesting-dolls.webp"], variants: [{ id: "v-13-1", label: "5-Piece Set", pricePaise: 119000, stock: 15 }], makingSteps: steps("Channapatna Lacquer", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/lacquer-nesting.jpg", "assets/images/craft/channapatna-toys.jpg"), tags: ["channapatna", "toys", "lacquer", "children", "under 1500"] },
    { id: "prod-14", slug: "lacquer-spice-mortar-pestle", name: "Turned Hale-Wood Mortar & Spice Bowl", craft: "Lacquer & Toys", craftSlug: "lacquer-toys", region: "South India", regionSlug: "south-india", artisanId: "art-3", artisanName: "Rafiq Ahmad (Demo)", artisanTown: "Channapatna, Karnataka", storeSlug: "hale-lathe-demo", pricePaise: 89000, stock: 12, materials: ["Seasoned hale wood", "Natural beeswax exterior"], dimensions: "11 cm Ø × 9 cm H", weightGrams: 310, careNote: "Interior is raw sanded wood for dry spices; keep dry.", description: "Compact lathe-turned dry condiment bowl with terracotta-lacquered band.", images: ["assets/images/catalogue/lacquer-spice-mortar-pestle.webp"], variants: [{ id: "v-14-1", label: "Terracotta Rim", pricePaise: 89000, stock: 12 }], makingSteps: steps("Wood Turning", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/lacquer-nesting.jpg", "assets/images/craft/channapatna-toys.jpg"), tags: ["lacquer", "kitchen", "under 1000", "channapatna"] },
    { id: "prod-15", slug: "channapatna-balance-ring-stacker", name: "Botanical Ring Stacker Toy", craft: "Lacquer & Toys", craftSlug: "lacquer-toys", region: "South India", regionSlug: "south-india", artisanId: "art-3", artisanName: "Rafiq Ahmad (Demo)", artisanTown: "Channapatna, Karnataka", storeSlug: "hale-lathe-demo", pricePaise: 95000, stock: 18, materials: ["Hale wood", "Vegetable-dyed shellac"], dimensions: "18 cm H × 10 cm base", weightGrams: 420, careNote: "Rounded splinter-free edges for toddlers 18m+.", description: "Classic seven-ring wooden stacker finished in indigo, ochre, and forest green lac.", images: ["assets/images/catalogue/channapatna-balance-ring-stacker.webp"], variants: [{ id: "v-15-1", label: "7-Ring Earth Palette", pricePaise: 95000, stock: 18 }], makingSteps: steps("Ring Stacker", "assets/images/craft/workshop-tools.jpg", "assets/images/craft/lacquer-nesting.jpg", "assets/images/craft/channapatna-toys.jpg"), tags: ["toys", "wooden", "children", "under 1000"] },
    { id: "prod-16", slug: "raghurajpur-tree-of-life-pattachitra", name: "Tree of Life Pattachitra Scroll", craft: "Folk Painting", craftSlug: "folk-painting", region: "East India", regionSlug: "east-india", artisanId: "art-5", artisanName: "Gopal Maharana (Demo)", artisanTown: "Raghurajpur, Odisha", storeSlug: "raghuraj-scrolls-demo", pricePaise: 340000, stock: 4, materials: ["Tamarind-primed cotton patta", "Stone & lampblack pigments"], dimensions: "45 cm × 60 cm (unframed)", weightGrams: 190, careNote: "Frame behind UV glass; do not fold.", description: "Hand-burnished cotton canvas painted with natural mineral pigments depicting intertwining botanical motifs.", images: ["assets/images/craft/pattachitra-scroll.jpg"], variants: [{ id: "v-16-1", label: "45 × 60 cm Unframed", pricePaise: 340000, stock: 4 }], makingSteps: steps("Pattachitra", "assets/images/story/earth.jpg", "assets/images/craft/pattachitra-scroll.jpg", "assets/images/story/home.jpg"), tags: ["painting", "pattachitra", "wall art", "odisha"] },
    { id: "prod-17", slug: "palm-leaf-engraved-triptych", name: "Etched Palm-Leaf Monsoon Triptych", craft: "Folk Painting", craftSlug: "folk-painting", region: "East India", regionSlug: "east-india", artisanId: "art-5", artisanName: "Gopal Maharana (Demo)", artisanTown: "Raghurajpur, Odisha", storeSlug: "raghuraj-scrolls-demo", pricePaise: 165000, stock: 6, materials: ["Cured talapatra palm leaf", "Turmeric & soot ink", "Cotton thread"], dimensions: "32 cm × 18 cm (opened)", weightGrams: 120, careNote: "Keep away from damp walls.", description: "Folding talapatra palm-leaf accordion incised with an iron stylus and rubbed with lampblack paste.", images: ["assets/images/catalogue/palm-leaf-engraved-triptych.webp"], variants: [{ id: "v-17-1", label: "3-Panel Folding", pricePaise: 165000, stock: 6 }], makingSteps: steps("Palm-Leaf Etching", "assets/images/story/earth.jpg", "assets/images/craft/pattachitra-scroll.jpg", "assets/images/story/home.jpg"), tags: ["painting", "palm leaf", "gift", "under 2000"] },
    { id: "prod-18", slug: "natural-ochre-folk-study-miniature", name: "Ochre & Indigo Village Calendar Miniature", craft: "Folk Painting", craftSlug: "folk-painting", region: "East India", regionSlug: "east-india", artisanId: "art-5", artisanName: "Gopal Maharana (Demo)", artisanTown: "Raghurajpur, Odisha", storeSlug: "raghuraj-scrolls-demo", pricePaise: 125000, stock: 9, materials: ["Handmade cotton rag paper", "Earth ochre", "Natural indigo"], dimensions: "25 cm × 32 cm", weightGrams: 95, careNote: "Ships flat between archival boards.", description: "Intimate study painted on thick deckle-edged rag paper celebrating seasonal harvest rhythms.", images: ["assets/images/catalogue/natural-ochre-folk-study-miniature.webp"], variants: [{ id: "v-18-1", label: "25 × 32 cm Archival Paper", pricePaise: 125000, stock: 9 }], makingSteps: steps("Miniature Brushwork", "assets/images/story/earth.jpg", "assets/images/craft/pattachitra-scroll.jpg", "assets/images/story/home.jpg"), tags: ["painting", "wall art", "under 1500", "gift"] },
    { id: "prod-19", slug: "tarakasi-silver-filigree-jhumkas", name: "Tarakasi Fine-Wire Filigree Earrings", craft: "Jewellery", craftSlug: "jewellery", region: "East India", regionSlug: "east-india", artisanId: "art-7", artisanName: "Meera Behera (Demo)", artisanTown: "Cuttack, Odisha", storeSlug: "cuttack-silver-demo", pricePaise: 265000, stock: 7, materials: ["92.5 sterling silver wire", "Push-back silver posts"], dimensions: "4.2 cm drop · 9 g pair", weightGrams: 9, careNote: "Store in included anti-tarnish cloth pouch.", description: "Feather-light filigree drops woven from hair-thin twisted silver threads into arched lotus petals.", images: ["assets/images/catalogue/tarakasi-silver-filigree-jhumkas.webp"], variants: [{ id: "v-19-1", label: "Oxidised Sterling Silver", pricePaise: 265000, stock: 7 }], makingSteps: steps("Silver Filigree", "assets/images/craft/filigree-jewellery.jpg", "assets/images/craft/jewellery.jpg", "assets/images/story/home.jpg"), tags: ["jewellery", "silver", "earrings", "mother", "gift"] },
    { id: "prod-20", slug: "kiln-fired-terracotta-bead-necklace", name: "Kiln-Fired Terracotta & Brass Necklace", craft: "Jewellery", craftSlug: "jewellery", region: "East India", regionSlug: "east-india", artisanId: "art-7", artisanName: "Meera Behera (Demo)", artisanTown: "Cuttack, Odisha", storeSlug: "cuttack-silver-demo", pricePaise: 94000, stock: 13, materials: ["Hand-rolled clay beads", "Hammered brass pendant", "Cotton cord"], dimensions: "Adjustable 44–56 cm", weightGrams: 48, careNote: "Keep dry; adjust cotton slider gently.", description: "Lightweight everyday collar pairing smoke-cured clay beads with an arched brass centrepiece.", images: ["assets/images/catalogue/kiln-fired-terracotta-bead-necklace.webp"], variants: [{ id: "v-20-1", label: "Terracotta & Smoked Black", pricePaise: 94000, stock: 13 }], makingSteps: steps("Terracotta Jewellery", "assets/images/story/earth.jpg", "assets/images/craft/filigree-jewellery.jpg", "assets/images/craft/jewellery.jpg"), tags: ["jewellery", "necklace", "terracotta", "under 1000", "gift"] },
    { id: "prod-21", slug: "forged-brass-cuff-bracelet", name: "Hand-Forged Brass Ripple Cuff", craft: "Traditional Jewellery", craftSlug: "jewellery", region: "Central India", regionSlug: "central-india", artisanId: "art-7", artisanName: "Meera Behera (Demo)", artisanTown: "Cuttack, Odisha", storeSlug: "cuttack-silver-demo", pricePaise: 129000, stock: 10, materials: ["Solid forged brass"], dimensions: "Open cuff · 6.2 cm inner width", weightGrams: 34, careNote: "Warm brass ages naturally.", description: "Gently tapered wrist cuff stamped by hand with fine linear grooves along both edges.", images: ["assets/images/catalogue/forged-brass-cuff-bracelet.webp"], variants: [{ id: "v-21-1", label: "Adjustable Free Size", pricePaise: 129000, stock: 10 }], makingSteps: steps("Brass Forging", "assets/images/craft/dhokra-lamp.jpg", "assets/images/craft/filigree-jewellery.jpg", "assets/images/story/home.jpg"), tags: ["jewellery", "brass", "bracelet", "under 1500"] },
    { id: "prod-22", slug: "assam-split-bamboo-pendant-lamp", name: "Barpeta Split-Bamboo Dome Pendant", craft: "Home Décor & Cane", craftSlug: "home-decor", region: "North-East India", regionSlug: "north-east-india", artisanId: "art-8", artisanName: "Bina Kalita (Demo)", artisanTown: "Barpeta, Assam", storeSlug: "brahmaputra-cane-demo", pricePaise: 249000, stock: 7, materials: ["Smoke-cured Assam bamboo", "Rattan rim", "1.5 m cotton cord"], dimensions: "38 cm Ø × 28 cm H", weightGrams: 560, careNote: "Use with warm LED bulb only; dust with soft brush.", description: "Openwork bamboo-strip shade that filters overhead light into soft diagonal patterns over dining tables.", images: ["assets/images/catalogue/assam-split-bamboo-pendant-lamp.webp"], variants: [{ id: "v-22-1", label: "38 cm Shade + Cord Kit", pricePaise: 249000, stock: 7 }, { id: "v-22-2", label: "48 cm Large Dining Shade", pricePaise: 319000, stock: 3 }], makingSteps: steps("Bamboo Lantern", "assets/images/regions/north-east.jpg", "assets/images/craft/bamboo-lantern.jpg", "assets/images/story/home.jpg"), tags: ["bamboo", "lamp", "pendant", "home decor", "assam", "under 3000"] },
    { id: "prod-23", slug: "cane-woven-bread-storage-basket", name: "Cane & Bamboo Coiled Bread Basket", craft: "Home Décor & Cane", craftSlug: "home-decor", region: "North-East India", regionSlug: "north-east-india", artisanId: "art-8", artisanName: "Bina Kalita (Demo)", artisanTown: "Barpeta, Assam", storeSlug: "brahmaputra-cane-demo", pricePaise: 109000, stock: 14, materials: ["Split rattan cane", "Natural bamboo base"], dimensions: "28 cm Ø × 9 cm H", weightGrams: 290, careNote: "Wipe with damp cloth and air-dry completely.", description: "Sturdy double-rim cane basket bound with fine split-rattan lashings.", images: ["assets/images/catalogue/cane-woven-bread-storage-basket.webp"], variants: [{ id: "v-23-1", label: "28 cm Round", pricePaise: 109000, stock: 14 }], makingSteps: steps("Cane Coiling", "assets/images/regions/north-east.jpg", "assets/images/craft/bamboo-lantern.jpg", "assets/images/story/home.jpg"), tags: ["bamboo", "cane", "basket", "home decor", "under 1500"] },
    { id: "prod-24", slug: "sabai-woven-wall-platter-trio", name: "Woven Grass & Cane Wall Platter Trio", craft: "Home Décor & Cane", craftSlug: "home-decor", region: "North-East India", regionSlug: "north-east-india", artisanId: "art-8", artisanName: "Bina Kalita (Demo)", artisanTown: "Barpeta, Assam", storeSlug: "brahmaputra-cane-demo", pricePaise: 189000, stock: 6, materials: ["Sun-dried river grass", "Natural-dyed cane"], dimensions: "35 cm, 28 cm, and 22 cm Ø", weightGrams: 540, careNote: "Built-in braided hanging loops on reverse.", description: "Graduated set of three hand-coiled decorative wall plates featuring indigo and saffron bands.", images: ["assets/images/catalogue/sabai-woven-wall-platter-trio.webp"], variants: [{ id: "v-24-1", label: "Set of 3 Graduated Sizes", pricePaise: 189000, stock: 6 }], makingSteps: steps("Wall Platter Coiling", "assets/images/regions/north-east.jpg", "assets/images/craft/bamboo-lantern.jpg", "assets/images/story/home.jpg"), tags: ["wall decor", "bamboo", "home decor", "gift", "under 2000"] },
    { id: "prod-25", slug: "bagru-indigo-block-printed-kurta", name: "Bagru Indigo Block-Printed Cotton Kurta", craft: "Apparel & Handloom", craftSlug: "handloom-textiles", region: "North India", regionSlug: "north-india", artisanId: "art-9", artisanName: "Rukmini Chhipa (Demo)", artisanTown: "Bagru, Rajasthan", storeSlug: "bagru-indigo-demo", pricePaise: 225000, stock: 12, materials: ["Handspun slub cotton", "Natural fermented indigo", "Hand-stitched kantha placket"], dimensions: "Sizes S / M / L / XL", weightGrams: 280, careNote: "Cold gentle wash inside out; dry in shade.", description: "Illustrative hand-block-printed indigo cotton kurta accented with crisp floral motifs and fine white hand-running stitches along the collar.", images: ["assets/images/craft/indigo-kurta.jpg"], variants: [{ id: "v-25-1", label: "Medium (38–40 in)", pricePaise: 225000, stock: 6 }, { id: "v-25-2", label: "Large (42 in)", pricePaise: 225000, stock: 6 }], makingSteps: steps("Bagru Block Print", "assets/images/craft/indigo-kurta.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["kurta", "clothing", "indigo", "block print", "apparel", "traditional", "gift"] },
    { id: "prod-26", slug: "chanderi-handwoven-zari-saree", name: "Chanderi Handwoven Silk-Cotton Zari Saree", craft: "Apparel & Handloom", craftSlug: "handloom-textiles", region: "Central India", regionSlug: "central-india", artisanId: "art-2", artisanName: "Lakshmi Vankar (Demo)", artisanTown: "Ilkal, Karnataka", storeSlug: "vankar-pitloom-demo", pricePaise: 485000, stock: 4, materials: ["Mulberry silk warp", "Combed cotton weft", "Tested gold zari border"], dimensions: "5.5 m saree + 0.9 m blouse piece", weightGrams: 410, careNote: "Dry clean recommended; store folded in unbleached muslin.", description: "Luminous ivory and midnight-indigo handwoven silk-cotton saree edged with woven champagne-gold zari borders and knotted tassels.", images: ["assets/images/craft/handwoven-saree.jpg"], variants: [{ id: "v-26-1", label: "Midnight Indigo & Ivory (6.4 m)", pricePaise: 485000, stock: 4 }], makingSteps: steps("Chanderi Handloom", "assets/images/craft/handwoven-saree.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["saree", "clothing", "handloom", "zari", "mother", "wedding", "gift"] },
    { id: "prod-27", slug: "kutch-embroidered-cotton-dupatta", name: "Kutch Embroidered Border Silk-Cotton Dupatta", craft: "Apparel & Handloom", craftSlug: "handloom-textiles", region: "West India", regionSlug: "west-india", artisanId: "art-9", artisanName: "Rukmini Chhipa (Demo)", artisanTown: "Bagru, Rajasthan", storeSlug: "bagru-indigo-demo", pricePaise: 195000, stock: 9, materials: ["Unbleached tussar-cotton", "Hand-embroidered floral pallu"], dimensions: "240 cm × 90 cm", weightGrams: 220, careNote: "Steam gently on reverse; avoid direct bleach.", description: "Airy handloom dupatta framed by fine botanical threadwork and an indigo-gold woven selvedge.", images: ["assets/images/catalogue/kutch-embroidered-cotton-dupatta.webp"], variants: [{ id: "v-27-1", label: "Ivory & Indigo Pallu", pricePaise: 195000, stock: 9 }], makingSteps: steps("Hand Embroidery", "assets/images/craft/handwoven-saree.jpg", "assets/images/craft/indigo-kurta.jpg", "assets/images/story/home.jpg"), tags: ["dupatta", "clothing", "embroidery", "gift", "mother", "under 2000"] },
    { id: "prod-28", slug: "jaipur-blue-floral-dinner-plates", name: "Jaipur Hand-Painted Floral Dinner Plates (Set of 4)", craft: "Hand-Painted Tableware", craftSlug: "tableware-ceramics", region: "North India", regionSlug: "north-india", artisanId: "art-10", artisanName: "Harishchandra Kumawat (Demo)", artisanTown: "Jaipur, Rajasthan", storeSlug: "amber-tableware-demo", pricePaise: 265000, stock: 8, materials: ["Speckled stoneware clay", "Cobalt & saffron mineral oxides", "Lead-free satin glaze"], dimensions: "27 cm Ø dinner plates (set of 4)", weightGrams: 2200, careNote: "Food-safe, dishwasher-gentle, microwave-safe.", description: "Four artisanal stoneware dinner plates brushed freehand with cobalt-blue foliage and saffron blossoms along warm ivory rims.", images: ["assets/images/catalogue/jaipur-blue-floral-dinner-plates.webp"], variants: [{ id: "v-28-1", label: "Set of 4 Dinner Plates (27 cm)", pricePaise: 265000, stock: 8 }, { id: "v-28-2", label: "6-Piece Host Set (4 Plates + 2 Bowls)", pricePaise: 389000, stock: 4 }], makingSteps: steps("Hand-Painted Tableware", "assets/images/craft/painted-plates.jpg", "assets/images/story/atelier-lifestyle.jpg", "assets/images/story/home.jpg"), tags: ["plates", "dinner plates", "tableware", "dining", "hand-painted", "gift", "under 3000"] },
    { id: "prod-29", slug: "studio-floral-stoneware-bowls", name: "Hand-Painted Botanical Serving Bowls (Pair)", craft: "Hand-Painted Tableware", craftSlug: "tableware-ceramics", region: "North India", regionSlug: "north-india", artisanId: "art-10", artisanName: "Harishchandra Kumawat (Demo)", artisanTown: "Jaipur, Rajasthan", storeSlug: "amber-tableware-demo", pricePaise: 158000, stock: 11, materials: ["Speckled stoneware", "Cobalt & ochre hand brushwork"], dimensions: "16 cm Ø × 8 cm H each", weightGrams: 890, careNote: "Food-safe glaze; avoid thermal shock.", description: "Deep-walled serving bowls painted outside and along the rim with matching cobalt-and-saffron florals.", images: ["assets/images/catalogue/studio-floral-stoneware-bowls.webp"], variants: [{ id: "v-29-1", label: "Pair of 2 Bowls (550 ml each)", pricePaise: 158000, stock: 11 }], makingSteps: steps("Stoneware Bowls", "assets/images/craft/painted-plates.jpg", "assets/images/craft/pottery-hands.jpg", "assets/images/story/home.jpg"), tags: ["bowl", "tableware", "plates", "dining", "under 2000", "gift"] },
    { id: "prod-30", slug: "lambani-embroidered-cane-tote", name: "Lambani Embroidered Cotton & Cane Tote", craft: "Handcrafted Bags", craftSlug: "handcrafted-bags", region: "South India", regionSlug: "south-india", artisanId: "art-2", artisanName: "Lakshmi Vankar (Demo)", artisanTown: "Ilkal, Karnataka", storeSlug: "vankar-pitloom-demo", pricePaise: 219000, stock: 7, materials: ["Heavy handloom canvas", "Hand mirrorwork embroidery", "Woven rattan handles"], dimensions: "34 cm H × 30 cm W × 12 cm D", weightGrams: 460, careNote: "Spot clean with mild soap; keep cane handles dry.", description: "Structured everyday artisan tote framed in indigo piping with dense geometric embroidery and coiled rattan handles.", images: ["assets/images/craft/embroidered-bag.jpg"], variants: [{ id: "v-30-1", label: "Natural Canvas & Indigo Trim", pricePaise: 219000, stock: 7 }], makingSteps: steps("Embroidered Tote", "assets/images/craft/embroidered-bag.jpg", "assets/images/craft/handloom-stole.jpg", "assets/images/story/home.jpg"), tags: ["bag", "tote", "handbag", "embroidery", "karnataka", "gift"] },
    { id: "prod-31", slug: "indigo-stitch-artisan-sling-bag", name: "Indigo Craft Sling & Everyday Crossbody", craft: "Handcrafted Bags", craftSlug: "handcrafted-bags", region: "West India", regionSlug: "west-india", artisanId: "art-9", artisanName: "Rukmini Chhipa (Demo)", artisanTown: "Bagru, Rajasthan", storeSlug: "bagru-indigo-demo", pricePaise: 139000, stock: 12, materials: ["Quilted handloom cotton", "Woven cotton strap", "Brass buckle"], dimensions: "24 cm × 20 cm × 7 cm", weightGrams: 270, careNote: "Spot clean or gentle cold wash.", description: "Compact crossbody bag combining embroidered canvas panels with an adjustable indigo-edged woven strap.", images: ["assets/images/catalogue/indigo-stitch-artisan-sling-bag.webp"], variants: [{ id: "v-31-1", label: "Crossbody Standard", pricePaise: 139000, stock: 12 }], makingSteps: steps("Crossbody Bag", "assets/images/craft/embroidered-bag.jpg", "assets/images/craft/indigo-kurta.jpg", "assets/images/story/home.jpg"), tags: ["bag", "sling", "handbag", "under 1500", "gift"] },
    { id: "prod-32", slug: "royal-antique-gold-pearl-jhumkas", name: "Antique-Gold Granulated Pearl Jhumkas", craft: "Traditional Jewellery", craftSlug: "jewellery", region: "East India", regionSlug: "east-india", artisanId: "art-7", artisanName: "Meera Behera (Demo)", artisanTown: "Cuttack, Odisha", storeSlug: "cuttack-silver-demo", pricePaise: 189000, stock: 9, materials: ["22k gold-plated silver-alloy", "Hand-strung freshwater pearl drops"], dimensions: "4.8 cm drop · 14 g pair", weightGrams: 14, careNote: "Store in dry pouch; avoid perfume contact.", description: "Classic temple-inspired dome jhumkas crafted with fine wire granulation and a garland of tiny freshwater pearls.", images: ["assets/images/catalogue/royal-antique-gold-pearl-jhumkas.webp"], variants: [{ id: "v-32-1", label: "Antique Gold & Pearl", pricePaise: 189000, stock: 9 }], makingSteps: steps("Jhumka Filigree", "assets/images/craft/golden-jhumkas.jpg", "assets/images/craft/filigree-jewellery.jpg", "assets/images/story/home.jpg"), tags: ["jewellery", "jhumka", "earrings", "gold", "mother", "gift", "under 2000"] },
    {
      "id": "prod-33",
      "slug": "bagru-teal-mens-kurta",
      "name": "Men’s Teal Block-Print Kurta",
      "collection": "menswear",
      "garment": "long kurta",
      "craft": "Apparel & Handloom",
      "craftSlug": "handloom-textiles",
      "artisanId": "art-9",
      "artisanName": "Rukmini Chhipa (Demo)",
      "artisanTown": "Bagru, Rajasthan",
      "storeSlug": "bagru-indigo-demo",
      "region": "North India",
      "regionSlug": "north-india",
      "pricePaise": 249000,
      "stock": 15,
      "materials": [
        "Cotton cambric",
        "Hand block print"
      ],
      "dimensions": "S–XXL · Body chest 36–44 in",
      "weightGrams": 320,
      "careNote": "Wash separately in cold water and dry in the shade.",
      "description": "A band collar and tiny cream diamonds frame this knee-length teal cotton kurta. Pair it with straight ivory trousers.",
      "images": [
        "assets/images/catalogue/bagru-teal-mens-kurta.webp"
      ],
      "tags": [
        "menswear",
        "men",
        "clothing",
        "apparel",
        "cotton",
        "gift",
        "long",
        "kurta",
        "hand",
        "block",
        "print",
        "bagru",
        "teal",
        "mens"
      ],
      "variants": [
        {
          "id": "v-33-1",
          "label": "S · 36 in",
          "pricePaise": 249000,
          "stock": 3
        },
        {
          "id": "v-33-2",
          "label": "M · 38 in",
          "pricePaise": 249000,
          "stock": 3
        },
        {
          "id": "v-33-3",
          "label": "L · 40 in",
          "pricePaise": 249000,
          "stock": 3
        },
        {
          "id": "v-33-4",
          "label": "XL · 42 in",
          "pricePaise": 249000,
          "stock": 3
        },
        {
          "id": "v-33-5",
          "label": "XXL · 44 in",
          "pricePaise": 249000,
          "stock": 3
        }
      ],
      makingSteps: steps("long kurta", "assets/images/catalogue/bagru-teal-mens-kurta.webp", "assets/images/craft/workshop-tools.jpg", "assets/images/catalogue/bagru-teal-mens-kurta.webp")
    },
    {
      "id": "prod-34",
      "slug": "rust-block-print-mens-shirt",
      "name": "Men’s Rust Block-Print Shirt",
      "collection": "menswear",
      "garment": "shirt",
      "craft": "Apparel & Handloom",
      "craftSlug": "handloom-textiles",
      "artisanId": "art-9",
      "artisanName": "Rukmini Chhipa (Demo)",
      "artisanTown": "Bagru, Rajasthan",
      "storeSlug": "bagru-indigo-demo",
      "region": "North India",
      "regionSlug": "north-india",
      "pricePaise": 169000,
      "stock": 15,
      "materials": [
        "Cotton poplin",
        "Hand block print"
      ],
      "dimensions": "S–XXL · Body chest 36–44 in",
      "weightGrams": 200,
      "careNote": "Wash separately in cold water and dry in the shade.",
      "description": "A short-sleeved shirt with a relaxed camp collar and a repeating rust and cream geometric print.",
      "images": [
        "assets/images/catalogue/rust-block-print-mens-shirt.webp"
      ],
      "tags": [
        "menswear",
        "men",
        "clothing",
        "apparel",
        "cotton",
        "gift",
        "shirt",
        "hand",
        "block",
        "print",
        "rust",
        "mens"
      ],
      "variants": [
        {
          "id": "v-34-1",
          "label": "S · 36 in",
          "pricePaise": 169000,
          "stock": 3
        },
        {
          "id": "v-34-2",
          "label": "M · 38 in",
          "pricePaise": 169000,
          "stock": 3
        },
        {
          "id": "v-34-3",
          "label": "L · 40 in",
          "pricePaise": 169000,
          "stock": 3
        },
        {
          "id": "v-34-4",
          "label": "XL · 42 in",
          "pricePaise": 169000,
          "stock": 3
        },
        {
          "id": "v-34-5",
          "label": "XXL · 44 in",
          "pricePaise": 169000,
          "stock": 3
        }
      ],
      makingSteps: steps("shirt", "assets/images/catalogue/rust-block-print-mens-shirt.webp", "assets/images/craft/workshop-tools.jpg", "assets/images/catalogue/rust-block-print-mens-shirt.webp")
    },
    {
      "id": "prod-35",
      "slug": "ilkal-mens-nehru-jacket",
      "name": "Men’s Handloom Nehru Jacket",
      "collection": "menswear",
      "garment": "jacket",
      "craft": "Apparel & Handloom",
      "craftSlug": "handloom-textiles",
      "artisanId": "art-2",
      "artisanName": "Lakshmi Vankar (Demo)",
      "artisanTown": "Ilkal, Karnataka",
      "storeSlug": "vankar-pitloom-demo",
      "region": "South India",
      "regionSlug": "south-india",
      "pricePaise": 329000,
      "stock": 15,
      "materials": [
        "Handwoven cotton",
        "Cotton lining"
      ],
      "dimensions": "S–XXL · Body chest 36–44 in",
      "weightGrams": 420,
      "careNote": "Dry clean only. Store on a hanger.",
      "description": "A sleeveless oatmeal cotton jacket with a stand collar, narrow woven stripes and welt pockets. The white kurta is styled separately.",
      "images": [
        "assets/images/catalogue/ilkal-mens-nehru-jacket.webp"
      ],
      "tags": [
        "menswear",
        "men",
        "clothing",
        "apparel",
        "cotton",
        "gift",
        "jacket",
        "lining",
        "ilkal",
        "mens",
        "nehru"
      ],
      "variants": [
        {
          "id": "v-35-1",
          "label": "S · 36 in",
          "pricePaise": 329000,
          "stock": 3
        },
        {
          "id": "v-35-2",
          "label": "M · 38 in",
          "pricePaise": 329000,
          "stock": 3
        },
        {
          "id": "v-35-3",
          "label": "L · 40 in",
          "pricePaise": 329000,
          "stock": 3
        },
        {
          "id": "v-35-4",
          "label": "XL · 42 in",
          "pricePaise": 329000,
          "stock": 3
        },
        {
          "id": "v-35-5",
          "label": "XXL · 44 in",
          "pricePaise": 329000,
          "stock": 3
        }
      ],
      makingSteps: steps("jacket", "assets/images/catalogue/ilkal-mens-nehru-jacket.webp", "assets/images/craft/workshop-tools.jpg", "assets/images/catalogue/ilkal-mens-nehru-jacket.webp")
    },
    {
      "id": "prod-36",
      "slug": "sage-mens-short-kurta",
      "name": "Men’s Sage Stripe Short Kurta",
      "collection": "menswear",
      "garment": "short kurta",
      "craft": "Apparel & Handloom",
      "craftSlug": "handloom-textiles",
      "artisanId": "art-2",
      "artisanName": "Lakshmi Vankar (Demo)",
      "artisanTown": "Ilkal, Karnataka",
      "storeSlug": "vankar-pitloom-demo",
      "region": "South India",
      "regionSlug": "south-india",
      "pricePaise": 189000,
      "stock": 15,
      "materials": [
        "Handloom cotton",
        "Woven stripes"
      ],
      "dimensions": "S–XXL · Body chest 36–44 in",
      "weightGrams": 245,
      "careNote": "Wash separately in cold water and dry in the shade.",
      "description": "Fine ivory stripes run through sage cotton. The easy hip-length cut works with rolled sleeves and everyday trousers.",
      "images": [
        "assets/images/catalogue/sage-mens-short-kurta.webp"
      ],
      "tags": [
        "menswear",
        "men",
        "clothing",
        "apparel",
        "cotton",
        "gift",
        "short",
        "kurta",
        "woven",
        "stripes",
        "sage",
        "mens"
      ],
      "variants": [
        {
          "id": "v-36-1",
          "label": "S · 36 in",
          "pricePaise": 189000,
          "stock": 3
        },
        {
          "id": "v-36-2",
          "label": "M · 38 in",
          "pricePaise": 189000,
          "stock": 3
        },
        {
          "id": "v-36-3",
          "label": "L · 40 in",
          "pricePaise": 189000,
          "stock": 3
        },
        {
          "id": "v-36-4",
          "label": "XL · 42 in",
          "pricePaise": 189000,
          "stock": 3
        },
        {
          "id": "v-36-5",
          "label": "XXL · 44 in",
          "pricePaise": 189000,
          "stock": 3
        }
      ],
      makingSteps: steps("short kurta", "assets/images/catalogue/sage-mens-short-kurta.webp", "assets/images/craft/workshop-tools.jpg", "assets/images/catalogue/sage-mens-short-kurta.webp")
    }
  ];

  const THREAD_CHAPTERS = [
    { id: "earth", chapter: "Chapter I · Earth", title: "Raw clay, rain-fed fibre, and seasoned timber", summary: "Every piece begins outdoors—river-bank clay cured under sun, organic kala cotton spun from dryland bolls, or bamboo split along the morning grain.", image: "assets/images/story/earth.jpg", imageAlt: "Illustrative layered earth and raw terracotta strata", tagLabel: "Illustrative" },
    { id: "hand", chapter: "Chapter II · Hand", title: "Rhythm measured in breath, pedal, and chisel", summary: "No mould replaces the quiet precision of a potter's thumb, a weaver's four-pedal rhythm, or beeswax coiled around a clay core.", image: "assets/images/story/hands-wet-clay.jpg", imageAlt: "Hands coated in wet slip clay shaping a vessel on a wheel", tagLabel: "Illustrative" },
    { id: "home", chapter: "Chapter III · Home", title: "Objects built to age well in lived-in rooms", summary: "Made to cool water on a kitchen counter, warm a reading corner with brass light, and carry the maker's name long after unboxing.", image: "assets/images/story/home.jpg", imageAlt: "Illustrative sunlit arch niche holding a brass vessel", tagLabel: "Illustrative" }
  ];

  const STORIES = [
    {
      slug: "field-notes-from-channapatna-lathes",
      eyebrow: "Field Note · South India",
      title: "How Natural Lac Fuses onto Spinning Hale Wood",
      subtitle: "Documenting how plant dyes and kewda leaves replace synthetic paint in Channapatna.",
      readTime: "4 min read",
      artisanSlug: "rafiq-channapatna-demo",
      image: "assets/images/craft/channapatna-toys.jpg",
      paragraphs: [
        "This editorial template documents the community fieldwork structure for our VTU Local Artisan and Handicraft Marketplace project.",
        "In Channapatna, seasoned Wrightia tinctoria logs are mounted on high-speed lathes. Artisans press shellac blended with turmeric, indigo, or kumkum directly against the spinning timber—using friction heat to melt colour into the grain.",
        "The final polish comes from dried screwpine leaves held lightly against the surface until a soft, food-safe sheen emerges."
      ]
    },
    {
      slug: "why-every-piece-carries-its-makers-name",
      eyebrow: "Community Mission · Tapy store",
      title: "Why Every Piece Carries Its Maker's Name",
      subtitle: "Moving traditional Indian crafts beyond anonymous middlemen listings.",
      readTime: "3 min read",
      artisanSlug: "lakshmi-vankar-demo",
      image: "assets/images/craft/handloom-stole.jpg",
      paragraphs: [
        "Across online marketplaces, handcrafted goods often lose their provenance—reduced to generic titles while the weaver, potter, or carver remains invisible.",
        "Tapy store keeps the maker's name, town, and craft beside every object from discovery through delivery."
      ]
    },
    {
      slug: "reading-brass-and-lost-wax-shadow",
      eyebrow: "Material Study · Central India",
      title: "Lost-Wax Shadows: Inside Dhokra Casting",
      subtitle: "Why a broken clay mould guarantees every brass lamp is one of a kind.",
      readTime: "4 min read",
      artisanSlug: "savitri-bastar-demo",
      image: "assets/images/craft/dhokra-lamp.jpg",
      paragraphs: [
        "Lost-wax metal casting (dhokra) builds a river-clay core wrapped in hand-rolled beeswax threads before pouring molten brass into a heated mould.",
        "Because the outer clay shell is chipped away after cooling, no two pieces ever share an identical surface."
      ]
    }
  ];

  const HERO_UNIVERSES = [
    {
      id: "pottery",
      index: "01",
      craftSlug: "pottery-terracotta",
      productSlug: "bhujodi-terracotta-water-jug",
      name: "River Clay & Slip",
      subtitle: "Bhujodi Terracotta · West India",
      quote: "Good clay remembers the river long after the kiln has cooled.",
      description: "Wheel-thrown alluvial vessels cured in low-smoke kilns for natural porous cooling.",
      image: "assets/images/craft/pottery-vessel.jpg",
      imageAlt: "Wheel-thrown terracotta surahi jug with mineral slip bands on travertine",
      tagLabel: "Illustrative",
      accent: "#B85C38"
    },
    {
      id: "textiles",
      index: "02",
      craftSlug: "handloom-textiles",
      productSlug: "ilkal-kasuti-cotton-stole",
      name: "Pit-Loom Weaves",
      subtitle: "Ilkal & Kala Cotton · South India",
      quote: "Every border carries the rhythm of four pedals and quiet mornings.",
      description: "Rain-fed cotton dyed in fermented indigo and madder vats, woven thread by thread.",
      image: "assets/images/craft/handloom-stole.jpg",
      imageAlt: "Folded unbleached organic kala cotton handloom stole with indigo and terracotta borders",
      tagLabel: "Illustrative",
      accent: "#253D35"
    },
    {
      id: "metalwork",
      index: "03",
      craftSlug: "metalwork",
      productSlug: "bastar-dhokra-reading-lamp",
      name: "Lost-Wax Brass",
      subtitle: "Kondagaon Dhokra · Central India",
      quote: "The clay mould breaks once, so no two lamps share the same shadow.",
      description: "Beeswax latticework cast in molten bell metal—sculptural warm light for quiet rooms.",
      image: "assets/images/craft/dhokra-lamp.jpg",
      imageAlt: "Perforated lost-wax cast antique brass dhokra lamp beside a hammered brass urli",
      tagLabel: "Illustrative",
      accent: "#B89B63"
    },
    {
      id: "woodcraft",
      index: "04",
      craftSlug: "woodcraft-inlay",
      productSlug: "mysuru-rosewood-inlay-serving-tray",
      name: "Botanical Inlay",
      subtitle: "Mysuru Rosewood · South India",
      quote: "A blade width is enough space for light wood to meet dark timber.",
      description: "Seasoned rosewood carved and fitted flush with pale timber botanical creepers.",
      image: "assets/images/craft/rosewood-tray.jpg",
      imageAlt: "Hand-carved Mysuru rosewood serving tray with floral wood inlay on cream linen",
      tagLabel: "Illustrative",
      accent: "#7D3A20"
    },
    {
      id: "warli",
      index: "05",
      craftSlug: "folk-painting",
      productSlug: "raghurajpur-tree-of-life-pattachitra",
      name: "Living Storytelling",
      subtitle: "Warli & Pattachitra · Cultural Archive",
      quote: "Before the first line dries, the story already knows where the border ends.",
      description: "Mineral and lampblack pigments celebrating harvest calendars, forests, and community dance.",
      image: "assets/images/brand/hero-warli.jpg",
      imageAlt: "Warli painting by Jivya Soma Mashe depicting spiral Tarpa dancers and village trees",
      tagLabel: "CC BY 2.0",
      accent: "#2F7C74"
    }
  ];

  const CRAFT_HOTSPOTS = {
    "pottery-terracotta": [
      { x: 46, y: 24, title: "Hand-Thrown Collar", detail: "Shaped between damp thumb and palm without factory moulds for balanced pouring." },
      { x: 58, y: 46, title: "Geru Mineral Slip", detail: "White and ochre river-earth slip brushed on leather-hard clay before kiln firing." },
      { x: 44, y: 74, title: "Breathable Wall", detail: "Low-temperature firing preserves natural micropores that gently cool drinking water." }
    ],
    "tableware-ceramics": [
      { x: 46, y: 36, title: "Freehand Oxide Brushwork", detail: "Cobalt-blue and saffron florals brushed by hand before glaze firing." },
      { x: 64, y: 58, title: "Speckled Stoneware Body", detail: "High-fired stoneware clay with subtle iron speckles and durable satin glaze." },
      { x: 32, y: 74, title: "Stackable Rim Profile", detail: "Hand-trimmed foot ring and gently raised rim designed for everyday dining." }
    ],
    "handcrafted-bags": [
      { x: 50, y: 26, title: "Coiled Rattan Handles", detail: "Natural cane handles wrapped tightly and anchored with indigo cotton loops." },
      { x: 52, y: 56, title: "Mirror & Thread Embroidery", detail: "Traditional geometric motifs stitched in burnt saffron, indigo, and ivory threads." },
      { x: 74, y: 76, title: "Reinforced Indigo Piping", detail: "Heavy handloom canvas body bound cleanly along every edge for structure." }
    ],
    "handloom-textiles": [
      { x: 38, y: 42, title: "Rain-Fed Warp", detail: "Unbleached 20s hand-spun cotton sized with natural rice starch before beaming." },
      { x: 64, y: 62, title: "Tope Teni Temple Border", detail: "Traditional serrated terracotta and indigo shuttle motifs interlocked at the loom." },
      { x: 78, y: 76, title: "Hand-Knotted Selvedge", detail: "Raw warp fringes twisted and knotted by hand off the loom." }
    ],
    "metalwork": [
      { x: 34, y: 38, title: "Beeswax Thread Lattice", detail: "Hand-rolled wax filaments create geometric perforations in the final bronze casting." },
      { x: 34, y: 62, title: "Single-Use Clay Core", detail: "Outer earthen jacket breaks open after pouring—ensuring every casting is singular." },
      { x: 68, y: 70, title: "Hand-Hammered Rim", detail: "Planished with rounded steel mallets for a warm, light-catching hammered patina." }
    ],
    "woodcraft-inlay": [
      { x: 44, y: 44, title: "Flush Timber Inlay", detail: "Contrasting pale hale-wood petals hand-sawn and fitted into chiselled rosewood recesses." },
      { x: 24, y: 34, title: "Carved Corner Scroll", detail: "Hand-gouged relief borders finished purely with food-safe beeswax polish." },
      { x: 74, y: 42, title: "Seasoned Joinery", detail: "Timber seasoned naturally for months to resist seasonal warping." }
    ],
    "lacquer-toys": [
      { x: 38, y: 44, title: "Friction-Fused Lac", detail: "Plant-dyed shellac sticks melt directly onto spinning hale wood via friction heat." },
      { x: 66, y: 58, title: "Kewda Leaf Polish", detail: "Buffed with dried screwpine leaves for a child-safe, chemical-free satin sheen." },
      { x: 48, y: 74, title: "Precision Lathe Fit", detail: "Nested shoulders turned by eye so halves seat cleanly with a soft wooden click." }
    ],
    "folk-painting": [
      { x: 50, y: 30, title: "Lotus Narrative Border", detail: "Traditional double-framed border drawn freehand with fine bamboo and hair brushes." },
      { x: 42, y: 56, title: "Stone & Lampblack Pigments", detail: "Turmeric, hingula red, conch white, and lampblack ground in coconut-shell bowls." },
      { x: 72, y: 62, title: "Tamarind-Primed Patta", detail: "Two layers of sari cotton laminated with tamarind-seed paste and burnished smooth." }
    ],
    "jewellery": [
      { x: 54, y: 58, title: "Twisted Silver Filigree", detail: "Hair-thin 92.5 sterling wires coiled into lotus petals and soldered over charcoal." },
      { x: 34, y: 24, title: "Smoke-Cured Clay Beads", detail: "Hand-rolled river clay beads kiln-darkened over slow paddy-husk embers." },
      { x: 66, y: 76, title: "Granulated Jhumka Drop", detail: "Feather-light hollow filigree bells built for all-day comfort." }
    ],
    "home-decor": [
      { x: 50, y: 40, title: "Cross-Plait Bamboo Weave", detail: "Smoke-seasoned Assam bamboo split along morning dew and woven for warm shadow play." },
      { x: 50, y: 56, title: "Split-Rattan Rim Binding", detail: "Double cane hoops lashed securely to hold dome tension without metal nails." },
      { x: 70, y: 76, title: "Coiled Sabai Grass", detail: "Sun-dried river grass bound with natural-dyed reed strips." }
    ]
  };

  window.TapyData = {
    CRAFTS,
    REGIONS,
    ARTISANS,
    PRODUCTS,
    THREAD_CHAPTERS,
    STORIES,
    HERO_UNIVERSES,
    CRAFT_HOTSPOTS,
    DEFAULT_ANNOUNCEMENTS: [
      "Every piece here is made by a named artisan.",
      "Crafted by Hands. Connected by Stories.",
      "Tapy store — VTU Community Project supporting local Indian craft studios."
    ]
  };
})();
