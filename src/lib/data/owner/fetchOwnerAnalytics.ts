import { displayBranchName } from "@/lib/data/branches";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { fetchOwnerBranchSummary } from "@/lib/data/ownerBranchSummary";
import {
  emptyOwnerDashboard,
  type OwnerDashboardBranchScope,
} from "@/lib/data/owner/ownerDashboardDefaults";
import {
  currentMonthDateRange,
  currentMonthLabel,
  periodBounds,
} from "@/lib/data/owner/ownerDateRange";
import type { DashboardDateRange } from "@/types/ownerDashboard";
import type { OwnerDashboardViewModel } from "@/types/ownerDashboard";
import type { OwnerFinanceViewModel } from "@/types/ownerFinance";
import type { BranchInventorySnapshot, InventoryStockRow } from "@/types/ownerInventory";
import type { OwnerProductsViewModel } from "@/types/ownerProducts";
import type { OwnerServicesViewModel } from "@/types/ownerServices";

type SupabaseClient = ReturnType<typeof getRelationalSupabase>;

async function loadPeriodKpis(
  supabase: SupabaseClient,
  range: DashboardDateRange,
  branchId: string | null,
) {
  const { startAt, endAt, startDate, endDate } = periodBounds(range);
  let ordersQ = supabase
    .from("orders")
    .select("total", { count: "exact" })
    .gte("created_at", startAt)
    .lte("created_at", endAt);
  let expQ = supabase
    .from("expenses")
    .select("amount")
    .eq("status", "posted")
    .gte("expense_date", startDate)
    .lte("expense_date", endDate);
  if (branchId) {
    ordersQ = ordersQ.eq("branch_id", branchId);
    expQ = expQ.eq("branch_id", branchId);
  }
  const [{ data: orders, count: txCount }, { data: exps }] = await Promise.all([ordersQ, expQ]);
  const gross = (orders ?? []).reduce((s, o) => s + Number(o.total), 0);
  const expenses = (exps ?? []).reduce((s, e) => s + Number(e.amount), 0);
  const tx = txCount ?? orders?.length ?? 0;
  const net = Math.max(gross - expenses, 0);
  return { gross, expenses, tx, net };
}

async function paymentTotalInPeriod(
  supabase: SupabaseClient,
  range: DashboardDateRange,
  branchId?: string,
) {
  const { startAt, endAt } = periodBounds(range);
  let q = supabase
    .from("payments")
    .select("amount")
    .gte("created_at", startAt)
    .lte("created_at", endAt);
  if (branchId) q = q.eq("branch_id", branchId);
  const { data } = await q;
  return (data ?? []).reduce((s, p) => s + Number(p.amount), 0);
}

function stockStatus(qty: number, reorder: number): InventoryStockRow["status"] {
  if (qty <= reorder * 0.5) return "critical";
  if (qty <= reorder) return "low";
  return "ok";
}

async function branchOptions() {
  const supabase = getRelationalSupabase();
  const { data } = await supabase.from("branches").select("code, name").eq("is_active", true);
  return [
    { code: "all", label: "All branches" },
    ...(data ?? []).map((b) => ({ code: b.code, label: displayBranchName(b.name) })),
  ];
}

