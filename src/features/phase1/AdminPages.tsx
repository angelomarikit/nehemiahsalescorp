import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error } from "@/components/phase1/Phase1States";
import { LiveTableBlock } from "@/components/phase1/LiveTableBlock";
import { CompleteTransferForm } from "@/components/phase2/CompleteTransferForm";
import { ExpensesListTable } from "@/components/phase2/ExpensesListTable";
import { RecordExpenseForm } from "@/components/phase2/RecordExpenseForm";
import { CatalogSetupSteps } from "@/components/phase2/CatalogSetupSteps";
import { AddProductForm } from "@/components/phase2/AddProductForm";
import { ProductCardsGrid } from "@/components/phase2/ProductCardsGrid";
import { AddInventoryItemForm } from "@/components/phase2/AddInventoryItemForm";
import { BranchInventoryTable } from "@/components/phase2/BranchInventoryTable";
import { LowStockAlertBanner } from "@/components/phase2/LowStockAlertBanner";
import { ServicesCatalogPage } from "@/features/services/ServicesCatalogPage";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { useEffect, useState, type ReactNode } from "react";
import { BranchAdminQuickActionCard } from "@/features/admin-dashboard/BranchAdminQuickActionCard";
import { BranchAdminWelcomeCard } from "@/features/admin-dashboard/BranchAdminWelcomeCard";
import {
  branchNameFromLabel,
  displayNameFromEmail,
} from "@/features/admin-dashboard/branchAdminDashboardUtils";
import { MetricKpiCard } from "@/features/owner-dashboard/components/MetricKpiCard";
import type { DashboardKpiMetric } from "@/types/ownerDashboard";
import { Phase1Loading } from "@/components/phase1/Phase1States";

const ADMIN_SCOPE = "Branch admin · assigned branch";

const QUICK_ACTIONS = [
  {
    to: "/pos",
    title: "Point of sale",
    description: "Ring up services and products for this branch.",
    icon: "pos" as const,
  },
  {
    to: "/admin/expenses",
    title: "Record expense",
    description: "Post operating costs against your branch.",
    icon: "expense" as const,
  },
  {
    to: "/admin/inventory",
    title: "Inventory",
    description: "On-hand stock, reorder levels, and movements.",
    icon: "inventory" as const,
  },
  {
    to: "/admin/products",
    title: "Product ↔ stock",
    description: "Link catalog items so POS deducts quantities.",
    icon: "catalog" as const,
  },
  {
    to: "/admin/transactions",
    title: "Payments",
    description: "Review recorded payments for this branch.",
    icon: "payments" as const,
  },
] as const;

export function AdminDashboardPage() {
  const { isConfigured, session } = useAuth();
  const { activeBranchId, activeBranchLabel } = useBranch();
  const [stats, setStats] = useState<{
    sales: number;
    payments: number;
    orderCount: number;
    lowStock: number;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !activeBranchId) {
      setLoading(false);
      return;
    }
    const supabase = getRelationalSupabase();
    const branchId = activeBranchId;
    setLoading(true);
    setErr(null);
    void (async () => {
      const [orders, payments, stock] = await Promise.all([
        supabase.from("orders").select("total").eq("branch_id", branchId),
        supabase.from("payments").select("amount").eq("branch_id", branchId),
        supabase
          .from("branch_stock")
          .select("qty_on_hand, inventory_items(reorder_level)")
          .eq("branch_id", branchId),
      ]);
      if (orders.error || payments.error || stock.error) {
        setErr(orders.error?.message ?? payments.error?.message ?? stock.error?.message ?? "Load failed");
        setLoading(false);
        return;
      }
      type StockRow = {
        qty_on_hand: number;
        inventory_items: { reorder_level: number } | null;
      };
      const lowStock = ((stock.data ?? []) as unknown as StockRow[]).filter(
        (r) => r.inventory_items && r.qty_on_hand <= r.inventory_items.reorder_level,
      ).length;
      setStats({
        sales: (orders.data ?? []).reduce((s, o) => s + Number(o.total), 0),
        payments: (payments.data ?? []).reduce((s, p) => s + Number(p.amount), 0),
        orderCount: orders.data?.length ?? 0,
        lowStock,
      });
      setLoading(false);
    })();
  }, [isConfigured, activeBranchId]);

  const kpis: DashboardKpiMetric[] = stats
    ? [
        {
          id: "gross",
          label: "Gross sales (branch)",
          value: stats.sales,
          format: "currency",
          deltaPercent: 0,
          deltaLabel: "All orders for this branch",
          tone: "neutral",
        },
        {
          id: "payments",
          label: "Payments recorded",
          value: stats.payments,
          format: "currency",
          deltaPercent: 0,
          deltaLabel: "Cash and non-cash payments",
          tone: "positive",
        },
        {
          id: "orders",
          label: "Orders",
          value: stats.orderCount,
          format: "count",
          deltaPercent: 0,
          deltaLabel: "Completed checkouts",
          tone: "neutral",
        },
        {
          id: "low-stock",
          label: "Low stock SKUs",
          value: stats.lowStock,
          format: "count",
          deltaPercent: 0,
          deltaLabel:
            stats.lowStock === 0 ? "Stock levels look healthy" : "At or below reorder point",
          tone: stats.lowStock > 0 ? "negative" : "positive",
        },
      ]
    : [];

  const displayName = displayNameFromEmail(session?.email);
  const branchName = branchNameFromLabel(activeBranchLabel);

  return (
    <Phase1PageLayout pageId="1.12" showHeader={false} rootClassName="min-h-full bg-nehemiah-workspace p-3 sm:p-6">
      <div className="mx-auto max-w-6xl space-y-5 sm:space-y-6">
        {!activeBranchId ? (
          <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            Branch context missing — check your membership or sign in again.
          </p>
        ) : null}
        {err ? <Phase1Error message={err} /> : null}

        <BranchAdminWelcomeCard displayName={displayName} branchName={branchName} />

        <LowStockAlertBanner inventoryPath="/admin/inventory" />

        {loading && activeBranchId ? (
          <Phase1Loading label="Loading branch KPIs" sublabel={branchName} />
        ) : null}

        {!loading && activeBranchId && kpis.length > 0 ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
            {kpis.map((metric) => (
              <MetricKpiCard key={metric.id} metric={metric} />
            ))}
          </div>
        ) : null}

        <section aria-labelledby="admin-quick-actions-heading">
          <h2
            id="admin-quick-actions-heading"
            className="text-sm font-semibold uppercase tracking-wide text-nehemiah-text-muted"
          >
            Quick actions
          </h2>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
            {QUICK_ACTIONS.map((action) => (
              <BranchAdminQuickActionCard key={action.to} {...action} />
            ))}
          </div>
        </section>
      </div>
    </Phase1PageLayout>
  );
}

