import { CatalogSetupSteps } from "@/components/phase2/CatalogSetupSteps";
import { ProductInventoryLinkForm } from "@/components/phase2/ProductInventoryLinkForm";
import { ServiceConsumablesForm } from "@/components/phase2/ServiceConsumablesForm";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { LiveTableBlock } from "@/components/phase1/LiveTableBlock";
import { AddInventoryItemForm } from "@/components/phase2/AddInventoryItemForm";
import { BranchInventoryTable } from "@/components/phase2/BranchInventoryTable";
import { LowStockAlertBanner } from "@/components/phase2/LowStockAlertBanner";
import { useCanManageCatalog } from "@/hooks/useCanManageCatalog";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { formatPhp } from "@/lib/format/money";
import { useEffect, useState } from "react";

const STAFF_SCOPE = "Staff · own branch · no cost/profit";

export function StaffDashboardPage() {
  const { isConfigured } = useAuth();
  const { activeBranchId } = useBranch();
  const [sales, setSales] = useState(0);

  useEffect(() => {
    if (!isConfigured || !activeBranchId) return;
    const supabase = getRelationalSupabase();
    void supabase
      .from("payments")
      .select("amount")
      .eq("branch_id", activeBranchId)
      .then(({ data }) => {
        setSales((data ?? []).reduce((s, p) => s + Number(p.amount), 0));
      });
  }, [isConfigured, activeBranchId]);

  return (
    <Phase1PageLayout
      pageId="1.27"
      title="Staff dashboard"
      subtitle="Payments recorded for your branch today."
      scopeLabel={STAFF_SCOPE}
    >
      <LowStockAlertBanner inventoryPath="/staff/inventory" />
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <dl className="rounded-xl border border-nehemiah-border bg-white p-4">
          <dt className="text-xs text-nehemiah-text-muted">Branch payments total</dt>
          <dd className="text-xl font-semibold">{formatPhp(sales)}</dd>
        </dl>
        <dl className="rounded-xl border border-nehemiah-border bg-white p-4">
          <dt className="text-xs text-nehemiah-text-muted">Services &amp; materials</dt>
          <dd className="text-xl font-semibold">
            <a href="/services" className="text-nehemiah-gold-dim underline">
              Open catalog
            </a>
          </dd>
        </dl>
      </div>
    </Phase1PageLayout>
  );
}

export function StaffInventoryPage() {
  const [refresh, setRefresh] = useState(0);
  return (
    <Phase1PageLayout
      pageId="1.28"
      title="Inventory (read-only)"
      subtitle="On-hand quantities for your branch. Quantities change after linked POS sales and jobs."
      scopeLabel={STAFF_SCOPE}
    >
      <p className="mb-3 text-sm text-nehemiah-text-muted">
        To set up product and service links, open{" "}
        <a href="/staff/products" className="font-medium text-nehemiah-gold-dim underline">
          Catalog links
        </a>{" "}
        (needs catalog permission).
      </p>
      <AddInventoryItemForm onSaved={() => setRefresh((n) => n + 1)} />
      <BranchInventoryTable refreshKey={refresh} />
    </Phase1PageLayout>
  );
}

export function StaffProductsPage() {
  const [refresh, setRefresh] = useState(0);
  const canManage = useCanManageCatalog();
  return (
    <Phase1PageLayout
      pageId="1.29"
      title="Catalog & stock links"
      subtitle={
        canManage
          ? "Link products and service recipes so POS checkout deducts quantities automatically."
          : "View catalog. Ask your admin for catalog permission to edit links."
      }
      scopeLabel={STAFF_SCOPE}
    >
      <CatalogSetupSteps />
      <div className="grid gap-4 lg:grid-cols-2">
        <ProductInventoryLinkForm onSaved={() => setRefresh((n) => n + 1)} />
        <ServiceConsumablesForm onSaved={() => setRefresh((n) => n + 1)} />
      </div>
      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-nehemiah-text">Products</h3>
          <LiveTableBlock pageId="1.29" key={`p-${refresh}`} />
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-nehemiah-text">Services</h3>
          <LiveTableBlock pageId="1.13" key={`s-${refresh}`} />
        </div>
      </div>
    </Phase1PageLayout>
  );
}

export function StaffAttendancePage() {
  return (
    <Phase1PageLayout
      pageId="1.30"
      title="Attendance"
      subtitle="Clock events for your branch."
      scopeLabel={STAFF_SCOPE}
    >
      <LiveTableBlock pageId="1.30" />
    </Phase1PageLayout>
  );
}

export function StaffSettingsPage() {
  const { session } = useAuth();
  return (
    <Phase1PageLayout
      pageId="1.31"
      title="Personal settings"
      subtitle="Account email (read-only)."
      scopeLabel={STAFF_SCOPE}
    >
      <label className="block max-w-md text-sm">
        <span className="font-medium">Email</span>
        <input
          readOnly
          className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
          value={session?.email ?? ""}
        />
      </label>
    </Phase1PageLayout>
  );
}