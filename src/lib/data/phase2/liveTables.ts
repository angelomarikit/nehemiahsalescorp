import { MSG_LOAD_FAILED } from "@/lib/copy/userFacing";
import { branchNameFromCode } from "@/lib/data/branches";
import {
  fetchInventoryByIds,
  formatProductLinkLabel,
} from "@/lib/data/phase2/catalogInventoryResolve";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import type { Phase1Table } from "@/types/phase1Table";

export type LiveLoadResult =
  | { status: "ready"; table: Phase1Table }
  | { status: "empty" }
  | { status: "error"; message: string };

type BranchScope = string | null | undefined;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function scopeByBranch(query: any, branchId: BranchScope, column = "branch_id") {
  if (!branchId) return query;
  return query.eq(column, branchId);
}

async function productsTable(): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase
    .from("products")
    .select(
      "sku, name, base_price, inventory_item_id, product_consumables(inventory_item_id, qty_per_unit)",
    )
    .eq("is_active", true)
    .limit(50);
  if (error) throw error;
  type Cons = { inventory_item_id: string; qty_per_unit: number };
  type Row = {
    sku: string;
    name: string;
    base_price: number;
    inventory_item_id: string | null;
    product_consumables: Cons[];
  };
  const raw = (data ?? []) as unknown as Row[];
  const invIds = raw.flatMap((r) => {
    const ids = (r.product_consumables ?? []).map((c) => c.inventory_item_id);
    if (r.inventory_item_id) ids.push(r.inventory_item_id);
    return ids;
  });
  const invMap = await fetchInventoryByIds(invIds);
  return {
    columns: ["SKU", "Product", "Inventory", "Price"],
    rows: raw.map((r) => [
      r.sku,
      r.name,
      formatProductLinkLabel(r.product_consumables ?? [], r.inventory_item_id, invMap),
      `₱${Number(r.base_price).toLocaleString("en-PH")}`,
    ]),
  };
}

async function servicesTable(): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  const [{ data, error }, { data: recipeRows }] = await Promise.all([
    supabase.from("services").select("id, name, price_method, base_price").eq("is_active", true),
    supabase.from("service_consumables").select("service_id"),
  ]);
  if (error) throw error;
  const recipeCount = new Map<string, number>();
  for (const row of recipeRows ?? []) {
    const id = row.service_id as string;
    recipeCount.set(id, (recipeCount.get(id) ?? 0) + 1);
  }
  type Row = { id: string; name: string; price_method: string | null; base_price: number };
  return {
    columns: ["Service", "Recipe lines", "Price"],
    rows: ((data ?? []) as Row[]).map((r) => [
      r.name,
      String(recipeCount.get(r.id) ?? 0),
      `₱${Number(r.base_price).toLocaleString("en-PH")}`,
    ]),
  };
}

async function inventoryTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let stockQuery = supabase
    .from("branch_stock")
    .select("qty_on_hand, inventory_items(sku, name, unit), branches(code)")
    .limit(40);
  stockQuery = scopeByBranch(stockQuery, branchId);
  let moveQuery = supabase
    .from("stock_movements")
    .select("movement_type, qty_delta, reference, created_at, inventory_items(name)")
    .order("created_at", { ascending: false })
    .limit(12);
  moveQuery = scopeByBranch(moveQuery, branchId);
  const [stock, moves] = await Promise.all([stockQuery, moveQuery]);
  if (stock.error) throw stock.error;
  if (moves.error) throw moves.error;
  type Row = {
    qty_on_hand: number;
    inventory_items: { sku: string; name: string; unit: string } | null;
    branches: { code: string } | null;
  };
  const rows = ((stock.data ?? []) as unknown as Row[]).map((r) => [
    r.inventory_items?.name ?? "—",
    String(r.qty_on_hand),
    r.inventory_items?.unit ?? "—",
  ]);
  type MoveRow = {
    movement_type: string;
    qty_delta: number;
    reference: string | null;
    created_at: string;
    inventory_items: { name: string } | null;
  };
  for (const r of (moves.data ?? []) as unknown as MoveRow[]) {
    rows.push([
      `${r.inventory_items?.name ?? "—"} (${r.movement_type})`,
      String(r.qty_delta),
      r.reference ?? new Date(r.created_at).toLocaleDateString("en-PH"),
    ]);
  }
  return {
    columns: ["Item", "On hand / Δ", "Unit / ref"],
    rows,
  };
}

async function transfersTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("stock_transfers")
    .select("ref_code, status, from_branch:from_branch_id(code), to_branch:to_branch_id(code)");
  if (branchId) {
    query = query.or(`from_branch_id.eq.${branchId},to_branch_id.eq.${branchId}`);
  }
  const { data, error } = await query;
  if (error) throw error;
  type Row = {
    ref_code: string;
    status: string;
    from_branch: { code: string } | null;
    to_branch: { code: string } | null;
  };
  const rows = (data ?? []) as unknown as Row[];
  return {
    columns: ["Ref", "From", "To", "Status"],
    rows: rows.map((r) => [
      r.ref_code,
      r.from_branch?.code ? branchNameFromCode(r.from_branch.code) : "—",
      r.to_branch?.code ? branchNameFromCode(r.to_branch.code) : "—",
      r.status.replace("_", " "),
    ]),
  };
}

async function paymentsTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("payments")
    .select("reference, channel, amount, created_at")
    .order("created_at", { ascending: false })
    .limit(25);
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["Ref", "Channel", "Amount"],
    rows: (data ?? []).map((r) => [
      r.reference ?? "—",
      r.channel,
      `₱${Number(r.amount).toFixed(2)}`,
    ]),
  };
}

