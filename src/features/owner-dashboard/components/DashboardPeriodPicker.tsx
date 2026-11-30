import type { DashboardDateRange } from "@/types/ownerDashboard";
import {
  type DashboardPeriodPreset,
  resolveDashboardDateRange,
} from "@/lib/data/owner/ownerDateRange";

const PRESETS: { id: DashboardPeriodPreset; label: string }[] = [
  { id: "mtd", label: "Month to date" },
  { id: "today", label: "Today" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "this_month", label: "This month (full)" },
  { id: "last_month", label: "Last month" },
  { id: "custom", label: "Custom range…" },
];

export function DashboardPeriodPicker({
  value,
  onChange,
}: {
  value: DashboardDateRange;
  onChange: (next: DashboardDateRange) => void;
}) {
  const preset = (value.preset ?? "mtd") as DashboardPeriodPreset;
  const isCustom = preset === "custom";

  return (
    <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
      <label className="flex w-full flex-col gap-1.5 text-sm sm:w-56">
        <span className="text-xs font-medium text-nehemiah-text-muted">Period</span>
        <select
          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-medium text-nehemiah-text shadow-sm outline-none ring-nehemiah-gold focus:ring-2"
          value={preset}
          onChange={(e) => {
            const nextPreset = e.target.value as DashboardPeriodPreset;
            if (nextPreset === "custom") {
              onChange(
                resolveDashboardDateRange("custom", value.start, value.end),
              );
              return;
            }
            onChange(resolveDashboardDateRange(nextPreset));
          }}
        >
          {PRESETS.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </label>

      {isCustom ? (
        <div className="flex w-full flex-wrap items-end gap-2 sm:justify-end">
          <label className="text-xs">
            <span className="text-nehemiah-text-muted">From</span>
            <input
              type="date"
              className="mt-1 block rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
              value={value.start}
              onChange={(e) =>
                onChange(
                  resolveDashboardDateRange("custom", e.target.value, value.end),
                )
              }
            />
          </label>
          <label className="text-xs">
            <span className="text-nehemiah-text-muted">To</span>
            <input
              type="date"
              className="mt-1 block rounded-lg border border-slate-200 px-2 py-1.5 text-sm"
              value={value.end}
              onChange={(e) =>
                onChange(
                  resolveDashboardDateRange("custom", value.start, e.target.value),
                )
              }
            />
          </label>
        </div>
      ) : null}

      <p className="max-w-md text-right text-xs text-nehemiah-text-muted sm:max-w-xs" title={value.label}>
        {value.label}
      </p>
    </div>
  );
}