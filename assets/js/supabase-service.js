(function (root) {
  "use strict";

  const DB_KEY = "tapy_marketplace_db_v1";
  const SESSION_KEY = "tapy_marketplace_session_v1";
  const CHANNEL_NAME = "tapy_marketplace_sync_v1";

  let supabaseClient = null;
  let supabaseLoadPromise = null;
  let cachedSessionUser = null;
  const syncChannel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;

  function getConfig() {
    const cfg = root.TAPY_BACKEND_CONFIG || {};
    return {
      supabaseUrl: String(cfg.supabaseUrl || "").trim().replace(/\/+$/, ""),
      supabaseAnonKey: String(cfg.supabaseAnonKey || "").trim(),
      storeWhatsAppNumber: String(cfg.storeWhatsAppNumber || "918073287188").replace(/\D/g, ""),
      enableGoogleSignIn: Boolean(cfg.enableGoogleSignIn),
    };
  }

  function isCloudConnected() {
    const c = getConfig();
    return Boolean(c.supabaseUrl && c.supabaseAnonKey);
  }

  function emitSync(event) {
    try {
      if (syncChannel) syncChannel.postMessage({ type: event || "DB_UPDATED", ts: Date.now() });
    } catch {
      // ignore broadcast errors
    }
  }

  async function hashPassword(password, salt) {
    const enc = new TextEncoder();
    const data = enc.encode(`${salt}:${password}`);
    if (root.crypto && root.crypto.subtle) {
      const buf = await root.crypto.subtle.digest("SHA-256", data);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    let h = 2166136261;
    for (let i = 0; i < data.length; i++) {
      h ^= data[i];
      h = Math.imul(h, 16777619);
    }
    return (h >>> 0).toString(16);
  }

  function genUuid() {
    if (root.crypto && typeof root.crypto.randomUUID === "function") {
      return root.crypto.randomUUID();
    }
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function (c) {
      const r = (Math.random() * 16) | 0;
      return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
  }

  // --------------------------------------------------------------------------
  // Supabase Client Loader (when configured in assets/js/config.js)
  // --------------------------------------------------------------------------
  async function getSupabase() {
    if (!isCloudConnected()) return null;
    if (supabaseClient) return supabaseClient;
    if (!supabaseLoadPromise) {
      supabaseLoadPromise = import("https://esm.sh/@supabase/supabase-js@2.49.1").then((mod) => {
        const cfg = getConfig();
        supabaseClient = mod.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
          auth: { persistSession: true, autoRefreshToken: true },
        });
        return supabaseClient;
      });
    }
    return supabaseLoadPromise;
  }

  // --------------------------------------------------------------------------
  // Local Sandbox DB (used ONLY when Supabase is not configured in config.js)
  // --------------------------------------------------------------------------
  function seedLocalDbFromTapyData() {
    const data = root.TapyData || { CRAFTS: [], ARTISANS: [], PRODUCTS: [] };
    const sellerProfiles = (data.ARTISANS || []).map((a) => ({
      id: a.id,
      user_id: null,
      slug: a.storeSlug,
      store_name: a.studioName,
      artisan_name: a.name,
      craft: a.craft,
      craft_slug: a.craftSlug,
      town: a.town,
      state: a.state,
      description: (a.story || []).join(" "),
      logo_url: a.portrait || "",
      dispatch_time: (a.policies && a.policies.dispatchDays) || "3-5 working days",
      packaging_info: (a.policies && a.policies.packaging) || "",
      return_policy: "7-day studio defect replacement",
      commission_bps: null,
      status: "ACTIVE",
      created_at: "2026-12-01T00:00:00Z",
    }));

    const products = [];
    const productVariants = [];
    const inventory = [];
    const productImages = [];

    for (const p of data.PRODUCTS || []) {
      products.push({
        id: p.id,
        seller_id: p.artisanId,
        category_id: p.craftSlug,
        slug: p.slug,
        sku: p.id.toUpperCase(),
        name: p.name,
        subcategory: p.garment || "",
        description: p.description || "",
        craft: p.craft,
        craft_slug: p.craftSlug,
        region: p.region || "India",
        region_slug: p.regionSlug || "india",
        price_paise: p.pricePaise,
        discount_price_paise: null,
        materials: p.materials || [],
        dimensions: p.dimensions || "",
        weight_grams: p.weightGrams || 0,
        care_note: p.careNote || "",
        craft_origin: p.artisanTown || "",
        dispatch_time: "3-5 working days",
        tags: p.tags || [],
        publication_status: "PUBLISHED",
        created_at: "2026-12-01T00:00:00Z",
      });
      productImages.push({
        id: genUuid(),
        product_id: p.id,
        public_url: (p.images && p.images[0]) || "assets/images/craft/pottery-vessel.jpg",
        is_primary: true,
        sort_order: 0,
      });
      for (const v of p.variants || []) {
        const sm = (v.label || "").match(/^(XXS|XS|S|M|L|XL|XXL|Small|Medium|Large)\b/i);
        const size = sm && (p.collection === "menswear" || p.craftSlug === "handloom-textiles") ? v.label : null;
        const cm = (v.label || "").match(/\b(Indigo(?:\s+Blue)?|Teal|Rust(?:\s*&\s*Cream)?|Sage(?:\s+Green)?|Ivory(?:\s*&\s*\w+)?|Forest(?:\s*&\s*\w+)?|Antique\s+Gold(?:\s*&\s*Pearl)?)\b/i);
        const colour = cm ? cm[0] : (p.name.includes("Indigo") ? "Indigo Blue" : null);
        productVariants.push({
          id: v.id,
          product_id: p.id,
          sku: `${p.id.toUpperCase()}-${v.id.toUpperCase()}`,
          label: v.label,
          size,
          colour,
          material: (p.materials || []).join(", "),
          price_paise: v.pricePaise,
          discount_price_paise: null,
          is_active: true,
        });
        inventory.push({
          variant_id: v.id,
          product_id: p.id,
          seller_id: p.artisanId,
          original_stock: v.stock,
          available_stock: v.stock,
          reserved_stock: 0,
          sold_stock: 0,
          low_stock_threshold: 5,
        });
      }
    }

    return {
      users: [],
      profiles: [],
      user_roles: [],
      seller_applications: [],
      seller_profiles: sellerProfiles,
      products,
      product_images: productImages,
      product_variants: productVariants,
      inventory,
      customer_addresses: [],
      orders: [],
      seller_orders: [],
      order_items: [],
      stock_reservations: [],
      payments: [],
      order_status_history: [],
      seller_earnings: [],
      seller_settlements: [],
      seller_transactions: [],
      notifications: [],
      admin_activity_logs: [],
      marketplace_settings: {
        id: "default",
        default_commission_bps: 0,
        reservation_expiry_minutes: 1440,
        low_stock_threshold: 5,
        per_studio_shipping_paise: 10000,
      },
      order_seq: 1001,
    };
  }

  function loadLocalDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.products)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    const fresh = seedLocalDbFromTapyData();
    saveLocalDb(fresh);
    return fresh;
  }

  function saveLocalDb(db) {
    try {
      localStorage.setItem(DB_KEY, JSON.stringify(db));
    } catch {
      // ignore quota errors
    }
    emitSync("DB_UPDATED");
  }

  function getLocalSessionId() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw).userId : null;
    } catch {
      return null;
    }
  }

  function setLocalSessionId(userId, remember) {
    try {
      localStorage.removeItem(SESSION_KEY);
      sessionStorage.removeItem(SESSION_KEY);
      if (!userId) return;
      const payload = JSON.stringify({ userId });
      if (remember !== false) localStorage.setItem(SESSION_KEY, payload);
      else sessionStorage.setItem(SESSION_KEY, payload);
    } catch {
      // ignore
    }
  }

  function getLocalUserContext(db, userId) {
    if (!userId) return null;
    const prof = db.profiles.find((p) => p.id === userId);
    if (!prof) return null;
    const roles = db.user_roles.filter((r) => r.user_id === userId).map((r) => r.role);
    const sellerProfile = db.seller_profiles.find((s) => s.user_id === userId) || null;
    const sellerApplication = db.seller_applications
      .filter((a) => a.user_id === userId)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] || null;
    return {
      id: prof.id,
      email: prof.email,
      fullName: prof.full_name,
      phone: prof.phone || "",
      whatsappPhone: prof.whatsapp_phone || "",
      avatarUrl: prof.avatar_url || "",
      roles,
      sellerProfile,
      sellerApplication,
    };
  }

  // Expire abandoned reservations automatically in local sandbox
  function releaseExpiredLocalReservations(db) {
    const nowMs = Date.now();
    let changed = false;
    for (const o of db.orders) {
      if (o.order_status === "PENDING_APPROVAL" && o.reservation_expires_at && new Date(o.reservation_expires_at).getTime() < nowMs) {
        for (const res of db.stock_reservations.filter((r) => r.order_id === o.id && r.status === "ACTIVE")) {
          const inv = db.inventory.find((i) => i.variant_id === res.variant_id);
          if (inv) {
            inv.available_stock += res.quantity;
            inv.reserved_stock = Math.max(0, inv.reserved_stock - res.quantity);
          }
          res.status = "EXPIRED";
        }
        o.order_status = "EXPIRED";
        db.seller_orders.filter((so) => so.order_id === o.id).forEach((so) => { so.fulfilment_status = "EXPIRED"; });
        db.order_status_history.push({
          id: genUuid(),
          order_id: o.id,
          actor_role: "system",
          from_status: "PENDING_APPROVAL",
          to_status: "EXPIRED",
          note: "Reservation expired; reserved stock released.",
          created_at: new Date().toISOString(),
        });
        changed = true;
      }
    }
    if (changed) saveLocalDb(db);
  }

  // --------------------------------------------------------------------------
  // Authentication Methods
  // --------------------------------------------------------------------------
  async function getSessionUser() {
    const sb = await getSupabase();
    if (sb) {
      const { data: sess } = await sb.auth.getSession();
      const user = sess && sess.session ? sess.session.user : null;
      if (!user) {
        cachedSessionUser = null;
        return null;
      }
      const [{ data: prof }, { data: rolesRows }, { data: sp }, { data: apps }] = await Promise.all([
        sb.from("profiles").select("*").eq("id", user.id).maybeSingle(),
        sb.from("user_roles").select("role").eq("user_id", user.id),
        sb.from("seller_profiles").select("*").eq("user_id", user.id).maybeSingle(),
        sb.from("seller_applications").select("*").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1),
      ]);
      cachedSessionUser = {
        id: user.id,
        email: (prof && prof.email) || user.email || "",
        fullName: (prof && prof.full_name) || (user.user_metadata && user.user_metadata.full_name) || "",
        phone: (prof && prof.phone) || "",
        whatsappPhone: (prof && prof.whatsapp_phone) || "",
        avatarUrl: (prof && prof.avatar_url) || "",
        roles: (rolesRows || []).map((r) => r.role),
        sellerProfile: sp || null,
        sellerApplication: (apps && apps[0]) || null,
      };
      return cachedSessionUser;
    }

    const db = loadLocalDb();
    releaseExpiredLocalReservations(db);
    cachedSessionUser = getLocalUserContext(db, getLocalSessionId());
    return cachedSessionUser;
  }

  async function signUpBuyer({ fullName, email, phone, password }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!fullName || !cleanEmail || !password || password.length < 8) {
      throw new Error("Please enter your full name, valid email, and password (min 8 characters).");
    }
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: { full_name: fullName.trim(), phone: String(phone || "").trim() },
          emailRedirectTo: root.location ? root.location.origin + "/auth.html" : undefined,
        },
      });
      if (error) throw new Error(error.message);
      return {
        needsEmailVerification: Boolean(data.user && !data.session),
        user: data.user ? await getSessionUser() : null,
      };
    }

    const db = loadLocalDb();
    if (db.users.some((u) => u.email === cleanEmail)) {
      throw new Error("An account with this email already exists.");
    }
    const userId = genUuid();
    const salt = genUuid();
    const passwordHash = await hashPassword(password, salt);
    db.users.push({ id: userId, email: cleanEmail, salt, password_hash: passwordHash, created_at: new Date().toISOString() });
    db.profiles.push({
      id: userId,
      full_name: fullName.trim(),
      email: cleanEmail,
      phone: String(phone || "").trim(),
      whatsapp_phone: "",
      avatar_url: "",
      created_at: new Date().toISOString(),
    });
    db.user_roles.push({ id: genUuid(), user_id: userId, role: "buyer", created_at: new Date().toISOString() });
    saveLocalDb(db);
    setLocalSessionId(userId, true);
    return { needsEmailVerification: false, user: await getSessionUser() };
  }

  async function signIn({ email, password, remember = true, expectedRole }) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !password) {
      throw new Error("Email and password are required.");
    }

    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.auth.signInWithPassword({ email: cleanEmail, password });
      if (error) throw new Error(error.message);
      const userCtx = await getSessionUser();
      if (expectedRole === "admin" && (!userCtx || !userCtx.roles.includes("admin"))) {
        await sb.auth.signOut();
        throw new Error("This account does not have administrator privileges.");
      }
      if (expectedRole === "seller" && (!userCtx || (!userCtx.roles.includes("seller") && !userCtx.sellerApplication))) {
        await sb.auth.signOut();
        throw new Error("No seller studio or application is linked to this account. Apply as a seller first.");
      }
      return userCtx;
    }

    const db = loadLocalDb();
    const user = db.users.find((u) => u.email === cleanEmail);
    if (!user) throw new Error("Invalid email or password.");
    const attemptHash = await hashPassword(password, user.salt);
    if (attemptHash !== user.password_hash) throw new Error("Invalid email or password.");

    const userCtx = getLocalUserContext(db, user.id);
    if (expectedRole === "admin" && (!userCtx || !userCtx.roles.includes("admin"))) {
      throw new Error("This account does not have administrator privileges.");
    }
    if (expectedRole === "seller" && (!userCtx || (!userCtx.roles.includes("seller") && !userCtx.sellerApplication))) {
      throw new Error("No seller studio or application is linked to this account. Register as a seller first.");
    }
    setLocalSessionId(user.id, remember);
    cachedSessionUser = userCtx;
    return userCtx;
  }

  async function signOut() {
    const sb = await getSupabase();
    if (sb) await sb.auth.signOut();
    setLocalSessionId(null);
    cachedSessionUser = null;
  }

  async function sendPasswordReset(email) {
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail) throw new Error("Enter your account email first.");
    const sb = await getSupabase();
    if (sb) {
      const { error } = await sb.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: root.location ? root.location.href.split("?")[0] : undefined,
      });
      if (error) throw new Error(error.message);
      return { ok: true, message: "Password reset link sent to your email." };
    }
    return {
      ok: true,
      message: "Local dev mode: email delivery requires Supabase Auth. Set a new password via Supabase once connected.",
    };
  }

  async function signInWithGoogle(nextUrl) {
    const sb = await getSupabase();
    if (!sb) throw new Error("Google sign-in requires Supabase Auth configuration in assets/js/config.js.");
    const redirectTo = root.location
      ? new URL(nextUrl || "account.html", root.location.href).href
      : undefined;
    const { error } = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
    if (error) throw new Error(error.message);
  }

  // Local dev helper ONLY when no admin exists yet in local sandbox
  async function hasAnyAdmin() {
    if (isCloudConnected()) return true; // Cloud admins must be created via bootstrap-admin Edge Function / SQL
    const db = loadLocalDb();
    return db.user_roles.some((r) => r.role === "admin");
  }

  async function bootstrapLocalAdmin({ fullName, email, password }) {
    if (isCloudConnected()) {
      throw new Error("Cloud mode requires creating the first admin via the bootstrap-admin Edge Function.");
    }
    const db = loadLocalDb();
    if (db.user_roles.some((r) => r.role === "admin")) {
      throw new Error("An administrator account already exists.");
    }
    const cleanEmail = String(email || "").trim().toLowerCase();
    if (!cleanEmail || !password || password.length < 10) {
      throw new Error("Enter a valid email and strong password (min 10 characters).");
    }
    let user = db.users.find((u) => u.email === cleanEmail);
    if (!user) {
      const uid = genUuid();
      const salt = genUuid();
      const hash = await hashPassword(password, salt);
      user = { id: uid, email: cleanEmail, salt, password_hash: hash, created_at: new Date().toISOString() };
      db.users.push(user);
      db.profiles.push({ id: uid, full_name: fullName || "Store Administrator", email: cleanEmail, phone: "", created_at: new Date().toISOString() });
    }
    db.user_roles.push({ id: genUuid(), user_id: user.id, role: "admin", created_at: new Date().toISOString() });
    db.admin_activity_logs.unshift({
      id: genUuid(),
      actor_id: user.id,
      actor_email: cleanEmail,
      action: "ADMIN_BOOTSTRAPPED",
      target_type: "user",
      target_id: user.id,
      created_at: new Date().toISOString(),
    });
    saveLocalDb(db);
    setLocalSessionId(user.id, true);
    return getSessionUser();
  }

  // --------------------------------------------------------------------------
  // Public Catalog Sync (Merges Published Seller Products into TapyData)
  // --------------------------------------------------------------------------
  async function syncPublicCatalog() {
    if (!root.TapyData) return;
    let pubProducts = [];
    let variants = [];
    let invRows = [];
    let images = [];
    let sellers = [];

    const sb = await getSupabase();
    if (sb) {
      const [pRes, vRes, iRes, imgRes, sRes] = await Promise.all([
        sb.from("products").select("*").eq("publication_status", "PUBLISHED"),
        sb.from("product_variants").select("*").eq("is_active", true),
        sb.from("inventory").select("*"),
        sb.from("product_images").select("*").order("sort_order", { ascending: true }),
        sb.from("seller_profiles").select("*").eq("status", "ACTIVE"),
      ]);
      pubProducts = pRes.data || [];
      variants = vRes.data || [];
      invRows = iRes.data || [];
      images = imgRes.data || [];
      sellers = sRes.data || [];
    } else {
      const db = loadLocalDb();
      pubProducts = db.products.filter((p) => p.publication_status === "PUBLISHED");
      variants = db.product_variants.filter((v) => v.is_active);
      invRows = db.inventory;
      images = db.product_images;
      sellers = db.seller_profiles.filter((s) => s.status === "ACTIVE");
    }

    const sellerById = new Map(sellers.map((s) => [s.id, s]));
    const invByVariant = new Map(invRows.map((i) => [i.variant_id, i]));
    const imgsByProd = new Map();
    for (const im of images) {
      const arr = imgsByProd.get(im.product_id) || [];
      arr.push(im);
      imgsByProd.set(im.product_id, arr);
    }

    const existingArtIds = new Set(root.TapyData.ARTISANS.map((a) => a.id));
    for (const s of sellers) {
      if (!existingArtIds.has(s.id)) {
        root.TapyData.ARTISANS.push({
          id: s.id,
          slug: s.slug,
          storeSlug: s.slug,
          name: s.artisan_name,
          studioName: s.store_name,
          craft: s.craft,
          craftSlug: s.craft_slug || "handloom-textiles",
          town: s.town,
          state: s.state,
          regionSlug: "south-india",
          quote: s.description || "Handmade in small studio batches.",
          story: [s.description || "Independent artisan studio on Tapy Store."],
          portrait: s.logo_url || "assets/images/placeholders/portrait-1.svg",
          portraitAlt: s.store_name,
          accentPalette: "forest",
          policies: { dispatchDays: s.dispatch_time || "3-5 working days", packaging: s.packaging_info || "Eco-friendly wrap" },
        });
      }
    }

    const existingProdMap = new Map(root.TapyData.PRODUCTS.map((p) => [p.id, p]));
    for (const p of pubProducts) {
      const pVars = variants
        .filter((v) => v.product_id === p.id)
        .map((v) => {
          const inv = invByVariant.get(v.id);
          return {
            id: v.id,
            label: v.label,
            size: v.size,
            colour: v.colour,
            material: v.material,
            pricePaise: v.discount_price_paise || v.price_paise,
            stock: inv ? inv.available_stock : 0,
          };
        });
      if (!pVars.length) continue;

      const seller = sellerById.get(p.seller_id);
      const pImgs = (imgsByProd.get(p.id) || []).sort((a, b) => (b.is_primary ? 1 : 0) - (a.is_primary ? 1 : 0)).map((i) => i.public_url);
      const mapped = {
        id: p.id,
        slug: p.slug,
        sku: p.sku || p.id.toUpperCase(),
        name: p.name,
        craft: p.craft,
        craftSlug: p.craft_slug,
        region: p.region || "India",
        regionSlug: p.region_slug || "india",
        artisanId: p.seller_id,
        artisanName: (seller && seller.store_name) || "Tapy Studio",
        artisanTown: (seller && `${seller.town}, ${seller.state}`) || p.craft_origin || "India",
        storeSlug: (seller && seller.slug) || "studio",
        pricePaise: pVars[0].pricePaise,
        stock: pVars.reduce((s, v) => s + v.stock, 0),
        materials: p.materials || [],
        dimensions: p.dimensions || "Standard studio size",
        weightGrams: p.weight_grams || 300,
        careNote: p.care_note || "Handle with care.",
        description: p.description || "",
        images: pImgs.length ? pImgs : ["assets/images/craft/pottery-vessel.jpg"],
        variants: pVars,
        makingSteps: (existingProdMap.get(p.id) && existingProdMap.get(p.id).makingSteps) || [],
        tags: p.tags || [],
      };

      const existing = existingProdMap.get(p.id);
      if (existing) {
        Object.assign(existing, mapped);
      } else {
        root.TapyData.PRODUCTS.unshift(mapped);
      }
    }
  }

  // --------------------------------------------------------------------------
  // Buyer Operations
  // --------------------------------------------------------------------------
  async function getAddresses() {
    const user = await getSessionUser();
    if (!user) return [];
    const sb = await getSupabase();
    if (sb) {
      const { data } = await sb.from("customer_addresses").select("*").eq("user_id", user.id).order("is_default", { ascending: false });
      return data || [];
    }
    const db = loadLocalDb();
    return db.customer_addresses.filter((a) => a.user_id === user.id);
  }

  async function saveAddress(addr) {
    const user = await getSessionUser();
    if (!user) throw new Error("Sign in to save addresses.");
    const payload = {
      user_id: user.id,
      label: addr.label || "Home",
      full_name: addr.full_name || addr.fullName,
      phone: addr.phone,
      whatsapp_phone: addr.whatsapp_phone || addr.whatsappPhone || "",
      house_flat: addr.house_flat || addr.houseFlat || "",
      building: addr.building || "",
      street: addr.street,
      area: addr.area || "",
      landmark: addr.landmark || "",
      city: addr.city,
      district: addr.district || "",
      state: addr.state,
      pincode: addr.pincode,
      country: addr.country || "India",
      is_default: Boolean(addr.is_default),
    };
    const sb = await getSupabase();
    if (sb) {
      if (addr.id) {
        const { data, error } = await sb.from("customer_addresses").update(payload).eq("id", addr.id).eq("user_id", user.id).select().single();
        if (error) throw new Error(error.message);
        return data;
      }
      const { data, error } = await sb.from("customer_addresses").insert(payload).select().single();
      if (error) throw new Error(error.message);
      return data;
    }
    const db = loadLocalDb();
    if (payload.is_default) {
      db.customer_addresses.filter((a) => a.user_id === user.id).forEach((a) => { a.is_default = false; });
    }
    const row = { id: addr.id || genUuid(), ...payload, created_at: new Date().toISOString() };
    const idx = db.customer_addresses.findIndex((a) => a.id === row.id && a.user_id === user.id);
    if (idx >= 0) db.customer_addresses[idx] = row;
    else db.customer_addresses.unshift(row);
    saveLocalDb(db);
    return row;
  }

  async function deleteAddress(id) {
    const user = await getSessionUser();
    if (!user) return;
    const sb = await getSupabase();
    if (sb) {
      await sb.from("customer_addresses").delete().eq("id", id).eq("user_id", user.id);
      return;
    }
    const db = loadLocalDb();
    db.customer_addresses = db.customer_addresses.filter((a) => !(a.id === id && a.user_id === user.id));
    saveLocalDb(db);
  }

  async function createOrderAtomic({ idempotencyKey, customer, items }) {
    const user = await getSessionUser();
    if (!user) throw new Error("Please sign in as a buyer before placing an order.");
    if (!idempotencyKey || String(idempotencyKey).length < 8) {
      throw new Error("Missing checkout idempotency key.");
    }

    const addrJson = {
      house_flat: customer.houseFlat || "",
      building: customer.building || "",
      street: customer.street,
      area: customer.area || "",
      landmark: customer.landmark || "",
      city: customer.city,
      district: customer.district || "",
      state: customer.state,
      pincode: customer.pincode,
      country: customer.country || "India",
    };

    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("create_order_atomic", {
        p_idempotency_key: idempotencyKey,
        p_customer_name: customer.fullName,
        p_customer_phone: customer.phone,
        p_customer_whatsapp: customer.whatsappPhone || "",
        p_customer_email: customer.email || user.email || "",
        p_shipping_address: addrJson,
        p_customer_notes: customer.notes || "",
        p_items: items.map((i) => ({
          product_id: i.rawProductId || i.productId,
          variant_id: i.variantId,
          quantity: i.quantity,
        })),
      });
      if (error) throw new Error(error.message);
      const orderId = data.order.id;
      const fullOrder = await getOrderById(orderId);
      return { idempotentReplay: Boolean(data.idempotent_replay), order: fullOrder };
    }

    // Local Sandbox Transactional Order Creation
    const db = loadLocalDb();
    releaseExpiredLocalReservations(db);
    const existing = db.orders.find((o) => o.idempotency_key === idempotencyKey);
    if (existing) {
      return { idempotentReplay: true, order: hydrateLocalOrder(db, existing) };
    }

    const merged = new Map();
    for (const i of items || []) {
      const pid = i.rawProductId || i.productId;
      const vid = i.variantId;
      const qty = Math.floor(Number(i.quantity) || 0);
      if (!pid || !vid || qty < 1 || qty > 50) throw new Error("Invalid cart item quantity.");
      const k = `${pid}::${vid}`;
      merged.set(k, { product_id: pid, variant_id: vid, quantity: (merged.get(k)?.quantity || 0) + qty });
    }
    if (!merged.size) throw new Error("Your shopping bag is empty.");

    const validated = [];
    for (const entry of merged.values()) {
      const prod = db.products.find((p) => p.id === entry.product_id && p.publication_status === "PUBLISHED");
      const variant = db.product_variants.find((v) => v.id === entry.variant_id && v.product_id === entry.product_id && v.is_active);
      const inv = db.inventory.find((x) => x.variant_id === entry.variant_id);
      if (!prod || !variant || !inv) throw new Error(`Product variant ${entry.variant_id} is unavailable.`);
      if (inv.available_stock < entry.quantity) {
        throw new Error(`Insufficient stock for ${prod.name} (${variant.label}). Available: ${inv.available_stock}.`);
      }
      const seller = db.seller_profiles.find((s) => s.id === prod.seller_id);
      const img = db.product_images.find((im) => im.product_id === prod.id);
      const unitPrice = variant.discount_price_paise || variant.price_paise;
      validated.push({
        product_id: prod.id,
        variant_id: variant.id,
        seller_id: prod.seller_id,
        seller_name: (seller && seller.store_name) || "Studio",
        sku: variant.sku || prod.sku || prod.id.toUpperCase(),
        product_name: prod.name,
        product_image: (img && img.public_url) || "",
        category: prod.craft,
        size: variant.size || "",
        colour: variant.colour || "",
        variant_label: variant.label,
        material: variant.material || (prod.materials || []).join(", "),
        quantity: entry.quantity,
        unit_price_paise: unitPrice,
        subtotal_paise: unitPrice * entry.quantity,
      });
    }

    const subtotal = validated.reduce((s, v) => s + v.subtotal_paise, 0);
    const sellerIds = Array.from(new Set(validated.map((v) => v.seller_id)));
    const perStudioShip = db.marketplace_settings.per_studio_shipping_paise ?? 10000;
    const delivery = sellerIds.length * perStudioShip;
    const grandTotal = subtotal + delivery;

    const year = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }).format(new Date());
    const seq = db.order_seq++;
    const orderNumber = `TAPY-${year}-${String(seq).padStart(6, "0")}`;
    const orderId = genUuid();
    const nowIso = new Date().toISOString();
    const expIso = new Date(Date.now() + (db.marketplace_settings.reservation_expiry_minutes || 1440) * 60_000).toISOString();

    const orderRow = {
      id: orderId,
      order_number: orderNumber,
      idempotency_key: idempotencyKey,
      buyer_id: user.id,
      customer_name: customer.fullName,
      customer_phone: customer.phone,
      customer_whatsapp: customer.whatsappPhone || "",
      customer_email: customer.email || user.email || "",
      shipping_address_json: addrJson,
      subtotal_paise: subtotal,
      discount_paise: 0,
      delivery_charges_paise: delivery,
      tax_paise: 0,
      grand_total_paise: grandTotal,
      customer_notes: customer.notes || "",
      order_status: "PENDING_APPROVAL",
      payment_status: "AWAITING_PAYMENT",
      rejection_reason: null,
      cancellation_reason: null,
      reservation_expires_at: expIso,
      approved_by: null,
      approved_at: null,
      created_at: nowIso,
      updated_at: nowIso,
    };
    db.orders.unshift(orderRow);

    const defBps = db.marketplace_settings.default_commission_bps || 0;
    sellerIds.forEach((sid, idx) => {
      const sItems = validated.filter((v) => v.seller_id === sid);
      const sSub = sItems.reduce((s, v) => s + v.subtotal_paise, 0);
      const sp = db.seller_profiles.find((s) => s.id === sid);
      const bps = sp && sp.commission_bps !== null && sp.commission_bps !== undefined ? sp.commission_bps : defBps;
      const comm = Math.floor((sSub * bps) / 10000);
      const soId = genUuid();
      db.seller_orders.push({
        id: soId,
        order_id: orderId,
        seller_id: sid,
        seller_order_number: `${orderNumber}-S${idx + 1}`,
        subtotal_paise: sSub,
        shipping_paise: perStudioShip,
        commission_bps: bps,
        commission_paise: comm,
        net_earnings_paise: sSub - comm,
        fulfilment_status: "PENDING_APPROVAL",
        tracking_note: "",
        created_at: nowIso,
        updated_at: nowIso,
      });
      for (const it of sItems) {
        db.order_items.push({ id: genUuid(), order_id: orderId, seller_order_id: soId, ...it });
      }
    });

    for (const it of validated) {
      const inv = db.inventory.find((x) => x.variant_id === it.variant_id);
      inv.available_stock -= it.quantity;
      inv.reserved_stock += it.quantity;
      db.stock_reservations.push({
        id: genUuid(),
        order_id: orderId,
        variant_id: it.variant_id,
        product_id: it.product_id,
        quantity: it.quantity,
        status: "ACTIVE",
        expires_at: expIso,
        created_at: nowIso,
      });
    }

    db.order_status_history.push({
      id: genUuid(),
      order_id: orderId,
      actor_id: user.id,
      actor_role: "buyer",
      from_status: null,
      to_status: "PENDING_APPROVAL",
      note: "Order request submitted for admin payment verification.",
      created_at: nowIso,
    });
    db.notifications.unshift({
      id: genUuid(),
      user_id: null,
      target_role: "admin",
      type: "NEW_ORDER_REQUEST",
      title: `New Order Request: ${orderNumber}`,
      body: `${customer.fullName} placed a request for ${root.TapyCore.formatINR(grandTotal)}.`,
      link_url: `admin.html?tab=order-requests&order=${orderNumber}`,
      is_read: false,
      created_at: nowIso,
    });

    saveLocalDb(db);
    return { idempotentReplay: false, order: hydrateLocalOrder(db, orderRow) };
  }

  function hydrateLocalOrder(db, orderRow) {
    const items = db.order_items.filter((i) => i.order_id === orderRow.id);
    const sellerOrders = db.seller_orders
      .filter((so) => so.order_id === orderRow.id)
      .map((so) => ({
        ...so,
        seller: db.seller_profiles.find((s) => s.id === so.seller_id) || null,
        items: items.filter((i) => i.seller_order_id === so.id),
      }));
    const payment = db.payments.find((p) => p.order_id === orderRow.id) || null;
    const history = db.order_status_history.filter((h) => h.order_id === orderRow.id);
    return { ...orderRow, items, seller_orders: sellerOrders, payment, history };
  }

  async function getOrderById(orderId) {
    const sb = await getSupabase();
    if (sb) {
      const { data: o } = await sb
        .from("orders")
        .select("*, order_items(*), seller_orders(*, seller_profiles(*)), payments(*), order_status_history(*)")
        .eq("id", orderId)
        .maybeSingle();
      if (!o) return null;
      const sellerMap = new Map((o.seller_orders || []).map((so) => [so.id, so]));
      return {
        ...o,
        items: (o.order_items || []).map((it) => ({
          ...it,
          seller_name: (sellerMap.get(it.seller_order_id)?.seller_profiles?.store_name) || "Studio",
        })),
        seller_orders: (o.seller_orders || []).map((so) => ({
          ...so,
          seller: so.seller_profiles,
          items: (o.order_items || []).filter((it) => it.seller_order_id === so.id),
        })),
        payment: (o.payments && o.payments[0]) || o.payments || null,
        history: o.order_status_history || [],
      };
    }
    const user = await getSessionUser();
    const db = loadLocalDb();
    const row = db.orders.find((o) => o.id === orderId);
    if (!row) return null;
    if (user && !user.roles.includes("admin") && row.buyer_id !== user.id) {
      throw new Error("Unauthorized: cannot view another buyer's order.");
    }
    return hydrateLocalOrder(db, row);
  }

  async function getMyOrders() {
    const user = await getSessionUser();
    if (!user) return [];
    const sb = await getSupabase();
    if (sb) {
      const { data } = await sb
        .from("orders")
        .select("*, order_items(*), seller_orders(*, seller_profiles(*)), payments(*), order_status_history(*)")
        .eq("buyer_id", user.id)
        .order("created_at", { ascending: false });
      return (data || []).map((o) => ({
        ...o,
        items: o.order_items || [],
        seller_orders: (o.seller_orders || []).map((so) => ({
          ...so,
          seller: so.seller_profiles,
          items: (o.order_items || []).filter((it) => it.seller_order_id === so.id),
        })),
        payment: (o.payments && o.payments[0]) || null,
        history: o.order_status_history || [],
      }));
    }
    const db = loadLocalDb();
    releaseExpiredLocalReservations(db);
    return db.orders.filter((o) => o.buyer_id === user.id).map((o) => hydrateLocalOrder(db, o));
  }

  async function cancelPendingOrder(orderId, reason) {
    const user = await getSessionUser();
    if (!user) throw new Error("Authentication required.");
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("buyer_cancel_pending_order", { p_order_id: orderId, p_reason: reason || "Cancelled by buyer" });
      if (error) throw new Error(error.message);
      return data;
    }
    const db = loadLocalDb();
    const o = db.orders.find((x) => x.id === orderId && x.buyer_id === user.id);
    if (!o) throw new Error("Order not found.");
    if (o.order_status !== "PENDING_APPROVAL") throw new Error("Only pending-approval orders can be cancelled directly.");
    for (const res of db.stock_reservations.filter((r) => r.order_id === o.id && r.status === "ACTIVE")) {
      const inv = db.inventory.find((i) => i.variant_id === res.variant_id);
      if (inv) { inv.available_stock += res.quantity; inv.reserved_stock = Math.max(0, inv.reserved_stock - res.quantity); }
      res.status = "RELEASED";
    }
    o.order_status = "CANCELLED";
    o.cancellation_reason = reason || "Cancelled by buyer";
    db.seller_orders.filter((so) => so.order_id === o.id).forEach((so) => { so.fulfilment_status = "CANCELLED"; });
    db.order_status_history.push({ id: genUuid(), order_id: o.id, actor_id: user.id, actor_role: "buyer", from_status: "PENDING_APPROVAL", to_status: "CANCELLED", note: o.cancellation_reason, created_at: new Date().toISOString() });
    saveLocalDb(db);
    return { ok: true };
  }

  async function updateBuyerProfile({ fullName, phone, whatsappPhone }) {
    const user = await getSessionUser();
    if (!user) throw new Error("Sign in required.");
    const sb = await getSupabase();
    if (sb) {
      const { error } = await sb.from("profiles").update({
        full_name: fullName,
        phone,
        whatsapp_phone: whatsappPhone,
      }).eq("id", user.id);
      if (error) throw new Error(error.message);
      return getSessionUser();
    }
    const db = loadLocalDb();
    const p = db.profiles.find((x) => x.id === user.id);
    if (p) {
      p.full_name = fullName;
      p.phone = phone;
      p.whatsapp_phone = whatsappPhone;
      saveLocalDb(db);
    }
    return getSessionUser();
  }

  async function getNotifications(roleFilter) {
    const user = await getSessionUser();
    if (!user) return [];
    const sb = await getSupabase();
    if (sb) {
      let q = sb.from("notifications").select("*").order("created_at", { ascending: false }).limit(40);
      if (roleFilter === "admin" && user.roles.includes("admin")) q = q.eq("target_role", "admin");
      else q = q.eq("user_id", user.id);
      const { data } = await q;
      return data || [];
    }
    const db = loadLocalDb();
    return db.notifications.filter((n) =>
      roleFilter === "admin" && user.roles.includes("admin")
        ? n.target_role === "admin"
        : n.user_id === user.id
    );
  }

  // --------------------------------------------------------------------------
  // Seller Onboarding & Dashboard Operations
  // --------------------------------------------------------------------------
  async function uploadMediaFile(file, folder) {
    if (!file) return "";
    const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!allowed.includes(file.type)) {
      throw new Error("Only JPG, PNG, WebP, or AVIF images are allowed.");
    }
    if (file.size > 5 * 1024 * 1024) {
      throw new Error("Image must be smaller than 5 MB.");
    }

    const user = await getSessionUser();
    if (!user) throw new Error("Sign in required to upload images.");

    const sb = await getSupabase();
    if (sb) {
      const ext = (file.name.split(".").pop() || "jpg").replace(/[^a-z0-9]/gi, "");
      const path = `${user.id}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const { error } = await sb.storage.from("product-media").upload(path, file, { contentType: file.type, upsert: false });
      if (error) throw new Error(error.message);
      const { data: pub } = sb.storage.from("product-media").getPublicUrl(path);
      return pub.publicUrl;
    }

    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ""));
      reader.onerror = () => reject(new Error("Failed to read image file."));
      reader.readAsDataURL(file);
    });
  }

  async function submitSellerApplication(appData, profilePhotoFile, storeLogoFile) {
    const user = await getSessionUser();
    if (!user) throw new Error("Sign in or create an account before submitting your seller application.");
    const profilePhotoUrl = profilePhotoFile ? await uploadMediaFile(profilePhotoFile, "seller-profile") : (appData.profile_photo_url || "");
    const storeLogoUrl = storeLogoFile ? await uploadMediaFile(storeLogoFile, "seller-logo") : (appData.store_logo_url || "");

    const payload = {
      user_id: user.id,
      full_name: appData.fullName,
      email: appData.email || user.email,
      phone: appData.phone,
      city: appData.city,
      state: appData.state,
      profile_photo_url: profilePhotoUrl,
      store_name: appData.storeName,
      store_logo_url: storeLogoUrl,
      store_description: appData.storeDescription,
      craft_type: appData.craftType,
      product_categories: appData.categories || [],
      workshop_location: appData.workshopLocation,
      years_experience: Number(appData.yearsExperience) || 0,
      dispatch_time: appData.dispatchTime || "3-5 business days",
      packaging_info: appData.packagingInfo || "",
      production_capacity: appData.productionCapacity || "",
      return_policy: appData.returnPolicy || "",
      additional_business_info: appData.additionalInfo || "",
      terms_accepted: Boolean(appData.termsAccepted),
      status: "PENDING_VERIFICATION",
      rejection_reason: null,
    };

    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.from("seller_applications").insert(payload).select().single();
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const row = { id: genUuid(), ...payload, created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
    db.seller_applications.unshift(row);
    db.notifications.unshift({
      id: genUuid(),
      user_id: null,
      target_role: "admin",
      type: "SELLER_APPLICATION",
      title: `New Seller Application: ${row.store_name}`,
      body: `${row.full_name} (${row.craft_type}, ${row.city}) submitted studio verification.`,
      link_url: "admin.html?tab=seller-applications",
      is_read: false,
      created_at: new Date().toISOString(),
    });
    saveLocalDb(db);
    return row;
  }

  async function getSellerDashboardData() {
    const user = await getSessionUser();
    if (!user) throw new Error("Authentication required.");
    const sp = user.sellerProfile;
    if (!sp || !user.roles.includes("seller")) {
      return { approved: false, application: user.sellerApplication, sellerProfile: sp };
    }

    const sb = await getSupabase();
    if (sb) {
      const [pRes, vRes, iRes, imgRes, soRes, eRes, sRes, txRes] = await Promise.all([
        sb.from("products").select("*").eq("seller_id", sp.id).order("created_at", { ascending: false }),
        sb.from("product_variants").select("*"),
        sb.from("inventory").select("*").eq("seller_id", sp.id),
        sb.from("product_images").select("*"),
        sb.from("seller_orders").select("*, orders(order_number, customer_name, customer_phone, shipping_address_json, created_at, order_status, payment_status), order_items(*)").eq("seller_id", sp.id).neq("fulfilment_status", "PENDING_APPROVAL").order("created_at", { ascending: false }),
        sb.from("seller_earnings").select("*").eq("seller_id", sp.id).order("created_at", { ascending: false }),
        sb.from("seller_settlements").select("*").eq("seller_id", sp.id).order("paid_at", { ascending: false }),
        sb.from("seller_transactions").select("*").eq("seller_id", sp.id).order("created_at", { ascending: false }),
      ]);
      const pIds = new Set((pRes.data || []).map((p) => p.id));
      return {
        approved: true,
        sellerProfile: sp,
        products: pRes.data || [],
        variants: (vRes.data || []).filter((v) => pIds.has(v.product_id)),
        inventory: iRes.data || [],
        images: (imgRes.data || []).filter((im) => pIds.has(im.product_id)),
        sellerOrders: soRes.data || [],
        earnings: eRes.data || [],
        settlements: sRes.data || [],
        transactions: txRes.data || [],
      };
    }

    const db = loadLocalDb();
    const myProds = db.products.filter((p) => p.seller_id === sp.id);
    const pIds = new Set(myProds.map((p) => p.id));
    const myOrders = db.seller_orders
      .filter((so) => so.seller_id === sp.id && so.fulfilment_status !== "PENDING_APPROVAL")
      .map((so) => {
        const parent = db.orders.find((o) => o.id === so.order_id);
        return {
          ...so,
          orders: parent ? {
            order_number: parent.order_number,
            customer_name: parent.customer_name,
            customer_phone: parent.customer_phone,
            shipping_address_json: parent.shipping_address_json,
            created_at: parent.created_at,
            order_status: parent.order_status,
            payment_status: parent.payment_status,
          } : null,
          order_items: db.order_items.filter((it) => it.seller_order_id === so.id),
        };
      });

    return {
      approved: true,
      sellerProfile: sp,
      products: myProds,
      variants: db.product_variants.filter((v) => pIds.has(v.product_id)),
      inventory: db.inventory.filter((i) => i.seller_id === sp.id),
      images: db.product_images.filter((im) => pIds.has(im.product_id)),
      sellerOrders: myOrders,
      earnings: db.seller_earnings.filter((e) => e.seller_id === sp.id),
      settlements: db.seller_settlements.filter((s) => s.seller_id === sp.id),
      transactions: db.seller_transactions.filter((t) => t.seller_id === sp.id),
    };
  }

  async function saveSellerProduct(productInput, uploadedImageUrls) {
    const user = await getSessionUser();
    if (!user || !user.roles.includes("seller") || !user.sellerProfile) {
      throw new Error("Only approved sellers can manage products.");
    }
    const sp = user.sellerProfile;
    const isNew = !productInput.id;
    const prodId = productInput.id || genUuid();
    const slugBase = String(productInput.name || "craft").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const slug = productInput.slug || `${slugBase}-${prodId.slice(0, 6)}`;
    const pubStatus = ["DRAFT", "PENDING_REVIEW", "ARCHIVED"].includes(productInput.publication_status)
      ? productInput.publication_status
      : "PENDING_REVIEW";

    const pricePaise = Math.round(Number(productInput.priceRupees) * 100);
    const discountPaise = productInput.discountRupees ? Math.round(Number(productInput.discountRupees) * 100) : null;
    if (!(pricePaise > 0)) throw new Error("Product price must be greater than ₹0.");

    const variantsInput = Array.isArray(productInput.variants) && productInput.variants.length
      ? productInput.variants
      : [{
          label: productInput.defaultVariantLabel || "Standard Edition",
          size: productInput.size || null,
          colour: productInput.colour || null,
          material: (productInput.materials || []).join(", "),
          pricePaise,
          discountPaise,
          stock: Math.max(0, Math.floor(Number(productInput.stock) || 0)),
        }];

    const sb = await getSupabase();
    if (sb) {
      const prodRow = {
        id: prodId,
        seller_id: sp.id,
        category_id: productInput.category_id || null,
        slug,
        sku: productInput.sku || prodId.slice(0, 8).toUpperCase(),
        name: productInput.name.trim(),
        subcategory: productInput.subcategory || "",
        description: productInput.description || "",
        craft: productInput.craft || sp.craft,
        craft_slug: productInput.craft_slug || sp.craft_slug,
        region: productInput.region || "India",
        price_paise: pricePaise,
        discount_price_paise: discountPaise,
        materials: productInput.materials || [],
        dimensions: productInput.dimensions || "",
        weight_grams: Number(productInput.weightGrams) || 0,
        care_note: productInput.careNote || "",
        craft_origin: productInput.craftOrigin || `${sp.town}, ${sp.state}`,
        dispatch_time: productInput.dispatchTime || sp.dispatch_time,
        tags: productInput.tags || [],
        publication_status: pubStatus,
      };
      const { error: pErr } = isNew
        ? await sb.from("products").insert(prodRow)
        : await sb.from("products").update(prodRow).eq("id", prodId).eq("seller_id", sp.id);
      if (pErr) throw new Error(pErr.message);

      if (uploadedImageUrls && uploadedImageUrls.length) {
        await sb.from("product_images").delete().eq("product_id", prodId);
        await sb.from("product_images").insert(
          uploadedImageUrls.map((url, idx) => ({ product_id: prodId, public_url: url, is_primary: idx === 0, sort_order: idx }))
        );
      }

      for (const v of variantsInput) {
        const vid = v.id || genUuid();
        await sb.from("product_variants").upsert({
          id: vid,
          product_id: prodId,
          sku: v.sku || `${prodRow.sku}-${vid.slice(0, 4).toUpperCase()}`,
          label: v.label,
          size: v.size || null,
          colour: v.colour || null,
          material: v.material || null,
          price_paise: v.pricePaise || pricePaise,
          discount_price_paise: v.discountPaise || discountPaise,
          is_active: true,
        });
        await sb.from("inventory").upsert({
          variant_id: vid,
          product_id: prodId,
          seller_id: sp.id,
          original_stock: v.stock,
          available_stock: v.stock,
          reserved_stock: 0,
          sold_stock: 0,
        }, { onConflict: "variant_id" });
      }
      await syncPublicCatalog();
      return { id: prodId, publication_status: pubStatus };
    }

    // Local Sandbox
    const db = loadLocalDb();
    if (!isNew) {
      const existing = db.products.find((p) => p.id === prodId);
      if (!existing || existing.seller_id !== sp.id) {
        throw new Error("Unauthorized: sellers can only edit their own products.");
      }
    }
    const prodRow = {
      id: prodId,
      seller_id: sp.id,
      category_id: productInput.category_id || productInput.craft_slug || "handloom-textiles",
      slug,
      sku: productInput.sku || prodId.slice(0, 8).toUpperCase(),
      name: productInput.name.trim(),
      subcategory: productInput.subcategory || "",
      description: productInput.description || "",
      craft: productInput.craft || sp.craft,
      craft_slug: productInput.craft_slug || sp.craft_slug,
      region: productInput.region || "India",
      region_slug: "india",
      price_paise: pricePaise,
      discount_price_paise: discountPaise,
      materials: productInput.materials || [],
      dimensions: productInput.dimensions || "",
      weight_grams: Number(productInput.weightGrams) || 0,
      care_note: productInput.careNote || "",
      craft_origin: productInput.craftOrigin || `${sp.town}, ${sp.state}`,
      dispatch_time: productInput.dispatchTime || sp.dispatch_time,
      tags: productInput.tags || [],
      publication_status: pubStatus,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    const pIdx = db.products.findIndex((p) => p.id === prodId);
    if (pIdx >= 0) db.products[pIdx] = { ...db.products[pIdx], ...prodRow };
    else db.products.unshift(prodRow);

    if (uploadedImageUrls && uploadedImageUrls.length) {
      db.product_images = db.product_images.filter((im) => im.product_id !== prodId);
      uploadedImageUrls.forEach((url, idx) => {
        db.product_images.push({ id: genUuid(), product_id: prodId, public_url: url, is_primary: idx === 0, sort_order: idx });
      });
    }

    for (const v of variantsInput) {
      const vid = v.id || genUuid();
      const vRow = {
        id: vid,
        product_id: prodId,
        sku: v.sku || `${prodRow.sku}-${vid.slice(0, 4).toUpperCase()}`,
        label: v.label,
        size: v.size || null,
        colour: v.colour || null,
        material: v.material || null,
        price_paise: v.pricePaise || pricePaise,
        discount_price_paise: v.discountPaise || discountPaise,
        is_active: true,
      };
      const vIdx = db.product_variants.findIndex((x) => x.id === vid);
      if (vIdx >= 0) db.product_variants[vIdx] = vRow;
      else db.product_variants.push(vRow);

      const invIdx = db.inventory.findIndex((x) => x.variant_id === vid);
      if (invIdx >= 0) {
        const cur = db.inventory[invIdx];
        const diff = v.stock - cur.available_stock;
        cur.available_stock = v.stock;
        cur.original_stock = Math.max(cur.sold_stock + cur.reserved_stock + v.stock, cur.original_stock + Math.max(0, diff));
      } else {
        db.inventory.push({
          variant_id: vid,
          product_id: prodId,
          seller_id: sp.id,
          original_stock: v.stock,
          available_stock: v.stock,
          reserved_stock: 0,
          sold_stock: 0,
          low_stock_threshold: db.marketplace_settings.low_stock_threshold || 5,
        });
      }
    }

    if (pubStatus === "PENDING_REVIEW") {
      db.notifications.unshift({
        id: genUuid(),
        user_id: null,
        target_role: "admin",
        type: "PRODUCT_APPROVAL",
        title: `Product Awaiting Review: ${prodRow.name}`,
        body: `${sp.store_name} submitted "${prodRow.name}" for marketplace approval.`,
        link_url: "admin.html?tab=product-approvals",
        is_read: false,
        created_at: new Date().toISOString(),
      });
    }
    saveLocalDb(db);
    await syncPublicCatalog();
    return prodRow;
  }

  async function updateSellerFulfilment(sellerOrderId, nextStatus, note) {
    const user = await getSessionUser();
    if (!user || !user.roles.includes("seller") || !user.sellerProfile) {
      throw new Error("Approved seller privileges required.");
    }
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("seller_update_fulfilment", {
        p_seller_order_id: sellerOrderId,
        p_next_status: nextStatus,
        p_note: note || null,
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const so = db.seller_orders.find((x) => x.id === sellerOrderId && x.seller_id === user.sellerProfile.id);
    if (!so) throw new Error("Seller order not found or unauthorized.");
    if (so.fulfilment_status === "PENDING_APPROVAL") throw new Error("Order is awaiting administrator approval.");
    if (!["PROCESSING", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(nextStatus)) {
      throw new Error("Invalid seller fulfilment status.");
    }
    const prev = so.fulfilment_status;
    so.fulfilment_status = nextStatus;
    if (note) so.tracking_note = note;
    so.updated_at = new Date().toISOString();

    const parent = db.orders.find((o) => o.id === so.order_id);
    const siblings = db.seller_orders.filter((s) => s.order_id === so.order_id && !["CANCELLED", "REJECTED"].includes(s.fulfilment_status));
    if (parent && siblings.length) {
      const allDel = siblings.every((s) => s.fulfilment_status === "DELIVERED");
      const anyShip = siblings.some((s) => ["SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(s.fulfilment_status));
      const anyProc = siblings.some((s) => ["PROCESSING", "PACKED"].includes(s.fulfilment_status));
      if (allDel) parent.order_status = "DELIVERED";
      else if (anyShip) parent.order_status = nextStatus === "OUT_FOR_DELIVERY" ? "OUT_FOR_DELIVERY" : "SHIPPED";
      else if (anyProc) parent.order_status = nextStatus === "PACKED" ? "PACKED" : "PROCESSING";
      parent.updated_at = new Date().toISOString();
    }
    db.order_status_history.push({
      id: genUuid(),
      order_id: so.order_id,
      seller_order_id: so.id,
      actor_id: user.id,
      actor_role: "seller",
      from_status: prev,
      to_status: nextStatus,
      note: note || `Updated to ${nextStatus}`,
      created_at: new Date().toISOString(),
    });
    saveLocalDb(db);
    return { ok: true, fulfilment_status: nextStatus };
  }

  // --------------------------------------------------------------------------
  // Admin Operations (Strictly verified on backend / RBAC)
  // --------------------------------------------------------------------------
  function assertLocalAdmin(user) {
    if (!user || !user.roles.includes("admin")) {
      throw new Error("Unauthorized: Administrator privileges required.");
    }
  }

  async function getAdminDashboardData() {
    const user = await getSessionUser();
    assertLocalAdmin(user);

    const sb = await getSupabase();
    if (sb) {
      const [
        ordersRes, itemsRes, soRes, payRes, buyersRes, appsRes, sellersRes,
        prodsRes, invRes, earnRes, settRes, logsRes, cfgRes,
      ] = await Promise.all([
        sb.from("orders").select("*").order("created_at", { ascending: false }),
        sb.from("order_items").select("*"),
        sb.from("seller_orders").select("*"),
        sb.from("payments").select("*"),
        sb.from("profiles").select("*").order("created_at", { ascending: false }),
        sb.from("seller_applications").select("*").order("created_at", { ascending: false }),
        sb.from("seller_profiles").select("*").order("created_at", { ascending: false }),
        sb.from("products").select("*").order("created_at", { ascending: false }),
        sb.from("inventory").select("*"),
        sb.from("seller_earnings").select("*"),
        sb.from("seller_settlements").select("*").order("paid_at", { ascending: false }),
        sb.from("admin_activity_logs").select("*").order("created_at", { ascending: false }).limit(100),
        sb.from("marketplace_settings").select("*").eq("id", "default").maybeSingle(),
      ]);
      return {
        orders: ordersRes.data || [],
        orderItems: itemsRes.data || [],
        sellerOrders: soRes.data || [],
        payments: payRes.data || [],
        profiles: buyersRes.data || [],
        sellerApplications: appsRes.data || [],
        sellerProfiles: sellersRes.data || [],
        products: prodsRes.data || [],
        inventory: invRes.data || [],
        sellerEarnings: earnRes.data || [],
        sellerSettlements: settRes.data || [],
        activityLogs: logsRes.data || [],
        settings: cfgRes.data || { default_commission_bps: 0, reservation_expiry_minutes: 1440, low_stock_threshold: 5 },
      };
    }

    const db = loadLocalDb();
    releaseExpiredLocalReservations(db);
    return {
      orders: db.orders,
      orderItems: db.order_items,
      sellerOrders: db.seller_orders,
      payments: db.payments,
      profiles: db.profiles,
      sellerApplications: db.seller_applications,
      sellerProfiles: db.seller_profiles,
      products: db.products,
      inventory: db.inventory,
      sellerEarnings: db.seller_earnings,
      sellerSettlements: db.seller_settlements,
      activityLogs: db.admin_activity_logs,
      settings: db.marketplace_settings,
    };
  }

  async function adminVerifyPaymentAndApproveOrder(params) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    if (!params.verifiedCheckbox) {
      throw new Error("Please confirm that you have independently verified payment receipt.");
    }

    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("admin_verify_payment_and_approve_order", {
        p_order_id: params.orderId,
        p_payment_method: params.paymentMethod,
        p_transaction_reference: params.transactionReference || "",
        p_received_amount_paise: params.receivedAmountPaise,
        p_payment_received_at: params.paymentReceivedAt || new Date().toISOString(),
        p_internal_notes: params.internalNotes || null,
        p_verified_checkbox: true,
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const order = db.orders.find((o) => o.id === params.orderId);
    if (!order) throw new Error("Order not found.");
    if (order.order_status !== "PENDING_APPROVAL" || order.payment_status !== "AWAITING_PAYMENT") {
      throw new Error(`Order ${order.order_number} has already been processed (${order.order_status}).`);
    }
    if (db.payments.some((p) => p.order_id === order.id)) {
      throw new Error("Duplicate payment record blocked.");
    }
    if (Number(params.receivedAmountPaise) !== order.grand_total_paise) {
      throw new Error("Received payment amount must match the exact grand total.");
    }

    const nowIso = new Date().toISOString();
    db.payments.push({
      id: genUuid(),
      order_id: order.id,
      payment_method: params.paymentMethod,
      transaction_reference: params.transactionReference || "",
      expected_amount_paise: order.grand_total_paise,
      received_amount_paise: params.receivedAmountPaise,
      payment_received_at: params.paymentReceivedAt || nowIso,
      verified_by: user.id,
      verified_at: nowIso,
      internal_notes: params.internalNotes || "",
      status: "PAID",
      created_at: nowIso,
    });

    for (const res of db.stock_reservations.filter((r) => r.order_id === order.id && r.status === "ACTIVE")) {
      const inv = db.inventory.find((i) => i.variant_id === res.variant_id);
      if (inv) {
        inv.reserved_stock = Math.max(0, inv.reserved_stock - res.quantity);
        inv.sold_stock += res.quantity;
      }
      res.status = "CONVERTED";
    }

    order.order_status = "CONFIRMED";
    order.payment_status = "PAID";
    order.approved_by = user.id;
    order.approved_at = nowIso;
    order.updated_at = nowIso;

    for (const so of db.seller_orders.filter((s) => s.order_id === order.id)) {
      so.fulfilment_status = "CONFIRMED";
      so.updated_at = nowIso;
      if (!db.seller_earnings.some((e) => e.seller_order_id === so.id)) {
        db.seller_earnings.push({
          id: genUuid(),
          seller_id: so.seller_id,
          seller_order_id: so.id,
          order_id: order.id,
          gross_sales_paise: so.subtotal_paise,
          commission_paise: so.commission_paise,
          deductions_paise: 0,
          refund_adjustment_paise: 0,
          net_earnings_paise: so.net_earnings_paise,
          settlement_status: "AVAILABLE",
          created_at: nowIso,
        });
        db.seller_transactions.unshift({
          id: genUuid(),
          seller_id: so.seller_id,
          type: "SALE_CREDIT",
          amount_paise: so.subtotal_paise,
          reference_id: so.seller_order_number,
          description: `Confirmed order ${so.seller_order_number}`,
          created_at: nowIso,
        });
        if (so.commission_paise > 0) {
          db.seller_transactions.unshift({
            id: genUuid(),
            seller_id: so.seller_id,
            type: "COMMISSION_DEBIT",
            amount_paise: -so.commission_paise,
            reference_id: so.seller_order_number,
            description: `Platform commission for ${so.seller_order_number}`,
            created_at: nowIso,
          });
        }
      }
    }

    db.order_status_history.push({
      id: genUuid(),
      order_id: order.id,
      actor_id: user.id,
      actor_role: "admin",
      from_status: "PENDING_APPROVAL",
      to_status: "CONFIRMED",
      note: `Payment verified (${params.paymentMethod}) and order approved.`,
      created_at: nowIso,
    });
    db.admin_activity_logs.unshift({
      id: genUuid(),
      actor_id: user.id,
      actor_email: user.email,
      action: "PAYMENT_VERIFIED_AND_APPROVED",
      target_type: "order",
      target_id: order.order_number,
      details: { method: params.paymentMethod, amount_paise: params.receivedAmountPaise, ref: params.transactionReference },
      created_at: nowIso,
    });
    saveLocalDb(db);
    return { ok: true, order_number: order.order_number };
  }

  async function adminRejectOrCancelOrder(orderId, action, reason) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("admin_reject_or_cancel_order", {
        p_order_id: orderId,
        p_action: action,
        p_reason: reason || "",
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) throw new Error("Order not found.");
    if (["DELIVERED", "REJECTED", "CANCELLED", "EXPIRED"].includes(order.order_status)) {
      throw new Error(`Order ${order.order_number} is already closed.`);
    }
    const prev = order.order_status;
    for (const res of db.stock_reservations.filter((r) => r.order_id === order.id && r.status === "ACTIVE")) {
      const inv = db.inventory.find((i) => i.variant_id === res.variant_id);
      if (inv) { inv.available_stock += res.quantity; inv.reserved_stock = Math.max(0, inv.reserved_stock - res.quantity); }
      res.status = "RELEASED";
    }
    order.order_status = action;
    if (action === "REJECTED") order.rejection_reason = reason;
    else order.cancellation_reason = reason;
    db.seller_orders.filter((s) => s.order_id === order.id).forEach((s) => { s.fulfilment_status = action; });
    db.order_status_history.push({ id: genUuid(), order_id: order.id, actor_id: user.id, actor_role: "admin", from_status: prev, to_status: action, note: reason, created_at: new Date().toISOString() });
    db.admin_activity_logs.unshift({ id: genUuid(), actor_id: user.id, actor_email: user.email, action: `ORDER_${action}`, target_type: "order", target_id: order.order_number, details: { reason }, created_at: new Date().toISOString() });
    saveLocalDb(db);
    return { ok: true };
  }

  async function adminReviewSellerApplication(applicationId, status, reason) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("admin_review_seller_application", {
        p_application_id: applicationId,
        p_status: status,
        p_reason: reason || null,
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const app = db.seller_applications.find((a) => a.id === applicationId);
    if (!app) throw new Error("Application not found.");
    app.status = status;
    app.rejection_reason = status !== "APPROVED" ? (reason || "") : null;
    app.reviewed_by = user.id;
    app.reviewed_at = new Date().toISOString();

    if (status === "APPROVED") {
      if (!db.user_roles.some((r) => r.user_id === app.user_id && r.role === "seller")) {
        db.user_roles.push({ id: genUuid(), user_id: app.user_id, role: "seller", granted_by: user.id, created_at: new Date().toISOString() });
      }
      const existingSp = db.seller_profiles.find((s) => s.user_id === app.user_id);
      if (existingSp) {
        existingSp.status = "ACTIVE";
      } else {
        db.seller_profiles.push({
          id: "art-" + app.user_id.slice(0, 8),
          user_id: app.user_id,
          slug: app.store_name.toLowerCase().replace(/[^a-z0-9]+/g, "-") + "-" + app.user_id.slice(0, 4),
          store_name: app.store_name,
          artisan_name: app.full_name,
          craft: app.craft_type,
          craft_slug: app.craft_type.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
          town: app.city,
          state: app.state,
          description: app.store_description,
          logo_url: app.store_logo_url || "",
          dispatch_time: app.dispatch_time,
          packaging_info: app.packaging_info,
          return_policy: app.return_policy,
          commission_bps: null,
          status: "ACTIVE",
          created_at: new Date().toISOString(),
        });
      }
    }
    db.admin_activity_logs.unshift({ id: genUuid(), actor_id: user.id, actor_email: user.email, action: `SELLER_${status}`, target_type: "seller_application", target_id: app.store_name, details: { reason }, created_at: new Date().toISOString() });
    saveLocalDb(db);
    return { ok: true };
  }

  async function adminReviewProduct(productId, status, reason) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("admin_review_product", {
        p_product_id: productId,
        p_status: status,
        p_reason: reason || null,
      });
      if (error) throw new Error(error.message);
      await syncPublicCatalog();
      return data;
    }

    const db = loadLocalDb();
    const p = db.products.find((x) => x.id === productId);
    if (!p) throw new Error("Product not found.");
    p.publication_status = status;
    p.rejection_reason = status === "REJECTED" ? (reason || "") : null;
    p.approved_by = status === "PUBLISHED" ? user.id : p.approved_by;
    p.approved_at = status === "PUBLISHED" ? new Date().toISOString() : p.approved_at;
    db.admin_activity_logs.unshift({ id: genUuid(), actor_id: user.id, actor_email: user.email, action: `PRODUCT_${status}`, target_type: "product", target_id: p.name, details: { reason }, created_at: new Date().toISOString() });
    saveLocalDb(db);
    await syncPublicCatalog();
    return { ok: true };
  }

  async function adminRecordSellerSettlement({ sellerId, amountPaise, reference, method, notes }) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    const sb = await getSupabase();
    if (sb) {
      const { data, error } = await sb.rpc("admin_record_seller_settlement", {
        p_seller_id: sellerId,
        p_amount_paise: amountPaise,
        p_reference: reference,
        p_method: method || "BANK_TRANSFER",
        p_notes: notes || null,
      });
      if (error) throw new Error(error.message);
      return data;
    }

    const db = loadLocalDb();
    const earned = db.seller_earnings.filter((e) => e.seller_id === sellerId).reduce((s, e) => s + e.net_earnings_paise, 0);
    const paid = db.seller_settlements.filter((s) => s.seller_id === sellerId).reduce((s, x) => s + x.amount_paise, 0);
    const outstanding = Math.max(0, earned - paid);
    if (amountPaise <= 0 || amountPaise > outstanding) {
      throw new Error(`Invalid settlement amount. Outstanding balance is ${root.TapyCore.formatINR(outstanding)}.`);
    }
    const nowIso = new Date().toISOString();
    db.seller_settlements.unshift({ id: genUuid(), seller_id: sellerId, amount_paise: amountPaise, reference, method: method || "BANK_TRANSFER", notes: notes || "", paid_by: user.id, paid_at: nowIso });
    db.seller_transactions.unshift({ id: genUuid(), seller_id: sellerId, type: "SETTLEMENT_PAYOUT", amount_paise: -amountPaise, reference_id: reference, description: `Manual seller payout via ${method || "BANK_TRANSFER"}`, created_at: nowIso });
    db.seller_earnings.filter((e) => e.seller_id === sellerId).forEach((e) => {
      e.settlement_status = amountPaise === outstanding ? "SETTLED" : "PARTIALLY_PAID";
    });
    db.admin_activity_logs.unshift({ id: genUuid(), actor_id: user.id, actor_email: user.email, action: "SELLER_SETTLEMENT_RECORDED", target_type: "seller", target_id: sellerId, details: { amountPaise, reference }, created_at: nowIso });
    saveLocalDb(db);
    return { ok: true };
  }

  async function adminUpdateMarketplaceSettings(patch) {
    const user = await getSessionUser();
    assertLocalAdmin(user);
    const sb = await getSupabase();
    if (sb) {
      const { error } = await sb.from("marketplace_settings").update(patch).eq("id", "default");
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    const db = loadLocalDb();
    db.marketplace_settings = { ...db.marketplace_settings, ...patch };
    saveLocalDb(db);
    return { ok: true };
  }

  // --------------------------------------------------------------------------
  // Real-Time Synchronization (Supabase Realtime + BroadcastChannel + Fallback)
  // --------------------------------------------------------------------------
  async function subscribeRealtime(onUpdate) {
    const cleanups = [];
    if (syncChannel) {
      const handler = () => onUpdate("broadcast");
      syncChannel.addEventListener("message", handler);
      cleanups.push(() => syncChannel.removeEventListener("message", handler));
    }
    if (typeof root.addEventListener === "function") {
      const storageHandler = (e) => { if (e.key === DB_KEY) onUpdate("storage"); };
      root.addEventListener("storage", storageHandler);
      cleanups.push(() => root.removeEventListener("storage", storageHandler));
    }

    const sb = await getSupabase();
    if (sb) {
      const channel = sb
        .channel("tapy-marketplace-live")
        .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => onUpdate("realtime:orders"))
        .on("postgres_changes", { event: "*", schema: "public", table: "seller_orders" }, () => onUpdate("realtime:seller_orders"))
        .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => onUpdate("realtime:products"))
        .on("postgres_changes", { event: "*", schema: "public", table: "seller_applications" }, () => onUpdate("realtime:seller_applications"))
        .subscribe();
      cleanups.push(() => sb.removeChannel(channel));
    }

    const pollTimer = setInterval(() => onUpdate("poll"), 20000);
    cleanups.push(() => clearInterval(pollTimer));

    return function unsubscribe() {
      cleanups.forEach((fn) => { try { fn(); } catch {} });
    };
  }

  const serviceApi = {
    getConfig,
    isCloudConnected,
    getSessionUser,
    signUpBuyer,
    signIn,
    signOut,
    sendPasswordReset,
    signInWithGoogle,
    hasAnyAdmin,
    bootstrapLocalAdmin,
    syncPublicCatalog,
    getAddresses,
    saveAddress,
    deleteAddress,
    createOrderAtomic,
    getOrderById,
    getMyOrders,
    cancelPendingOrder,
    updateBuyerProfile,
    getNotifications,
    uploadMediaFile,
    submitSellerApplication,
    getSellerDashboardData,
    saveSellerProduct,
    updateSellerFulfilment,
    getAdminDashboardData,
    adminVerifyPaymentAndApproveOrder,
    adminRejectOrCancelOrder,
    adminReviewSellerApplication,
    adminReviewProduct,
    adminRecordSellerSettlement,
    adminUpdateMarketplaceSettings,
    subscribeRealtime,
    _loadLocalDb: loadLocalDb,
    _saveLocalDb: saveLocalDb,
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = serviceApi;
  }
  root.TapyService = serviceApi;
})(typeof window !== "undefined" ? window : globalThis);