export async function fetchOwnerDashboardLive(
  displayName?: string,
  branchScope?: OwnerDashboardBranchScope,
  dateRange: DashboardDateRange = currentMonthDateRange(),
): Promise<{ data: OwnerDashboardViewModel; branchesLive: boolean }> {
  const base = emptyOwnerDashboard(displayName, branchScope ?? null, dateRange);
  const supabase = getRelationalSupabase();
  const branchId = branchScope?.branchId ?? null;
  const branchShort = branchScope?.branchName
    ? displayBranchName(branchScope.branchName)
    : undefined;
  const { startAt, endAt, startDate, endDate } = periodBounds(dateRange);
  let branchesLive = false;

  let scopedBranchRow: Awaited<ReturnType<typeof fetchOwnerBranchSummary>>[number] | null =
    null;
  const allBranchRows = await fetchOwnerBranchSummary().catch(() => []);
  const branchRows = branchId
    ? allBranchRows.filter((r) => r.branchId === branchId)
    : allBranchRows;
  if (branchId && branchRows[0]) {
    scopedBranchRow = branchRows[0];
  }

  const periodKpis = await loadPeriodKpis(supabase, dateRange, branchId);
  base.kpis = base.kpis.map((row) => {
    if (row.id === "gross") return { ...row, value: periodKpis.gross };
    if (row.id === "expenses") return { ...row, value: periodKpis.expenses };
    if (row.id === "net") return { ...row, value: periodKpis.net };
    if (row.id === "profit") return { ...row, value: periodKpis.net };
    if (row.id === "tx") return { ...row, value: periodKpis.tx };
    return row;
  });

  if (branchRows.length > 0) {
    branchesLive = true;
    const periodRevenues = await Promise.all(
      branchRows.map((r) => paymentTotalInPeriod(supabase, dateRange, r.branchId)),
    );
    const totalPayments = periodRevenues.reduce((s, n) => s + n, 0);
    base.branches = branchRows.map((r, i) => ({
      branchCode: r.branchCode,
      name: r.branchName,
      locationLabel: r.locationLabel,
      status: "operational" as const,
      revenue: periodRevenues[i] ?? 0,
      sharePercent:
        totalPayments > 0
          ? Math.round(((periodRevenues[i] ?? 0) / totalPayments) * 100)
          : branchId
            ? 100
            : 0,
    }));
    base.lowStockCount = branchRows.reduce((s, r) => s + r.lowStockCount, 0);
    if (branchId && scopedBranchRow) {
      base.overviewStats = [
        {
          label: branchShort ? `Open jobs (${branchShort})` : "Open jobs",
          value: String(scopedBranchRow.openJobs),
        },
        { label: "Low-stock SKUs", value: String(scopedBranchRow.lowStockCount) },
        {
          label: "Payments in period",
          value: formatPhpShort(await paymentTotalInPeriod(supabase, dateRange, branchId!)),
        },
        { label: "Gross sales", value: formatPhpShort(periodKpis.gross) },
      ];
    } else {
      base.overviewStats = [
        {
          label: "Open jobs (all branches)",
          value: String(branchRows.reduce((s, r) => s + r.openJobs, 0)),
        },
        { label: "Low-stock SKUs", value: String(base.lowStockCount) },
        { label: "Active branches", value: String(branchRows.length) },
        {
          label: "Payments in period",
          value: formatPhpShort(totalPayments),
        },
      ];
    }
    if (base.lowStockCount > 0) {
      const scopeNote = branchShort ? ` at ${branchShort}` : "";
      base.alerts = [
        {
          id: "low-stock",
          tone: "warning",
          title: "Low stock",
          detail: `${base.lowStockCount} SKU rows at or below reorder level${scopeNote}.`,
        },
      ];
    }
  }

  let paymentsQuery = supabase
    .from("payments")
    .select("reference, channel, amount, created_at, branches(code)")
    .gte("created_at", startAt)
    .lte("created_at", endAt)
    .order("created_at", { ascending: false })
    .limit(8);
  let expensesQuery = supabase
    .from("expenses")
    .select("id, expense_date, category, amount, status, branches(code)")
    .gte("expense_date", startDate)
    .lte("expense_date", endDate)
    .order("expense_date", { ascending: false })
    .limit(8);
  let lowStockQuery = supabase
    .from("branch_stock")
    .select("qty_on_hand, branch_id, branches(code), inventory_items(sku, name, reorder_level)")
    .limit(200);

  if (branchId) {
    paymentsQuery = paymentsQuery.eq("branch_id", branchId);
    expensesQuery = expensesQuery.eq("branch_id", branchId);
    lowStockQuery = lowStockQuery.eq("branch_id", branchId);
  }

  const [payments, expenses, lowStock, products] = await Promise.all([
    paymentsQuery,
    expensesQuery,
    lowStockQuery,
    supabase
      .from("products")
      .select("sku, name, base_price, inventory_item_id")
      .eq("is_active", true)
      .limit(50),
  ]);

  type PayRow = {
    reference: string | null;
    channel: string;
    amount: number;
    created_at: string;
    branches: { code: string } | null;
  };
  base.recentTransactions = ((payments.data ?? []) as unknown as PayRow[]).map((p) => ({
    ref: p.reference ?? "—",
    at: new Date(p.created_at).toLocaleString("en-PH"),
    branchCode: p.branches?.code ?? "—",
    channel: p.channel,
    amount: Number(p.amount),
  }));

  type ExpRow = {
    id: string;
    expense_date: string;
    category: string;
    amount: number;
    status: string;
    branches: { code: string } | null;
  };
  base.recentExpenses = ((expenses.data ?? []) as unknown as ExpRow[]).map((e) => ({
    id: e.id,
    date: String(e.expense_date),
    branchCode: e.branches?.code ?? "—",
    category: e.category,
    amount: Number(e.amount),
    status: e.status === "posted" ? ("posted" as const) : ("pending" as const),
  }));

  type LowRow = {
    qty_on_hand: number;
    branches: { code: string } | null;
    inventory_items: { sku: string; name: string; reorder_level: number } | null;
  };
  const lowRows = ((lowStock.data ?? []) as unknown as LowRow[])
    .filter((r) => {
      const item = r.inventory_items;
      if (!item) return false;
      return Number(r.qty_on_hand) <= Number(item.reorder_level);
    })
    .slice(0, 6)
    .map((r) => {
      const item = r.inventory_items!;
      const qty = Number(r.qty_on_hand);
      const reorder = Number(item.reorder_level);
      const status = stockStatus(qty, reorder);
      return {
        sku: item.sku,
        name: item.name,
        branchCode: r.branches?.code ?? "—",
        qty,
        status: status === "ok" ? ("low" as const) : status,
      };
    });
  base.lowStockItems = lowRows;

  let productLines: { product_id: string | null; quantity: number; line_total: number }[] = [];
  if (branchId) {
    const { data: branchOrders } = await supabase
      .from("orders")
      .select("id")
      .eq("branch_id", branchId)
      .gte("created_at", startAt)
      .lte("created_at", endAt);
    const orderIds = (branchOrders ?? []).map((o) => o.id);
    if (orderIds.length > 0) {
      const { data: lines } = await supabase
        .from("order_lines")
        .select("product_id, quantity, line_total")
        .eq("line_type", "product")
        .in("order_id", orderIds);
      productLines = lines ?? [];
    }
  } else {
    const { data: periodOrders } = await supabase
      .from("orders")
      .select("id")
      .gte("created_at", startAt)
      .lte("created_at", endAt);
    const orderIds = (periodOrders ?? []).map((o) => o.id);
    if (orderIds.length > 0) {
      const { data: lines } = await supabase
        .from("order_lines")
        .select("product_id, quantity, line_total")
        .eq("line_type", "product")
        .in("order_id", orderIds);
      productLines = lines ?? [];
    }
  }
  const sold = new Map<string, { units: number; revenue: number }>();
  for (const line of productLines) {
    if (!line.product_id) continue;
    const cur = sold.get(line.product_id) ?? { units: 0, revenue: 0 };
    cur.units += Number(line.quantity);
    cur.revenue += Number(line.line_total);
    sold.set(line.product_id, cur);
  }

  type ProdRow = {
    id: string;
    sku: string;
    name: string;
    base_price: number;
    inventory_item_id: string | null;
  };
  const prodRows = (products.data ?? []) as unknown as ProdRow[];

  base.topProducts = prodRows
    .map((p) => {
      const s = sold.get(p.id);
      return {
        name: p.name,
        sku: p.sku,
        unitsSold: s?.units ?? 0,
        revenue: s?.revenue ?? 0,
        inventoryLinked: Boolean(p.inventory_item_id),
      };
    })
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, 8)
    .map((p, i) => ({
      rank: i + 1,
      name: p.name,
      sku: p.sku,
      unitsSold: p.unitsSold,
      revenue: p.revenue,
    }));

  return { data: base, branchesLive };
}

