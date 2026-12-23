-- ============================================================================
-- Tapy Store - Multi-Vendor Artisan Marketplace Schema (25 Core Tables)
-- Safe, idempotent migration (preserves existing rows).
-- All monetary amounts are stored as integer paise (1 INR = 100 paise).
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- Sequence for human-readable unique order numbers (TAPY-YYYY-000001)
-- ----------------------------------------------------------------------------
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq
  AS BIGINT
  INCREMENT BY 1
  START WITH 1001
  NO CYCLE;

-- ----------------------------------------------------------------------------
-- 1. profiles (Linked to Supabase Auth auth.users)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  phone TEXT,
  whatsapp_phone TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 2. user_roles (Server-controlled RBAC; users cannot self-promote)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('buyer', 'seller', 'admin')),
  granted_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);

-- ----------------------------------------------------------------------------
-- 3. seller_applications (4-step Seller Onboarding)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL,
  profile_photo_url TEXT,
  store_name TEXT NOT NULL,
  store_logo_url TEXT,
  store_description TEXT NOT NULL,
  craft_type TEXT NOT NULL,
  product_categories TEXT[] NOT NULL DEFAULT '{}',
  workshop_location TEXT NOT NULL,
  years_experience INTEGER NOT NULL DEFAULT 0 CHECK (years_experience >= 0),
  dispatch_time TEXT NOT NULL DEFAULT '3-5 business days',
  packaging_info TEXT NOT NULL DEFAULT '',
  production_capacity TEXT NOT NULL DEFAULT '',
  return_policy TEXT NOT NULL DEFAULT '',
  additional_business_info TEXT,
  terms_accepted BOOLEAN NOT NULL DEFAULT false,
  status TEXT NOT NULL DEFAULT 'PENDING_VERIFICATION'
    CHECK (status IN ('PENDING_VERIFICATION', 'APPROVED', 'REJECTED', 'SUSPENDED')),
  rejection_reason TEXT,
  reviewed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_applications_user ON public.seller_applications(user_id);
CREATE INDEX IF NOT EXISTS idx_seller_applications_status ON public.seller_applications(status);

