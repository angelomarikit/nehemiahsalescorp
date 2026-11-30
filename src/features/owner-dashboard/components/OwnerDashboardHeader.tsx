import type { DashboardDateRange } from "@/types/ownerDashboard";

export function OwnerDashboardHeader({
  dateRange,
  displayName,
}: {
  dateRange: DashboardDateRange;
  displayName: string;
}) {
  return (
    <header className="border-b border-slate-200/60 bg-white/70 px-4 py-4 backdrop-blur-sm sm:px-6">
      <h1 className="sr-only">Dashboard</h1>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-nehemiah-gold">
            Executive overview
          </p>
          <p className="mt-1 text-xl font-bold tracking-tight text-nehemiah-text sm:text-2xl">
            Dashboard
          </p>
          <p className="text-sm text-nehemiah-text-muted">
            Welcome back, <span className="font-medium capitalize text-nehemiah-text">{displayName}</span>
          </p>
        </div>
        <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-nehemiah-text shadow-sm">
          <span className="text-nehemiah-text-muted">Period</span>
          <span className="max-w-[14rem] truncate">{dateRange.label}</span>
        </div>
      </div>
    </header>
  );
}