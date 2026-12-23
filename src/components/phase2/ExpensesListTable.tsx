import { useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { Phase1Empty, Phase1Error, Phase1Loading } from "@/components/phase1/Phase1States";
import { ExpenseRowActions } from "@/components/phase2/ExpenseRowActions";
import { useAuth } from "@/app/context/AuthContext";
import { useBranch } from "@/app/context/BranchContext";
import { resolveQueryBranchId } from "@/lib/data/resolveQueryBranch";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { formatPhp } from "@/lib/format/money";

type ExpenseRow = {
  id: string;
  expense_date: string;
  category: string;
  amount: number;
  status: string;
};

export function ExpensesListTable({
  refreshKey = 0,
  limit = 25,
}: {
  refreshKey?: number;
  limit?: number;
}) {
  const location = useLocation();
  const { session, ownerSelectedBranchId } = useAuth();
  const { activeBranchId } = useBranch();
  const branchId = resolveQueryBranchId(
    location.pathname,
    session,
    ownerSelectedBranchId,
    activeBranchId,
  );

  const [rows, setRows] = useState<ExpenseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    setLoading(true);
    setError(null);
    const supabase = getRelationalSupabase();
    let query = supabase
      .from("expenses")
      .select("id, expense_date, category, amount, status")
      .order("expense_date", { ascending: false })
      .limit(limit);
    if (branchId) {
      query = query.eq("branch_id", branchId);
    }
    void query.then(({ data, error: err }) => {
      setLoading(false);
      if (err) {
        setError(err.message);
        return;
      }
      setRows((data ?? []) as ExpenseRow[]);
    });
  }, [branchId, limit]);

  useEffect(() => {
    load();
  }, [load, refreshKey]);

  if (loading) return <Phase1Loading />;
  if (error) return <Phase1Error message={error} onRetry={load} />;
  if (rows.length === 0) {
    return (
      <Phase1Empty message="No expenses for this branch yet. Use the form above — category plus a numeric amount in pesos (not text labels like “sample”)." />
    );
  }

  return (
    <div className="overflow-x-auto rounded-2xl border border-nehemiah-border bg-white p-4">
      <table className="min-w-full text-sm">
        <thead className="text-xs text-nehemiah-text-muted">
          <tr>
            <th className="py-2 pr-4 text-left">Date</th>
            <th className="py-2 pr-4 text-left">Category</th>
            <th className="py-2 pr-4 text-left">Amount</th>
            <th className="py-2 pr-4 text-left">Status</th>
            <th className="py-2 text-right">Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} className="border-t border-slate-100">
              <td className="py-2 pr-4 whitespace-nowrap">{row.expense_date}</td>
              <td className="py-2 pr-4">{row.category}</td>
              <td className="py-2 pr-4">{formatPhp(Number(row.amount))}</td>
              <td className="py-2 pr-4 capitalize">{row.status}</td>
              <td className="py-2 text-right">
                <ExpenseRowActions
                  expense={{
                    id: row.id,
                    category: row.category,
                    amount: Number(row.amount),
                    expense_date: row.expense_date,
                  }}
                  onChanged={load}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}