# Tapy Store — Multi-Vendor Marketplace Setup Guide

## Architecture Overview
- **Frontend:** Static HTML5, CSS3, and Vanilla JavaScript (compatible with GitHub Pages, Vercel, or local static server).
- **Database, Auth, Storage & Realtime:** Supabase (PostgreSQL with Row-Level Security, Supabase Auth, `product-media` Storage bucket, and Supabase Realtime).
- **Order Communication:** Manual **WhatsApp Click-to-Chat** (`https://wa.me/918073287188?text=...` for Buyer → Store, and `https://wa.me/<customer_number>?text=...` for Admin → Customer).

## Quick Local Development Preview (No Cloud Credentials Yet)
1. Open `C:\Artisians and handicraft` with any static server (e.g., `python -m http.server 3000` or VS Code Live Server).
2. Leave `supabaseUrl` and `supabaseAnonKey` empty in `assets/js/config.js`.
3. The site runs in an isolated local development sandbox (`localStorage`) with full role separation (`buyer`, `seller`, `admin`), stock reservations, multi-vendor order splitting, and manual WhatsApp link generation.
4. Open `admin-login.html` to initialize your first local development administrator account.

## Production Cloud Deployment Steps
1. **Configure Database & Storage:** Follow [DATABASE_SETUP.md](./DATABASE_SETUP.md).
2. **Create First Administrator:** Follow [ADMIN_SETUP.md](./ADMIN_SETUP.md).
3. **Configure Frontend Public Keys:** Open `assets/js/config.js` and enter your Supabase Project URL and public `anon` key:
   ```js
   window.TAPY_BACKEND_CONFIG = {
     supabaseUrl: "https://your-project-ref.supabase.co",
     supabaseAnonKey: "your-public-anon-key",
     storeWhatsAppNumber: "918073287188",
     enableGoogleSignIn: false
   };
   ```
4. **Configure Authentication Redirects in Supabase:**
   - In **Supabase Dashboard → Authentication → URL Configuration**, set **Site URL** to your deployed URL (e.g. `https://amansheikk.github.io/Tapy-Store/`) and add redirect URLs for `auth.html`, `seller-login.html`, and `admin-login.html`.
   - Optionally enable **Google** under **Authentication → Providers** and set `enableGoogleSignIn: true` in `assets/js/config.js`.
5. **Deploy Static Frontend:** Deploy to GitHub Pages (`.github/workflows/static.yml`) or Vercel.
6. **Verify WhatsApp Click-to-Chat:** Follow [WHATSAPP_SETUP.md](./WHATSAPP_SETUP.md).
