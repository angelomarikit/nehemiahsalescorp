/**
 * Live smoke: verify checkout_order deducts branch_stock when lines are sent.
 *
 * Requires .env.local (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY).
 * Optional: SMOKE_TEST_EMAIL + SMOKE_TEST_PASSWORD (owner or branch user with POS access).
 * Optional: SMOKE_BRANCH_CODE (default first active branch).
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";

function loadEnvLocal() {
  const path = resolve(process.cwd(), ".env.local");
  const text = readFileSync(path, "utf8");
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
const anonKey = env.VITE_SUPABASE_ANON_KEY;
const email = env.SMOKE_TEST_EMAIL;
const password = env.SMOKE_TEST_PASSWORD;

if (!url || !anonKey) {
  console.error("FAIL: missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

let supabase = createClient(url, anonKey);

console.log("=== POS inventory live smoke ===\n");

/** @param {string} label */
function pass(label) {
  console.log(`PASS: ${label}`);
}
/** @param {string} label */
function fail(label) {
  console.error(`FAIL: ${label}`);
  process.exitCode = 1;
}
/** @param {string} label */
function skip(label) {
  console.log(`SKIP: ${label}`);
}

if (!email || !password) {
  console.error(
    "Set SMOKE_TEST_EMAIL and SMOKE_TEST_PASSWORD in .env.local (branch admin or owner with POS access).",
  );
  console.error("Catalog and checkout require an authenticated session (RLS).\n");
  process.exit(1);
}

const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
  email,
  password,
});
if (authErr || !authData.session) {
  fail(`auth — ${authErr?.message ?? "no session"}`);
  process.exit(1);
}
pass(`authenticated as ${email}`);

// 1) Catalog + links
const { data: products, error: prodErr } = await supabase
  .from("products")
  .select("id, sku, name, base_price, inventory_item_id")
  .eq("is_active", true)
  .limit(5);

if (prodErr) {
  fail(`products readable — ${prodErr.message}`);
} else {
  pass(`products readable (${products?.length ?? 0} rows sampled)`);
}

const linked = (products ?? []).filter((p) => p.inventory_item_id);
if (linked.length === 0) {
  fail("no products linked to inventory_item_id — POS product sales will not deduct");
} else {
  pass(`${linked.length} product(s) linked to inventory`);
}

const { data: recipes, error: recipeErr } = await supabase
  .from("service_consumables")
  .select("id")
  .limit(1);
if (recipeErr) {
  fail(`service_consumables readable — ${recipeErr.message}`);
} else if (!recipes?.length) {
  fail("no service_consumables rows — service POS sales will not deduct materials");
} else {
  pass("service_consumables present");
}

const branchCode = env.SMOKE_BRANCH_CODE ?? "NVSU-BAYOMBONG";
const { data: branch } = await supabase
  .from("branches")
  .select("id, code")
  .eq("code", branchCode)
  .maybeSingle();
if (!branch) {
  fail(`branch ${branchCode} not found`);
  process.exit(1);
}

const product = linked[0];
if (!product?.inventory_item_id) {
  fail("no linked product to test");
  process.exit(1);
}

const { data: stockBeforeRow } = await supabase
  .from("branch_stock")
  .select("qty_on_hand")
  .eq("branch_id", branch.id)
  .eq("inventory_item_id", product.inventory_item_id)
  .maybeSingle();

const before = stockBeforeRow ? Number(stockBeforeRow.qty_on_hand) : null;
if (before === null) {
  fail(`no branch_stock for product SKU ${product.sku} at ${branchCode}`);
  process.exit(1);
}

const unitPrice = Number(product.base_price);
const qty = 1;
const total = unitPrice * qty;
const key = `smoke-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
const lines = [
  {
    line_type: "product",
    product_id: product.id,
    description: product.name,
    quantity: qty,
    unit_price: unitPrice,
  },
];

const { data: paymentId, error: checkoutErr } = await supabase.rpc("checkout_order", {
  p_branch_id: branch.id,
  p_total: total,
  p_channel: "cash",
  p_idempotency_key: key,
  p_customer_name: "Smoke test",
  p_lines: lines,
});

if (checkoutErr) {
  fail(`checkout_order — ${checkoutErr.message}`);
  process.exit(1);
}
pass(`checkout_order returned payment ${String(paymentId).slice(0, 8)}…`);

const { data: stockAfterRow } = await supabase
  .from("branch_stock")
  .select("qty_on_hand")
  .eq("branch_id", branch.id)
  .eq("inventory_item_id", product.inventory_item_id)
  .maybeSingle();
const after = stockAfterRow ? Number(stockAfterRow.qty_on_hand) : before;

const delta = before - after;
if (Math.abs(delta - qty) > 0.0001) {
  fail(`stock did not decrease by ${qty} (before=${before}, after=${after})`);
} else {
  pass(`branch_stock decreased by ${qty} for ${product.sku}`);
}

const { data: moves } = await supabase
  .from("stock_movements")
  .select("movement_type, qty_delta, reference")
  .eq("branch_id", branch.id)
  .order("created_at", { ascending: false })
  .limit(3);

const saleMove = (moves ?? []).find(
  (m) => m.movement_type === "sale_product" && Number(m.qty_delta) === -qty,
);
if (!saleMove) {
  fail("no sale_product stock_movement row found after checkout");
} else {
  pass(`stock_movements sale_product qty_delta=${saleMove.qty_delta}`);
}

console.log("\nDone.");
process.exit(process.exitCode ?? 0);