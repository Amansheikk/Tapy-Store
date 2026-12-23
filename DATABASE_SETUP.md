# Database & Supabase Backend Setup (`DATABASE_SETUP.md`)

## 1. Create Supabase Project
1. Sign in at [supabase.com](https://supabase.com/) and create a new project.
2. Under **Project Settings → API**, note your **Project URL** and **anon public key** (for `assets/js/config.js`) and your **service_role key** (for CLI/Edge Functions only — never in frontend files).

## 2. Run SQL Migrations (In Exact Order)
Open **Supabase Dashboard → SQL Editor** (or use `supabase db push`) and run:
1. `supabase/migrations/001_marketplace_schema.sql` — Creates all 25 normalized tables (`profiles`, `user_roles`, `seller_applications`, `seller_profiles`, `product_categories`, `products`, `product_images`, `product_variants`, `inventory`, `customer_addresses`, `shopping_cart`, `wishlist`, `orders`, `seller_orders`, `order_items`, `stock_reservations`, `payments`, `order_status_history`, `seller_earnings`, `seller_settlements`, `seller_transactions`, `notifications`, `admin_activity_logs`, `marketplace_settings`, `rate_limit_buckets`).
2. `supabase/migrations/002_marketplace_functions_rls.sql` — Enables Row-Level Security across all tables and installs atomic RPCs (`create_order_atomic`, `admin_verify_payment_and_approve_order`, `admin_reject_or_cancel_order`, `buyer_cancel_pending_order`, `release_expired_reservations`, `seller_update_fulfilment`, `admin_review_seller_application`, `admin_review_product`, `admin_record_seller_settlement`).
3. `supabase/migrations/003_seed_marketplace.sql` — Seeds `product_categories`, the 10 initial `seller_profiles`, 36 `products`, 60 `product_variants`, `inventory`, and `product_images` idempotently.
4. `supabase/migrations/004_storage_and_cron.sql` — Creates the `product-media` Storage bucket with MIME/size limits, owner upload policies, and 15-minute `pg_cron` reservation-expiry job.

## 3. Enable Realtime
In **Supabase Dashboard → Database → Publications → `supabase_realtime`**, ensure the following tables are enabled for Realtime broadcasts:
- `orders`
- `seller_orders`
- `products`
- `seller_applications`

## 4. Deploy Edge Functions (Optional Maintenance & Admin Bootstrap)
```bash
supabase login
supabase link --project-ref <YOUR_PROJECT_REF>
supabase secrets set BOOTSTRAP_ADMIN_SECRET="<RANDOM_32_CHAR_SECRET>" CRON_SHARED_SECRET="<RANDOM_32_CHAR_SECRET>"
supabase functions deploy bootstrap-admin --no-verify-jwt
supabase functions deploy expire-reservations --no-verify-jwt
```
