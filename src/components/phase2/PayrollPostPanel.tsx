import { useCallback, useEffect, useState } from "react";
import { getRelationalSupabase } from "@/lib/supabase/relationalClient";
import { postPayrollRun } from "@/lib/data/phase2/goLiveWrites";
import { formatPhp } from "@/lib/format/money";
import { Phase1Loading } from "@/components/phase1/Phase1States";

type RunRow = { id: string; period_start: string; period_end: string; total_amount: number };

export function PayrollPostPanel() {
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = getRelationalSupabase();
    const { data, error } = await supabase
      .from("payroll_runs")
      .select("id, period_start, period_end, total_amount, status")
      .in("status", ["draft", "pending_approval"])
      .order("period_end", { ascending: false });
    if (error) {
      setMessage(error.message);
      setRuns([]);
    } else {
      setRuns((data ?? []).map((r) => ({ ...r, total_amount: Number(r.total_amount) })));
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) return <Phase1Loading variant="inline" label="Loading payroll runs" />;

  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50/50 p-4">
      <h3 className="text-sm font-semibold">Approve & post payroll</h3>
      <p className="text-xs text-nehemiah-text-muted">Owner-only — calls post_payroll_run.</p>
      {runs.length === 0 ? (
        <p className="mt-2 text-sm text-nehemiah-text-muted">No draft runs awaiting post.</p>
      ) : (
        <ul className="mt-3 space-y-2 text-sm">
          {runs.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-white px-3 py-2">
              <span>
                {r.period_start} – {r.period_end} · {formatPhp(r.total_amount)}
              </span>
              <button
                type="button"
                className="rounded-lg bg-nehemiah-blue px-3 py-1.5 text-xs font-semibold text-white"
                onClick={() => {
                  void postPayrollRun(r.id).then((res) => {
                    setMessage(res.error ?? "Payroll posted.");
                    void load();
                  });
                }}
              >
                Post run
              </button>
            </li>
          ))}
        </ul>
      )}
      {message ? <p className="mt-2 text-xs">{message}</p> : null}
    </div>
  );
}