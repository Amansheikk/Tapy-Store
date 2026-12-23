-- ============================================================================
-- Tapy Store - Role-Based Security (RLS) & Transactional Marketplace RPCs
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. Security Helper Functions
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.has_role(p_user_id UUID, p_role TEXT)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin(p_user_id UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.has_role(p_user_id, 'admin'), false);
$$;

CREATE OR REPLACE FUNCTION public.current_seller_id(p_user_id UUID DEFAULT auth.uid())
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM public.seller_profiles
  WHERE user_id = p_user_id AND status = 'ACTIVE'
  LIMIT 1;
$$;

-- Automatically create profile + 'buyer' role on Supabase Auth signup (never admin/seller)
CREATE OR REPLACE FUNCTION public.handle_new_auth_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, phone)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data ->> 'full_name', split_part(COALESCE(NEW.email, ''), '@', 1)),
    COALESCE(NEW.email, ''),
    NEW.raw_user_meta_data ->> 'phone'
  )
  ON CONFLICT (id) DO UPDATE
  SET email = COALESCE(NULLIF(EXCLUDED.email, ''), public.profiles.email);

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'buyer')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_auth_user();

-- ----------------------------------------------------------------------------
-- 2. Enable RLS Across All 25 Tables
-- ----------------------------------------------------------------------------
DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'user_roles', 'seller_applications', 'seller_profiles',
    'product_categories', 'products', 'product_images', 'product_variants',
    'inventory', 'customer_addresses', 'shopping_cart', 'wishlist',
    'orders', 'seller_orders', 'order_items', 'stock_reservations',
    'payments', 'order_status_history', 'seller_earnings',
    'seller_settlements', 'seller_transactions', 'notifications',
    'admin_activity_logs', 'marketplace_settings', 'rate_limit_buckets'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
  END LOOP;
END $$;

-- profiles
DROP POLICY IF EXISTS "Users read own profile or admin" ON public.profiles;
CREATE POLICY "Users read own profile or admin" ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());
DROP POLICY IF EXISTS "Users update own profile" ON public.profiles;
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE
  USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- user_roles (read own roles or admin; only service_role/admin RPC mutates)
DROP POLICY IF EXISTS "Users read own roles or admin" ON public.user_roles;
CREATE POLICY "Users read own roles or admin" ON public.user_roles FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

-- seller_applications
DROP POLICY IF EXISTS "Applicants read own or admin" ON public.seller_applications;
CREATE POLICY "Applicants read own or admin" ON public.seller_applications FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Applicants insert own pending application" ON public.seller_applications;
CREATE POLICY "Applicants insert own pending application" ON public.seller_applications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'PENDING_VERIFICATION');
DROP POLICY IF EXISTS "Rejected applicants may resubmit own application" ON public.seller_applications;
CREATE POLICY "Rejected applicants may resubmit own application" ON public.seller_applications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id AND status IN ('PENDING_VERIFICATION', 'REJECTED'))
  WITH CHECK (auth.uid() = user_id AND status = 'PENDING_VERIFICATION');

-- seller_profiles
DROP POLICY IF EXISTS "Public read active seller profiles" ON public.seller_profiles;
CREATE POLICY "Public read active seller profiles" ON public.seller_profiles FOR SELECT
  USING (status = 'ACTIVE' OR auth.uid() = user_id OR public.is_admin());
DROP POLICY IF EXISTS "Sellers update own profile info" ON public.seller_profiles;
CREATE POLICY "Sellers update own profile info" ON public.seller_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- product_categories & marketplace_settings
DROP POLICY IF EXISTS "Public read categories" ON public.product_categories;
CREATE POLICY "Public read categories" ON public.product_categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "Public read marketplace settings" ON public.marketplace_settings;
CREATE POLICY "Public read marketplace settings" ON public.marketplace_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS "Admin update marketplace settings" ON public.marketplace_settings;
CREATE POLICY "Admin update marketplace settings" ON public.marketplace_settings FOR UPDATE
  USING (public.is_admin()) WITH CHECK (public.is_admin());

-- products, product_images, product_variants, inventory
DROP POLICY IF EXISTS "Public read published products; sellers read own; admin all" ON public.products;
CREATE POLICY "Public read published products; sellers read own; admin all" ON public.products FOR SELECT
  USING (publication_status = 'PUBLISHED' OR seller_id = public.current_seller_id() OR public.is_admin());
DROP POLICY IF EXISTS "Approved sellers insert own draft or review products" ON public.products;
CREATE POLICY "Approved sellers insert own draft or review products" ON public.products FOR INSERT
  TO authenticated
  WITH CHECK (
    seller_id = public.current_seller_id()
    AND public.has_role(auth.uid(), 'seller')
    AND publication_status IN ('DRAFT', 'PENDING_REVIEW')
  );
DROP POLICY IF EXISTS "Sellers update own non-approved fields or archive" ON public.products;
CREATE POLICY "Sellers update own non-approved fields or archive" ON public.products FOR UPDATE
  TO authenticated
  USING (seller_id = public.current_seller_id())
  WITH CHECK (
    seller_id = public.current_seller_id()
    AND publication_status IN ('DRAFT', 'PENDING_REVIEW', 'ARCHIVED')
  );

DROP POLICY IF EXISTS "Read product images" ON public.product_images;
CREATE POLICY "Read product images" ON public.product_images FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_images.product_id
        AND (p.publication_status = 'PUBLISHED' OR p.seller_id = public.current_seller_id() OR public.is_admin())
    )
  );
DROP POLICY IF EXISTS "Sellers manage own product images" ON public.product_images;
CREATE POLICY "Sellers manage own product images" ON public.product_images FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.seller_id = public.current_seller_id())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_images.product_id AND p.seller_id = public.current_seller_id())
  );

