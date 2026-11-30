import { formatPhp } from "@/lib/format/money";
import type { BranchPerformanceCard } from "@/types/ownerDashboard";

export function BranchPerformancePanel({
  branches,
  live = false,
}: {
  branches: BranchPerformanceCard[];
  live?: boolean;
}) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-nehemiah-text-muted">
        Branch performance
      </h3>
      <p className="mt-1 text-base font-semibold text-nehemiah-text">
        {live ? "Payment totals by branch" : "Add transactions to populate"}
      </p>

      <ul className="mt-4 space-y-3">
        {branches.length === 0 ? (
          <li className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-nehemiah-text-muted">
            No branch data yet.
          </li>
        ) : (
          branches.map((branch) => (
            <li
              key={branch.branchCode}
              className="rounded-xl border border-slate-100 bg-gradient-to-br from-slate-50/80 to-white p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-nehemiah-text">{branch.name}</p>
                  <p className="text-xs text-nehemiah-text-muted">{branch.locationLabel}</p>
                </div>
                <span className="rounded-full bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-500/20">
                  {branch.status === "operational" ? "Live" : "Closed"}
                </span>
              </div>
              <p className="mt-3 text-2xl font-bold tracking-tight text-nehemiah-text">
                {formatPhp(branch.revenue)}
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-nehemiah-gold"
                  style={{ width: `${Math.min(branch.sharePercent, 100)}%` }}
                />
              </div>
              <p className="mt-1 text-xs text-nehemiah-text-muted">
                {branch.sharePercent}% of recorded payments
              </p>
            </li>
          ))
        )}
      </ul>
    </section>
  );
}