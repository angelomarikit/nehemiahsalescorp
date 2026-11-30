import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error } from "@/components/phase1/Phase1States";
import { LiveTableBlock } from "@/components/phase1/LiveTableBlock";
import { CompleteTransferForm } from "@/components/phase2/CompleteTransferForm";
import { RecordExpenseForm } from "@/components/phase2/RecordExpenseForm";
import { CatalogSetupSteps } from "@/components/phase2/CatalogSetupSteps";
import { ProductInventoryLinkForm } from "@/components/phase2/ProductInventoryLinkForm";
import { AddInventoryItemForm } from "@/components/phase2/AddInventoryItemForm";
import { BranchInventoryTable } from "@/components/phase2/BranchInventoryTable";
import { LowStockAlertBanner } from "@/components/phase2/LowStockAlertBanner";
import { ServicesCatalogPage } from "@/features/services/ServicesCatalogPage";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { useEffect, useState, type ReactNode } from "react";
import { formatPhp } from "@/lib/format/money";

const ADMIN_SCOPE = "Branch admin · assigned branch";

export function AdminDashboardPage() {
  const { isConfigured } = useAuth();
  const { activeBranchId } = useBranch();
  const [stats, setStats] = useState<{ sales: number; payments: number; lowStock: number } | null>(
    null,
  );
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured || !activeBranchId) return;
    const supabase = getRelationalSupabase();
    const branchId = activeBranchId;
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
        lowStock,
      });
    })();
  }, [isConfigured, activeBranchId]);

  const cards = stats
    ? [
        { label: "Gross sales (branch)", value: formatPhp(stats.sales) },
        { label: "Payments recorded", value: formatPhp(stats.payments) },
        { label: "Net sales", value: formatPhp(stats.sales) },
        { label: "Low stock SKUs", value: String(stats.lowStock) },
      ]
    : [
        { label: "Gross sales", value: "—" },
        { label: "Payments", value: "—" },
        { label: "Net sales", value: "—" },
        { label: "Low stock", value: "—" },
      ];

  return (
    <Phase1PageLayout
      pageId="1.12"
      title="Branch dashboard"
      subtitle="KPIs scoped to your assigned branch."
      scopeLabel={ADMIN_SCOPE}
    >
      {!activeBranchId ? (
        <p className="text-sm text-nehemiah-text-muted">Branch context missing — check membership.</p>
      ) : null}
      {err ? <Phase1Error message={err} /> : null}
      <LowStockAlertBanner inventoryPath="/admin/inventory" />
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((s) => (
          <dl key={s.label} className="rounded-xl border border-nehemiah-border bg-white p-4">
            <dt className="text-xs text-nehemiah-text-muted">{s.label}</dt>
            <dd className="mt-1 text-lg font-semibold">{s.value}</dd>
          </dl>
        ))}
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
  return (
    <Phase1PageLayout
      pageId="1.14"
      title="Product catalog"
      subtitle="Link sellable products to inventory SKUs — required for automatic POS quantity deduction."
      scopeLabel={ADMIN_SCOPE}
    >
      <CatalogSetupSteps />
      <ProductInventoryLinkForm onSaved={() => setRefresh((n) => n + 1)} />
      <div className="mt-4">
        <LiveTableBlock pageId="1.14" key={refresh} />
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
        <LiveTableBlock pageId="1.20" key={refresh} />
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