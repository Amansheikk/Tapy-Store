import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.1";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-bootstrap-secret",
};

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * One-time secure administrator provisioning endpoint.
 * Requires BOOTSTRAP_ADMIN_SECRET set in Supabase Edge Function secrets (never hardcoded in frontend JS).
 * Refuses execution once an admin already exists unless allowAdditional=true is passed with valid secret.
 */
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), { status: 405, headers: corsHeaders });
  }

  const expectedSecret = Deno.env.get("BOOTSTRAP_ADMIN_SECRET") || "";
  const providedSecret = req.headers.get("x-bootstrap-secret") || "";
  if (!expectedSecret || !providedSecret || !constantTimeEqual(providedSecret, expectedSecret)) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 401, headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const adminClient = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });

  const body = await req.json().catch(() => ({}));
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const fullName = typeof body.fullName === "string" ? body.fullName.trim() : "Marketplace Administrator";

  if (!email || !password || password.length < 10) {
    return new Response(
      JSON.stringify({ error: "Valid email and password (min 10 chars) are required." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { data: existingAdmins } = await adminClient
    .from("user_roles")
    .select("id")
    .eq("role", "admin")
    .limit(1);

  if (existingAdmins && existingAdmins.length > 0 && body.allowAdditional !== true) {
    return new Response(
      JSON.stringify({ error: "An administrator account already exists." }),
      { status: 409, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  const { data: created, error: createErr } = await adminClient.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName },
    app_metadata: { role: "admin" },
  });

  if (createErr || !created?.user) {
    return new Response(
      JSON.stringify({ error: createErr?.message || "Failed to create admin user." }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  await adminClient.from("user_roles").upsert(
    { user_id: created.user.id, role: "admin" },
    { onConflict: "user_id,role" }
  );

  await adminClient.from("admin_activity_logs").insert({
    actor_id: created.user.id,
    actor_email: email,
    action: "ADMIN_BOOTSTRAPPED",
    target_type: "user",
    target_id: created.user.id,
  });

  return new Response(
    JSON.stringify({ ok: true, adminUserId: created.user.id, email }),
    { status: 201, headers: { ...corsHeaders, "Content-Type": "application/json" } }
  );
});
