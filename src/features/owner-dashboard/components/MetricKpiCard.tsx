import { formatPhp } from "@/lib/format/money";
import type { DashboardKpiMetric } from "@/types/ownerDashboard";

export function MetricKpiCard({ metric }: { metric: DashboardKpiMetric }) {
  const valueText =
    metric.format === "currency"
      ? formatPhp(metric.value)
      : metric.value.toLocaleString("en-PH");

  const showDelta = metric.deltaPercent !== 0;

  return (
    <article className="group relative overflow-hidden rounded-2xl border border-nehemiah-border bg-white p-5 shadow-sm transition hover:border-nehemiah-gold/40 hover:shadow-md">
      <div
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-nehemiah-gold-dim via-nehemiah-gold to-nehemiah-gold-dim"
        aria-hidden
      />
      <p className="text-xs font-semibold uppercase tracking-wide text-nehemiah-text-muted">
        {metric.label}
      </p>
      <p className="mt-2 text-2xl font-bold tracking-tight text-nehemiah-navy sm:text-3xl">
        {valueText}
      </p>
      <p className="mt-3 text-xs font-medium text-nehemiah-text-muted">
        {showDelta ? (
          <>
            {metric.deltaPercent}% {metric.deltaLabel}
          </>
        ) : (
          metric.deltaLabel
        )}
      </p>
    </article>
  );
}