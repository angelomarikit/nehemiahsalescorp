import type { DashboardDateRange } from "@/types/ownerDashboard";
import { DashboardPeriodPicker } from "@/features/owner-dashboard/components/DashboardPeriodPicker";

export function OwnerDashboardHeader({
  dateRange,
  displayName,
  onPeriodChange,
}: {
  dateRange: DashboardDateRange;
  displayName: string;
  onPeriodChange: (next: DashboardDateRange) => void;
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
        <DashboardPeriodPicker value={dateRange} onChange={onPeriodChange} />
      </div>
    </header>
  );
}