function formatPhpShort(amount: number): string {
  return `₱${amount.toLocaleString("en-PH", { maximumFractionDigits: 0 })}`;
}

export async function fetchOwnerFinanceLive(): Promise<OwnerFinanceViewModel> {
  const supabase = getRelationalSupabase();
  const options = await branchOptions();

  const [expenses, payments, orders] = await Promise.all([
    supabase.from("expenses").select("id, expense_date, category, amount, status, branches(code)"),
    supabase.from("payments").select("amount"),
    supabase.from("orders").select("total"),
  ]);

  const expenseTotal = (expenses.data ?? []).reduce((s, e) => s + Number(e.amount), 0);
  const paymentTotal = (payments.data ?? []).reduce((s, p) => s + Number(p.amount), 0);
  const gross = (orders.data ?? []).reduce((s, o) => s + Number(o.total), 0);

  const byCategory = new Map<string, number>();
  for (const e of expenses.data ?? []) {
    const cat = e.category;
    byCategory.set(cat, (byCategory.get(cat) ?? 0) + Number(e.amount));
  }
  const expenseCategories = Array.from(byCategory.entries())
    .map(([category, amount]) => ({
      category,
      amount,
      sharePercent:
        expenseTotal > 0 ? Math.round((amount / expenseTotal) * 100) : 0,
    }))
    .sort((a, b) => b.amount - a.amount);

  type ExpRow = {
    id: string;
    expense_date: string;
    category: string;
    amount: number;
    status: string;
    branches: { code: string } | null;
  };

  return {
    dateRangeLabel: currentMonthLabel(),
    branchOptions: options,
    kpis: [
      { id: "gross", label: "Gross sales", value: gross, format: "currency" },
      { id: "payments", label: "Payments recorded", value: paymentTotal, format: "currency" },
      {
        id: "expenses",
        label: "Operating expenses",
        value: expenseTotal,
        format: "currency",
      },
      {
        id: "margin",
        label: "Cash margin (approx.)",
        value: Math.max(paymentTotal - expenseTotal, 0),
        format: "currency",
        helper: "Payments minus posted expenses",
      },
    ],
    expenseCategories,
    recentExpenses: ((expenses.data ?? []) as unknown as ExpRow[])
      .sort((a, b) => (a.expense_date < b.expense_date ? 1 : -1))
      .slice(0, 20)
      .map((e) => ({
        id: e.id,
        date: String(e.expense_date),
        branchCode: e.branches?.code ?? "—",
        category: e.category,
        description: e.category,
        amount: Number(e.amount),
        status: e.status === "posted" ? ("posted" as const) : ("pending" as const),
      })),
    notes: ["Totals include all active branches."],
  };
}