DROP POLICY IF EXISTS "Read variants" ON public.product_variants;
CREATE POLICY "Read variants" ON public.product_variants FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = product_variants.product_id
        AND (p.publication_status = 'PUBLISHED' OR p.seller_id = public.current_seller_id() OR public.is_admin())
    )
  );
DROP POLICY IF EXISTS "Sellers manage own variants" ON public.product_variants;
CREATE POLICY "Sellers manage own variants" ON public.product_variants FOR ALL
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.seller_id = public.current_seller_id())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.products p WHERE p.id = product_variants.product_id AND p.seller_id = public.current_seller_id())
  );

DROP POLICY IF EXISTS "Read inventory" ON public.inventory;
CREATE POLICY "Read inventory" ON public.inventory FOR SELECT
  USING (
    seller_id = public.current_seller_id()
    OR public.is_admin()
    OR EXISTS (SELECT 1 FROM public.products p WHERE p.id = inventory.product_id AND p.publication_status = 'PUBLISHED')
  );
DROP POLICY IF EXISTS "Sellers initialize own inventory" ON public.inventory;
CREATE POLICY "Sellers initialize own inventory" ON public.inventory FOR INSERT
  TO authenticated
  WITH CHECK (seller_id = public.current_seller_id() AND reserved_stock = 0 AND sold_stock = 0);

-- customer_addresses, shopping_cart, wishlist (strictly owner only)
DROP POLICY IF EXISTS "Buyers manage own addresses" ON public.customer_addresses;
CREATE POLICY "Buyers manage own addresses" ON public.customer_addresses FOR ALL
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Buyers manage own cart" ON public.shopping_cart;
CREATE POLICY "Buyers manage own cart" ON public.shopping_cart FOR ALL
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Buyers manage own wishlist" ON public.wishlist;
CREATE POLICY "Buyers manage own wishlist" ON public.wishlist FOR ALL
  TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- orders, seller_orders, order_items, payments, order_status_history
-- Note: Direct INSERT/UPDATE on orders/payments by buyers/sellers is blocked; must go through atomic RPCs.
DROP POLICY IF EXISTS "Buyers read own orders; admin reads all" ON public.orders;
CREATE POLICY "Buyers read own orders; admin reads all" ON public.orders FOR SELECT
  USING (auth.uid() = buyer_id OR public.is_admin());

DROP POLICY IF EXISTS "Sellers read own approved seller_orders; buyers read own; admin all" ON public.seller_orders;
CREATE POLICY "Sellers read own approved seller_orders; buyers read own; admin all" ON public.seller_orders FOR SELECT
  USING (
    public.is_admin()
    OR (seller_id = public.current_seller_id() AND fulfilment_status <> 'PENDING_APPROVAL')
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = seller_orders.order_id AND o.buyer_id = auth.uid())
  );

DROP POLICY IF EXISTS "Read authorized order_items" ON public.order_items;
CREATE POLICY "Read authorized order_items" ON public.order_items FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.seller_orders so
      WHERE so.id = order_items.seller_order_id
        AND so.seller_id = public.current_seller_id()
        AND so.fulfilment_status <> 'PENDING_APPROVAL'
    )
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.buyer_id = auth.uid())
  );

DROP POLICY IF EXISTS "Read payments (buyer own or admin)" ON public.payments;
CREATE POLICY "Read payments (buyer own or admin)" ON public.payments FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = payments.order_id AND o.buyer_id = auth.uid())
  );

DROP POLICY IF EXISTS "Read order history" ON public.order_status_history;
CREATE POLICY "Read order history" ON public.order_status_history FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_status_history.order_id AND o.buyer_id = auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.seller_orders so
      WHERE so.id = order_status_history.seller_order_id
        AND so.seller_id = public.current_seller_id()
        AND so.fulfilment_status <> 'PENDING_APPROVAL'
    )
  );

-- seller_earnings, seller_settlements, seller_transactions
DROP POLICY IF EXISTS "Sellers read own earnings; admin all" ON public.seller_earnings;
CREATE POLICY "Sellers read own earnings; admin all" ON public.seller_earnings FOR SELECT
  USING (seller_id = public.current_seller_id() OR public.is_admin());

DROP POLICY IF EXISTS "Sellers read own settlements; admin all" ON public.seller_settlements;
CREATE POLICY "Sellers read own settlements; admin all" ON public.seller_settlements FOR SELECT
  USING (seller_id = public.current_seller_id() OR public.is_admin());

DROP POLICY IF EXISTS "Sellers read own transactions; admin all" ON public.seller_transactions;
CREATE POLICY "Sellers read own transactions; admin all" ON public.seller_transactions FOR SELECT
  USING (seller_id = public.current_seller_id() OR public.is_admin());

-- notifications
DROP POLICY IF EXISTS "Users read own notifications or admin reads admin alerts" ON public.notifications;
CREATE POLICY "Users read own notifications or admin reads admin alerts" ON public.notifications FOR SELECT
  USING (auth.uid() = user_id OR (target_role = 'admin' AND public.is_admin()));
DROP POLICY IF EXISTS "Users mark own notifications read" ON public.notifications;
CREATE POLICY "Users mark own notifications read" ON public.notifications FOR UPDATE
  USING (auth.uid() = user_id OR (target_role = 'admin' AND public.is_admin()))
  WITH CHECK (auth.uid() = user_id OR (target_role = 'admin' AND public.is_admin()));

-- admin_activity_logs & stock_reservations
DROP POLICY IF EXISTS "Admin reads activity logs" ON public.admin_activity_logs;
CREATE POLICY "Admin reads activity logs" ON public.admin_activity_logs FOR SELECT
  USING (public.is_admin());
DROP POLICY IF EXISTS "Admin or seller reads reservations" ON public.stock_reservations;
CREATE POLICY "Admin or seller reads reservations" ON public.stock_reservations FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (SELECT 1 FROM public.inventory inv WHERE inv.variant_id = stock_reservations.variant_id AND inv.seller_id = public.current_seller_id())
  );

