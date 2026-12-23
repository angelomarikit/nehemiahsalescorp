import { TopServicesTable } from "@/features/owner-dashboard/components/TopServicesTable";
import { CategoryDonutPanel } from "@/features/owner-dashboard/components/CategoryDonutPanel";
import { ExpenseRowActions } from "@/components/phase2/ExpenseRowActions";
import { formatPhp } from "@/lib/format/money";
import type { OwnerDashboardViewModel } from "@/types/ownerDashboard";
import type { TabKey } from "@/features/owner-dashboard/components/DashboardInsightTabs";

export function DashboardInsightPanels({
  active,
  data,
  onExpenseDeleted,
}: {
  active: TabKey;
  data: OwnerDashboardViewModel;
  onExpenseDeleted?: () => void;
}) {
  if (active === "services") {
    return (
      <div className="grid gap-4 xl:grid-cols-2">
        <CategoryDonutPanel categories={data.categories} />
        <TopServicesTable rows={data.topServices} />
      </div>
    );
  }

  if (active === "products") {
    return (
      <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4 shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="text-xs text-nehemiah-text-muted">
            <tr>
              <th className="py-2 pr-4 text-left">#</th>
              <th className="py-2 pr-4 text-left">Product</th>
              <th className="py-2 pr-4 text-left">SKU</th>
              <th className="py-2 pr-4 text-right">Units</th>
              <th className="py-2 text-right">Revenue</th>
            </tr>
          </thead>
          <tbody>
            {data.topProducts.map((row) => (
              <tr key={row.sku} className="border-t border-slate-100">
                <td className="py-2 pr-4">{row.rank}</td>
                <td className="py-2 pr-4">{row.name}</td>
                <td className="py-2 pr-4 font-mono text-xs">{row.sku}</td>
                <td className="py-2 pr-4 text-right">{row.unitsSold}</td>
                <td className="py-2 text-right font-medium">{formatPhp(row.revenue)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (active === "low-stock") {
    return (
      <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4 shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="text-xs text-nehemiah-text-muted">
            <tr>
              <th className="py-2 pr-4 text-left">Item</th>
              <th className="py-2 pr-4 text-left">Branch</th>
              <th className="py-2 pr-4 text-right">On hand</th>
              <th className="py-2 text-left">Status</th>
            </tr>
          </thead>
          <tbody>
            {data.lowStockItems.map((row) => (
              <tr key={`${row.sku}-${row.branchCode}`} className="border-t border-slate-100">
                <td className="py-2 pr-4">
                  {row.name}{" "}
                  <span className="font-mono text-xs text-nehemiah-text-muted">{row.sku}</span>
                </td>
                <td className="py-2 pr-4">{row.branchCode}</td>
                <td className="py-2 pr-4 text-right">{row.qty}</td>
                <td className="py-2 capitalize">{row.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (active === "transactions") {
    return (
      <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4 shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="text-xs text-nehemiah-text-muted">
            <tr>
              <th className="py-2 pr-4 text-left">Ref</th>
              <th className="py-2 pr-4 text-left">When</th>
              <th className="py-2 pr-4 text-left">Branch</th>
              <th className="py-2 pr-4 text-left">Channel</th>
              <th className="py-2 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.recentTransactions.map((row) => (
              <tr key={row.ref} className="border-t border-slate-100">
                <td className="py-2 pr-4 font-medium">{row.ref}</td>
                <td className="py-2 pr-4 text-nehemiah-text-muted">{row.at}</td>
                <td className="py-2 pr-4">{row.branchCode}</td>
                <td className="py-2 pr-4">{row.channel}</td>
                <td className="py-2 text-right">{formatPhp(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4 shadow-sm">
      <table className="min-w-full text-sm">
        <thead className="text-xs text-nehemiah-text-muted">
          <tr>
            <th className="py-2 pr-4 text-left">Date</th>
            <th className="py-2 pr-4 text-left">Branch</th>
            <th className="py-2 pr-4 text-left">Category</th>
            <th className="py-2 text-right">Amount</th>
            <th className="py-2 pl-4 text-left">Status</th>
            <th className="py-2 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {data.recentExpenses.map((row) => (
            <tr key={row.id} className="border-t border-slate-100">
              <td className="py-2 pr-4">{row.date}</td>
              <td className="py-2 pr-4">{row.branchCode}</td>
              <td className="py-2 pr-4">{row.category}</td>
              <td className="py-2 text-right">{formatPhp(row.amount)}</td>
              <td className="py-2 pl-4 capitalize">{row.status}</td>
              <td className="py-2 text-right">
                <ExpenseRowActions
                  expense={{
                    id: row.id,
                    category: row.category,
                    amount: row.amount,
                    expense_date: row.date,
                  }}
                  onChanged={onExpenseDeleted}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}