-- ----------------------------------------------------------------------------
-- 4. seller_profiles (Active / Suspended Approved Studios)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_profiles (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  user_id UUID UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  store_name TEXT NOT NULL,
  artisan_name TEXT NOT NULL,
  craft TEXT NOT NULL,
  craft_slug TEXT NOT NULL,
  town TEXT NOT NULL,
  state TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  logo_url TEXT,
  dispatch_time TEXT NOT NULL DEFAULT '3-5 working days',
  packaging_info TEXT NOT NULL DEFAULT '',
  return_policy TEXT NOT NULL DEFAULT '',
  commission_bps INTEGER CHECK (commission_bps IS NULL OR (commission_bps >= 0 AND commission_bps <= 10000)),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'SUSPENDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_profiles_user ON public.seller_profiles(user_id);

-- ----------------------------------------------------------------------------
-- 5. product_categories
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_categories (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  short_note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 6. products (Draft -> Pending Review -> Published / Rejected / Archived)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  category_id TEXT REFERENCES public.product_categories(id) ON DELETE SET NULL,
  slug TEXT UNIQUE NOT NULL,
  sku TEXT,
  name TEXT NOT NULL,
  subcategory TEXT,
  description TEXT NOT NULL DEFAULT '',
  craft TEXT NOT NULL,
  craft_slug TEXT NOT NULL,
  region TEXT NOT NULL DEFAULT 'India',
  region_slug TEXT NOT NULL DEFAULT 'india',
  price_paise INTEGER NOT NULL CHECK (price_paise > 0),
  discount_price_paise INTEGER CHECK (discount_price_paise IS NULL OR discount_price_paise > 0),
  materials TEXT[] NOT NULL DEFAULT '{}',
  dimensions TEXT,
  weight_grams INTEGER CHECK (weight_grams IS NULL OR weight_grams >= 0),
  care_note TEXT,
  craft_origin TEXT,
  dispatch_time TEXT DEFAULT '3-5 working days',
  tags TEXT[] NOT NULL DEFAULT '{}',
  available_colours TEXT[] NOT NULL DEFAULT '{}',
  available_sizes TEXT[] NOT NULL DEFAULT '{}',
  publication_status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (publication_status IN ('DRAFT', 'PENDING_REVIEW', 'PUBLISHED', 'REJECTED', 'ARCHIVED')),
  rejection_reason TEXT,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_products_seller ON public.products(seller_id);
CREATE INDEX IF NOT EXISTS idx_products_status ON public.products(publication_status);
CREATE INDEX IF NOT EXISTS idx_products_craft_slug ON public.products(craft_slug);

-- ----------------------------------------------------------------------------
-- 7. product_images
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  storage_path TEXT,
  public_url TEXT NOT NULL,
  is_primary BOOLEAN NOT NULL DEFAULT false,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_images_product ON public.product_images(product_id);

-- ----------------------------------------------------------------------------
-- 8. product_variants
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_variants (
  id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::TEXT,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  sku TEXT,
  label TEXT NOT NULL,
  size TEXT,
  colour TEXT,
  material TEXT,
  price_paise INTEGER NOT NULL CHECK (price_paise > 0),
  discount_price_paise INTEGER CHECK (discount_price_paise IS NULL OR discount_price_paise > 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_product_variants_product ON public.product_variants(product_id);

-- ----------------------------------------------------------------------------
-- 9. inventory (Authoritative variant-level stock accounting)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.inventory (
  variant_id TEXT PRIMARY KEY REFERENCES public.product_variants(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE CASCADE,
  original_stock INTEGER NOT NULL DEFAULT 0 CHECK (original_stock >= 0),
  available_stock INTEGER NOT NULL DEFAULT 0 CHECK (available_stock >= 0),
  reserved_stock INTEGER NOT NULL DEFAULT 0 CHECK (reserved_stock >= 0),
  sold_stock INTEGER NOT NULL DEFAULT 0 CHECK (sold_stock >= 0),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inventory_seller ON public.inventory(seller_id);
CREATE INDEX IF NOT EXISTS idx_inventory_product ON public.inventory(product_id);

-- ----------------------------------------------------------------------------
-- 10. customer_addresses
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label TEXT NOT NULL DEFAULT 'Home',
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  whatsapp_phone TEXT,
  house_flat TEXT,
  building TEXT,
  street TEXT NOT NULL,
  area TEXT,
  landmark TEXT,
  city TEXT NOT NULL,
  district TEXT,
  state TEXT NOT NULL,
  pincode TEXT NOT NULL CHECK (pincode ~ '^\d{6}$'),
  country TEXT NOT NULL DEFAULT 'India',
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_customer_addresses_user ON public.customer_addresses(user_id);

-- ----------------------------------------------------------------------------
-- 11. shopping_cart & 12. wishlist
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.shopping_cart (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  variant_id TEXT NOT NULL REFERENCES public.product_variants(id) ON DELETE CASCADE,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, variant_id)
);

CREATE TABLE IF NOT EXISTS public.wishlist (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, product_id)
);

-- ----------------------------------------------------------------------------
-- 13. orders (Parent customer order; starts PENDING_APPROVAL / AWAITING_PAYMENT)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT UNIQUE NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  buyer_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT NOT NULL,
  customer_whatsapp TEXT,
  customer_email TEXT,
  shipping_address_json JSONB NOT NULL,
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise >= 0),
  discount_paise INTEGER NOT NULL DEFAULT 0 CHECK (discount_paise >= 0),
  delivery_charges_paise INTEGER NOT NULL DEFAULT 0 CHECK (delivery_charges_paise >= 0),
  tax_paise INTEGER NOT NULL DEFAULT 0 CHECK (tax_paise >= 0),
  grand_total_paise INTEGER NOT NULL CHECK (grand_total_paise >= 0),
  customer_notes TEXT,
  order_status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    order_status IN (
      'PENDING_APPROVAL', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED',
      'OUT_FOR_DELIVERY', 'DELIVERED', 'REJECTED', 'CANCELLED', 'EXPIRED',
      'RETURN_REQUESTED', 'RETURNED'
    )
  ),
  payment_status TEXT NOT NULL DEFAULT 'AWAITING_PAYMENT' CHECK (
    payment_status IN ('AWAITING_PAYMENT', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED')
  ),
  rejection_reason TEXT,
  cancellation_reason TEXT,
  reservation_expires_at TIMESTAMPTZ,
  approved_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  approved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON public.orders(order_status);
CREATE INDEX IF NOT EXISTS idx_orders_created_at ON public.orders(created_at DESC);

-- ----------------------------------------------------------------------------
-- 14. seller_orders (Per-seller split shipment + independent fulfilment)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  seller_order_number TEXT UNIQUE NOT NULL,
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise >= 0),
  shipping_paise INTEGER NOT NULL DEFAULT 0 CHECK (shipping_paise >= 0),
  commission_bps INTEGER NOT NULL DEFAULT 0 CHECK (commission_bps >= 0 AND commission_bps <= 10000),
  commission_paise INTEGER NOT NULL DEFAULT 0 CHECK (commission_paise >= 0),
  net_earnings_paise INTEGER NOT NULL DEFAULT 0 CHECK (net_earnings_paise >= 0),
  fulfilment_status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL' CHECK (
    fulfilment_status IN (
      'PENDING_APPROVAL', 'CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED',
      'OUT_FOR_DELIVERY', 'DELIVERED', 'REJECTED', 'CANCELLED', 'EXPIRED',
      'RETURN_REQUESTED', 'RETURNED'
    )
  ),
  tracking_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (order_id, seller_id)
);