-- ----------------------------------------------------------------------------
-- 3. Atomic Database Functions (RPCs)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.generate_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  ist_year TEXT;
  seq_val BIGINT;
BEGIN
  ist_year := to_char(now() AT TIME ZONE 'Asia/Kolkata', 'YYYY');
  seq_val := nextval('public.order_number_seq');
  RETURN 'TAPY-' || ist_year || '-' || lpad(seq_val::TEXT, 6, '0');
END;
$$;

CREATE OR REPLACE FUNCTION public.check_rate_limit(
  p_key TEXT,
  p_limit INTEGER DEFAULT 15,
  p_window_seconds INTEGER DEFAULT 60
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER;
BEGIN
  INSERT INTO public.rate_limit_buckets (bucket_key, request_count, window_expires_at)
  VALUES (p_key, 1, now() + make_interval(secs => p_window_seconds))
  ON CONFLICT (bucket_key) DO UPDATE
  SET request_count = CASE
        WHEN public.rate_limit_buckets.window_expires_at <= now() THEN 1
        ELSE public.rate_limit_buckets.request_count + 1
      END,
      window_expires_at = CASE
        WHEN public.rate_limit_buckets.window_expires_at <= now() THEN now() + make_interval(secs => p_window_seconds)
        ELSE public.rate_limit_buckets.window_expires_at
      END
  RETURNING request_count INTO v_count;
  RETURN v_count <= p_limit;
END;
$$;

-- Atomic Order Creation + Stock Reservation + Multi-Vendor Split
-- Always starts in PENDING_APPROVAL + AWAITING_PAYMENT.
CREATE OR REPLACE FUNCTION public.create_order_atomic(
  p_idempotency_key TEXT,
  p_customer_name TEXT,
  p_customer_phone TEXT,
  p_customer_whatsapp TEXT,
  p_customer_email TEXT,
  p_shipping_address JSONB,
  p_customer_notes TEXT,
  p_items JSONB -- Array of { product_id, variant_id, quantity }
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_buyer_id UUID := auth.uid();
  v_existing RECORD;
  v_settings RECORD;
  v_order_id UUID;
  v_order_number TEXT;
  v_expires_at TIMESTAMPTZ;
  v_subtotal INTEGER := 0;
  v_delivery INTEGER := 0;
  v_grand_total INTEGER := 0;
  v_item RECORD;
  v_variant RECORD;
  v_seller_id TEXT;
  v_seller_order_id UUID;
  v_seller_idx INTEGER := 0;
  v_seller_sub INTEGER;
  v_comm_bps INTEGER;
  v_comm_paise INTEGER;
  v_primary_img TEXT;
BEGIN
  IF v_buyer_id IS NULL THEN
    RAISE EXCEPTION 'Authentication required to place an order.';
  END IF;

  IF p_idempotency_key IS NULL OR length(trim(p_idempotency_key)) < 8 THEN
    RAISE EXCEPTION 'Valid idempotency key is required.';
  END IF;

  -- Idempotency replay: return exact existing order without duplicating stock reservations
  SELECT * INTO v_existing FROM public.orders WHERE idempotency_key = trim(p_idempotency_key);
  IF FOUND THEN
    RETURN jsonb_build_object(
      'idempotent_replay', true,
      'order', row_to_json(v_existing)
    );
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' OR jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'At least one item is required.';
  END IF;

  SELECT * INTO v_settings FROM public.marketplace_settings WHERE id = 'default';
  v_expires_at := now() + make_interval(mins => COALESCE(v_settings.reservation_expiry_minutes, 1440));
  v_order_number := public.generate_order_number();

  -- Lock and validate every requested variant & reserve stock
  CREATE TEMP TABLE tmp_validated_items (
    product_id TEXT,
    variant_id TEXT,
    seller_id TEXT,
    sku TEXT,
    product_name TEXT,
    product_image TEXT,
    category TEXT,
    size TEXT,
    colour TEXT,
    variant_label TEXT,
    material TEXT,
    quantity INTEGER,
    unit_price_paise INTEGER,
    subtotal_paise INTEGER
  ) ON COMMIT DROP;

  FOR v_item IN
    SELECT
      (x ->> 'product_id')::TEXT AS product_id,
      (x ->> 'variant_id')::TEXT AS variant_id,
      SUM((x ->> 'quantity')::INTEGER)::INTEGER AS quantity
    FROM jsonb_array_elements(p_items) AS x
    GROUP BY 1, 2
    ORDER BY 2
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity < 1 OR v_item.quantity > 50 THEN
      RAISE EXCEPTION 'Invalid item quantity.';
    END IF;

    SELECT
      pv.id AS variant_id,
      pv.product_id,
      pv.sku AS variant_sku,
      pv.label,
      pv.size,
      pv.colour,
      pv.material,
      COALESCE(pv.discount_price_paise, pv.price_paise) AS effective_price,
      pv.is_active,
      p.name AS product_name,
      p.sku AS product_sku,
      p.craft AS category,
      p.materials,
      p.seller_id,
      p.publication_status,
      inv.available_stock
    INTO v_variant
    FROM public.product_variants pv
    JOIN public.products p ON p.id = pv.product_id
    JOIN public.inventory inv ON inv.variant_id = pv.id
    WHERE pv.id = v_item.variant_id
      AND pv.product_id = v_item.product_id
    FOR UPDATE OF inv;

    IF NOT FOUND OR NOT v_variant.is_active OR v_variant.publication_status <> 'PUBLISHED' THEN
      RAISE EXCEPTION 'Selected product variant (%) is unavailable.', v_item.variant_id;
    END IF;

    IF v_variant.available_stock < v_item.quantity THEN
      RAISE EXCEPTION 'Insufficient stock for % (%). Available: %.', v_variant.product_name, v_variant.label, v_variant.available_stock;
    END IF;

    SELECT public_url INTO v_primary_img
    FROM public.product_images
    WHERE product_id = v_variant.product_id
    ORDER BY is_primary DESC, sort_order ASC
    LIMIT 1;

    INSERT INTO tmp_validated_items VALUES (
      v_variant.product_id,
      v_variant.variant_id,
      v_variant.seller_id,
      COALESCE(v_variant.variant_sku, v_variant.product_sku),
      v_variant.product_name,
      v_primary_img,
      v_variant.category,
      v_variant.size,
      v_variant.colour,
      v_variant.label,
      COALESCE(NULLIF(v_variant.material, ''), array_to_string(v_variant.materials, ', ')),
      v_item.quantity,
      v_variant.effective_price,
      v_variant.effective_price * v_item.quantity
    );

    v_subtotal := v_subtotal + (v_variant.effective_price * v_item.quantity);
  END LOOP;

  SELECT COUNT(DISTINCT seller_id) * COALESCE(v_settings.per_studio_shipping_paise, 10000)
  INTO v_delivery
  FROM tmp_validated_items;

  v_grand_total := v_subtotal + v_delivery;

  INSERT INTO public.orders (
    order_number, idempotency_key, buyer_id,
    customer_name, customer_phone, customer_whatsapp, customer_email,
    shipping_address_json, subtotal_paise, discount_paise,
    delivery_charges_paise, tax_paise, grand_total_paise,
    customer_notes, order_status, payment_status, reservation_expires_at
  )
  VALUES (
    v_order_number, trim(p_idempotency_key), v_buyer_id,
    trim(p_customer_name), trim(p_customer_phone), NULLIF(trim(COALESCE(p_customer_whatsapp, '')), ''), NULLIF(trim(COALESCE(p_customer_email, '')), ''),
    p_shipping_address, v_subtotal, 0,
    v_delivery, 0, v_grand_total,
    NULLIF(trim(COALESCE(p_customer_notes, '')), ''), 'PENDING_APPROVAL', 'AWAITING_PAYMENT', v_expires_at
  )
  RETURNING id INTO v_order_id;

  -- Split into per-seller orders
  FOR v_seller_id IN SELECT DISTINCT seller_id FROM tmp_validated_items ORDER BY 1
  LOOP
    v_seller_idx := v_seller_idx + 1;
    SELECT COALESCE(SUM(subtotal_paise), 0) INTO v_seller_sub FROM tmp_validated_items WHERE seller_id = v_seller_id;

    SELECT COALESCE(sp.commission_bps, v_settings.default_commission_bps, 0)
    INTO v_comm_bps
    FROM public.seller_profiles sp
    WHERE sp.id = v_seller_id;

    v_comm_paise := (v_seller_sub * v_comm_bps) / 10000;

    INSERT INTO public.seller_orders (
      order_id, seller_id, seller_order_number,
      subtotal_paise, shipping_paise, commission_bps, commission_paise, net_earnings_paise,
      fulfilment_status
    )
    VALUES (
      v_order_id, v_seller_id, v_order_number || '-S' || v_seller_idx,
      v_seller_sub, COALESCE(v_settings.per_studio_shipping_paise, 10000),
      v_comm_bps, v_comm_paise, v_seller_sub - v_comm_paise,
      'PENDING_APPROVAL'
    )
    RETURNING id INTO v_seller_order_id;

    INSERT INTO public.order_items (
      order_id, seller_id, seller_order_id, product_id, variant_id,
      sku, product_name, product_image, category, size, colour, variant_label, material,
      quantity, unit_price_paise, subtotal_paise
    )
    SELECT
      v_order_id, seller_id, v_seller_order_id, product_id, variant_id,
      sku, product_name, product_image, category, size, colour, variant_label, material,
      quantity, unit_price_paise, subtotal_paise
    FROM tmp_validated_items
    WHERE seller_id = v_seller_id;
  END LOOP;

  -- Reserve inventory atomically
  UPDATE public.inventory inv
  SET available_stock = inv.available_stock - t.quantity,
      reserved_stock = inv.reserved_stock + t.quantity
  FROM tmp_validated_items t
  WHERE inv.variant_id = t.variant_id;

  INSERT INTO public.stock_reservations (order_id, variant_id, product_id, quantity, status, expires_at)
  SELECT v_order_id, variant_id, product_id, quantity, 'ACTIVE', v_expires_at
  FROM tmp_validated_items;

  INSERT INTO public.order_status_history (order_id, actor_id, actor_role, from_status, to_status, note)
  VALUES (v_order_id, v_buyer_id, 'buyer', NULL, 'PENDING_APPROVAL', 'Order request submitted for admin payment verification.');

  INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
  VALUES (
    NULL, 'admin', 'NEW_ORDER_REQUEST',
    'New Order Request: ' || v_order_number,
    trim(p_customer_name) || ' requested an order totalling ₹' || (v_grand_total / 100)::TEXT || '.',
    'admin.html?tab=order-requests&order=' || v_order_number
  );

  SELECT * INTO v_existing FROM public.orders WHERE id = v_order_id;
  RETURN jsonb_build_object(
    'idempotent_replay', false,
    'order', row_to_json(v_existing)
  );
END;
$$;

-- Admin-Only Transactional Payment Verification & Order Approval
CREATE OR REPLACE FUNCTION public.admin_verify_payment_and_approve_order(
  p_order_id UUID,
  p_payment_method TEXT,
  p_transaction_reference TEXT,
  p_received_amount_paise INTEGER,
  p_payment_received_at TIMESTAMPTZ,
  p_internal_notes TEXT DEFAULT NULL,
  p_verified_checkbox BOOLEAN DEFAULT false
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_order RECORD;
  v_so RECORD;
  v_res RECORD;
  v_seller_user_id UUID;
BEGIN
  IF NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF NOT COALESCE(p_verified_checkbox, false) THEN
    RAISE EXCEPTION 'Explicit confirmation of independent payment verification is required.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.order_status <> 'PENDING_APPROVAL' OR v_order.payment_status <> 'AWAITING_PAYMENT' THEN
    RAISE EXCEPTION 'Order % cannot be approved from state % / %.', v_order.order_number, v_order.order_status, v_order.payment_status;
  END IF;

  IF p_received_amount_paise IS NULL OR p_received_amount_paise <> v_order.grand_total_paise THEN
    RAISE EXCEPTION 'Received amount (% paise) must match expected total (% paise).', p_received_amount_paise, v_order.grand_total_paise;
  END IF;

  -- Insert payment record (UNIQUE constraint on order_id blocks duplicates)
  INSERT INTO public.payments (
    order_id, payment_method, transaction_reference,
    expected_amount_paise, received_amount_paise, payment_received_at,
    verified_by, verified_at, internal_notes, status
  )
  VALUES (
    p_order_id, p_payment_method, NULLIF(trim(COALESCE(p_transaction_reference, '')), ''),
    v_order.grand_total_paise, p_received_amount_paise, COALESCE(p_payment_received_at, now()),
    v_admin_id, now(), NULLIF(trim(COALESCE(p_internal_notes, '')), ''), 'PAID'
  );

  -- Convert ACTIVE reservations into sold stock
  FOR v_res IN SELECT * FROM public.stock_reservations WHERE order_id = p_order_id AND status = 'ACTIVE' FOR UPDATE
  LOOP
    UPDATE public.inventory
    SET reserved_stock = GREATEST(0, reserved_stock - v_res.quantity),
        sold_stock = sold_stock + v_res.quantity
    WHERE variant_id = v_res.variant_id;

    UPDATE public.stock_reservations SET status = 'CONVERTED' WHERE id = v_res.id;
  END LOOP;

  UPDATE public.orders
  SET order_status = 'CONFIRMED',
      payment_status = 'PAID',
      approved_by = v_admin_id,
      approved_at = now()
  WHERE id = p_order_id;

  UPDATE public.seller_orders
  SET fulfilment_status = 'CONFIRMED'
  WHERE order_id = p_order_id;

  -- Create seller earnings & ledger entries for each seller split
  FOR v_so IN SELECT * FROM public.seller_orders WHERE order_id = p_order_id
  LOOP
    INSERT INTO public.seller_earnings (
      seller_id, seller_order_id, order_id,
      gross_sales_paise, commission_paise, net_earnings_paise, settlement_status
    )
    VALUES (
      v_so.seller_id, v_so.id, p_order_id,
      v_so.subtotal_paise, v_so.commission_paise, v_so.net_earnings_paise, 'AVAILABLE'
    )
    ON CONFLICT (seller_order_id) DO NOTHING;

    INSERT INTO public.seller_transactions (seller_id, type, amount_paise, reference_id, description)
    VALUES (
      v_so.seller_id, 'SALE_CREDIT', v_so.subtotal_paise, v_so.seller_order_number,
      'Confirmed order ' || v_so.seller_order_number
    );

    IF v_so.commission_paise > 0 THEN
      INSERT INTO public.seller_transactions (seller_id, type, amount_paise, reference_id, description)
      VALUES (
        v_so.seller_id, 'COMMISSION_DEBIT', -v_so.commission_paise, v_so.seller_order_number,
        'Platform commission for ' || v_so.seller_order_number
      );
    END IF;

    SELECT user_id INTO v_seller_user_id FROM public.seller_profiles WHERE id = v_so.seller_id;
    IF v_seller_user_id IS NOT NULL THEN
      INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
      VALUES (
        v_seller_user_id, 'seller', 'ORDER_CONFIRMED',
        'New Confirmed Order: ' || v_so.seller_order_number,
        'Admin verified payment for ' || v_so.seller_order_number || '. Ready for fulfilment.',
        'artisan.html?tab=orders'
      );
    END IF;
  END LOOP;

  INSERT INTO public.order_status_history (order_id, actor_id, actor_role, from_status, to_status, note)
  VALUES (p_order_id, v_admin_id, 'admin', 'PENDING_APPROVAL', 'CONFIRMED', 'Payment verified (' || p_payment_method || ') and order approved.');

  IF v_order.buyer_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
    VALUES (
      v_order.buyer_id, 'buyer', 'ORDER_CONFIRMED',
      'Order Confirmed: ' || v_order.order_number,
      'Your payment has been verified and your order is now confirmed.',
      'account.html?tab=orders'
    );
  END IF;

  INSERT INTO public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  VALUES (
    v_admin_id, 'PAYMENT_VERIFIED_AND_APPROVED', 'order', v_order.order_number,
    jsonb_build_object('payment_method', p_payment_method, 'amount_paise', p_received_amount_paise, 'reference', p_transaction_reference)
  );

  RETURN jsonb_build_object('ok', true, 'order_number', v_order.order_number, 'order_status', 'CONFIRMED');
END;
$$;

-- Admin Reject / Cancel Order + Release Stock Reservations
CREATE OR REPLACE FUNCTION public.admin_reject_or_cancel_order(
  p_order_id UUID,
  p_action TEXT, -- 'REJECTED' or 'CANCELLED'
  p_reason TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_order RECORD;
  v_res RECORD;
BEGIN
  IF NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;

  IF p_action NOT IN ('REJECTED', 'CANCELLED') THEN
    RAISE EXCEPTION 'Invalid action. Use REJECTED or CANCELLED.';
  END IF;

  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;

  IF v_order.order_status IN ('DELIVERED', 'REJECTED', 'CANCELLED', 'EXPIRED') THEN
    RAISE EXCEPTION 'Order % is already closed (%).', v_order.order_number, v_order.order_status;
  END IF;

  -- Release any active stock reservations back to available_stock
  FOR v_res IN SELECT * FROM public.stock_reservations WHERE order_id = p_order_id AND status = 'ACTIVE' FOR UPDATE
  LOOP
    UPDATE public.inventory
    SET available_stock = available_stock + v_res.quantity,
        reserved_stock = GREATEST(0, reserved_stock - v_res.quantity)
    WHERE variant_id = v_res.variant_id;

    UPDATE public.stock_reservations SET status = 'RELEASED' WHERE id = v_res.id;
  END LOOP;

  UPDATE public.orders
  SET order_status = p_action,
      rejection_reason = CASE WHEN p_action = 'REJECTED' THEN p_reason ELSE rejection_reason END,
      cancellation_reason = CASE WHEN p_action = 'CANCELLED' THEN p_reason ELSE cancellation_reason END
  WHERE id = p_order_id;

  UPDATE public.seller_orders SET fulfilment_status = p_action WHERE order_id = p_order_id;

  INSERT INTO public.order_status_history (order_id, actor_id, actor_role, from_status, to_status, note)
  VALUES (p_order_id, v_admin_id, 'admin', v_order.order_status, p_action, p_reason);

  IF v_order.buyer_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
    VALUES (
      v_order.buyer_id, 'buyer', 'ORDER_' || p_action,
      'Order ' || initcap(lower(p_action)) || ': ' || v_order.order_number,
      COALESCE(NULLIF(trim(p_reason), ''), 'Order request closed by administrator.'),
      'account.html?tab=orders'
    );
  END IF;

  INSERT INTO public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'ORDER_' || p_action, 'order', v_order.order_number, jsonb_build_object('reason', p_reason));

  RETURN jsonb_build_object('ok', true, 'order_status', p_action);
END;
$$;

-- Buyer Self-Cancellation (Permitted only while PENDING_APPROVAL)
CREATE OR REPLACE FUNCTION public.buyer_cancel_pending_order(
  p_order_id UUID,
  p_reason TEXT DEFAULT 'Cancelled by buyer'
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_buyer_id UUID := auth.uid();
  v_order RECORD;
  v_res RECORD;
BEGIN
  SELECT * INTO v_order FROM public.orders WHERE id = p_order_id AND buyer_id = v_buyer_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found.';
  END IF;
  IF v_order.order_status <> 'PENDING_APPROVAL' THEN
    RAISE EXCEPTION 'Only pending-approval orders can be cancelled directly. Contact support on WhatsApp.';
  END IF;

  FOR v_res IN SELECT * FROM public.stock_reservations WHERE order_id = p_order_id AND status = 'ACTIVE' FOR UPDATE
  LOOP
    UPDATE public.inventory
    SET available_stock = available_stock + v_res.quantity,
        reserved_stock = GREATEST(0, reserved_stock - v_res.quantity)
    WHERE variant_id = v_res.variant_id;
    UPDATE public.stock_reservations SET status = 'RELEASED' WHERE id = v_res.id;
  END LOOP;

  UPDATE public.orders SET order_status = 'CANCELLED', cancellation_reason = p_reason WHERE id = p_order_id;
  UPDATE public.seller_orders SET fulfilment_status = 'CANCELLED' WHERE order_id = p_order_id;
  INSERT INTO public.order_status_history (order_id, actor_id, actor_role, from_status, to_status, note)
  VALUES (p_order_id, v_buyer_id, 'buyer', 'PENDING_APPROVAL', 'CANCELLED', p_reason);

  RETURN jsonb_build_object('ok', true, 'order_status', 'CANCELLED');
END;
$$;

-- Release Expired Stock Reservations
CREATE OR REPLACE FUNCTION public.release_expired_reservations()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count INTEGER := 0;
  v_order_id UUID;
  v_res RECORD;
BEGIN
  FOR v_order_id IN
    SELECT id FROM public.orders
    WHERE order_status = 'PENDING_APPROVAL'
      AND reservation_expires_at IS NOT NULL
      AND reservation_expires_at < now()
    FOR UPDATE SKIP LOCKED
  LOOP
    FOR v_res IN SELECT * FROM public.stock_reservations WHERE order_id = v_order_id AND status = 'ACTIVE' FOR UPDATE
    LOOP
      UPDATE public.inventory
      SET available_stock = available_stock + v_res.quantity,
          reserved_stock = GREATEST(0, reserved_stock - v_res.quantity)
      WHERE variant_id = v_res.variant_id;
      UPDATE public.stock_reservations SET status = 'EXPIRED' WHERE id = v_res.id;
    END LOOP;

    UPDATE public.orders SET order_status = 'EXPIRED' WHERE id = v_order_id;
    UPDATE public.seller_orders SET fulfilment_status = 'EXPIRED' WHERE order_id = v_order_id;
    INSERT INTO public.order_status_history (order_id, actor_role, from_status, to_status, note)
    VALUES (v_order_id, 'system', 'PENDING_APPROVAL', 'EXPIRED', 'Reservation window expired; reserved stock released.');
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

-- Seller Fulfilment Status Update (Authorized transitions + accurate parent order roll-up)
CREATE OR REPLACE FUNCTION public.seller_update_fulfilment(
  p_seller_order_id UUID,
  p_next_status TEXT,
  p_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_seller_id TEXT := public.current_seller_id(v_uid);
  v_so RECORD;
  v_parent RECORD;
  v_all_delivered BOOLEAN;
  v_any_shipped BOOLEAN;
  v_any_processing BOOLEAN;
  v_next_parent TEXT;
BEGIN
  IF v_seller_id IS NULL THEN
    RAISE EXCEPTION 'Approved seller account required.';
  END IF;

  SELECT * INTO v_so FROM public.seller_orders WHERE id = p_seller_order_id AND seller_id = v_seller_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Seller order not found or unauthorized.';
  END IF;

  IF v_so.fulfilment_status = 'PENDING_APPROVAL' THEN
    RAISE EXCEPTION 'Order is awaiting administrator approval.';
  END IF;

  IF p_next_status NOT IN ('PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED') THEN
    RAISE EXCEPTION 'Unauthorized seller fulfilment status: %.', p_next_status;
  END IF;

  UPDATE public.seller_orders
  SET fulfilment_status = p_next_status,
      tracking_note = COALESCE(NULLIF(trim(COALESCE(p_note, '')), ''), tracking_note)
  WHERE id = p_seller_order_id;

  INSERT INTO public.order_status_history (order_id, seller_order_id, actor_id, actor_role, from_status, to_status, note)
  VALUES (v_so.order_id, p_seller_order_id, v_uid, 'seller', v_so.fulfilment_status, p_next_status, p_note);

  -- Recompute parent order status across all seller shipments
  SELECT * INTO v_parent FROM public.orders WHERE id = v_so.order_id FOR UPDATE;
  SELECT
    BOOL_AND(fulfilment_status = 'DELIVERED'),
    BOOL_OR(fulfilment_status IN ('SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED')),
    BOOL_OR(fulfilment_status IN ('PROCESSING', 'PACKED'))
  INTO v_all_delivered, v_any_shipped, v_any_processing
  FROM public.seller_orders
  WHERE order_id = v_so.order_id AND fulfilment_status NOT IN ('CANCELLED', 'REJECTED');

  IF v_all_delivered THEN
    v_next_parent := 'DELIVERED';
  ELSIF v_any_shipped THEN
    v_next_parent := CASE WHEN p_next_status = 'OUT_FOR_DELIVERY' THEN 'OUT_FOR_DELIVERY' ELSE 'SHIPPED' END;
  ELSIF v_any_processing THEN
    v_next_parent := CASE WHEN p_next_status = 'PACKED' THEN 'PACKED' ELSE 'PROCESSING' END;
  ELSE
    v_next_parent := v_parent.order_status;
  END IF;

  IF v_next_parent <> v_parent.order_status THEN
    UPDATE public.orders SET order_status = v_next_parent WHERE id = v_so.order_id;
  END IF;

  IF v_parent.buyer_id IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
    VALUES (
      v_parent.buyer_id, 'buyer', 'SHIPMENT_UPDATED',
      'Order Update: ' || v_parent.order_number,
      'Shipment ' || v_so.seller_order_number || ' is now ' || replace(p_next_status, '_', ' ') || '.',
      'account.html?tab=orders'
    );
  END IF;

  RETURN jsonb_build_object('ok', true, 'fulfilment_status', p_next_status, 'parent_status', v_next_parent);
END;
$$;

-- Admin Review Seller Application
CREATE OR REPLACE FUNCTION public.admin_review_seller_application(
  p_application_id UUID,
  p_status TEXT, -- 'APPROVED', 'REJECTED', 'SUSPENDED'
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_app RECORD;
  v_slug TEXT;
BEGIN
  IF NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;
  IF p_status NOT IN ('APPROVED', 'REJECTED', 'SUSPENDED') THEN
    RAISE EXCEPTION 'Invalid status.';
  END IF;

  SELECT * INTO v_app FROM public.seller_applications WHERE id = p_application_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Application not found.'; END IF;

  UPDATE public.seller_applications
  SET status = p_status,
      rejection_reason = CASE WHEN p_status IN ('REJECTED', 'SUSPENDED') THEN p_reason ELSE NULL END,
      reviewed_by = v_admin_id,
      reviewed_at = now()
  WHERE id = p_application_id;

  IF p_status = 'APPROVED' THEN
    INSERT INTO public.user_roles (user_id, role, granted_by)
    VALUES (v_app.user_id, 'seller', v_admin_id)
    ON CONFLICT (user_id, role) DO NOTHING;

    v_slug := regexp_replace(lower(v_app.store_name), '[^a-z0-9]+', '-', 'g') || '-' || substr(v_app.user_id::TEXT, 1, 6);

    INSERT INTO public.seller_profiles (
      user_id, slug, store_name, artisan_name, craft, craft_slug,
      town, state, description, logo_url, dispatch_time, packaging_info, return_policy, status
    )
    VALUES (
      v_app.user_id, v_slug, v_app.store_name, v_app.full_name, v_app.craft_type,
      regexp_replace(lower(v_app.craft_type), '[^a-z0-9]+', '-', 'g'),
      v_app.city, v_app.state, v_app.store_description, v_app.store_logo_url,
      v_app.dispatch_time, v_app.packaging_info, v_app.return_policy, 'ACTIVE'
    )
    ON CONFLICT (user_id) DO UPDATE
    SET store_name = EXCLUDED.store_name,
        artisan_name = EXCLUDED.artisan_name,
        status = 'ACTIVE';
  ELSIF p_status = 'SUSPENDED' THEN
    UPDATE public.seller_profiles SET status = 'SUSPENDED' WHERE user_id = v_app.user_id;
  END IF;

  INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
  VALUES (
    v_app.user_id, 'seller', 'SELLER_APPLICATION_' || p_status,
    'Seller Application ' || initcap(lower(p_status)),
    CASE WHEN p_status = 'APPROVED' THEN 'Welcome! Your studio "' || v_app.store_name || '" is approved to list products.'
         ELSE COALESCE(NULLIF(trim(p_reason), ''), 'Please review your application details.') END,
    'artisan.html'
  );

  INSERT INTO public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'SELLER_APPLICATION_' || p_status, 'seller_application', v_app.store_name, jsonb_build_object('reason', p_reason));

  RETURN jsonb_build_object('ok', true, 'status', p_status);
END;
$$;

-- Admin Review Product Publication
CREATE OR REPLACE FUNCTION public.admin_review_product(
  p_product_id TEXT,
  p_status TEXT, -- 'PUBLISHED' or 'REJECTED'
  p_reason TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_prod RECORD;
  v_seller_uid UUID;
BEGIN
  IF NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;
  IF p_status NOT IN ('PUBLISHED', 'REJECTED') THEN
    RAISE EXCEPTION 'Invalid product approval status.';
  END IF;

  SELECT * INTO v_prod FROM public.products WHERE id = p_product_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Product not found.'; END IF;

  UPDATE public.products
  SET publication_status = p_status,
      rejection_reason = CASE WHEN p_status = 'REJECTED' THEN p_reason ELSE NULL END,
      approved_by = CASE WHEN p_status = 'PUBLISHED' THEN v_admin_id ELSE approved_by END,
      approved_at = CASE WHEN p_status = 'PUBLISHED' THEN now() ELSE approved_at END
  WHERE id = p_product_id;

  SELECT user_id INTO v_seller_uid FROM public.seller_profiles WHERE id = v_prod.seller_id;
  IF v_seller_uid IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
    VALUES (
      v_seller_uid, 'seller', 'PRODUCT_' || p_status,
      'Product ' || initcap(lower(p_status)) || ': ' || v_prod.name,
      CASE WHEN p_status = 'PUBLISHED' THEN 'Your product is now live in the marketplace.' ELSE COALESCE(p_reason, 'Needs edits before publication.') END,
      'artisan.html?tab=products'
    );
  END IF;

  INSERT INTO public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'PRODUCT_' || p_status, 'product', v_prod.name, jsonb_build_object('reason', p_reason));

  RETURN jsonb_build_object('ok', true, 'publication_status', p_status);
END;
$$;

-- Admin Manual Seller Settlement Recording
CREATE OR REPLACE FUNCTION public.admin_record_seller_settlement(
  p_seller_id TEXT,
  p_amount_paise INTEGER,
  p_reference TEXT,
  p_method TEXT DEFAULT 'BANK_TRANSFER',
  p_notes TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_available INTEGER;
  v_paid INTEGER;
  v_outstanding INTEGER;
  v_seller_uid UUID;
BEGIN
  IF NOT public.is_admin(v_admin_id) THEN
    RAISE EXCEPTION 'Unauthorized: Administrator privileges required.';
  END IF;
  IF p_amount_paise IS NULL OR p_amount_paise <= 0 THEN
    RAISE EXCEPTION 'Settlement amount must be positive.';
  END IF;

  SELECT COALESCE(SUM(net_earnings_paise), 0) INTO v_available
  FROM public.seller_earnings
  WHERE seller_id = p_seller_id AND settlement_status IN ('AVAILABLE', 'PARTIALLY_PAID', 'PENDING');

  SELECT COALESCE(SUM(amount_paise), 0) INTO v_paid
  FROM public.seller_settlements WHERE seller_id = p_seller_id;

  v_outstanding := GREATEST(0, v_available - v_paid);
  IF p_amount_paise > v_outstanding THEN
    RAISE EXCEPTION 'Settlement (% paise) exceeds outstanding balance (% paise).', p_amount_paise, v_outstanding;
  END IF;

  INSERT INTO public.seller_settlements (seller_id, amount_paise, reference, method, notes, paid_by)
  VALUES (p_seller_id, p_amount_paise, trim(p_reference), p_method, p_notes, v_admin_id);

  INSERT INTO public.seller_transactions (seller_id, type, amount_paise, reference_id, description)
  VALUES (p_seller_id, 'SETTLEMENT_PAYOUT', -p_amount_paise, trim(p_reference), 'Manual seller payout via ' || p_method);

  IF p_amount_paise = v_outstanding THEN
    UPDATE public.seller_earnings SET settlement_status = 'SETTLED'
    WHERE seller_id = p_seller_id AND settlement_status IN ('AVAILABLE', 'PARTIALLY_PAID', 'PENDING');
  ELSE
    UPDATE public.seller_earnings SET settlement_status = 'PARTIALLY_PAID'
    WHERE seller_id = p_seller_id AND settlement_status IN ('AVAILABLE', 'PENDING');
  END IF;

  SELECT user_id INTO v_seller_uid FROM public.seller_profiles WHERE id = p_seller_id;
  IF v_seller_uid IS NOT NULL THEN
    INSERT INTO public.notifications (user_id, target_role, type, title, body, link_url)
    VALUES (
      v_seller_uid, 'seller', 'SETTLEMENT_RECORDED',
      'Seller Payout Recorded',
      'Settlement of ₹' || (p_amount_paise / 100)::TEXT || ' recorded (Ref: ' || trim(p_reference) || ').',
      'artisan.html?tab=earnings'
    );
  END IF;

  INSERT INTO public.admin_activity_logs (actor_id, action, target_type, target_id, details)
  VALUES (v_admin_id, 'SELLER_SETTLEMENT_RECORDED', 'seller', p_seller_id, jsonb_build_object('amount_paise', p_amount_paise, 'reference', p_reference));

  RETURN jsonb_build_object('ok', true, 'remaining_outstanding_paise', v_outstanding - p_amount_paise);
END;
$$;

-- Restrict system-only functions & grant RPC access to authenticated users (enforced inside each RPC)
REVOKE ALL ON FUNCTION public.release_expired_reservations() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_expired_reservations() TO service_role;
GRANT EXECUTE ON FUNCTION public.create_order_atomic(TEXT, TEXT, TEXT, TEXT, TEXT, JSONB, TEXT, JSONB) TO authenticated;
GRANT EXECUTE ON FUNCTION public.buyer_cancel_pending_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.seller_update_fulfilment(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_verify_payment_and_approve_order(UUID, TEXT, TEXT, INTEGER, TIMESTAMPTZ, TEXT, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_reject_or_cancel_order(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_seller_application(UUID, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_review_product(TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_record_seller_settlement(TEXT, INTEGER, TEXT, TEXT, TEXT) TO authenticated;
