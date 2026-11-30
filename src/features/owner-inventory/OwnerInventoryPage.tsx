import { useMemo, useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { fetchOwnerInventoryLive } from "@/lib/data/owner/fetchOwnerAnalytics";
import { useOwnerLiveQuery } from "@/hooks/useOwnerLiveQuery";
import { formatPhp } from "@/lib/format/money";
import type { BranchInventorySnapshot, InventoryStockRow } from "@/types/ownerInventory";
import { AddInventoryItemForm } from "@/components/phase2/AddInventoryItemForm";
import { LowStockAlertBanner } from "@/components/phase2/LowStockAlertBanner";

function statusBadge(status: InventoryStockRow["status"]) {
  if (status === "critical") return "bg-rose-100 text-rose-800";
  if (status === "low") return "bg-amber-100 text-amber-900";
  return "bg-emerald-50 text-emerald-800";
}

function BranchInventoryPanel({
  snapshot,
  search,
  category,
  lowOnly,
}: {
  snapshot: BranchInventorySnapshot;
  search: string;
  category: string;
  lowOnly: boolean;
}) {
  const rows = useMemo(() => {
    return snapshot.rows.filter((row) => {
      if (lowOnly && row.status === "ok") return false;
      if (category !== "all" && row.category !== category) return false;
      if (!search) return true;
      const q = search.toLowerCase();
      return (
        row.name.toLowerCase().includes(q) ||
        row.sku.toLowerCase().includes(q) ||
        row.category.toLowerCase().includes(q)
      );
    });
  }, [snapshot.rows, search, category, lowOnly]);

  return (
    <section className="flex min-h-[320px] flex-col rounded-2xl border border-nehemiah-border bg-white shadow-sm">
      <header className="border-b border-nehemiah-border p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-text-muted">
          {snapshot.branchCode}
        </p>
        <h2 className="text-lg font-semibold text-nehemiah-text">{snapshot.branchName}</h2>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-xs sm:text-sm">
          <div className="rounded-lg bg-slate-50 p-2">
            <dt className="text-nehemiah-text-muted">SKUs</dt>
            <dd className="font-semibold">{snapshot.totalSkus}</dd>
          </div>
          <div className="rounded-lg bg-amber-50 p-2">
            <dt className="text-nehemiah-text-muted">Low stock</dt>
            <dd className="font-semibold text-amber-900">{snapshot.lowStockCount}</dd>
          </div>
          <div className="rounded-lg bg-nehemiah-gold-light/50 p-2">
            <dt className="text-nehemiah-text-muted">Value (est.)</dt>
            <dd className="font-semibold text-nehemiah-text">
              {formatPhp(snapshot.inventoryValuePreview)}
            </dd>
          </div>
        </dl>
      </header>

      <div className="flex-1 overflow-x-auto p-3 sm:p-4">
        <table className="min-w-full text-left text-sm">
          <thead className="text-xs text-nehemiah-text-muted">
            <tr>
              <th className="py-2 pr-2">Item</th>
              <th className="py-2 pr-2">POS product</th>
              <th className="py-2 pr-2">On hand</th>
              <th className="py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-8 text-center text-nehemiah-text-muted">
                  No rows match filters.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.sku} className="border-t border-slate-100">
                  <td className="py-2 pr-2">
                    <p className="font-medium">{row.name}</p>
                    <p className="font-mono text-xs text-nehemiah-text-muted">{row.sku}</p>
                  </td>
                  <td className="py-2 pr-2 text-xs text-nehemiah-text-muted">
                    {row.posProductSku ? (
                      <>
                        <span className="font-mono">{row.posProductSku}</span>
                        <span className="block">{row.posProductName}</span>
                      </>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-2 pr-2">
                    {row.onHand} {row.unit}
                  </td>
                  <td className="py-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${statusBadge(row.status)}`}>
                      {row.status}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function OwnerInventoryPage() {
  const loadState = useOwnerLiveQuery(fetchOwnerInventoryLive, []);
  const { refetch } = loadState;
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [lowOnly, setLowOnly] = useState(false);

  const data = loadState.status === "ready" ? loadState.data : null;

  const categories = useMemo(() => {
    if (!data) return ["all"];
    const set = new Set<string>();
    data.branches.forEach((b) => b.rows.forEach((r) => set.add(r.category)));
    return ["all", ...Array.from(set).sort()];
  }, [data]);

  return (
    <Phase1PageLayout
      pageId="1.03"
      scopeLabel="Super Admin · all branches"
      title="Inventory comparison"
      subtitle={data?.headline ?? "Live branch stock from Supabase"}
    >
      {loadState.status === "loading" ? <Phase1Loading /> : null}
      {loadState.status === "error" ? <Phase1Error message={loadState.message} /> : null}

      {data ? (
        <>
          <LowStockAlertBanner inventoryPath="/owner/inventory" />
          <AddInventoryItemForm onSaved={() => refetch()} />
          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-nehemiah-border bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="flex-1 text-sm">
              <span className="font-medium text-nehemiah-text">Search</span>
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="SKU or item name"
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2"
              />
            </label>
            <label className="text-sm">
              <span className="font-medium text-nehemiah-text">Category</span>
              <select
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 sm:w-40"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c === "all" ? "All categories" : c}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={lowOnly} onChange={(e) => setLowOnly(e.target.checked)} />
              Low / critical only
            </label>
          </div>

          {data.branches.length === 0 ? (
            <p className="rounded-lg border border-dashed border-nehemiah-border bg-white p-8 text-center text-sm text-nehemiah-text-muted">
              No branch stock rows yet. Run catalog/inventory migrations and seed.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2 xl:items-start">
              {data.branches.map((snapshot) => (
                <BranchInventoryPanel
                  key={snapshot.branchCode}
                  snapshot={snapshot}
                  search={search}
                  category={category}
                  lowOnly={lowOnly}
                />
              ))}
            </div>
          )}
        </>
      ) : null}
    </Phase1PageLayout>
  );
}