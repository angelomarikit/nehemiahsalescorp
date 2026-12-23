import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { ExpenseRowActions } from "@/components/phase2/ExpenseRowActions";
import { Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { fetchOwnerFinanceLive } from "@/lib/data/owner/fetchOwnerAnalytics";
import { useOwnerLiveQuery } from "@/hooks/useOwnerLiveQuery";
import { formatPhp } from "@/lib/format/money";
import type { FinanceKpi } from "@/types/ownerFinance";

function formatKpi(kpi: FinanceKpi) {
  return kpi.format === "currency" ? formatPhp(kpi.value) : `${kpi.value}%`;
}

export function OwnerFinancePage() {
  const loadState = useOwnerLiveQuery(fetchOwnerFinanceLive, []);
  const { refetch } = loadState;
  const [branchFilter, setBranchFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "posted" | "pending">("all");

  const filteredExpenses = useMemo(() => {
    if (loadState.status !== "ready") return [];
    return loadState.data.recentExpenses.filter((row) => {
      if (branchFilter !== "all" && row.branchCode !== branchFilter) return false;
      if (statusFilter !== "all" && row.status !== statusFilter) return false;
      return true;
    });
  }, [loadState, branchFilter, statusFilter]);

  return (
    <Phase1PageLayout
      pageId="1.06"
      scopeLabel="Super Admin · all branches"
      title="Finance & expenses"
      subtitle={
        loadState.status === "ready"
          ? loadState.data.dateRangeLabel
          : "Expenses, revenue, and profit."
      }
    >
      {loadState.status === "loading" ? <Phase1Loading /> : null}
      {loadState.status === "error" ? <Phase1Error message={loadState.message} /> : null}

      {loadState.status === "ready" ? (
        <>
          <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {loadState.data.kpis.map((kpi) => (
              <article
                key={kpi.id}
                className="rounded-xl border border-nehemiah-border bg-white p-4 shadow-sm"
              >
                <p className="text-sm text-nehemiah-text-muted">{kpi.label}</p>
                <p className="mt-1 text-xl font-semibold text-nehemiah-text">{formatKpi(kpi)}</p>
                {kpi.helper ? (
                  <p className="mt-1 text-xs text-nehemiah-text-muted">{kpi.helper}</p>
                ) : null}
              </article>
            ))}
          </div>

          <ul className="mb-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-nehemiah-text-muted">
            {loadState.data.notes.map((note) => (
              <li key={note} className="list-inside list-disc">
                {note}
              </li>
            ))}
          </ul>

          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            <section className="rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-5">
              <h2 className="text-base font-semibold text-nehemiah-text">Operating expense mix</h2>
              {loadState.data.expenseCategories.length === 0 ? (
                <p className="mt-3 text-sm text-nehemiah-text-muted">No expenses recorded yet.</p>
              ) : (
                <ul className="mt-3 space-y-2 text-sm">
                  {loadState.data.expenseCategories.map((row) => (
                    <li
                      key={row.category}
                      className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2"
                    >
                      <span>{row.category}</span>
                      <span className="font-medium">
                        {formatPhp(row.amount)}{" "}
                        <span className="text-nehemiah-text-muted">({row.sharePercent}%)</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-nehemiah-border bg-white p-4 sm:p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
                <label className="text-sm">
                  <span className="font-medium">Branch</span>
                  <select
                    className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 sm:w-48"
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                  >
                    {loadState.data.branchOptions.map((o) => (
                      <option key={o.code} value={o.code}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm">
                  <span className="font-medium">Status</span>
                  <select
                    className="mt-1 w-full rounded-lg border border-nehemiah-border px-3 py-2 sm:w-40"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
                  >
                    <option value="all">All</option>
                    <option value="posted">Posted</option>
                    <option value="pending">Pending</option>
                  </select>
                </label>
              </div>

              <h2 className="mt-4 text-base font-semibold text-nehemiah-text">Recent expenses</h2>
              <div className="mt-3 overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="text-xs text-nehemiah-text-muted">
                    <tr>
                      <th className="py-2">Date</th>
                      <th className="py-2">Branch</th>
                      <th className="py-2">Category</th>
                      <th className="py-2">Amount</th>
                      <th className="py-2">Status</th>
                      <th className="py-2 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-nehemiah-text-muted">
                          No expenses match filters.
                        </td>
                      </tr>
                    ) : (
                      filteredExpenses.map((row) => (
                        <tr key={row.id} className="border-t border-slate-100">
                          <td className="py-2 whitespace-nowrap">{row.date}</td>
                          <td className="py-2 text-nehemiah-text-muted">{row.branchCode}</td>
                          <td className="py-2">
                            <p className="font-medium text-nehemiah-text">{row.category}</p>
                            <p className="text-xs text-nehemiah-text-muted">{row.description}</p>
                          </td>
                          <td className="py-2">{formatPhp(row.amount)}</td>
                          <td className="py-2 capitalize">
                            <span
                              className={
                                row.status === "posted"
                                  ? "rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800"
                                  : "rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-900"
                              }
                            >
                              {row.status}
                            </span>
                          </td>
                          <td className="py-2 text-right">
                            <ExpenseRowActions
                              expense={{
                                id: row.id,
                                category: row.category,
                                amount: row.amount,
                                expense_date: row.date,
                              }}
                              onChanged={refetch}
                            />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <p className="mt-4 text-center text-xs text-nehemiah-text-muted">
            Branch admins can post expenses on{" "}
            <Link to="/admin/expenses" className="text-nehemiah-blue underline">
              Admin → Expenses
            </Link>
            .
          </p>
        </>
      ) : null}
    </Phase1PageLayout>
  );
}