# Administrator Account Setup (`ADMIN_SETUP.md`)

Tapy Store **never** hardcodes administrator passwords in JavaScript and **never** allows public signup to grant the `admin` role.

## Option A — Cloud Setup via `bootstrap-admin` Edge Function (Recommended)
1. Deploy `supabase/functions/bootstrap-admin` and set `BOOTSTRAP_ADMIN_SECRET` (see `DATABASE_SETUP.md`).
2. Call the one-time bootstrap endpoint using `curl` or PowerShell (with your own chosen email and a strong 12+ character password):
   ```bash
   curl -X POST "https://<YOUR_PROJECT_REF>.supabase.co/functions/v1/bootstrap-admin" \
     -H "Content-Type: application/json" \
     -H "x-bootstrap-secret: <YOUR_BOOTSTRAP_ADMIN_SECRET>" \
     -d '{"fullName":"Store Owner","email":"admin@yourdomain.com","password":"<STRONG_PASSWORD>"}'
   ```
3. The function rejects duplicate calls once an admin exists unless `"allowAdditional": true` is explicitly passed.

## Option B — Manual Promotion via Supabase Dashboard
1. Create a user under **Supabase Dashboard → Authentication → Users → Add user**.
2. Copy the new user's UUID and run in **SQL Editor**:
   ```sql
   INSERT INTO public.user_roles (user_id, role)
   VALUES ('<ADMIN_USER_UUID>', 'admin')
   ON CONFLICT (user_id, role) DO NOTHING;
   ```
3. Sign in at `admin-login.html` (intentionally hidden from the public footer navigation).

## Enabling Multi-Factor Authentication (MFA)
1. In **Supabase Dashboard → Authentication → Multi-Factor Authentication**, enable **TOTP (App Authenticator)**.
2. Enforce MFA for administrator sign-ins as recommended for production marketplaces.

## Seller Approvals & Commission Settings
- New sellers apply at `sell-register.html` (status `PENDING_VERIFICATION`).
- Review and approve sellers under **Admin Console → Seller Applications**.
- Platform commission defaults to **0%** (`0` bps). Configure it anytime under **Admin Console → Settings**.