export async function fetchOwnerInventoryLive(): Promise<{
  headline: string;
  branches: BranchInventorySnapshot[];
}> {
  const supabase = getRelationalSupabase();
  const { data: branchList } = await supabase
    .from("branches")
    .select("id, code, name")
    .eq("is_active", true)
    .order("code");

  const { data: productLinks } = await supabase
    .from("products")
    .select("sku, name, base_price, inventory_item_id");
  const priceMap = new Map((productLinks ?? []).map((p) => [p.sku, Number(p.base_price)]));
  const productByInvId = new Map<string, { sku: string; name: string }>();
  for (const p of productLinks ?? []) {
    if (p.inventory_item_id) {
      productByInvId.set(p.inventory_item_id, { sku: p.sku, name: p.name });
    }
  }

  const branches: BranchInventorySnapshot[] = [];

  for (const branch of branchList ?? []) {
    const { data: stock } = await supabase
      .from("branch_stock")
      .select(
        "qty_on_hand, inventory_item_id, inventory_items(sku, name, category, unit, reorder_level)",
      )
      .eq("branch_id", branch.id);

    type StockRow = {
      qty_on_hand: number;
      inventory_item_id: string;
      inventory_items: {
        sku: string;
        name: string;
        category: string;
        unit: string;
        reorder_level: number;
      } | null;
    };

    const rows: InventoryStockRow[] = ((stock ?? []) as unknown as StockRow[])
      .filter((r) => r.inventory_items)
      .map((r) => {
        const item = r.inventory_items!;
        const onHand = Number(r.qty_on_hand);
        const reorderAt = Number(item.reorder_level);
        const linked = productByInvId.get(r.inventory_item_id);
        return {
          sku: item.sku,
          name: item.name,
          category: item.category,
          unit: item.unit,
          onHand,
          reorderAt,
          status: stockStatus(onHand, reorderAt),
          posProductSku: linked?.sku ?? null,
          posProductName: linked?.name ?? null,
        };
      });

    const lowStockCount = rows.filter((r) => r.status !== "ok").length;
    const inventoryValue = rows.reduce(
      (s, r) => s + r.onHand * (priceMap.get(r.sku) ?? 0),
      0,
    );

    branches.push({
      branchCode: branch.code,
      branchId: branch.id,
      branchName: displayBranchName(branch.name),
      totalSkus: rows.length,
      lowStockCount,
      inventoryValuePreview: inventoryValue,
      rows,
    });
  }

  return {
    headline: `Stock by branch · ${currentMonthLabel()}`,
    branches,
  };
}

const CHART_COLORS = ["#d4af37", "#b8941f", "#0a0a0a", "#8a7128", "#f5e6b3"];

