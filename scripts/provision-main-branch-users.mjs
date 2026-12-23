/**
 * Creates Supplies Main + Production Main branch admin users and memberships.
 *
 * Requires in .env.local:
 *   VITE_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 *
 * Optional:
 *   PROVISION_DEFAULT_PASSWORD  (default: nehemiahsales123)
 *   PROVISION_SUPPLIES_EMAIL    (default: supplies.main@nehemiahsales.com)
 *   PROVISION_PRODUCTION_EMAIL  (default: production.main@nehemiahsales.com)
 *
 * Usage: npm run provision:main-branch-users
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  let text;
  try {
    text = readFileSync(path, "utf8");
  } catch {
    console.error("Missing .env.local");
    process.exit(1);
  }
  const vars = {};
  for (const line of text.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const idx = trimmed.indexOf("=");
    if (idx === -1) continue;
    vars[trimmed.slice(0, idx).trim()] = trimmed.slice(idx + 1).trim();
  }
  return vars;
}

const env = loadEnvLocal();
const url = env.VITE_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;
const password = env.PROVISION_DEFAULT_PASSWORD ?? "nehemiahsales123";
const suppliesEmail = env.PROVISION_SUPPLIES_EMAIL ?? "supplies.main@nehemiahsales.com";
const productionEmail = env.PROVISION_PRODUCTION_EMAIL ?? "production.main@nehemiahsales.com";

if (!url || !serviceKey) {
  console.error("Set VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

if (serviceKey === env.VITE_SUPABASE_ANON_KEY) {
  console.error(
    "SUPABASE_SERVICE_ROLE_KEY in .env.local is the anon key, not service_role.",
  );
  console.error("Run instead: npm run provision:main-branch-users:cli");
  console.error("(uses your `supabase login` session to fetch the service_role key.)");
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data: probe, error: probeErr } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
if (probeErr) {
  console.error(`Auth admin API failed (${probeErr.code ?? probeErr.status}): ${probeErr.message}`);
  console.error("Use the service_role key for this project URL — not the anon key.");
  process.exit(1);
}
void probe;

const USERS = [
  {
    email: suppliesEmail,
    fullName: "Supplies Main Branch Admin",
    branchCode: "NEHEMIAH-SUPPLIES-MAIN",
    role: "branch_admin",
    permissions: { adminNav: "supplies" },
  },
  {
    email: productionEmail,
    fullName: "Production Main Branch Admin",
    branchCode: "NEHEMIAH-PRODUCTION-MAIN",
    role: "branch_admin",
    permissions: { adminNav: "production" },
  },
];

async function findUserByEmail(email) {
  let page = 1;
  const perPage = 200;
  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });
    if (error) throw error;
    const found = data.users.find((u) => u.email?.toLowerCase() === email.toLowerCase());
    if (found) return found;
    if (data.users.length < perPage) return null;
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
    console.log(`Auth user exists: ${spec.email} (${user.id})`);
  }

  const { error: profileErr } = await admin.from("profiles").upsert(
    { id: user.id, full_name: spec.fullName, is_owner: false },
    { onConflict: "id" },
  );
  if (profileErr) throw new Error(`profile ${spec.email}: ${profileErr.message}`);

  const { data: branch, error: branchErr } = await admin
    .from("branches")
    .select("id")
    .eq("code", spec.branchCode)
    .single();
  if (branchErr || !branch) {
    throw new Error(`branch ${spec.branchCode}: run supabase db push first — ${branchErr?.message}`);
  }

  const { error: memErr } = await admin.from("branch_memberships").upsert(
    {
      user_id: user.id,
      branch_id: branch.id,
      role: spec.role,
      permissions: spec.permissions,
      is_active: true,
    },
    { onConflict: "user_id,branch_id" },
  );
  if (memErr) throw new Error(`membership ${spec.email}: ${memErr.message}`);

  return { email: spec.email, id: user.id, branch: spec.branchCode, role: spec.role };
}

console.log("=== Provision Supplies + Production main branch admins ===\n");

const results = [];
for (const spec of USERS) {
  results.push(await ensureUser(spec));
}

console.log("\n--- Summary (share credentials securely) ---");
console.log(`Temporary password (both): ${password}`);
console.log(`Override emails via PROVISION_SUPPLIES_EMAIL / PROVISION_PRODUCTION_EMAIL in .env.local\n`);
for (const r of results) {
  console.log(`${r.role.padEnd(14)} ${r.branch.padEnd(28)} ${r.email}`);
  console.log(`  user_id: ${r.id}`);
}
console.log("\nDone.");