CREATE INDEX IF NOT EXISTS idx_seller_orders_seller ON public.seller_orders(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_orders_order ON public.seller_orders(order_id);

-- ----------------------------------------------------------------------------
-- 15. order_items
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  seller_order_id UUID NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  variant_id TEXT NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  sku TEXT,
  product_name TEXT NOT NULL,
  product_image TEXT,
  category TEXT NOT NULL,
  size TEXT,
  colour TEXT,
  variant_label TEXT,
  material TEXT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise > 0),
  subtotal_paise INTEGER NOT NULL CHECK (subtotal_paise > 0)
);

CREATE INDEX IF NOT EXISTS idx_order_items_order ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_seller_order ON public.order_items(seller_order_id);

-- ----------------------------------------------------------------------------
-- 16. stock_reservations (Prevents overselling while order is PENDING_APPROVAL)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.stock_reservations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  variant_id TEXT NOT NULL REFERENCES public.product_variants(id) ON DELETE RESTRICT,
  product_id TEXT NOT NULL REFERENCES public.products(id) ON DELETE RESTRICT,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CONVERTED', 'RELEASED', 'EXPIRED')),
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_stock_reservations_order ON public.stock_reservations(order_id);
CREATE INDEX IF NOT EXISTS idx_stock_reservations_active_exp ON public.stock_reservations(expires_at) WHERE status = 'ACTIVE';