export async function fetchOwnerProductsLive(): Promise<OwnerProductsViewModel> {
  const supabase = getRelationalSupabase();
  const options = await branchOptions();
  const [{ data: products }, { data: lines }] = await Promise.all([
    supabase
      .from("products")
      .select("id, sku, name, base_price, inventory_item_id, product_categories(name), inventory_items(sku)")
      .eq("is_active", true),
    supabase.from("order_lines").select("product_id, quantity, line_total").eq("line_type", "product"),
  ]);

  type ProductRow = {
    id: string;
    sku: string;
    name: string;
    base_price: number;
    inventory_item_id: string | null;
    product_categories: { name: string } | null;
    inventory_items: { sku: string } | null;
  };
  const productRows = (products ?? []) as unknown as ProductRow[];

  const soldByProduct = new Map<string, { units: number; revenue: number }>();
  for (const line of lines ?? []) {
    if (!line.product_id) continue;
    const cur = soldByProduct.get(line.product_id) ?? { units: 0, revenue: 0 };
    cur.units += Number(line.quantity);
    cur.revenue += Number(line.line_total);
    soldByProduct.set(line.product_id, cur);
  }

  const byCategory = new Map<string, { units: number; revenue: number }>();
  for (const p of productRows) {
    const cat = p.product_categories?.name ?? "Uncategorized";
    const sold = soldByProduct.get(p.id);
    const bucket = byCategory.get(cat) ?? { units: 0, revenue: 0 };
    bucket.units += sold?.units ?? 0;
    bucket.revenue += sold?.revenue ?? 0;
    byCategory.set(cat, bucket);
  }

  const totalRevenue = Array.from(byCategory.values()).reduce((s, c) => s + c.revenue, 0);

  const categories = Array.from(byCategory.entries()).map(([name, stats], i) => ({
    id: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    unitsSold: stats.units,
    revenue: stats.revenue,
    sharePercent:
      totalRevenue > 0 ? Math.round((stats.revenue / totalRevenue) * 100) : 0,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  const topProducts = productRows
    .map((p) => {
      const sold = soldByProduct.get(p.id);
      return {
        sku: p.sku,
        name: p.name,
        categoryId: (p.product_categories?.name ?? "general").toLowerCase(),
        branchCode: "all",
        unitsSold: sold?.units ?? 0,
        revenue: sold?.revenue ?? 0,
        listPrice: Number(p.base_price),
        inventorySku: p.inventory_items?.sku ?? null,
        inventoryLinked: Boolean(p.inventory_item_id),
      };
    })
    .sort((a, b) => b.revenue - a.revenue || b.unitsSold - a.unitsSold)
    .slice(0, 24)
    .map((p, i) => ({
      rank: i + 1,
      sku: p.sku,
      name: p.name,
      categoryId: p.categoryId,
      branchCode: p.branchCode,
      unitsSold: p.unitsSold,
      revenue: p.revenue,
      inventorySku: p.inventorySku,
      inventoryLinked: p.inventoryLinked,
    }));

  return {
    dateRangeLabel: currentMonthLabel(),
    branchOptions: options,
    categories,
    topProducts,
  };
}

export async function fetchOwnerServicesLive(): Promise<OwnerServicesViewModel> {
  const supabase = getRelationalSupabase();
  const options = await branchOptions();
  const { data: services } = await supabase
    .from("services")
    .select("id, name, base_price, price_method")
    .eq("is_active", true);

  type ServiceRow = { id: string; name: string; base_price: number; price_method: string | null };
  const grouped = new Map<string, ServiceRow[]>();
  for (const s of (services ?? []) as ServiceRow[]) {
    const cat = s.price_method ?? "Service";
    const list = grouped.get(cat) ?? [];
    list.push(s);
    grouped.set(cat, list);
  }

  const categories = Array.from(grouped.entries()).map(([name, list], i) => ({
    id: name.toLowerCase().replace(/\s+/g, "-"),
    name,
    revenue: list.reduce((sum, s) => sum + Number(s.base_price), 0),
    transactions: 0,
    sharePercent: 0,
    color: CHART_COLORS[i % CHART_COLORS.length],
  }));

  const topServices = (services ?? []).slice(0, 12).map((s, i) => ({
    rank: i + 1,
    name: s.name,
    categoryId: (s.price_method ?? "service").toLowerCase(),
    branchCode: "all",
    revenue: Number(s.base_price),
    transactions: 0,
  }));

  return {
    dateRangeLabel: currentMonthLabel(),
    categories,
    topServices,
    branchOptions: options,
  };
}