const page = (id: string, title: string, subtitle: string) => () => (
  <Phase1PageLayout pageId={id} title={title} subtitle={subtitle} scopeLabel={ADMIN_SCOPE}>
    <LiveTableBlock pageId={id} />
  </Phase1PageLayout>
);

export function AdminServicesPage() {
  return <ServicesCatalogPage />;
}
export function AdminProductsPage() {
  const [refresh, setRefresh] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  return (
    <Phase1PageLayout
      pageId="1.14"
      title="Product catalog"
      subtitle="Add sellable products and link them to inventory — required for automatic POS quantity deduction."
      scopeLabel={ADMIN_SCOPE}
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-nehemiah-gold/25 bg-gradient-to-r from-nehemiah-navy to-nehemiah-charcoal px-4 py-3 text-sm text-white">
        <p className="min-w-0 flex-1">
          <span className="font-semibold text-nehemiah-gold">Tip:</span> Use{" "}
          <span className="font-medium">+ New product</span> to add a catalog line, then link stock on
          the card (amber <span className="font-medium">Set up</span>) or match SKUs with{" "}
          <span className="font-medium">Auto-link by SKU</span>.
        </p>
        <button
          type="button"
          onClick={() => setShowAdd((v) => !v)}
          className="shrink-0 rounded-lg border border-nehemiah-gold/50 px-3 py-1.5 text-xs font-semibold text-nehemiah-gold hover:bg-nehemiah-gold hover:text-nehemiah-navy"
        >
          {showAdd ? "Hide add form" : "+ New product"}
        </button>
      </div>
      {showAdd ? (
        <div className="mb-4">
          <AddProductForm onSaved={() => setRefresh((n) => n + 1)} />
        </div>
      ) : null}
      <CatalogSetupSteps />
      <div className="mt-4">
        <ProductCardsGrid refreshKey={refresh} onLinksSaved={() => setRefresh((n) => n + 1)} />
      </div>
    </Phase1PageLayout>
  );
}
export function AdminInventoryPage() {
  const [refresh, setRefresh] = useState(0);
  return (
    <Phase1PageLayout
      pageId="1.15"
      title="Inventory & movements"
      subtitle="On-hand stock and movements for your branch."
      scopeLabel={ADMIN_SCOPE}
    >
      <AddInventoryItemForm onSaved={() => setRefresh((n) => n + 1)} />
      <BranchInventoryTable refreshKey={refresh} />
    </Phase1PageLayout>
  );
}
function LiveTableWithRefresh({
  pageId,
  refresh,
  after,
}: {
  pageId: string;
  refresh: number;
  after?: ReactNode;
}) {
  return (
    <>
      <LiveTableBlock pageId={pageId} key={refresh} />
      {after}
    </>
  );
}

export function AdminTransfersPage() {
  const [refresh, setRefresh] = useState(0);
  return (
    <Phase1PageLayout pageId="1.16" title="Stock transfers" subtitle="Transfer requests between locations." scopeLabel={ADMIN_SCOPE}>
      <LiveTableWithRefresh
        pageId="1.16"
        refresh={refresh}
        after={<CompleteTransferForm onComplete={() => setRefresh((n) => n + 1)} />}
      />
    </Phase1PageLayout>
  );
}
export const AdminTransactionsPage = page("1.19", "Transactions & payments", "Recorded payments for this branch.");
export function AdminExpensesPage() {
  const [refresh, setRefresh] = useState(0);
  return (
    <Phase1PageLayout pageId="1.20" title="Branch expenses" subtitle="Review and post operating expenses." scopeLabel={ADMIN_SCOPE}>
      <RecordExpenseForm onSaved={() => setRefresh((n) => n + 1)} />
      <div className="mt-4">
        <ExpensesListTable refreshKey={refresh} />
      </div>
    </Phase1PageLayout>
  );
}
export const AdminCashClosingPage = page("1.21", "Cash closing", "End-of-day cash sessions.");
export const AdminStaffPage = page("1.22", "Staff management", "Branch roles and access.");
export const AdminAttendancePage = page("1.23", "Attendance management", "Clock-in and clock-out events.");
export const AdminPayrollPage = page("1.24", "Branch payroll", "Payroll runs for this branch.");
export const AdminReportsPage = page("1.25", "Branch reports", "Branch sales readiness.");
export const AdminSettingsPage = page("1.26", "Branch settings", "Branch profile and preferences.");