-- ----------------------------------------------------------------------------
-- 17. payments (Manual Admin Payment Verification; UNIQUE order_id prevents duplicates)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID UNIQUE NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'BANK_TRANSFER', 'CASH', 'OTHER')),
  transaction_reference TEXT,
  expected_amount_paise INTEGER NOT NULL CHECK (expected_amount_paise >= 0),
  received_amount_paise INTEGER NOT NULL CHECK (received_amount_paise >= 0),
  payment_received_at TIMESTAMPTZ NOT NULL,
  verified_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  verified_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  internal_notes TEXT,
  status TEXT NOT NULL DEFAULT 'PAID' CHECK (status IN ('AWAITING_PAYMENT', 'PAID', 'FAILED', 'PARTIALLY_REFUNDED', 'REFUNDED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ----------------------------------------------------------------------------
-- 18. order_status_history
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_order_id UUID REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_role TEXT NOT NULL DEFAULT 'system',
  from_status TEXT,
  to_status TEXT NOT NULL,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_order_history_order ON public.order_status_history(order_id, created_at);

-- ----------------------------------------------------------------------------
-- 19. seller_earnings, 20. seller_settlements, 21. seller_transactions
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.seller_earnings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  seller_order_id UUID UNIQUE NOT NULL REFERENCES public.seller_orders(id) ON DELETE CASCADE,
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  gross_sales_paise INTEGER NOT NULL CHECK (gross_sales_paise >= 0),
  commission_paise INTEGER NOT NULL DEFAULT 0 CHECK (commission_paise >= 0),
  deductions_paise INTEGER NOT NULL DEFAULT 0 CHECK (deductions_paise >= 0),
  refund_adjustment_paise INTEGER NOT NULL DEFAULT 0 CHECK (refund_adjustment_paise >= 0),
  net_earnings_paise INTEGER NOT NULL CHECK (net_earnings_paise >= 0),
  settlement_status TEXT NOT NULL DEFAULT 'PENDING'
    CHECK (settlement_status IN ('NOT_ELIGIBLE', 'PENDING', 'AVAILABLE', 'PARTIALLY_PAID', 'SETTLED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_earnings_seller ON public.seller_earnings(seller_id);

CREATE TABLE IF NOT EXISTS public.seller_settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  amount_paise INTEGER NOT NULL CHECK (amount_paise > 0),
  reference TEXT NOT NULL,
  method TEXT NOT NULL DEFAULT 'BANK_TRANSFER',
  notes TEXT,
  paid_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  paid_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_settlements_seller ON public.seller_settlements(seller_id);

CREATE TABLE IF NOT EXISTS public.seller_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id TEXT NOT NULL REFERENCES public.seller_profiles(id) ON DELETE RESTRICT,
  type TEXT NOT NULL CHECK (type IN ('SALE_CREDIT', 'COMMISSION_DEBIT', 'REFUND_DEBIT', 'SETTLEMENT_PAYOUT')),
  amount_paise INTEGER NOT NULL,
  reference_id TEXT,
  description TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_seller_transactions_seller ON public.seller_transactions(seller_id, created_at DESC);

-- ----------------------------------------------------------------------------
-- 22. notifications (In-app notifications only; WhatsApp uses Click-to-Chat)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  target_role TEXT NOT NULL CHECK (target_role IN ('buyer', 'seller', 'admin')),
  type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link_url TEXT,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_role ON public.notifications(target_role, created_at DESC);

-- ----------------------------------------------------------------------------
-- 23. admin_activity_logs, 24. marketplace_settings, 25. rate_limit_buckets
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_activity_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  actor_email TEXT,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  details JSONB DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_logs_created ON public.admin_activity_logs(created_at DESC);

CREATE TABLE IF NOT EXISTS public.marketplace_settings (
  id TEXT PRIMARY KEY DEFAULT 'default',
  default_commission_bps INTEGER NOT NULL DEFAULT 0 CHECK (default_commission_bps >= 0 AND default_commission_bps <= 5000),
  reservation_expiry_minutes INTEGER NOT NULL DEFAULT 1440 CHECK (reservation_expiry_minutes >= 15),
  low_stock_threshold INTEGER NOT NULL DEFAULT 5 CHECK (low_stock_threshold >= 0),
  per_studio_shipping_paise INTEGER NOT NULL DEFAULT 10000 CHECK (per_studio_shipping_paise >= 0),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.marketplace_settings (id, default_commission_bps, reservation_expiry_minutes, low_stock_threshold, per_studio_shipping_paise)
VALUES ('default', 0, 1440, 5, 10000)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  bucket_key TEXT PRIMARY KEY,
  request_count INTEGER NOT NULL DEFAULT 0,
  window_expires_at TIMESTAMPTZ NOT NULL
);

-- ----------------------------------------------------------------------------
-- Updated-at trigger across mutable tables
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DO $$
DECLARE tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'profiles', 'seller_applications', 'seller_profiles', 'products',
    'inventory', 'customer_addresses', 'shopping_cart', 'orders',
    'seller_orders', 'stock_reservations', 'seller_earnings', 'marketplace_settings'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I', tbl, tbl);
    EXECUTE format('CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', tbl, tbl);
  END LOOP;
END $$;