async function expensesTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("expenses")
    .select("expense_date, category, amount")
    .order("expense_date", { ascending: false })
    .limit(25);
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["Date", "Category", "Amount"],
    rows: (data ?? []).map((r) => [
      String(r.expense_date),
      r.category,
      `₱${Number(r.amount).toFixed(2)}`,
    ]),
  };
}

async function cashTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase.from("cash_sessions").select("session_label, expected_cash, actual_cash");
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["Session", "Expected", "Actual"],
    rows: (data ?? []).map((r) => [
      r.session_label,
      `₱${Number(r.expected_cash).toFixed(2)}`,
      r.actual_cash != null ? `₱${Number(r.actual_cash).toFixed(2)}` : "—",
    ]),
  };
}

async function payrollTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("payroll_runs")
    .select("period_start, period_end, status, total_amount")
    .order("period_end", { ascending: false });
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["Period", "Status", "Total"],
    rows: (data ?? []).map((r) => [
      `${r.period_start} – ${r.period_end}`,
      r.status,
      `₱${Number(r.total_amount).toFixed(2)}`,
    ]),
  };
}

async function jobsTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("job_orders")
    .select("job_number, production_status, payment_status, due_date")
    .order("due_date", { ascending: true });
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["Job", "Production", "Payment", "Due"],
    rows: (data ?? []).map((r) => [
      r.job_number,
      r.production_status.replace("_", " "),
      r.payment_status,
      r.due_date ? String(r.due_date) : "—",
    ]),
  };
}

async function auditTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("audit_log")
    .select("created_at, action, branch_id")
    .order("created_at", { ascending: false })
    .limit(30);
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  return {
    columns: ["When", "Action", "Branch"],
    rows: (data ?? []).map((r) => [
      new Date(r.created_at).toLocaleString("en-PH"),
      r.action,
      r.branch_id ? "Branch" : "All",
    ]),
  };
}

async function staffTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("branch_memberships")
    .select("role, profiles(full_name), branches(code)")
    .eq("is_active", true);
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  type Row = {
    role: string;
    profiles: { full_name: string | null } | null;
    branches: { code: string } | null;
  };
  return {
    columns: ["Name", "Role", "Status"],
    rows: ((data ?? []) as unknown as Row[]).map((r) => [
      r.profiles?.full_name ?? "—",
      r.role.replace("_", " "),
      "active",
    ]),
  };
}

async function attendanceTable(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase
    .from("attendance_events")
    .select("event_type, at, profiles(full_name)")
    .order("at", { ascending: false })
    .limit(30);
  query = scopeByBranch(query, branchId);
  const { data, error } = await query;
  if (error) throw error;
  type Row = { event_type: string; at: string; profiles: { full_name: string | null } | null };
  return {
    columns: ["Staff", "In", "Out"],
    rows: ((data ?? []) as unknown as Row[]).map((r) => [
      r.profiles?.full_name ?? "Staff",
      r.event_type === "in"
        ? new Date(r.at).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
        : "—",
      r.event_type === "out"
        ? new Date(r.at).toLocaleTimeString("en-PH", { hour: "2-digit", minute: "2-digit" })
        : "—",
    ]),
  };
}

async function branchesSettingsTable(): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  const { data, error } = await supabase.from("branches").select("code, name, is_active");
  if (error) throw error;
  return {
    columns: ["Setting", "Value"],
    rows: (data ?? []).flatMap((b) => [
      [`Branch ${b.code}`, b.name],
      [`${b.code} active`, b.is_active ? "yes" : "no"],
    ]),
  };
}

async function reportsPlaceholder(branchId: BranchScope): Promise<Phase1Table> {
  const supabase = getRelationalSupabase();
  let query = supabase.from("orders").select("*", { count: "exact", head: true });
  query = scopeByBranch(query, branchId);
  const { count } = await query;
  return {
    columns: ["Report", "Status"],
    rows: [
      ["Daily sales", count && count > 0 ? "ready" : "pending data"],
      ["Branch comparison", branchId ? "single branch" : "all branches"],
    ],
  };
}

type Loader = (branchId: BranchScope) => Promise<Phase1Table>;

const LOADERS: Record<string, Loader> = {
  "1.07": payrollTable,
  "1.08": reportsPlaceholder,
  "1.10": auditTable,
  "1.11": branchesSettingsTable,
  "1.13": () => servicesTable(),
  "1.14": () => productsTable(),
  "1.15": inventoryTable,
  "1.16": transfersTable,
  "1.18": jobsTable,
  "1.19": paymentsTable,
  "1.20": expensesTable,
  "1.21": cashTable,
  "1.22": staffTable,
  "1.23": attendanceTable,
  "1.24": payrollTable,
  "1.25": reportsPlaceholder,
  "1.26": branchesSettingsTable,
  "1.28": inventoryTable,
  "1.29": productsTable,
  "1.30": attendanceTable,
};

export async function fetchLiveTableForPage(
  pageId: string,
  branchId?: BranchScope,
): Promise<LiveLoadResult> {
  const loader = LOADERS[pageId];
  if (!loader) {
    return { status: "error", message: MSG_LOAD_FAILED };
  }
  try {
    const table = await loader(branchId);
    if (table.rows.length === 0) return { status: "empty" };
    return { status: "ready", table };
  } catch (e) {
    const message =
      e instanceof Error ? e.message : "Could not load data.";
    if (message.includes("does not exist") || message.includes("PGRST")) {
      return {
        status: "error",
        message: import.meta.env.DEV
          ? `${message} — run: supabase db push --remote --yes`
          : MSG_LOAD_FAILED,
      };
    }
    return { status: "error", message };
  }
}