import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { Phase1PageLayout } from "@/components/phase1/Phase1PageLayout";
import { Phase1Loading } from "@/components/phase1/Phase1States";
import { useAuth } from "@/app/context/AuthContext";
import { branchLocationLabel, displayBranchName, type LiveBranchRow } from "@/lib/data/branches";
import { fetchOwnerBranchSummary, type OwnerBranchSummaryRow } from "@/lib/data/ownerBranchSummary";
import { useOwnerBranchesLive } from "@/features/owner-branches/useOwnerBranchesLive";
import { formatPhp } from "@/lib/format/money";

function BranchCard({
  branch,
  summary,
}: {
  branch: LiveBranchRow;
  summary?: OwnerBranchSummaryRow;
}) {
  return (
    <article className="rounded-2xl border border-nehemiah-border bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-nehemiah-text-muted">
            {branch.code}
          </p>
          <h3 className="mt-1 text-lg font-semibold text-nehemiah-text">
            {displayBranchName(branch.name)}
          </h3>
          <p className="text-sm text-nehemiah-text-muted">
            {branchLocationLabel(branch.code)}
          </p>
        </div>
        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          {branch.is_active ? "Operational" : "Inactive"}
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
        <div>
          <dt className="text-nehemiah-text-muted">Branch admins</dt>
          <dd className="font-medium">{branch.adminCount}</dd>
        </div>
        <div>
          <dt className="text-nehemiah-text-muted">Staff</dt>
          <dd className="font-medium">{branch.staffCount}</dd>
        </div>
        <div>
          <dt className="text-nehemiah-text-muted">Payments (live)</dt>
          <dd className="font-medium">{summary ? formatPhp(summary.paymentTotal) : "—"}</dd>
        </div>
        <div>
          <dt className="text-nehemiah-text-muted">Low stock</dt>
          <dd className="font-medium">{summary ? String(summary.lowStockCount) : "—"}</dd>
        </div>
      </dl>

      <Link
        to={`/owner/inventory?branch=${branch.id}`}
        className="mt-4 inline-flex text-sm font-medium text-nehemiah-blue hover:underline"
      >
        View inventory comparison
      </Link>
    </article>
  );
}

export function OwnerBranchesPage() {
  const { setOwnerSelectedBranchId } = useAuth();
  const loadState = useOwnerBranchesLive();
  const [summaryById, setSummaryById] = useState<Record<string, OwnerBranchSummaryRow>>({});

  useEffect(() => {
    void fetchOwnerBranchSummary()
      .then((rows) => {
        const map: Record<string, OwnerBranchSummaryRow> = {};
        for (const r of rows) map[r.branchId] = r;
        setSummaryById(map);
      })
      .catch(() => setSummaryById({}));
  }, []);

  return (
    <Phase1PageLayout
      pageId="1.02"
      scopeLabel="Super Admin · all branches"
      title="Branches"
      subtitle="NVSU BAYOMBONG and NVSU BAMBANG campus branches."
    >
      {loadState.status === "loading" ? (
        <Phase1Loading variant="card" label="Loading branches" sublabel="NVSU BAYOMBONG & BAMBANG" />
      ) : null}

      {loadState.status === "empty" ? (
        <p className="rounded-lg border border-dashed border-nehemiah-border bg-white p-8 text-center text-sm text-nehemiah-text-muted">
          No active branches yet.
        </p>
      ) : null}

      {loadState.status === "error" ? (
        <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <p>{loadState.message}</p>
          <button
            type="button"
            className="mt-3 text-nehemiah-blue underline"
            onClick={loadState.refetch}
          >
            Retry
          </button>
        </div>
      ) : null}

      {loadState.status === "ready" ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {loadState.branches.map((branch) => (
            <div key={branch.id} className="space-y-3">
              <BranchCard branch={branch} summary={summaryById[branch.id]} />
              <button
                type="button"
                className="w-full rounded-lg border border-nehemiah-border bg-white px-3 py-2 text-sm font-medium text-nehemiah-text hover:bg-slate-50"
                onClick={() => setOwnerSelectedBranchId(branch.id)}
              >
                Use as operational branch for POS / Jobs
              </button>
            </div>
          ))}
        </div>
      ) : null}
    </Phase1PageLayout>
  );
}