/**
 * Provision main branch users using Supabase CLI session (no service_role in .env).
 * Requires: npx supabase login + linked project.
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  const vars = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    vars[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return vars;
}

function serviceRoleFromCli() {
  const raw = execSync("npx supabase projects api-keys -o json", { encoding: "utf8" });
  const start = raw.indexOf("[");
  const keys = JSON.parse(raw.slice(start));
  const row = keys.find((k) => k.name === "service_role");
  if (!row?.api_key) throw new Error("service_role key not returned by supabase CLI");
  return row.api_key;
}

const env = loadEnvLocal();
const url = env.VITE_SUPABASE_URL;
const password = env.PROVISION_DEFAULT_PASSWORD ?? "nehemiahsales123";
const serviceKey = serviceRoleFromCli();

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const USERS = [
  {
    email: env.PROVISION_SUPPLIES_EMAIL ?? "supplies.main@nehemiahsales.com",
    fullName: "Supplies Main Branch Admin",
    branchCode: "NEHEMIAH-SUPPLIES-MAIN",
    permissions: { adminNav: "supplies" },
  },
  {
    email: env.PROVISION_PRODUCTION_EMAIL ?? "production.main@nehemiahsales.com",
    fullName: "Production Main Branch Admin",
    branchCode: "NEHEMIAH-PRODUCTION-MAIN",
    permissions: { adminNav: "production" },
  },
];

async function findUserByEmail(email) {
  let page = 1;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < 200) return null;
    page += 1;
  }
}

async function ensureUser(spec) {
  let user = await findUserByEmail(spec.email);
  if (!user) {
    const { data, error } = await admin.auth.admin.createUser({
      email: spec.email,
      password,
      email_confirm: true,
      user_metadata: { full_name: spec.fullName },
    });
    if (error) throw new Error(`${spec.email}: ${error.message}`);
    user = data.user;
    console.log(`Created auth user: ${spec.email}`);
  } else {
    const { error } = await admin.auth.admin.updateUserById(user.id, { password });
    if (error) console.warn(`Password update skipped for ${spec.email}: ${error.message}`);
    else console.log(`Reset password for: ${spec.email}`);
  }

  await admin.from("profiles").upsert(
    { id: user.id, full_name: spec.fullName, is_owner: false },
    { onConflict: "id" },
  );

  const { data: branch, error: branchErr } = await admin
    .from("branches")
    .select("id")
    .eq("code", spec.branchCode)
    .single();
  if (branchErr || !branch) {
    throw new Error(`branch ${spec.branchCode}: run supabase db push — ${branchErr?.message}`);
  }

  const { error: memErr } = await admin.from("branch_memberships").upsert(
    {
      user_id: user.id,
      branch_id: branch.id,
      role: "branch_admin",
      permissions: spec.permissions,
      is_active: true,
    },
    { onConflict: "user_id,branch_id" },
  );
  if (memErr) throw new Error(`membership ${spec.email}: ${memErr.message}`);

  return spec.email;
}

console.log("=== Provision main branch admins (CLI service role) ===\n");
for (const spec of USERS) {
  const email = await ensureUser(spec);
  console.log(`OK ${email}`);
}

const anon = createClient(url, env.VITE_SUPABASE_ANON_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});
const testEmail = USERS[1].email;
const { error: signErr } = await anon.auth.signInWithPassword({
  email: testEmail,
  password,
});
if (signErr) {
  console.error(`\nSign-in probe failed for ${testEmail}: ${signErr.message}`);
  process.exit(1);
}
console.log(`\nSign-in probe OK: ${testEmail}`);
console.log("Done.");