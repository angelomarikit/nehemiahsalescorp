import { Link, useLocation } from "react-router-dom";
import { useAuth } from "@/app/context/AuthContext";
import { isOperationalRoute, isOwnerAnalyticsRoute } from "@/lib/auth/branchScope";
import { branchLocationLabel } from "@/lib/data/branches";

export function OwnerTopBar({ onSignOut }: { onSignOut: () => void }) {
  const location = useLocation();
  const { session, branches, ownerSelectedBranchId, setOwnerSelectedBranchId } = useAuth();

  const onAnalytics = isOwnerAnalyticsRoute(location.pathname);
  const needsOpsBranch = isOperationalRoute(location.pathname);
  const email = session?.email ?? "";
  const shortUser = email.split("@")[0]?.replace(/\./g, " ") ?? "Owner";

  const shortBranchName = (name: string) => name.replace(/^NVSU\s+/i, "").trim() || name;

  return (
    <header className="relative z-10 border-b border-nehemiah-gold/25 bg-nehemiah-navy text-white shadow-lg">
      <div className="flex flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-nehemiah-gold/40 bg-nehemiah-gold/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-widest text-nehemiah-gold">
              Super Admin
            </span>
            {onAnalytics ? (
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/90">
                {ownerSelectedBranchId
                  ? shortBranchName(
                      branches.find((b) => b.id === ownerSelectedBranchId)?.name ?? "Branch",
                    )
                  : "All branches"}
              </span>
            ) : needsOpsBranch ? (
              <span className="rounded-full border border-nehemiah-gold/50 bg-nehemiah-gold/15 px-3 py-1 text-xs font-medium text-nehemiah-gold-light">
                Operational
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-white/65 lg:max-w-xl">
            {onAnalytics ? (
              ownerSelectedBranchId ? (
                <>
                  Dashboard scoped to{" "}
                  <span className="font-medium text-white">
                    {shortBranchName(
                      branches.find((b) => b.id === ownerSelectedBranchId)?.name ?? "branch",
                    )}
                  </span>
                  . Pick <span className="text-white/80">None</span> to compare all branches.
                </>
              ) : (
                <>
                  Comparing{" "}
                  <span className="font-medium text-white">
                    {branches.map((b) => shortBranchName(b.name)).join(" & ") || "branches"}
                  </span>
                  .{" "}
                  <Link
                    to="/owner/branches"
                    className="font-semibold text-nehemiah-gold hover:text-nehemiah-gold-light"
                  >
                    Branch details
                  </Link>
                </>
              )
            ) : needsOpsBranch ? (
              "POS and jobs use the active branch selected on the right."
            ) : (
              "Nehemiah owner console"
            )}
          </p>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:justify-end">
          <div className="flex flex-col gap-1.5 sm:items-end">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-nehemiah-gold/80">
              Operational branch
            </span>
            <div
              className="inline-flex max-w-full flex-wrap gap-1 rounded-2xl border border-white/10 bg-white/5 p-1"
              role="group"
              aria-label="Select operational branch"
            >
              <button
                type="button"
                onClick={() => setOwnerSelectedBranchId(null)}
                className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all sm:text-sm ${
                  !ownerSelectedBranchId
                    ? "bg-white text-nehemiah-navy shadow-sm"
                    : "text-white/60 hover:bg-white/10 hover:text-white"
                }`}
              >
                None
              </button>
              {branches.map((branch) => {
                const selected = ownerSelectedBranchId === branch.id;
                return (
                  <button
                    key={branch.id}
                    type="button"
                    onClick={() => setOwnerSelectedBranchId(branch.id)}
                    className={`rounded-xl px-3 py-2 text-left text-xs font-semibold transition-all sm:text-sm ${
                      selected
                        ? "bg-nehemiah-gold text-nehemiah-navy shadow-md shadow-black/30"
                        : "text-white/70 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <span className="block">{shortBranchName(branch.name)}</span>
                    <span
                      className={`mt-0.5 block text-[10px] font-normal ${
                        selected ? "text-nehemiah-navy/70" : "text-white/45"
                      }`}
                    >
                      {branchLocationLabel(branch.code)}
                    </span>
                  </button>
                );
              })}
            </div>
            {needsOpsBranch && !ownerSelectedBranchId ? (
              <p className="text-xs font-medium text-nehemiah-gold-light" role="status">
                Select a branch to use this screen.
              </p>
            ) : null}
          </div>

          <div className="hidden h-10 w-px bg-white/15 sm:block" aria-hidden />

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold capitalize text-white">{shortUser}</p>
              <p className="max-w-[12rem] truncate text-xs text-white/50">{email}</p>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="rounded-xl border border-nehemiah-gold/50 bg-transparent px-4 py-2.5 text-sm font-semibold text-nehemiah-gold transition hover:bg-nehemiah-gold hover:text-nehemiah-navy"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}