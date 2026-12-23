/* Public-only frontend configuration for Tapy Store.
 * NEVER place service-role keys, admin secrets, or private credentials here.
 */
window.TAPY_BACKEND_CONFIG = {
  // Set your Supabase project URL & public anon key when deploying to production:
  supabaseUrl: "",
  supabaseAnonKey: "",
  // Store WhatsApp number in international API format (no '+'):
  storeWhatsAppNumber: "918073287188",
  // Set to true after enabling Google OAuth in Supabase Auth Providers:
  enableGoogleSignIn: false
};
