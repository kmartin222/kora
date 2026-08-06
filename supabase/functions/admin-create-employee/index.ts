// "Create Employee" — the one admin action that genuinely can't happen from
// the client: it needs to create a real auth.users row with a password set
// immediately (no invite-and-wait), which requires the Supabase Admin API
// and therefore the service role key. Never call auth.admin.* with the
// anon/publishable key, and never ship the service role key to a browser.
//
// NOT DEPLOYED as part of this change — this repository has no linked
// Supabase project yet (see docs/RLS_MODEL.md §11). Deploy with:
//   supabase functions deploy admin-create-employee
// and it becomes reachable at supabase.functions.invoke("admin-create-employee").
//
// Authorization model: this function re-derives the caller's identity from
// their own JWT (forwarded automatically by supabase-js in the
// Authorization header) and checks company_admin using the SAME
// auth_user_has_role() function RLS policies use — it does not just trust a
// company_id the client sends. Only after that check passes does it switch
// to the service-role client to do the privileged parts.

import { createClient } from "npm:@supabase/supabase-js@2";

interface RequestBody {
  company_id: string;
  email: string;
  first_name: string;
  last_name: string;
  role_code: string;
  temporary_password: string;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  const authHeader = req.headers.get("Authorization");
  if (!authHeader) {
    return new Response(JSON.stringify({ error: "Missing Authorization header" }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY")!;
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

  // RLS-respecting client, acting as the caller — used only to verify
  // authorization, never to perform the privileged writes below.
  const callerClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const body = (await req.json()) as RequestBody;
  const { company_id, email, first_name, last_name, role_code, temporary_password } = body;

  if (!company_id || !email || !first_name || !last_name || !role_code || !temporary_password) {
    return new Response(JSON.stringify({ error: "Missing required fields" }), { status: 400 });
  }

  const { data: isAdmin, error: authCheckError } = await callerClient.rpc("auth_user_has_role", {
    target_company_id: company_id,
    roles: ["company_admin"],
  });

  if (authCheckError || !isAdmin) {
    return new Response(JSON.stringify({ error: "Not authorized to create employees for this company" }), {
      status: 403,
    });
  }

  const {
    data: { user: caller },
  } = await callerClient.auth.getUser();

  // From here on, the service role — this is the one place in the app
  // allowed to call auth.admin.* or bypass RLS, and only after the check
  // above.
  const adminClient = createClient(supabaseUrl, serviceRoleKey);

  const { data: created, error: createUserError } = await adminClient.auth.admin.createUser({
    email,
    password: temporary_password,
    email_confirm: true,
    user_metadata: { first_name, last_name },
  });

  if (createUserError || !created.user) {
    return new Response(JSON.stringify({ error: createUserError?.message ?? "Could not create the account" }), {
      status: 400,
    });
  }

  const { data: role } = await adminClient.from("user_roles").select("id").eq("code", role_code).single();
  if (!role) {
    return new Response(JSON.stringify({ error: `Unknown role ${role_code}` }), { status: 400 });
  }

  const { data: membership, error: membershipError } = await adminClient
    .from("user_company_memberships")
    .insert({
      user_id: created.user.id,
      company_id,
      role_id: role.id,
      status: "active",
      approved_by: caller?.id ?? null,
      approved_at: new Date().toISOString(),
      created_by: caller?.id ?? null,
    })
    .select("id")
    .single();

  if (membershipError) {
    return new Response(JSON.stringify({ error: membershipError.message }), { status: 400 });
  }

  return new Response(JSON.stringify({ user_id: created.user.id, membership_id: membership.id }), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
});
