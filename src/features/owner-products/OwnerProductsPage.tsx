import { useMemo, useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { fetchOwnerProductsLive } from "@/lib/data/owner/fetchOwnerAnalytics";
import { useOwnerLiveQuery } from "@/hooks/useOwnerLiveQuery";
import { formatPhp } from "@/lib/format/money";

export function OwnerProductsPage() {
  const loadState = useOwnerLiveQuery(fetchOwnerProductsLive, []);
  const [branchFilter, setBranchFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const data = loadState.status === "ready" ? loadState.data : null;

  const filteredTop = useMemo(() => {
    if (!data) return [];
    return data.topProducts.filter((row) => {
      if (branchFilter !== "all" && row.branchCode !== branchFilter) return false;
      if (categoryFilter !== "all" && row.categoryId !== categoryFilter) return false;
      return true;
    });
  }, [data, branchFilter, categoryFilter]);

  const gradient = useMemo(() => {
    if (!data || data.categories.length === 0) return "#e2e8f0 0% 100%";
    return data.categories
      .map((c, i, arr) => {
        const start = (i / arr.length) * 100;
        const end = ((i + 1) / arr.length) * 100;
        return `${c.color} ${start}% ${end}%`;
      })
      .join(", ");
  }, [data]);

  const summaryStats = data
    ? [
        {
          label: "Units sold",
          value: data.topProducts.reduce((s, r) => s + r.unitsSold, 0).toLocaleString("en-PH"),
        },
        {
          label: "Sales revenue",
          value: formatPhp(data.topProducts.reduce((s, r) => s + r.revenue, 0)),
        },
        {
          label: "Linked to inventory",
          value: `${data.topProducts.filter((r) => r.inventoryLinked).length} / ${data.topProducts.length}`,
        },
        { label: "Categories", value: String(data.categories.length) },
      ]
    : [];

  return (
    <Phase1PageLayout
      pageId="1.05"
      scopeLabel="Super Admin · all branches"
      title="Products analytics"
      subtitle={data ? `Product catalog · ${data.dateRangeLabel}` : "Prices and sales performance."}
    >
      {loadState.status === "loading" ? <Phase1Loading /> : null}
      {loadState.status === "error" ? <Phase1Error message={loadState.message} /> : null}

      {data ? (
        <>
          <p className="mb-4 text-sm text-nehemiah-text-muted">
            Sales and units come from checkout order lines. Products must be linked to inventory (
            <a href="/admin/products" className="text-nehemiah-blue underline">
              Product catalog
            </a>
            ) for POS stock deduction.
          </p>
          <div className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {summaryStats.map((stat) => (
              <dl
                key={stat.label}
                className="rounded-xl border border-nehemiah-border bg-white p-3 shadow-sm"
              >
                <dt className="text-xs text-nehemiah-text-muted">{stat.label}</dt>
                <dd className="mt-1 text-lg font-semibold text-nehemiah-text">{stat.value}</dd>
              </dl>
            ))}
          </div>

          <div className="mb-4 flex flex-col gap-3 rounded-2xl border border-nehemiah-border bg-white p-4 sm:flex-row sm:flex-wrap sm:items-end">
            <label className="text-sm">
              <span className="font-medium">Branch</span>
              <select
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 sm:w-48"
                value={branchFilter}
                onChange={(e) => setBranchFilter(e.target.value)}
              >
                {data.branchOptions.map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-sm">
              <span className="font-medium">Category</span>
              <select
                className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 sm:w-56"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="all">All categories</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-5">
              <h2 className="text-base font-semibold text-nehemiah-text">Catalog categories</h2>
              <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
                <div
                  className="h-40 w-40 shrink-0 rounded-full"
                  style={{ background: `conic-gradient(${gradient})` }}
                  role="img"
                  aria-label="Product category mix"
                >
                  <div className="m-[28%] flex h-[44%] w-[44%] items-center justify-center rounded-full bg-white text-center text-xs text-nehemiah-text-muted">
                    Mix
                  </div>
                </div>
                <ul className="w-full space-y-2 text-sm">
                  {data.categories.length === 0 ? (
                    <li className="text-nehemiah-text-muted">No categories yet.</li>
                  ) : (
                    data.categories.map((c) => (
                      <li key={c.id} className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: c.color }}
                          />
                          {c.name}
                        </span>
                        <span className="font-medium">{formatPhp(c.revenue)}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </section>

            <section className="rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-5">
              <h2 className="text-base font-semibold text-nehemiah-text">Category breakdown</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs text-nehemiah-text-muted">
                    <tr>
                      <th className="py-2">Category</th>
                      <th className="py-2">Share</th>
                      <th className="py-2">Units</th>
                      <th className="py-2">Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.categories.map((c) => (
                      <tr key={c.id} className="border-t border-slate-100">
                        <td className="py-2 font-medium">{c.name}</td>
                        <td className="py-2">{c.sharePercent}%</td>
                        <td className="py-2">{c.unitsSold.toLocaleString("en-PH")}</td>
                        <td className="py-2">{formatPhp(c.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <section className="mt-4 rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-5">
            <h2 className="text-base font-semibold text-nehemiah-text">Catalog products</h2>
            <div className="mt-3 overflow-x-auto">
              <table className="min-w-full text-left text-sm">
                <thead className="text-xs text-nehemiah-text-muted">
                  <tr>
                    <th className="py-2">#</th>
                    <th className="py-2">SKU</th>
                    <th className="py-2">Product</th>
                    <th className="py-2">Inventory</th>
                    <th className="py-2 text-right">Units</th>
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredTop.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-nehemiah-text-muted">
                        No products match filters.
                      </td>
                    </tr>
                  ) : (
                    filteredTop.map((row) => (
                      <tr key={`${row.rank}-${row.sku}`} className="border-t border-slate-100">
                        <td className="py-2">{row.rank}</td>
                        <td className="py-2 font-mono text-xs">{row.sku}</td>
                        <td className="py-2 font-medium">{row.name}</td>
                        <td className="py-2 font-mono text-xs">
                          {row.inventoryLinked
                            ? row.inventorySku ?? "Linked"
                            : <span className="text-amber-800">Not linked</span>}
                        </td>
                        <td className="py-2 text-right">{row.unitsSold}</td>
                        <td className="py-2 text-right">{formatPhp(row.revenue)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </>
      ) : null}
    </Phase1PageLayout>
  );
}